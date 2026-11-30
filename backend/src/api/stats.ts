import { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { prisma } from '../database/prisma.js';

// JSON Schemas
const CategoryCountSchema = {
  type: 'object',
  properties: {
    category: { type: 'string' },
    count: { type: 'number' },
  },
  required: ['category', 'count'],
};

const SourceCountSchema = {
  type: 'object',
  properties: {
    source: { type: 'string' },
    count: { type: 'number' },
  },
  required: ['source', 'count'],
};

const TagCountSchema = {
  type: 'object',
  properties: {
    tag: { type: 'string' },
    count: { type: 'number' },
  },
  required: ['tag', 'count'],
};

const OverviewResponseSchema = {
  type: 'object',
  properties: {
    totalArticles: { type: 'number' },
    approvedArticles: { type: 'number' },
    pendingArticles: { type: 'number' },
    totalSources: { type: 'number' },
    activeSources: { type: 'number' },
    articlesToday: { type: 'number' },
    articlesThisWeek: { type: 'number' },
    articlesByCategory: {
      type: 'array',
      items: CategoryCountSchema,
    },
    articlesBySource: {
      type: 'array',
      items: SourceCountSchema,
    },
    topTags: {
      type: 'array',
      items: TagCountSchema,
    },
  },
  required: ['totalArticles', 'approvedArticles', 'pendingArticles', 'totalSources', 'activeSources', 'articlesToday', 'articlesThisWeek', 'articlesByCategory', 'articlesBySource', 'topTags'],
};

const TimelineQuerySchema = {
  type: 'object',
  properties: {
    days: { type: 'integer', minimum: 1, maximum: 90, default: 30 },
  },
  additionalProperties: false,
};

const TimelineResponseSchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      date: { type: 'string' },
      count: { type: 'number' },
    },
    required: ['date', 'count'],
  },
};

const SourcePerformanceSchema = {
  type: 'object',
  properties: {
    sourceId: { type: 'string' },
    sourceName: { type: 'string' },
    totalCollections: { type: 'number' },
    successfulCollections: { type: 'number' },
    failedCollections: { type: 'number' },
    totalArticlesFound: { type: 'number' },
    totalArticlesNew: { type: 'number' },
    avgDuration: { type: 'number' },
    lastCollection: { type: ['string', 'null'], format: 'date-time' },
  },
  required: ['sourceId', 'sourceName', 'totalCollections', 'successfulCollections', 'failedCollections', 'totalArticlesFound', 'totalArticlesNew', 'avgDuration', 'lastCollection'],
};

const SourcePerformanceResponseSchema = {
  type: 'array',
  items: SourcePerformanceSchema,
};

