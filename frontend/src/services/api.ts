import axios from 'axios';
import type {
  Article,
  Source,
  PaginatedResponse,
  ArticleQueryParams,
  StatsOverview,
  TimelinePoint,
  SourcePerformance,
  TagCount,
} from '@/types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://news-bot-ia-cyber-api.onrender.com/',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Interceptor de request para garantir domínio correto (proteção contra VITE_API_URL incorreto)
api.interceptors.request.use((config) => {
  const correctBase = 'https://news-bot-ia-cyber-api.onrender.com/';
  if (config.baseURL && config.baseURL.includes('onrender.com') && !config.baseURL.includes('news-bot-ia-cyber-api')) {
    console.warn('[API] Corrigindo baseURL incorreto:', config.baseURL, '->', correctBase);
    config.baseURL = correctBase;
  }
  return config;
});

// Interceptor para erros
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// === Articles ===
export const articlesApi = {
  list: (params: ArticleQueryParams = {}) =>
    api.get<PaginatedResponse<Article>>('/api/articles', { params }).then(r => r.data),

  get: (id: string) =>
    api.get<Article>(`/api/articles/${id}`).then(r => r.data),

  getBySlug: (slug: string) =>
    api.get<Article>(`/api/articles/slug/${slug}`).then(r => r.data),

  create: (data: Partial<Article>) =>
    api.post<{ id: string; title: string; slug: string }>('/api/articles', data).then(r => r.data),

  update: (id: string, data: Partial<Article>) =>
    api.patch(`/api/articles/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/api/articles/${id}`).then(r => r.data),

  getTags: () =>
    api.get<TagCount[]>('/api/articles/tags/list').then(r => r.data),
};

// === Sources ===
export const sourcesApi = {
  list: (params?: { page?: number; limit?: number; active?: boolean; category?: string; type?: string }) =>
    api.get<PaginatedResponse<Source>>('/api/sources', { params }).then(r => r.data),

  get: (id: string) =>
    api.get<Source>(`/api/sources/${id}`).then(r => r.data),

  create: (data: { name: string; url: string; type: string; category?: string; fetchConfig?: Record<string, unknown> }) =>
    api.post<{ id: string; name: string }>('/api/sources', data).then(r => r.data),

  update: (id: string, data: Partial<Source>) =>
    api.patch(`/api/sources/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/api/sources/${id}`).then(r => r.data),

  fetch: (id: string) =>
    api.post<{ message: string; articlesFound: number; articlesNew: number }>(`/api/sources/${id}/fetch`).then(r => r.data),
};

// === Stats ===
export const statsApi = {
  overview: () =>
    api.get<StatsOverview>('/api/stats/overview').then(r => r.data),

  timeline: (days = 30) =>
    api.get<TimelinePoint[]>('/api/stats/timeline', { params: { days } }).then(r => r.data),

  sourcesPerformance: () =>
    api.get<SourcePerformance[]>('/api/stats/sources-performance').then(r => r.data),
};

export default api;