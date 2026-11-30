import { useQuery } from '@tanstack/react-query';
import { Bot, Shield, Zap, TrendingUp, Database, Clock, BarChart3 } from 'lucide-react';
import { statsApi } from '@/services/api';
import { cn, formatDate } from '@/lib/utils';

export function StatsPage() {
  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ['stats', 'overview'],
    queryFn: () => statsApi.overview(),
  });

  const { data: timeline, isLoading: timelineLoading } = useQuery({
    queryKey: ['stats', 'timeline', 30],
    queryFn: () => statsApi.timeline(30),
  });

  const { data: sourcesPerf, isLoading: sourcesPerfLoading } = useQuery({
    queryKey: ['stats', 'sources-performance'],
    queryFn: () => statsApi.sourcesPerformance(),
  });

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <header>
        <h1 className="text-3xl font-bold">Estatísticas</h1>
        <p className="text-muted-foreground mt-1">Visão geral do agregador de notícias</p>
      </header>

      {/* Overview Cards */}
      {overview && (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            icon={Database}
            label="Total de Artigos"
            value={overview.totalArticles.toLocaleString('pt-BR')}
            subtitle={`Aprovados: ${overview.approvedArticles}`}
            color="primary"
          />
          <StatCard
            icon={Shield}
            label="Fontes Ativas"
            value={overview.activeSources}
            subtitle={`de ${overview.totalSources} total`}
            color="cyber"
          />
          <StatCard
            icon={Zap}
            label="Artigos Hoje"
            value={overview.articlesToday}
            color="amber"
          />
          <StatCard
            icon={TrendingUp}
            label="Esta Semana"
            value={overview.articlesThisWeek}
            color="purple"
          />
        </section>
      )}

      {/* Articles by Category */}
      {overview && (
        <section className="grid md:grid-cols-2 gap-6">
          <Card title="Artigos por Categoria" icon={BarChart3}>
            {overviewLoading ? (
              <CategorySkeleton />
            ) : (
              <CategoryChart data={overview.articlesByCategory} />
            )}
          </Card>

          <Card title="Top Fontes" icon={Database}>
            {overviewLoading ? (
              <SourceSkeleton />
            ) : (
              <TopSourcesChart data={overview.articlesBySource} />
            )}
          </Card>
        </section>
      )}

      {/* Timeline */}
      <section>
        <Card title="Artigos por Dia (últimos 30 dias)" icon={BarChart3} className="md:col-span-2">
          {timelineLoading ? (
            <TimelineSkeleton />
          ) : (
            <TimelineChart data={timeline || []} />
          )}
        </Card>
      </section>

      {/* Top Tags */}
      {overview && (
        <section>
          <Card title="Tags Mais Frequentes" icon={Bot}>
            <TagsCloud tags={overview.topTags} />
          </Card>
        </section>
      )}

      {/* Sources Performance */}
      {sourcesPerf && (
        <section>
          <Card title="Performance das Fontes (30 dias)" icon={Clock}>
            {sourcesPerfLoading ? (
              <PerfSkeleton />
            ) : (
              <SourcesPerformanceTable data={sourcesPerf} />
            )}
          </Card>
        </section>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, subtitle, color }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string | number; subtitle?: string; color: string }) {
  const colors = {
    primary: 'bg-primary/10 text-primary border-primary/20',
    cyber: 'bg-cyber/10 text-cyber border-cyber/20',
    amber: 'bg-amber/10 text-amber border-amber/20',
    purple: 'bg-purple/10 text-purple border-purple/20',
  };

  return (
    <div className={cn('p-5 rounded-xl border', colors[color as keyof typeof colors] || colors.primary)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <Icon className="h-10 w-10 opacity-50" aria-hidden="true" />
      </div>
    </div>
  );
}

interface CardProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}

