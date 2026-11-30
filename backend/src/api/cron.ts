import { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { collectFromAllSources } from '../collectors/index.js';
import { prisma } from '../database/prisma.js';
import { logger } from '../utils/logger.js';

const CronAuthSchema = {
  type: 'object',
  properties: {
    authorization: { type: 'string' },
  },
  required: ['authorization'],
  additionalProperties: false,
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
  // Verificar token CRON_SECRET
  const verifyCronSecret = (request: any): boolean => {
    const authHeader = request.headers.authorization;
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      logger.warn('CRON_SECRET não configurado no ambiente');
      return false;
    }

    // Aceita tanto "Bearer <token>" quanto apenas o token
    const providedToken = authHeader?.replace('Bearer ', '') || '';
    return providedToken === cronSecret;
  };

  // GET /api/cron/collect - Disparar coleta manual (protegido por CRON_SECRET)
  app.get('/collect', {
    schema: {
      headers: CronAuthSchema,
      response: {
        200: CronCollectResponseSchema,
        401: { type: 'object', properties: { message: { type: 'string' } } },
      },
    },
  }, async (request, reply) => {
    if (!verifyCronSecret(request)) {
      return reply.status(401).send({ message: 'Não autorizado - CRON_SECRET inválido' });
    }

    logger.info('🔄 Coleta manual disparada via endpoint /api/cron/collect');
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
  });

  // POST /api/cron/collect - Disparar coleta manual (protegido por CRON_SECRET)
  app.post('/collect', {
    schema: {
      headers: CronAuthSchema,
      response: {
        200: CronCollectResponseSchema,
        401: { type: 'object', properties: { message: { type: 'string' } } },
      },
    },
  }, async (request, reply) => {
    if (!verifyCronSecret(request)) {
      return reply.status(401).send({ message: 'Não autorizado - CRON_SECRET inválido' });
    }

    logger.info('🔄 Coleta manual disparada via endpoint /api/cron/collect (POST)');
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
  });
};