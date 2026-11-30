import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { articleRoutes } from './api/articles.js';
import { sourceRoutes } from './api/sources.js';
import { statsRoutes } from './api/stats.js';
import { cronRoutes } from './api/cron.js';
import { swaggerPlugin } from './api/swagger.js';
import { startScheduler } from './scheduler/index.js';
import { logger } from './utils/logger.js';

const app = Fastify({
  logger: false, // Usamos nosso próprio logger
});

async function start() {
  try {
    // Registrar plugins
    await app.register(cors, {
      origin: (origin, cb) => {
        // Permitir qualquer origem localhost em desenvolvimento
        if (!origin || origin.includes('localhost') || origin.includes('127.0.0.1')) {
          cb(null, true);
          return;
        }
        // Em produção, verificar FRONTEND_URL
        const allowed = process.env.FRONTEND_URL || 'http://localhost:5173';
        cb(null, origin === allowed);
      },
      credentials: true,
    });

    await app.register(swaggerPlugin);

    // Rotas
    await app.register(articleRoutes, { prefix: '/api/articles' });
    await app.register(sourceRoutes, { prefix: '/api/sources' });
    await app.register(statsRoutes, { prefix: '/api/stats' });
    await app.register(cronRoutes, { prefix: '/api/cron' });

    // Health check
    app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

    // Iniciar servidor
    const port = parseInt(process.env.PORT || '3001', 10);
    await app.listen({ port, host: '0.0.0.0' });

    logger.info(`🚀 Servidor rodando em http://localhost:${port}`);
    logger.info(`📚 Documentação Swagger em http://localhost:${port}/docs`);

    // Iniciar scheduler de coleta automática
    startScheduler();

  } catch (err) {
    logger.error(err, 'Erro ao iniciar servidor');
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Encerrando servidor...');
  await app.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Encerrando servidor...');
  await app.close();
  process.exit(0);
});

start();