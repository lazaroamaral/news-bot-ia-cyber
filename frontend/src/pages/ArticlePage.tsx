import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Calendar, Tag, Eye, Share2, ArrowLeft, Bot } from 'lucide-react';
import { articlesApi } from '@/services/api';
import { cn, formatDateTime, getCategoryColor, getCategoryLabel } from '@/lib/utils';

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: article, isLoading, error } = useQuery({
    queryKey: ['article', slug],
    queryFn: () => articlesApi.getBySlug(slug!),
    enabled: !!slug,
  });

  if (isLoading) {
    return <ArticleSkeleton />;
  }

  if (error || !article) {
    return (
      <div className="text-center py-12">
        <Bot className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Artigo não encontrado</h2>
        <p className="text-muted-foreground mb-4">O artigo solicitado não existe ou foi removido.</p>
        <Link to="/" className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Voltar ao início
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto animate-fade-in">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-sm text-muted-foreground" aria-label="Navegação">
        <Link to="/" className="hover:text-foreground transition-colors">Início</Link>
        <span aria-hidden="true">/</span>
        {article.categories.map((cat, i) => (
          <span key={cat} className="flex items-center gap-1">
            <Link to={`/categories/${cat}`} className="hover:text-foreground transition-colors">
              {getCategoryLabel(cat)}
            </Link>
            {i < article.categories.length - 1 && <span aria-hidden="true">/</span>}
          </span>
        ))}
      </nav>

      {/* Article Header */}
      <header className="mb-8">
        <div className="flex flex-wrap gap-2 mb-4">
          {article.categories.map((cat) => (
            <span key={cat} className={cn('px-3 py-1 rounded-full text-sm font-medium', getCategoryColor(cat))}>
              {getCategoryLabel(cat)}
            </span>
          ))}
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{article.title}</h1>
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {article.author && (
            <span className="flex items-center gap-1">
              <span>Por</span>
              <span className="font-medium text-foreground">{article.author}</span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            {formatDateTime(article.publishedAt)}
          </span>
          <span className="flex items-center gap-1">
            <Eye className="h-4 w-4" aria-hidden="true" />
            {article.relevanceScore}% relevância
          </span>
          {article.source && (
            <span className="flex items-center gap-1">
              <span>Fonte:</span>
              <span className="font-medium text-foreground">{article.source.name}</span>
            </span>
          )}
        </div>
      </header>

      {/* Featured Image */}
      {article.imageUrl && (
        <div className="relative aspect-video rounded-xl overflow-hidden mb-8">
          <img
            src={article.imageUrl}
            alt={article.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 mb-8 p-4 bg-muted/50 rounded-lg">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
        >
          <ExternalLink className="h-4 w-4" />
          Ler artigo original
        </a>
        <button
          className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
          onClick={() => navigator.share?.({ title: article.title, url: window.location.href })}
        >
          <Share2 className="h-4 w-4" />
          Compartilhar
        </button>
        {article.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <Tag className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            {article.tags.slice(0, 8).map((tag) => (
              <span key={tag} className="px-2 py-1 text-xs rounded-full bg-muted text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="prose prose-lg dark:prose-invert max-w-none">
        {article.content ? (
          <div dangerouslySetInnerHTML={{ __html: article.content }} />
        ) : article.summary ? (
          <p className="text-muted-foreground">{article.summary}</p>
        ) : (
          <p className="text-muted-foreground text-center py-8">
            Conteúdo completo não disponível. <a href={article.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Leia no site original</a>.
          </p>
        )}
      </div>

      {/* Related Articles */}
      <RelatedArticles currentArticleId={article.id} categories={article.categories} />
    </article>
  );
}

// Artigos relacionados
function RelatedArticles({ currentArticleId, categories }: { currentArticleId: string; categories: string[] }) {
  const { data } = useQuery({
    queryKey: ['articles', 'related', currentArticleId, categories],
    queryFn: () => articlesApi.list({
      status: 'APPROVED',
      category: categories[0] as any,
      limit: 4,
      sortBy: 'relevanceScore',
      sortOrder: 'desc',
    }),
    enabled: categories.length > 0,
  });

  const related = data?.data.filter(a => a.id !== currentArticleId).slice(0, 3) || [];

  if (related.length === 0) return null;

  return (
    <section className="mt-16 pt-8 border-t border-border">
      <h2 className="text-2xl font-bold mb-6">Artigos Relacionados</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {related.map((article) => (
          <Link key={article.id} to={`/article/${article.slug}`} className="group">
            {article.imageUrl && (
              <div className="relative aspect-video rounded-lg overflow-hidden mb-3">
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 mb-2">
              {article.categories.slice(0, 2).map((cat) => (
                <span key={cat} className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getCategoryColor(cat))}>
                  {getCategoryLabel(cat)}
                </span>
              ))}
            </div>
            <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {article.title}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ArticleSkeleton() {
  return (
    <article className="max-w-4xl mx-auto animate-pulse space-y-6">
      <div className="flex flex-wrap gap-2">
        <div className="h-6 w-20 bg-muted rounded-full" />
        <div className="h-6 w-24 bg-muted rounded-full" />
      </div>
      <div className="h-8 w-3/4 bg-muted rounded" />
      <div className="h-4 w-1/2 bg-muted rounded" />
      <div className="aspect-video bg-muted rounded-xl" />
      <div className="space-y-4">
        <div className="h-6 w-full bg-muted rounded" />
        <div className="h-6 w-full bg-muted rounded" />
        <div className="h-6 w-5/6 bg-muted rounded" />
        <div className="h-6 w-full bg-muted rounded" />
        <div className="h-6 w-4/5 bg-muted rounded" />
      </div>
    </article>
  );
}