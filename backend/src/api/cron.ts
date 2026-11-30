import { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { collectFromAllSources } from '../collectors/index.js';
import { prisma } from '../database/prisma.js';
import { logger } from '../utils/logger.js';

// Trava simples para evitar coletas simultâneas
let isCollecting = false;

// Schema opcional para headers - não exigimos mais o header authorization obrigatório
const CronHeadersSchema = {
  type: 'object',
  properties: {
    authorization: { type: 'string' },
  },
  additionalProperties: true, // Permite outros headers
};

const CronQuerySchema = {
  type: 'object',
  properties: {
    token: { type: 'string' },
  },
  additionalProperties: true,
};

// Schema de resposta assíncrona (início imediato)
const CronCollectAsyncResponseSchema = {
  type: 'object',
  properties: {
    ok: { type: 'boolean' },
    message: { type: 'string' },
    alreadyRunning: { type: 'boolean' },
  },
  required: ['ok', 'message', 'alreadyRunning'],
};

const CronErrorResponseSchema = {
  type: 'object',
  properties: {
    message: { type: 'string' },
  },
  required: ['message'],
};

export const cronRoutes: FastifyPluginAsyncZod = async (app) => {
  // Verificar token CRON_SECRET - aceita via query (?token=...) ou header (Authorization: Bearer ...)
  const verifyCronSecret = (request: any): boolean => {
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      logger.warn('CRON_SECRET não configurado no ambiente');
      return false;
    }

    // 1. Tentar pegar token via query parameter
    const queryToken = request.query?.token;

    // 2. Tentar pegar token via header Authorization
    const authHeader = request.headers.authorization;
    const headerToken = authHeader?.replace('Bearer ', '').replace('bearer ', '') || '';

    // 3. Usar o que estiver disponível (prioridade: query > header)
    const providedToken = queryToken || headerToken;

    return providedToken === cronSecret;
  };

  // Função que executa a coleta em segundo plano
  const runBackgroundCollection = async () => {
    if (isCollecting) {
      logger.warn('Tentativa de iniciar coleta enquanto outra já está em andamento');
      return;
    }

    isCollecting = true;
    logger.info('🔄 Iniciando coleta em segundo plano...');
    const startTime = Date.now();

    try {
      const sources = await prisma.source.findMany({ where: { active: true } });
      const result = await collectFromAllSources();
      const duracaoMs = Date.now() - startTime;
      const totalNoBanco = await prisma.article.count({ where: { status: 'APPROVED' } });

      logger.info({
        fontesProcessadas: sources.length,
        novosArtigos: result.new,
        totalNoBanco,
        duracaoMs,
      }, '✅ Coleta em segundo plano concluída');
    } catch (error) {
      logger.error({ error }, '❌ Erro na coleta em segundo plano');
    } finally {
      isCollecting = false;
    }
  };

  // Handler comum para GET e POST - dispara coleta assíncrona e responde imediatamente
  const handleCollect = async (request: any, reply: any) => {
    if (!verifyCronSecret(request)) {
      return reply.status(401).send({ message: 'Não autorizado - CRON_SECRET inválido' });
    }

    const method = request.method;

    // Verifica se já há uma coleta em andamento
    if (isCollecting) {
      logger.warn({ method }, `⏭️ Coleta já em andamento, ignorando nova requisição (${method})`);
      return reply.status(200).send({
        ok: true,
        message: 'Coleta já em andamento',
        alreadyRunning: true,
      });
    }

    logger.info({ method }, `🚀 Disparando coleta em segundo plano via /api/cron/collect (${method})`);

    // Dispara a coleta em background (não await - não bloqueia a resposta HTTP)
    runBackgroundCollection();

    // Responde imediatamente
    return reply.status(200).send({
      ok: true,
      message: 'Coleta iniciada em segundo plano',
      alreadyRunning: false,
    });
  };

  // GET /api/cron/collect - Disparar coleta manual assíncrona (protegido por CRON_SECRET)
  // Aceita token via ?token=... ou header Authorization: Bearer ...
  app.get('/collect', {
    schema: {
      headers: CronHeadersSchema,
      querystring: CronQuerySchema,
      response: {
        200: CronCollectAsyncResponseSchema,
        401: CronErrorResponseSchema,
      },
    },
  }, handleCollect);

  // POST /api/cron/collect - Disparar coleta manual assíncrona (protegido por CRON_SECRET)
  // Aceita token via ?token=... ou header Authorization: Bearer ...
  // Não exige body JSON (aceita body vazio)
  app.post('/collect', {
    schema: {
      headers: CronHeadersSchema,
      querystring: CronQuerySchema,
      // Não define body schema - aceita qualquer coisa ou vazio
      response: {
        200: CronCollectAsyncResponseSchema,
        401: CronErrorResponseSchema,
      },
    },
  }, handleCollect);
};