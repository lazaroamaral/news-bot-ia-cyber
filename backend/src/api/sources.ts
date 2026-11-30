import { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { prisma } from '../database/prisma.js';
import { logger } from '../utils/logger.js';

// JSON Schemas
const SourceQuerySchema = {
  type: 'object',
  properties: {
    page: { type: 'integer', minimum: 1, default: 1 },
    limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
    active: { type: 'boolean' },
    category: { type: 'string' },
    type: { type: 'string', enum: ['RSS', 'API', 'NEWSLETTER', 'MANUAL'] },
  },
  additionalProperties: false,
};

const SourceParamsSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^c[a-z0-9]{24}$' },
  },
  required: ['id'],
  additionalProperties: false,
};

const SourceResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    url: { type: 'string' },
    type: { type: 'string' },
    category: { type: ['string', 'null'] },
    active: { type: 'boolean' },
    fetchConfig: { type: ['object', 'null'] },
    lastFetched: { type: ['string', 'null'], format: 'date-time' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    _count: {
      type: 'object',
      properties: {
        articles: { type: 'number' },
      },
      required: ['articles'],
    },
  },
  required: ['id', 'name', 'url', 'type', 'active', 'createdAt', 'updatedAt'],
};

const SourcesListResponseSchema = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: SourceResponseSchema,
    },
    meta: {
      type: 'object',
      properties: {
        page: { type: 'number' },
        limit: { type: 'number' },
        total: { type: 'number' },
        totalPages: { type: 'number' },
      },
      required: ['page', 'limit', 'total', 'totalPages'],
    },
  },
  required: ['data', 'meta'],
};

const SourceCreateSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    url: { type: 'string', format: 'uri' },
    type: { type: 'string', enum: ['RSS', 'API', 'NEWSLETTER', 'MANUAL'], default: 'RSS' },
    category: { type: 'string' },
    fetchConfig: { type: 'object' },
  },
  required: ['name', 'url'],
  additionalProperties: false,
};

const SourceUpdateSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    url: { type: 'string', format: 'uri' },
    type: { type: 'string', enum: ['RSS', 'API', 'NEWSLETTER', 'MANUAL'] },
    category: { type: 'string' },
    fetchConfig: { type: 'object' },
    active: { type: 'boolean' },
    lastFetched: { type: 'string', format: 'date-time' },
  },
  additionalProperties: false,
};

const MessageSchema = {
  type: 'object',
  properties: {
    message: { type: 'string' },
  },
  required: ['message'],
};

const SourceCreatedSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
  },
  required: ['id', 'name'],
};

const FetchResultSchema = {
  type: 'object',
  properties: {
    message: { type: 'string' },
    articlesFound: { type: 'number' },
    articlesNew: { type: 'number' },
  },
  required: ['message', 'articlesFound', 'articlesNew'],
};

export const sourceRoutes: FastifyPluginAsyncZod = async (app) => {
  // GET /api/sources - Listar fontes
  app.get('/', {
    schema: {
      querystring: SourceQuerySchema,
      response: {
        200: SourcesListResponseSchema,
      },
    },
  }, async (request) => {
    const { page, limit, active, category, type } = request.query as any;

    const where: any = {};
    if (active !== undefined) where.active = active;
    if (category) where.category = category;
    if (type) where.type = type;

    const [sources, total] = await Promise.all([
      prisma.source.findMany({
        where,
        include: { _count: { select: { articles: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.source.count({ where }),
    ]);

    return {
      data: sources.map(s => ({
        ...s,
        lastFetched: s.lastFetched?.toISOString() || null,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  });

  // GET /api/sources/:id - Obter fonte por ID
  app.get('/:id', {
    schema: {
      params: SourceParamsSchema,
      response: {
        200: SourceResponseSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as any;

    const source = await prisma.source.findUnique({ where: { id } });
    if (!source) {
      return reply.status(404).send({ message: 'Fonte não encontrada' });
    }

    return {
      ...source,
      lastFetched: source.lastFetched?.toISOString() || null,
      createdAt: source.createdAt.toISOString(),
      updatedAt: source.updatedAt.toISOString(),
    };
  });

  // POST /api/sources - Criar fonte
  app.post('/', {
    schema: {
      body: SourceCreateSchema,
      response: {
        201: SourceCreatedSchema,
        400: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const data = request.body as any;

    const source = await prisma.source.create({ data });

    logger.info({ sourceId: source.id }, 'Fonte criada');
    return reply.status(201).send({ id: source.id, name: source.name });
  });

  // PATCH /api/sources/:id - Atualizar fonte
  app.patch('/:id', {
    schema: {
      params: SourceParamsSchema,
      body: SourceUpdateSchema,
      response: {
        200: MessageSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as any;
    const data = request.body as any;

    const exists = await prisma.source.findUnique({ where: { id } });
    if (!exists) {
      return reply.status(404).send({ message: 'Fonte não encontrada' });
    }

    const updateData: any = { ...data };
    if (data.lastFetched) updateData.lastFetched = new Date(data.lastFetched);

    await prisma.source.update({ where: { id }, data: updateData });

    logger.info({ sourceId: id }, 'Fonte atualizada');
    return { message: 'Fonte atualizada com sucesso' };
  });

  // DELETE /api/sources/:id - Deletar fonte
  app.delete('/:id', {
    schema: {
      params: SourceParamsSchema,
      response: {
        200: MessageSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as any;

    const exists = await prisma.source.findUnique({ where: { id } });
    if (!exists) {
      return reply.status(404).send({ message: 'Fonte não encontrada' });
    }

    await prisma.source.delete({ where: { id } });

    logger.info({ sourceId: id }, 'Fonte deletada');
    return { message: 'Fonte deletada com sucesso' };
  });

  // POST /api/sources/:id/fetch - Forçar coleta de uma fonte
  app.post('/:id/fetch', {
    schema: {
      params: SourceParamsSchema,
      response: {
        200: FetchResultSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as any;

    const source = await prisma.source.findUnique({ where: { id } });
    if (!source) {
      return reply.status(404).send({ message: 'Fonte não encontrada' });
    }

    // Importar dinamicamente para evitar dependência circular
    const { collectFromSource } = await import('../collectors/index.js');
    const result = await collectFromSource({
      ...source,
      fetchConfig: source.fetchConfig ? JSON.parse(source.fetchConfig) : null,
    });

    return {
      message: 'Coleta concluída',
      articlesFound: result.found,
      articlesNew: result.new,
    };
  });
};