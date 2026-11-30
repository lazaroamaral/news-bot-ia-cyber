import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bot, Shield, Zap } from 'lucide-react';
import { articlesApi } from '@/services/api';
import { ArticleCard } from '@/components/ArticleCard';
import { cn } from '@/lib/utils';

export function CategoriesPage() {
  const { category } = useParams<{ category: string }>();
  const validCategories = ['IA', 'CYBERSEC', 'BOTH'];
  const currentCategory = validCategories.includes(category || '') ? category : 'IA';

  const categoryInfo = {
    IA: { icon: Bot, label: 'Inteligência Artificial', desc: 'Notícias sobre LLMs, Machine Learning, Deep Learning, IA Generativa e mais.', color: 'primary' },
    CYBERSEC: { icon: Shield, label: 'CiberSegurança', desc: 'Vulnerabilidades, ameaças, ransomware, segurança da informação e privacidade.', color: 'cyber' },
    BOTH: { icon: Zap, label: 'IA + CiberSegurança', desc: 'Interseção entre IA e Segurança: IA adversarial, detecção de ameaças com ML, segurança de LLMs.', color: 'purple' },
  };

  const info = categoryInfo[currentCategory as keyof typeof categoryInfo] || categoryInfo.IA;

  const { data, isLoading } = useQuery({
    queryKey: ['articles', 'category', currentCategory],
    queryFn: () => articlesApi.list({
      category: currentCategory as any,
      status: 'APPROVED',
      sortBy: 'publishedAt',
      sortOrder: 'desc',
      limit: 20,
    }),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Category Header */}
      <header>
        <div className="flex items-center gap-3 mb-4">
          <div className={cn('p-3 rounded-xl', `bg-${info.color}/10 text-${info.color} border border-${info.color}/20`)}>
            <info.icon className="h-8 w-8" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">{info.label}</h1>
            <p className="text-muted-foreground mt-1">{info.desc}</p>
          </div>
        </div>

        {/* Quick switch categories */}
        <div className="flex flex-wrap gap-2">
          {validCategories.map((cat) => {
            const catInfo = categoryInfo[cat as keyof typeof categoryInfo];
            return (
              <button
                key={cat}
                onClick={() => window.location.href = `/categories/${cat}`}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  currentCategory === cat
                    ? `bg-${catInfo.color}/10 text-${catInfo.color} border border-${catInfo.color}/20`
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted border border-border'
                )}
              >
                {catInfo.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Articles Grid */}
      <div>
        {isLoading ? (
          <ArticlesSkeleton count={6} />
        ) : !data || data.data.length === 0 ? (
          <div className="text-center py-12">
            <info.icon className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-1">Nenhum artigo nesta categoria</h3>
            <p className="text-muted-foreground">A coleta automática pode estar em andamento. Tente novamente em alguns minutos.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.data.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>

            {data.meta.totalPages > 1 && (
              <Pagination
                currentPage={data.meta.page}
                totalPages={data.meta.totalPages}
                baseUrl={`/categories/${currentCategory}`}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Pagination({ currentPage, totalPages, baseUrl }: { currentPage: number; totalPages: number; baseUrl: string }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const visiblePages = pages.filter(p =>
    p === 1 || p === totalPages || (p >= currentPage - 1 && p <= currentPage + 1)
  );

  return (
    <nav className="mt-8 flex items-center justify-center gap-1" aria-label="Paginação">
      <a
        href={`${baseUrl}?page=${currentPage - 1}`}
        className="px-3 py-2 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:pointer-events"
        aria-label="Página anterior"
        aria-disabled={currentPage === 1}
      >
        ← Anterior
      </a>
      {visiblePages.map((page, i) => {
        const prevPage = visiblePages[i - 1];
        if (prevPage && page - prevPage > 1) {
          return <span key={`ellipsis-${page}`} className="px-2 text-muted-foreground">...</span>;
        }
        return (
          <a
            key={page}
            href={`${baseUrl}?page=${page}`}
            className={`px-4 py-2 rounded-lg transition-colors ${
              page === currentPage
                ? 'bg-primary text-primary-foreground'
                : 'border border-border hover:bg-muted'
            }`}
            aria-label={`Página ${page}`}
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </a>
        );
      })}
      <a
        href={`${baseUrl}?page=${currentPage + 1}`}
        className="px-3 py-2 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:pointer-events"
        aria-label="Próxima página"
        aria-disabled={currentPage === totalPages}
      >
        Próxima →
      </a>
    </nav>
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