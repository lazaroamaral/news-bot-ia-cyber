import Parser from 'rss-parser';
import axios from 'axios';
import { logger } from '../utils/logger.js';

const parser = new Parser({
  customFields: {
    item: ['media:content', 'media:thumbnail', 'enclosure', 'content:encoded', 'author', 'creator', 'dc:creator'],
  },
  timeout: 30000,
});

export interface RawArticle {
  title: string;
  link: string;
  pubDate?: string;
  content?: string;
  contentSnippet?: string;
  author?: string;
  categories?: string[];
  imageUrl?: string;
  guid?: string;
}

export async function collectFromRSS(url: string, fetchConfig?: Record<string, unknown>): Promise<RawArticle[]> {
  try {
    logger.debug({ url }, 'Coletando RSS');

    const headers: Record<string, string> = {
      'User-Agent': 'NewsBot/1.0 (+https://newsbot.example.com)',
      'Accept': 'application/rss+xml, application/xml, text/xml',
    };

    // Headers customizados da config
    if (fetchConfig?.headers) {
      Object.assign(headers, fetchConfig.headers as Record<string, string>);
    }

    const response = await axios.get(url, { headers, timeout: 30000 });
    const feed = await parser.parseString(response.data);

    const articles: RawArticle[] = [];

    for (const item of feed.items) {
      // Extrair imagem
      let imageUrl: string | undefined;
      if (item['media:content']?.$?.url) imageUrl = item['media:content'].$.url;
      else if (item['media:thumbnail']?.$?.url) imageUrl = item['media:thumbnail'].$.url;
      else if (item.enclosure?.$?.url && item.enclosure.$.type?.startsWith('image/')) imageUrl = item.enclosure.$.url;
      else if (item['content:encoded']) {
        // Tentar extrair do content:encoded
        const imgMatch = item['content:encoded'].match(/<img[^>]+src=["']([^"']+)["']/i);
        if (imgMatch) imageUrl = imgMatch[1];
      }

      // Extrair conteúdo completo
      let content = item.content || item['content:encoded'] || item.contentSnippet;

      articles.push({
        title: item.title || 'Sem título',
        link: item.link || '',
        pubDate: item.pubDate || item.isoDate,
        content,
        contentSnippet: item.contentSnippet,
        author: item.author || item.creator,
        categories: item.categories || [],
        imageUrl,
        guid: item.guid || item.link,
      });
    }

    logger.info({ url, count: articles.length }, 'RSS coletado com sucesso');
    return articles;
  } catch (error) {
    logger.error({ url, error }, 'Erro ao coletar RSS');
    throw error;
  }
}

export async function collectFromAtom(url: string): Promise<RawArticle[]> {
  // Atom usa estrutura similar, o rss-parser já suporta
  return collectFromRSS(url);
}