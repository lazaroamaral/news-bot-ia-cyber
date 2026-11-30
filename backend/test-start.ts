import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { articleRoutes } from './src/api/articles.js';
import { sourceRoutes } from './src/api/sources.js';
import { statsRoutes } from './src/api/stats.js';
import { swaggerPlugin } from './src/api/swagger.js';
import { logger } from './src/utils/logger.js';

async function start() {
  try {
    const app = Fastify({
      logger: false,
    });

    await app.register(cors, {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    });

    await app.register(swaggerPlugin);

    await app.register(articleRoutes, { prefix: '/api/articles' });
    await app.register(sourceRoutes, { prefix: '/api/sources' });
    await app.register(statsRoutes, { prefix: '/api/stats' });

    app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

    const port = parseInt(process.env.PORT || '3002', 10);
    await app.listen({ port, host: '0.0.0.0' });

    logger.info(`🚀 Servidor rodando em http://localhost:${port}`);
    logger.info(`📚 Documentação Swagger em http://localhost:${port}/docs`);
  } catch (err) {
    logger.error(err, 'Erro ao iniciar servidor');
    console.error('FULL ERROR:', err);
    process.exit(1);
  }
}

start();