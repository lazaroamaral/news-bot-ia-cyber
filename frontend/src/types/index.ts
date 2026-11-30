// Tipos compartilhados entre frontend e backend

export interface Article {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string | null;
  url: string;
  imageUrl: string | null;
  author: string | null;
  publishedAt: string;
  fetchedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';
  relevanceScore: number;
  categories: string[];
  tags: string[];
  language: string;
  source: Source;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  type: 'RSS' | 'API' | 'NEWSLETTER' | 'MANUAL';
  category: string | null;
  active: boolean;
  fetchConfig: Record<string, unknown> | null;
  lastFetched: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { articles: number };
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ArticleQueryParams {
  page?: number;
  limit?: number;
  category?: 'IA' | 'CYBERSEC' | 'BOTH';
  tag?: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';
  search?: string;
  sourceId?: string;
  sortBy?: 'publishedAt' | 'relevanceScore' | 'fetchedAt';
  sortOrder?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
}

export interface StatsOverview {
  totalArticles: number;
  approvedArticles: number;
  pendingArticles: number;
  totalSources: number;
  activeSources: number;
  articlesToday: number;
  articlesThisWeek: number;
  articlesByCategory: { category: string; count: number }[];
  articlesBySource: { source: string; count: number }[];
  topTags: { tag: string; count: number }[];
}

export interface TimelinePoint {
  date: string;
  count: number;
}

export interface SourcePerformance {
  sourceId: string;
  sourceName: string;
  totalCollections: number;
  successfulCollections: number;
  failedCollections: number;
  totalArticlesFound: number;
  totalArticlesNew: number;
  avgDuration: number;
  lastCollection: string | null;
}

export interface TagCount {
  tag: string;
  count: number;
}