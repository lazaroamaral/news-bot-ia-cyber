import { Link } from 'react-router-dom';
import { Clock, Eye } from 'lucide-react';
import { Article } from '@/types';
import { cn, formatRelativeTime, getCategoryColor, getCategoryLabel, truncate } from '@/lib/utils';

interface ArticleCardProps {
  article: Article;
  variant?: 'default' | 'compact' | 'featured';
  showSource?: boolean;
}

export function ArticleCard({ article, variant = 'default', showSource = true }: ArticleCardProps) {
  const primaryCategory = article.categories[0] || 'IA';

  if (variant === 'compact') {
    return (
      <Link
        to={`/article/${article.slug}`}
        className="flex gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors group"
      >
        {article.imageUrl && (
          <img
            src={article.imageUrl}
            alt=""
            className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
            loading="lazy"
          />
        )}
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {article.title}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
            <span className={cn('px-2 py-0.5 rounded-full text-xs', getCategoryColor(primaryCategory))}>
              {getCategoryLabel(primaryCategory)}
            </span>
            <span>{formatRelativeTime(article.publishedAt)}</span>
          </div>
        </div>
      </Link>
    );
  }

  if (variant === 'featured') {
    return (
      <article className="relative overflow-hidden rounded-2xl border border-border bg-card">
        {article.imageUrl && (
          <Link to={`/article/${article.slug}`} className="block aspect-video relative overflow-hidden">
            <img
              src={article.imageUrl}
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/10 to-transparent" />
          </Link>
        )}
        <div className="p-6">
          <div className="flex flex-wrap gap-2 mb-3">
            {article.categories.slice(0, 2).map((cat) => (
              <span key={cat} className={cn('px-2.5 py-1 rounded-full text-xs font-medium', getCategoryColor(cat))}>
                {getCategoryLabel(cat)}
              </span>
            ))}
          </div>
          <Link to={`/article/${article.slug}`}>
            <h2 className="text-2xl font-bold text-foreground mb-3 line-clamp-2 group-hover:text-primary transition-colors">
              {article.title}
            </h2>
          </Link>
          {article.summary && (
            <p className="text-muted-foreground mb-4 line-clamp-3">{truncate(article.summary, 200)}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {showSource && article.source && (
              <span className="flex items-center gap-1">
                <span className="font-medium text-foreground">{article.source.name}</span>
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {formatRelativeTime(article.publishedAt)}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-4 w-4" aria-hidden="true" />
              {article.relevanceScore}% relevância
            </span>
          </div>
          {article.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {article.tags.slice(0, 5).map((tag) => (
                <span key={tag} className="px-2 py-0.5 text-xs rounded bg-muted text-muted-foreground">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    );
  }

  // Default variant
  return (
    <article className="flex flex-col h-full border border-border bg-card rounded-xl overflow-hidden transition-shadow hover:shadow-lg">
      {article.imageUrl && (
        <Link to={`/article/${article.slug}`} className="relative aspect-video overflow-hidden">
          <img
            src={article.imageUrl}
            alt={article.title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            loading="lazy"
          />
        </Link>
      )}
      <div className="flex flex-col flex-1 p-4">
        <div className="flex flex-wrap gap-1.5 mb-2">
          {article.categories.slice(0, 2).map((cat) => (
            <span key={cat} className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getCategoryColor(cat))}>
              {getCategoryLabel(cat)}
            </span>
          ))}
        </div>
        <Link to={`/article/${article.slug}`}>
          <h3 className="font-semibold text-foreground mb-2 line-clamp-2 group-hover:text-primary transition-colors">
            {article.title}
          </h3>
        </Link>
        {article.summary && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2 flex-1">{truncate(article.summary, 150)}</p>
        )}
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground border-t border-border pt-3">
          {showSource && article.source && (
            <span className="flex items-center gap-1 truncate max-w-[150px]">
              <span className="font-medium text-foreground">{article.source.name}</span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatRelativeTime(article.publishedAt)}
          </span>
          <span className="flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {article.relevanceScore}%
          </span>
        </div>
        {article.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {article.tags.slice(0, 4).map((tag) => (
              <span key={tag} className="px-2 py-0.5 text-xs rounded bg-muted text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}