export const statsRoutes: FastifyPluginAsyncZod = async (app) => {
  // GET /api/stats/overview - Visão geral
  app.get('/overview', {
    schema: {
      response: {
        200: OverviewResponseSchema,
      },
    },
  }, async () => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalArticles,
      approvedArticles,
      pendingArticles,
      totalSources,
      activeSources,
      articlesToday,
      articlesThisWeek,
      categoryStats,
      sourceStats,
      tagStats,
    ] = await Promise.all([
      prisma.article.count(),
      prisma.article.count({ where: { status: 'APPROVED' } }),
      prisma.article.count({ where: { status: 'PENDING' } }),
      prisma.source.count(),
      prisma.source.count({ where: { active: true } }),
      prisma.article.count({ where: { fetchedAt: { gte: todayStart } } }),
      prisma.article.count({ where: { fetchedAt: { gte: weekStart } } }),
      prisma.article.groupBy({
        by: ['categories'],
        where: { status: 'APPROVED' },
        _count: true,
      }),
      prisma.article.groupBy({
        by: ['sourceId'],
        where: { status: 'APPROVED' },
        _count: true,
        take: 10,
        orderBy: { _count: { sourceId: 'desc' } },
      }),
      prisma.article.findMany({
        where: { status: 'APPROVED' },
        select: { tags: true },
      }),
    ]);

    // Processar categorias (array -> flatten)
    const categoryMap: Record<string, number> = {};
    for (const stat of categoryStats) {
      for (const cat of stat.categories) {
        categoryMap[cat] = (categoryMap[cat] || 0) + stat._count;
      }
    }

    // Buscar nomes das fontes
    const sourceIds = sourceStats.map(s => s.sourceId);
    const sources = await prisma.source.findMany({
      where: { id: { in: sourceIds } },
      select: { id: true, name: true },
    });
    const sourceMap = Object.fromEntries(sources.map(s => [s.id, s.name]));

    // Processar tags
    const tagMap: Record<string, number> = {};
    for (const article of tagStats) {
      for (const tag of article.tags) {
        tagMap[tag] = (tagMap[tag] || 0) + 1;
      }
    }

    return {
      totalArticles,
      approvedArticles,
      pendingArticles,
      totalSources,
      activeSources,
      articlesToday,
      articlesThisWeek,
      articlesByCategory: Object.entries(categoryMap).map(([category, count]) => ({ category, count })),
      articlesBySource: sourceStats.map(s => ({ source: sourceMap[s.sourceId] || s.sourceId, count: s._count })),
      topTags: Object.entries(tagMap)
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 20),
    };
  });

  // GET /api/stats/timeline - Artigos por dia (últimos 30 dias)
  app.get('/timeline', {
    schema: {
      querystring: TimelineQuerySchema,
      response: {
        200: TimelineResponseSchema,
      },
    },
  }, async (request) => {
    const { days } = request.query as any;
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - (days || 30) * 24 * 60 * 60 * 1000);

    const articles = await prisma.article.findMany({
      where: {
        status: 'APPROVED',
        fetchedAt: { gte: startDate, lte: endDate },
      },
      select: { fetchedAt: true },
    });

    const dayMap: Record<string, number> = {};
    for (const article of articles) {
      const date = article.fetchedAt.toISOString().split('T')[0];
      dayMap[date] = (dayMap[date] || 0) + 1;
    }

    // Preencher dias sem artigos
    const result = [];
    for (let i = 0; i < (days || 30); i++) {
      const date = new Date(endDate.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      result.push({ date: dateStr, count: dayMap[dateStr] || 0 });
    }

    return result.reverse();
  });

  // GET /api/stats/sources-performance - Performance das fontes
  app.get('/sources-performance', {
    schema: {
      response: {
        200: SourcePerformanceResponseSchema,
      },
    },
  }, async () => {
    const logs = await prisma.collectionLog.groupBy({
      by: ['sourceId'],
      _count: true,
      _sum: { articlesFound: true, articlesNew: true, duration: true },
      _max: { createdAt: true },
      where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
    });

    const sourceIds = logs.map(l => l.sourceId);
    const sources = await prisma.source.findMany({
      where: { id: { in: sourceIds } },
      select: { id: true, name: true },
    });
    const sourceMap = Object.fromEntries(sources.map(s => [s.id, s.name]));

    const successLogs = await prisma.collectionLog.groupBy({
      by: ['sourceId'],
      _count: true,
      where: {
        status: 'SUCCESS',
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    });
    const successMap = Object.fromEntries(successLogs.map(l => [l.sourceId, l._count]));

    const failedLogs = await prisma.collectionLog.groupBy({
      by: ['sourceId'],
      _count: true,
      where: {
        status: 'ERROR',
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    });
    const failedMap = Object.fromEntries(failedLogs.map(l => [l.sourceId, l._count]));

    return logs.map(log => ({
      sourceId: log.sourceId,
      sourceName: sourceMap[log.sourceId] || log.sourceId,
      totalCollections: log._count,
      successfulCollections: successMap[log.sourceId] || 0,
      failedCollections: failedMap[log.sourceId] || 0,
      totalArticlesFound: log._sum.articlesFound || 0,
      totalArticlesNew: log._sum.articlesNew || 0,
      avgDuration: Math.round((log._sum.duration || 0) / log._count),
      lastCollection: log._max.createdAt?.toISOString() || null,
    }));
  });
};