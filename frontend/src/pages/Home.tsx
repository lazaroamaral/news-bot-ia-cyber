import { useQuery } from '@tanstack/react-query';
import { Bot, Shield, Zap, TrendingUp, AlertCircle, RefreshCw } from 'lucide-react';
import { articlesApi, statsApi } from '@/services/api';
import { ArticleCard } from '@/components/ArticleCard';
import { getCategoryLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function Home() {
  // Buscar artigos recentes
  const { data: articlesData, isLoading: articlesLoading, error: articlesError, refetch: refetchArticles } =
    useQuery({
      queryKey: ['articles', { status: 'APPROVED', limit: 12, sortBy: 'publishedAt', sortOrder: 'desc' }],
      queryFn: () => articlesApi.list({ status: 'APPROVED', limit: 12, sortBy: 'publishedAt', sortOrder: 'desc' }),
    });

  // Buscar artigo em destaque (maior relevanceScore)
  const { data: featuredData, isLoading: featuredLoading } = useQuery({
    queryKey: ['articles', { status: 'APPROVED', limit: 1, sortBy: 'relevanceScore', sortOrder: 'desc' }],
    queryFn: () => articlesApi.list({ status: 'APPROVED', limit: 1, sortBy: 'relevanceScore', sortOrder: 'desc' }),
  });

  // Buscar estatísticas
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['stats', 'overview'],
    queryFn: () => statsApi.overview(),
  });

  const featuredArticle = featuredData?.data[0];
  const recentArticles = articlesData?.data.slice(featuredArticle ? 1 : 0, 9) || [];
  const totalPages = articlesData?.meta.totalPages || 1;

  if (articlesError) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Erro ao carregar artigos</h2>
        <p className="text-muted-foreground mb-4">Não foi possível buscar as notícias mais recentes.</p>
        <button
          onClick={() => refetchArticles()}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero / Featured Article */}
      {featuredArticle && !featuredLoading && (
        <section aria-labelledby="featured-heading">
          <ArticleCard article={featuredArticle} variant="featured" />
        </section>
      )}

      {/* Stats Bar */}
      {stats && !statsLoading && (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4" aria-label="Estatísticas">
          <StatCard
            icon={Bot}
            label="Total de Artigos"
            value={stats.approvedArticles.toLocaleString('pt-BR')}
            color="primary"
          />
          <StatCard
            icon={Shield}
            label="Fontes Ativas"
            value={stats.activeSources}
            color="cyber"
          />
          <StatCard
            icon={Zap}
            label="Artigos Hoje"
            value={stats.articlesToday}
            color="amber"
          />
          <StatCard
            icon={TrendingUp}
            label="Esta Semana"
            value={stats.articlesThisWeek}
            color="purple"
          />
        </section>
      )}

      {/* Categories Quick Access */}
      <section className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <CategoryLink category="IA" icon={Bot} count={stats?.articlesByCategory.find(c => c.category === 'IA')?.count || 0} />
        <CategoryLink category="CYBERSEC" icon={Shield} count={stats?.articlesByCategory.find(c => c.category === 'CYBERSEC')?.count || 0} />
        <CategoryLink category="BOTH" icon={Zap} count={stats?.articlesByCategory.find(c => c.category === 'BOTH')?.count || 0} />
      </section>

      {/* Recent Articles */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Artigos Recentes</h2>
          <button
            onClick={() => refetchArticles()}
            disabled={articlesLoading}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn('h-4 w-4', articlesLoading && 'animate-spin')} />
            Atualizar
          </button>
        </div>

        {articlesLoading ? (
          <ArticlesSkeleton count={6} />
        ) : recentArticles.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-8 text-center">
                <a
                  href="/search"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                >
                  Ver todos os artigos
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <Bot className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-1">Nenhum artigo encontrado</h3>
            <p className="text-muted-foreground">A coleta automática pode estar em andamento. Tente novamente em alguns minutos.</p>
          </div>
        )}
      </section>

      {/* Top Tags */}
      {stats?.topTags.length && (
        <section>
          <h2 className="text-2xl font-bold mb-4">Tags em Alta</h2>
          <div className="flex flex-wrap gap-2">
            {stats.topTags.slice(0, 15).map(({ tag, count }) => (
              <span
                key={tag}
                className="px-3 py-1.5 bg-muted rounded-full text-sm text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-default"
              >
                {tag} <span className="text-xs font-medium text-muted-foreground/70">({count})</span>
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// Componentes auxiliares
function StatCard({ icon: Icon, label, value, color }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string | number; color: string }) {
  const colors = {
    primary: 'bg-primary/10 text-primary border-primary/20',
    cyber: 'bg-cyber/10 text-cyber border-cyber/20',
    amber: 'bg-amber/10 text-amber border-amber/20',
    purple: 'bg-purple/10 text-purple border-purple/20',
  };

  return (
    <div className={cn('p-4 rounded-xl border', colors[color as keyof typeof colors] || colors.primary)}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <Icon className="h-8 w-8 opacity-50" aria-hidden="true" />
      </div>
    </div>
  );
}

function CategoryLink({ category, icon: Icon, count }: { category: string; icon: React.ComponentType<{ className?: string }>; count: number }) {
  const colors = {
    IA: 'bg-primary/10 text-primary border-primary/20',
    CYBERSEC: 'bg-cyber/10 text-cyber border-cyber/20',
    BOTH: 'bg-purple/10 text-purple border-purple/20',
  };

  return (
    <a
      href={`/categories/${category}`}
      className={cn('p-5 rounded-xl border transition-all hover:shadow-lg', colors[category as keyof typeof colors] || colors.IA)}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{getCategoryLabel(category)}</p>
          <p className="text-2xl font-bold mt-1">{count.toLocaleString('pt-BR')}</p>
          <p className="text-xs text-muted-foreground mt-1">artigos</p>
        </div>
        <Icon className="h-10 w-10 opacity-30" aria-hidden="true" />
      </div>
    </a>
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