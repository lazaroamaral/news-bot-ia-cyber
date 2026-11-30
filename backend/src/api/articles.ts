import { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { prisma } from '../database/prisma.js';
import { logger } from '../utils/logger.js';

// JSON Schemas (bypass zod-to-json-schema issues)
const ArticleQuerySchema = {
  type: 'object',
  properties: {
    page: { type: 'integer', minimum: 1, default: 1 },
    limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
    category: { type: 'string', enum: ['IA', 'CYBERSEC', 'BOTH'] },
    tag: { type: 'string' },
    status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED'], default: 'APPROVED' },
    search: { type: 'string' },
    sourceId: { type: 'string' },
    sortBy: { type: 'string', enum: ['publishedAt', 'relevanceScore', 'fetchedAt'], default: 'publishedAt' },
    sortOrder: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
    startDate: { type: 'string', format: 'date-time' },
    endDate: { type: 'string', format: 'date-time' },
  },
  additionalProperties: false,
};

const ArticleParamsSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^c[a-z0-9]{24}$' },
  },
  required: ['id'],
  additionalProperties: false,
};

const ArticleResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    slug: { type: 'string' },
    summary: { type: ['string', 'null'] },
    content: { type: ['string', 'null'] },
    url: { type: 'string' },
    imageUrl: { type: ['string', 'null'] },
    author: { type: ['string', 'null'] },
    publishedAt: { type: 'string', format: 'date-time' },
    fetchedAt: { type: 'string', format: 'date-time' },
    status: { type: 'string' },
    relevanceScore: { type: 'number' },
    categories: { type: 'array', items: { type: 'string' } },
    tags: { type: 'array', items: { type: 'string' } },
    language: { type: 'string' },
    source: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        url: { type: 'string' },
        type: { type: 'string' },
      },
      required: ['id', 'name', 'url', 'type'],
    },
  },
  required: ['id', 'title', 'slug', 'url', 'publishedAt', 'fetchedAt', 'status', 'relevanceScore', 'categories', 'tags', 'language', 'source'],
};

const ArticlesListResponseSchema = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: ArticleResponseSchema,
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

const ArticleCreateSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 500 },
    summary: { type: 'string' },
    content: { type: 'string' },
    url: { type: 'string', format: 'uri' },
    imageUrl: { type: 'string', format: 'uri' },
    author: { type: 'string' },
    publishedAt: { type: 'string', format: 'date-time' },
    sourceId: { type: 'string', pattern: '^c[a-z0-9]{24}$' },
    categories: { type: 'array', items: { type: 'string', enum: ['IA', 'CYBERSEC'] }, default: [] },
    tags: { type: 'array', items: { type: 'string' }, default: [] },
    language: { type: 'string', default: 'pt' },
  },
  required: ['title', 'url', 'publishedAt', 'sourceId'],
  additionalProperties: false,
};

const ArticleUpdateSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 500 },
    summary: { type: 'string' },
    content: { type: 'string' },
    url: { type: 'string', format: 'uri' },
    imageUrl: { type: 'string', format: 'uri' },
    author: { type: 'string' },
    publishedAt: { type: 'string', format: 'date-time' },
    sourceId: { type: 'string', pattern: '^c[a-z0-9]{24}$' },
    categories: { type: 'array', items: { type: 'string', enum: ['IA', 'CYBERSEC'] } },
    tags: { type: 'array', items: { type: 'string' } },
    language: { type: 'string' },
    status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED'] },
    relevanceScore: { type: 'number', minimum: 0, maximum: 100 },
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

const ArticleCreatedSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    slug: { type: 'string' },
  },
  required: ['id', 'title', 'slug'],
};

const TagCountSchema = {
  type: 'object',
  properties: {
    tag: { type: 'string' },
    count: { type: 'number' },
  },
  required: ['tag', 'count'],
};