function Card({ title, icon: Icon, children, className }: CardProps) {
  return (
    <div className={cn('border border-border rounded-xl bg-card p-6', className)}>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function CategoryChart({ data }: { data: { category: string; count: number }[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const colors = { IA: 'primary', CYBERSEC: 'cyber', BOTH: 'purple' };

  return (
    <div className="space-y-4">
      {data.map(({ category, count }) => (
        <div key={category} className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className={cn('w-3 h-3 rounded-full', `bg-${colors[category as keyof typeof colors] || 'primary'}`)} />
              <span className="font-medium capitalize">{category.toLowerCase()}</span>
            </span>
            <span className="text-muted-foreground">{count} ({((count / total) * 100).toFixed(1)}%)</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-500', `bg-${colors[category as keyof typeof colors] || 'primary'}`)}
              style={{ width: `${(count / total) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function TopSourcesChart({ data }: { data: { source: string; count: number }[] }) {
  return (
    <div className="space-y-3">
      {data.slice(0, 8).map(({ source, count }, i) => (
        <div key={source} className="flex items-center gap-3">
          <span className="w-6 text-center text-sm font-medium text-muted-foreground">{i + 1}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{source}</p>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${(count / (data[0]?.count || 1)) * 100}%` }}
              />
            </div>
          </div>
          <span className="text-sm text-muted-foreground w-16 text-right">{count}</span>
        </div>
      ))}
    </div>
  );
}

function TimelineChart({ data }: { data: { date: string; count: number }[] }) {
  const maxCount = Math.max(...data.map(d => d.count), 1);

  return (
    <div className="h-64 relative">
      <svg viewBox="0 0 800 200" className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={generateAreaPath(data, 800, 200, maxCount)}
          fill="url(#areaGradient)"
          className="text-primary"
        />
        <path
          d={generateLinePath(data, 800, 200, maxCount)}
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          className="text-primary"
        />
        {data.map((point, i) => (
          <circle
            key={point.date}
            cx={i * (800 / Math.max(data.length - 1, 1))}
            cy={200 - (point.count / maxCount) * 180}
            r={4}
            fill="currentColor"
            className="text-primary hover:r-5 transition-all"
          />
        ))}
      </svg>
      <div className="flex justify-between text-xs text-muted-foreground mt-2 px-2">
        <span>{formatDate(data[0]?.date)}</span>
        <span>{formatDate(data[Math.floor(data.length / 2)]?.date)}</span>
        <span>{formatDate(data[data.length - 1]?.date)}</span>
      </div>
    </div>
  );
}

function generateLinePath(data: { date: string; count: number }[], width: number, height: number, maxCount: number): string {
  if (data.length === 0) return '';
  const stepX = width / Math.max(data.length - 1, 1);
  return data.map((point, i) => {
    const x = i * stepX;
    const y = height - (point.count / maxCount) * (height - 20) - 10;
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');
}

function generateAreaPath(data: { date: string; count: number }[], width: number, height: number, maxCount: number): string {
  if (data.length === 0) return '';
  const stepX = width / Math.max(data.length - 1, 1);
  const linePath = generateLinePath(data, width, height, maxCount);
  const lastPoint = data[data.length - 1];
  const lastX = (data.length - 1) * stepX;
  const lastY = height - (lastPoint.count / maxCount) * (height - 20) - 10;
  return `${linePath} L ${lastX} ${lastY} L 0 ${height} Z`;
}

function TagsCloud({ tags }: { tags: { tag: string; count: number }[] }) {
  const maxCount = tags[0]?.count || 1;

  return (
    <div className="flex flex-wrap gap-2">
      {tags.slice(0, 30).map(({ tag, count }) => {
        const size = 0.85 + (count / maxCount) * 0.5;
        return (
          <span
            key={tag}
            className="px-3 py-1.5 rounded-full border border-border bg-muted/50 hover:bg-primary/10 hover:border-primary/50 hover:text-primary transition-all cursor-default"
            style={{ fontSize: `${size}rem` }}
          >
            {tag} <span className="text-xs opacity-60 ml-1">({count})</span>
          </span>
        );
      })}
    </div>
  );
}

function SourcesPerformanceTable({ data }: { data: any[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="text-left text-sm text-muted-foreground border-b border-border">
            <th className="pb-2">Fonte</th>
            <th className="pb-2 text-right">Coletas</th>
            <th className="pb-2 text-right">Sucesso</th>
            <th className="pb-2 text-right">Artigos</th>
            <th className="pb-2 text-right">Novos</th>
            <th className="pb-2 text-right">Tempo Médio</th>
            <th className="pb-2 text-right">Última</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((source) => (
            <tr key={source.sourceId} className="hover:bg-muted/50">
              <td className="py-3 font-medium">{source.sourceName}</td>
              <td className="py-3 text-right text-sm">{source.totalCollections}</td>
              <td className="py-3 text-right text-sm">
                <span className={cn('font-medium', source.failedCollections > 0 ? 'text-destructive' : 'text-green')}>
                  {source.successfulCollections}/{source.totalCollections}
                </span>
              </td>
              <td className="py-3 text-right text-sm">{source.totalArticlesFound}</td>
              <td className="py-3 text-right text-sm text-primary">{source.totalArticlesNew}</td>
              <td className="py-3 text-right text-sm text-muted-foreground">{Math.round(source.avgDuration / 1000)}s</td>
              <td className="py-3 text-right text-sm text-muted-foreground">
                {source.lastCollection ? formatDate(source.lastCollection) : 'Nunca'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Skeletons
function CategorySkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-1 animate-pulse">
          <div className="flex justify-between">
            <div className="h-4 w-24 bg-muted rounded" />
            <div className="h-4 w-16 bg-muted rounded" />
          </div>
          <div className="h-2 bg-muted rounded-full" />
        </div>
      ))}
    </div>
  );
}

function SourceSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 animate-pulse">
          <div className="w-6 h-6 bg-muted rounded" />
          <div className="flex-1">
            <div className="h-4 w-3/4 bg-muted rounded" />
            <div className="h-1.5 bg-muted rounded-full mt-1" />
          </div>
          <div className="w-16 h-4 bg-muted rounded" />
        </div>
      ))}
    </div>
  );
}

function TimelineSkeleton() {
  return (
    <div className="h-64 bg-muted/50 rounded-lg animate-pulse" />
  );
}

function PerfSkeleton() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="text-left text-sm text-muted-foreground border-b border-border">
            <th className="pb-2">Fonte</th>
            <th className="pb-2 text-right">Coletas</th>
            <th className="pb-2 text-right">Sucesso</th>
            <th className="pb-2 text-right">Artigos</th>
            <th className="pb-2 text-right">Novos</th>
            <th className="pb-2 text-right">Tempo Médio</th>
            <th className="pb-2 text-right">Última</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i} className="animate-pulse">
              <td className="py-3"><div className="h-4 w-32 bg-muted rounded" /></td>
              <td className="py-3 text-right"><div className="h-4 w-12 bg-muted rounded" /></td>
              <td className="py-3 text-right"><div className="h-4 w-16 bg-muted rounded" /></td>
              <td className="py-3 text-right"><div className="h-4 w-12 bg-muted rounded" /></td>
              <td className="py-3 text-right"><div className="h-4 w-12 bg-muted rounded" /></td>
              <td className="py-3 text-right"><div className="h-4 w-16 bg-muted rounded" /></td>
              <td className="py-3 text-right"><div className="h-4 w-20 bg-muted rounded" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}