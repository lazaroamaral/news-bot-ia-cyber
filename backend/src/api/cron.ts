import { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { collectFromAllSources } from '../collectors/index.js';
import { prisma } from '../database/prisma.js';
import { logger } from '../utils/logger.js';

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

const CronCollectResponseSchema = {
  type: 'object',
  properties: {
    ok: { type: 'boolean' },
    fontesProcessadas: { type: 'number' },
    novosArtigos: { type: 'number' },
    totalNoBanco: { type: 'number' },
    duracaoMs: { type: 'number' },
  },
  required: ['ok', 'fontesProcessadas', 'novosArtigos', 'totalNoBanco', 'duracaoMs'],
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

  // Handler comum para GET e POST
  const handleCollect = async (request: any, reply: any) => {
    if (!verifyCronSecret(request)) {
      return reply.status(401).send({ message: 'Não autorizado - CRON_SECRET inválido' });
    }

    const method = request.method;
    logger.info({ method }, `🔄 Coleta manual disparada via endpoint /api/cron/collect (${method})`);
    const startTime = Date.now();
    const sources = await prisma.source.findMany({ where: { active: true } });
    const result = await collectFromAllSources();
    const duracaoMs = Date.now() - startTime;
    const totalNoBanco = await prisma.article.count({ where: { status: 'APPROVED' } });

    return {
      ok: true,
      fontesProcessadas: sources.length,
      novosArtigos: result.new,
      totalNoBanco,
      duracaoMs,
    };
  };

  // GET /api/cron/collect - Disparar coleta manual (protegido por CRON_SECRET)
  // Aceita token via ?token=... ou header Authorization: Bearer ...
  app.get('/collect', {
    schema: {
      headers: CronHeadersSchema,
      querystring: CronQuerySchema,
      response: {
        200: CronCollectResponseSchema,
        401: { type: 'object', properties: { message: { type: 'string' } } },
      },
    },
  }, handleCollect);

  // POST /api/cron/collect - Disparar coleta manual (protegido por CRON_SECRET)
  // Aceita token via ?token=... ou header Authorization: Bearer ...
  // Não exige body JSON (aceita body vazio)
  app.post('/collect', {
    schema: {
      headers: CronHeadersSchema,
      querystring: CronQuerySchema,
      // Não define body schema - aceita qualquer coisa ou vazio
      response: {
        200: CronCollectResponseSchema,
        401: { type: 'object', properties: { message: { type: 'string' } } },
      },
    },
  }, handleCollect);
};