export const articleRoutes: FastifyPluginAsyncZod = async (app) => {
  // GET /api/articles - Listar artigos com paginação e filtros
  app.get('/', {
    schema: {
      querystring: ArticleQuerySchema,
      response: {
        200: ArticlesListResponseSchema,
      },
    },
  }, async (request) => {
    const {
      page, limit, category, tag, status, search, sourceId,
      sortBy, sortOrder, startDate, endDate,
    } = request.query as any;

    const where: any = { status };

    if (category) {
      // SQLite stores categories as JSON string, so we need to search within the string
      // Format is '["IA", "CYBERSEC"]', so we search for '"IA"' (with quotes)
      where.categories = { contains: `"${category}"` };
    }
    if (tag) {
      where.tags = { has: tag };
    }
    if (sourceId) {
      where.sourceId = sourceId;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (startDate || endDate) {
      where.publishedAt = {};
      if (startDate) where.publishedAt.gte = new Date(startDate);
      if (endDate) where.publishedAt.lte = new Date(endDate);
    }

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        include: {
          source: {
            select: { id: true, name: true, url: true, type: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.article.count({ where }),
    ]);

    return {
      data: articles.map(a => ({
        ...a,
        publishedAt: a.publishedAt.toISOString(),
        fetchedAt: a.fetchedAt.toISOString(),
        categories: JSON.parse(a.categories || '[]'),
        tags: JSON.parse(a.tags || '[]'),
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

  // GET /api/articles/slug/:slug - Obter artigo por slug
  app.get('/slug/:slug', {
    schema: {
      params: {
        type: 'object',
        properties: {
          slug: { type: 'string', minLength: 1 },
        },
        required: ['slug'],
        additionalProperties: false,
      },
      response: {
        200: ArticleResponseSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { slug } = request.params as any;

    const article = await prisma.article.findUnique({
      where: { slug },
      include: {
        source: {
          select: { id: true, name: true, url: true, type: true },
        },
      },
    });

    if (!article) {
      return reply.status(404).send({ message: 'Artigo não encontrado' });
    }

    return {
      ...article,
      publishedAt: article.publishedAt.toISOString(),
      fetchedAt: article.fetchedAt.toISOString(),
      categories: JSON.parse(article.categories || '[]'),
      tags: JSON.parse(article.tags || '[]'),
    };
  });

  // GET /api/articles/:id - Obter artigo por ID
  app.get('/:id', {
    schema: {
      params: ArticleParamsSchema,
      response: {
        200: ArticleResponseSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as any;

    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        source: {
          select: { id: true, name: true, url: true, type: true },
        },
      },
    });

    if (!article) {
      return reply.status(404).send({ message: 'Artigo não encontrado' });
    }

    return {
      ...article,
      publishedAt: article.publishedAt.toISOString(),
      fetchedAt: article.fetchedAt.toISOString(),
      categories: JSON.parse(article.categories || '[]'),
      tags: JSON.parse(article.tags || '[]'),
    };
  });

  // POST /api/articles - Criar artigo (manual)
  app.post('/', {
    schema: {
      body: ArticleCreateSchema,
      response: {
        201: ArticleCreatedSchema,
        400: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const data = request.body as any;

    // Gerar slug único
    const baseSlug = data.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    let slug = baseSlug;
    let counter = 1;
    while (await prisma.article.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const article = await prisma.article.create({
      data: {
        ...data,
        slug,
        publishedAt: new Date(data.publishedAt),
      },
    });

    logger.info({ articleId: article.id }, 'Artigo criado manualmente');
    return reply.status(201).send({ id: article.id, title: article.title, slug: article.slug });
  });

  // PATCH /api/articles/:id - Atualizar artigo
  app.patch('/:id', {
    schema: {
      params: ArticleParamsSchema,
      body: ArticleUpdateSchema,
      response: {
        200: MessageSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as any;
    const data = request.body as any;

    const exists = await prisma.article.findUnique({ where: { id } });
    if (!exists) {
      return reply.status(404).send({ message: 'Artigo não encontrado' });
    }

    const updateData: any = { ...data };
    if (data.publishedAt) updateData.publishedAt = new Date(data.publishedAt);

    await prisma.article.update({
      where: { id },
      data: updateData,
    });

    logger.info({ articleId: id }, 'Artigo atualizado');
    return { message: 'Artigo atualizado com sucesso' };
  });

  // DELETE /api/articles/:id - Deletar artigo (soft delete = ARCHIVED)
  app.delete('/:id', {
    schema: {
      params: ArticleParamsSchema,
      response: {
        200: MessageSchema,
        404: MessageSchema,
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as any;

    const exists = await prisma.article.findUnique({ where: { id } });
    if (!exists) {
      return reply.status(404).send({ message: 'Artigo não encontrado' });
    }

    await prisma.article.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });

    logger.info({ articleId: id }, 'Artigo arquivado');
    return { message: 'Artigo arquivado com sucesso' };
  });

  // GET /api/articles/tags/list - Listar todas as tags usadas
  app.get('/tags/list', {
    schema: {
      response: {
        200: {
          type: 'array',
          items: TagCountSchema,
        },
      },
    },
  }, async () => {
    const articles = await prisma.article.findMany({
      where: { status: 'APPROVED' },
      select: { tags: true },
    });

    const tagCounts: Record<string, number> = {};
    for (const article of articles) {
      for (const tag of article.tags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    }

    return Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  });
};