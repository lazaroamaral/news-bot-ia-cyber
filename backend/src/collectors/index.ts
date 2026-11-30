// Exportadores dos coletores
export * from './rss.js';

// Fonte padrão pré-configuradas
export const DEFAULT_SOURCES = [
  // === Fontes de IA ===
  {
    name: 'The Verge - AI',
    url: 'https://www.theverge.com/ai-artificial-intelligence/rss/index.xml',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'Ars Technica - AI',
    url: 'https://feeds.arstechnica.com/arstechnica/technology-lab',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'VentureBeat - AI',
    url: 'https://venturebeat.com/category/ai/feed/',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'MIT Technology Review - AI',
    url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed/',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'Hugging Face Blog',
    url: 'https://huggingface.co/blog/feed.xml',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'OpenAI Blog',
    url: 'https://openai.com/blog/rss/',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'Google AI Blog',
    url: 'https://ai.googleblog.com/feeds/posts/default',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'Anthropic Blog',
    url: 'https://www.anthropic.com/feed.xml',
    type: 'RSS' as const,
    category: 'IA',
  },
  {
    name: 'Towards Data Science',
    url: 'https://towardsdatascience.com/feed',
    type: 'RSS' as const,
    category: 'IA',
  },

  // === Fontes de CiberSegurança ===
  {
    name: 'Krebs on Security',
    url: 'https://krebsonsecurity.com/feed/',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },
  {
    name: 'Dark Reading',
    url: 'https://www.darkreading.com/rss.xml',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },
  {
    name: 'The Hacker News',
    url: 'https://feeds.feedburner.com/TheHackersNews',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },
  {
    name: 'SecurityWeek',
    url: 'https://www.securityweek.com/feed/',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },
  {
    name: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/feed/',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },
  {
    name: 'Schneier on Security',
    url: 'https://www.schneier.com/feed/atom/',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },
  {
    name: 'CISA Alerts',
    url: 'https://www.cisa.gov/uscert/ncas/alerts.xml',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },
  {
    name: 'NVD - Vulnerabilidades Recentes',
    url: 'https://nvd.nist.gov/feeds/xml/cve/misc/nvd-rss.xml',
    type: 'RSS' as const,
    category: 'CYBERSEC',
  },

  // === Fontes Híbridas (IA + Cyber) ===
  {
    name: 'Wired - Security',
    url: 'https://www.wired.com/feed/category/security/latest/rss',
    type: 'RSS' as const,
    category: 'BOTH',
  },
  {
    name: 'ZDNet - Security',
    url: 'https://www.zdnet.com/topic/security/rss.xml',
    type: 'RSS' as const,
    category: 'BOTH',
  },
  {
    name: 'TechCrunch - Security',
    url: 'https://techcrunch.com/tag/security/feed/',
    type: 'RSS' as const,
    category: 'BOTH',
  },
  {
    name: 'The Register - Security',
    url: 'https://www.theregister.com/headlines/security.rss',
    type: 'RSS' as const,
    category: 'BOTH',
  },
];

import { collectFromRSS, RawArticle } from './rss.js';
import { prisma } from '../database/prisma.js';
import { calculateRelevance, isRelevant } from '../filters/relevance.js';
import { logger } from '../utils/logger.js';

export interface CollectResult {
  found: number;
  new: number;
  errors: string[];
}

export async function collectFromSource(source: {
  id: string;
  name: string;
  url: string;
  type: string;
  category: string | null;
  fetchConfig: Record<string, unknown> | null;
}): Promise<CollectResult> {
  const startTime = Date.now();
  let articlesFound = 0;
  let articlesNew = 0;
  const errors: string[] = [];

  try {
    let rawArticles: RawArticle[] = [];

    if (source.type === 'RSS') {
      rawArticles = await collectFromRSS(source.url, source.fetchConfig as Record<string, unknown>);
    } else {
      throw new Error(`Tipo de fonte não suportado: ${source.type}`);
    }

    articlesFound = rawArticles.length;

    for (const raw of rawArticles) {
      try {
        // Verificar se já existe (por URL)
        const existing = await prisma.article.findUnique({ where: { url: raw.link } });
        if (existing) continue;

        // Calcular relevância
        const relevance = calculateRelevance(raw.title, raw.content || '', raw.contentSnippet);

        // Só salvar se for relevante
        if (!isRelevant(relevance)) {
          logger.debug({ title: raw.title, score: relevance.score }, 'Artigo não relevante, ignorando');
          continue;
        }

        // Gerar slug único
        const baseSlug = raw.title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 100);

        let slug = baseSlug;
        let counter = 1;
        while (await prisma.article.findUnique({ where: { slug } })) {
          slug = `${baseSlug}-${counter++}`;
        }

        // Determinar status inicial baseado na confiança
        const status = relevance.score >= 40 ? 'APPROVED' : 'PENDING';

        await prisma.article.create({
          data: {
            title: raw.title,
            slug,
            summary: raw.contentSnippet || raw.content?.slice(0, 500) || null,
            content: raw.content || null,
            url: raw.link,
            imageUrl: raw.imageUrl || null,
            author: raw.author || null,
            publishedAt: raw.pubDate ? new Date(raw.pubDate) : new Date(),
            relevanceScore: relevance.score,
            categories: JSON.stringify(relevance.categories),
            tags: JSON.stringify(relevance.tags),
            language: 'pt', // TODO: detectar idioma
            sourceId: source.id,
            status,
          },
        });

        articlesNew++;
      } catch (articleError) {
        const msg = articleError instanceof Error ? articleError.message : 'Erro desconhecido';
        errors.push(`Artigo "${raw.title}": ${msg}`);
        logger.warn({ error: msg, title: raw.title }, 'Erro ao processar artigo');
      }
    }

    const duration = Date.now() - startTime;

    // Log de coleta
    await prisma.collectionLog.create({
      data: {
        sourceId: source.id,
        status: errors.length > 0 && articlesNew === 0 ? 'ERROR' : 'SUCCESS',
        articlesFound,
        articlesNew,
        errorMessage: errors.length > 0 ? errors.join('; ') : null,
        duration,
      },
    });

    // Atualizar lastFetched da fonte
    await prisma.source.update({
      where: { id: source.id },
      data: { lastFetched: new Date() },
    });

    logger.info({ source: source.name, found: articlesFound, new: articlesNew, duration }, 'Coleta concluída');

    return { found: articlesFound, new: articlesNew, errors };
  } catch (error) {
    const duration = Date.now() - startTime;
    const msg = error instanceof Error ? error.message : 'Erro desconhecido';

    await prisma.collectionLog.create({
      data: {
        sourceId: source.id,
        status: 'ERROR',
        articlesFound: 0,
        articlesNew: 0,
        errorMessage: msg,
        duration,
      },
    });

    logger.error({ source: source.name, error: msg }, 'Erro na coleta da fonte');
    return { found: 0, new: 0, errors: [msg] };
  }
}

export async function collectFromAllSources(): Promise<CollectResult> {
  const sources = await prisma.source.findMany({
    where: { active: true },
  });

  let totalFound = 0;
  let totalNew = 0;
  const allErrors: string[] = [];

  logger.info({ count: sources.length }, 'Iniciando coleta de todas as fontes');

  // Coletar em paralelo com limite de concorrência
  const CONCURRENCY = 3;
  for (let i = 0; i < sources.length; i += CONCURRENCY) {
    const batch = sources.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(s => collectFromSource({
      ...s,
      fetchConfig: s.fetchConfig ? JSON.parse(s.fetchConfig) : null,
    })));

    for (const r of results) {
      totalFound += r.found;
      totalNew += r.new;
      allErrors.push(...r.errors);
    }
  }

  logger.info({ totalFound, totalNew, errors: allErrors.length }, 'Coleta completa finalizada');
  return { found: totalFound, new: totalNew, errors: allErrors };
}