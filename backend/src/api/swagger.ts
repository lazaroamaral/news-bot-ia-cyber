import fp from 'fastify-plugin';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

export const swaggerPlugin = fp(async (app) => {
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'News Bot API - IA & CiberSegurança',
        description: 'API para agregador de notícias sobre Inteligência Artificial e CiberSegurança',
        version: '1.0.0',
        contact: {
          name: 'News Bot Team',
        },
      },
      servers: [
        {
          url: `http://localhost:${process.env.PORT || 3001}`,
          description: 'Development server',
        },
      ],
      tags: [
        { name: 'Articles', description: 'Operações com artigos/notícias' },
        { name: 'Sources', description: 'Gerenciamento de fontes de notícias' },
        { name: 'Stats', description: 'Estatísticas e métricas' },
      ],
      components: {
        securitySchemes: {
          // Para futuro uso se precisar de auth
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
    staticCSP: true,
  });
});