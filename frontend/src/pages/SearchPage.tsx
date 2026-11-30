import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, X, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { articlesApi } from '@/services/api';
import { ArticleCard } from '@/components/ArticleCard';
import { cn } from '@/lib/utils';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedTag, setSelectedTag] = useState(searchParams.get('tag') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'publishedAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));

  // Atualizar URL quando filtros mudam
  const updateParams = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (selectedCategory) params.set('category', selectedCategory);
    if (selectedTag) params.set('tag', selectedTag);
    if (sortBy !== 'publishedAt') params.set('sortBy', sortBy);
    if (sortOrder !== 'desc') params.set('sortOrder', sortOrder);
    if (page > 1) params.set('page', page.toString());
    setSearchParams(params, { replace: true });
    setPage(1); // Reset page on filter change
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ['articles', 'search', { search: searchQuery, category: selectedCategory, tag: selectedTag, sortBy, sortOrder, page }],
    queryFn: () => articlesApi.list({
      search: searchQuery || undefined,
      category: selectedCategory as any || undefined,
      tag: selectedTag || undefined,
      sortBy: sortBy as any,
      sortOrder: sortOrder as any,
      page,
      limit: 20,
      status: 'APPROVED',
    }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams();
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedTag('');
    setSortBy('publishedAt');
    setSortOrder('desc');
    setPage(1);
  };

  const hasActiveFilters = searchQuery || selectedCategory || selectedTag;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Search Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Busca</h1>
          <p className="text-muted-foreground mt-1">
            Encontre notícias sobre IA e CiberSegurança
          </p>
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            <X className="h-4 w-4" />
            Limpar filtros
          </button>
        )}
      </header>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, resumo ou conteúdo..."
            className="w-full pl-10 pr-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <button type="submit" disabled={isLoading} className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium disabled:opacity-50">
          {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Buscar'}
        </button>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 p-4 bg-muted/50 rounded-lg">
        <Filter className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span className="text-sm font-medium text-muted-foreground">Filtros:</span>

        <div className="flex items-center gap-2">
          <label htmlFor="category" className="sr-only">Categoria</label>
          <select
            id="category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Todas as categorias</option>
            <option value="IA">🤖 IA</option>
            <option value="CYBERSEC">🔒 CiberSegurança</option>
            <option value="BOTH">🤖🔒 IA + Cyber</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="sr-only">Ordenar</label>
          <select
            id="sort"
            value={`${sortBy},${sortOrder}`}
            onChange={(e) => {
              const [s, o] = e.target.value.split(',');
              setSortBy(s);
              setSortOrder(o);
            }}
            className="px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="publishedAt,desc">Mais recentes</option>
            <option value="publishedAt,asc">Mais antigos</option>
            <option value="relevanceScore,desc">Maior relevância</option>
            <option value="relevanceScore,asc">Menor relevância</option>
            <option value="fetchedAt,desc">Coletados recentemente</option>
          </select>
        </div>
      </div>

      {/* Results */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {data ? `${data.meta.total} artigo(s) encontrado(s)` : 'Carregando...'}
        </p>
        {data && data.meta.totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || isLoading}
              className="p-2 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-sm">Página {page} de {data.meta.totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(data.meta.totalPages, p + 1))}
              disabled={page === data.meta.totalPages || isLoading}
              className="p-2 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Próxima página"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <ArticlesSkeleton count={6} />
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-destructive">Erro ao buscar artigos. Tente novamente.</p>
        </div>
      ) : !data || data.data.length === 0 ? (
        <div className="text-center py-12">
          <Search className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-1">Nenhum resultado encontrado</h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery ? `Nenhum artigo encontrado para "${searchQuery}"` : 'Nenhum artigo corresponde aos filtros selecionados'}
          </p>
          <button onClick={clearFilters} className="text-primary hover:underline">Limpar filtros</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.data.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

          {/* Tags sugeridas baseadas nos resultados */}
          {data.data.length > 0 && (
            <SuggestedTags articles={data.data} currentTag={selectedTag} onSelectTag={setSelectedTag} />
          )}
        </>
      )}
    </div>
  );
}

function SuggestedTags({ articles, currentTag, onSelectTag }: { articles: any[]; currentTag: string; onSelectTag: (tag: string) => void }) {
  const tagCounts: Record<string, number> = {};
  for (const article of articles) {
    for (const tag of article.tags) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }

  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  if (topTags.length === 0) return null;

  return (
    <div className="mt-8">
      <h3 className="text-sm font-medium text-muted-foreground mb-3">Refinar por tag:</h3>
      <div className="flex flex-wrap gap-2">
        {topTags.map(([tag, count]) => (
          <button
            key={tag}
            onClick={() => onSelectTag(tag === currentTag ? '' : tag)}
            className={cn(
              'px-3 py-1.5 rounded-full text-sm transition-colors',
              currentTag === tag
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary'
            )}
          >
            {tag} <span className="ml-1 opacity-70">({count})</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ArticlesSkeleton({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="border border-border bg-card rounded-xl overflow-hidden animate-pulse">
          <div className="aspect-video bg-muted" />
          <div className="p-4 space-y-3">
            <div className="h-4 w-1/4 bg-muted rounded" />
            <div className="h-6 w-3/4 bg-muted rounded" />
            <div className="h-4 w-full bg-muted rounded" />
            <div className="h-4 w-5/6 bg-muted rounded" />
            <div className="flex gap-4 pt-2 border-t border-border">
              <div className="h-3 w-20 bg-muted rounded" />
              <div className="h-3 w-24 bg-muted rounded" />
              <div className="h-3 w-28 bg-muted rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}