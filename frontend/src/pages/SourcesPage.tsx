import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Loader2, RefreshCw, CheckCircle, ExternalLink, Edit, Trash2, Database } from 'lucide-react';
import { sourcesApi, statsApi } from '@/services/api';
import { Source } from '@/types';
import { cn, formatRelativeTime, getCategoryColor, getCategoryLabel } from '@/lib/utils';

export function SourcesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingSource, setEditingSource] = useState<Source | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['sources'],
    queryFn: () => sourcesApi.list({ limit: 100 }),
  });

  const createMutation = useMutation({
    mutationFn: sourcesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sources'] });
      setShowForm(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Source> }) => sourcesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sources'] });
      setEditingSource(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: sourcesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sources'] });
    },
  });

  const fetchMutation = useMutation({
    mutationFn: sourcesApi.fetch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sources'] });
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });

  const sources = data?.data || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Fontes de Notícias</h1>
          <p className="text-muted-foreground mt-1">Gerencie as fontes RSS para coleta automática</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
          >
            <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
          </button>
          <button
            onClick={() => { setEditingSource(null); setShowForm(true); }}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Nova Fonte
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <StatsSummary />

      {/* Sources Table */}
      <div className="border border-border rounded-xl overflow-hidden">
        {isLoading ? (
          <TableSkeleton />
        ) : sources.length === 0 ? (
          <EmptyState onAdd={() => setShowForm(true)} />
        ) : (
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Fonte</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground hidden md:table-cell">Categoria</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground hidden lg:table-cell">Tipo</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground hidden md:table-cell">Artigos</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground hidden lg:table-cell">Última Coleta</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sources.map((source) => (
                <SourceRow
                  key={source.id}
                  source={source}
                  onEdit={setEditingSource}
                  onDelete={deleteMutation.mutate}
                  onFetch={fetchMutation.mutate}
                  isFetching={fetchMutation.variables === source.id}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(showForm || editingSource) && (
        <SourceFormModal
          source={editingSource}
          onClose={() => { setShowForm(false); setEditingSource(null); }}
          onSubmit={editingSource ? updateMutation.mutate : createMutation.mutate}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}
    </div>
  );
}

function StatsSummary() {
  const { data } = useQuery({
    queryKey: ['stats', 'overview'],
    queryFn: () => statsApi.overview(),
  });

  if (!data) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatItem label="Total Fontes" value={data.totalSources} icon={Database} color="primary" />
      <StatItem label="Fontes Ativas" value={data.activeSources} icon={CheckCircle} color="cyber" />
      <StatItem label="Artigos Coletados" value={data.approvedArticles} icon={Database} color="amber" />
      <StatItem label="Artigos Hoje" value={data.articlesToday} icon={CheckCircle} color="purple" />
    </div>
  );
}

function StatItem({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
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
          <p className="text-2xl font-bold mt-1">{value.toLocaleString('pt-BR')}</p>
        </div>
        <Icon className="h-8 w-8 opacity-50" aria-hidden="true" />
      </div>
    </div>
  );
}

function SourceRow({ source, onEdit, onDelete, onFetch, isFetching }: {
  source: Source;
  onEdit: (source: Source) => void;
  onDelete: (id: string) => void;
  onFetch: (id: string) => void;
  isFetching: boolean;
}) {
  return (
    <tr className="hover:bg-muted/50 transition-colors">
      <td className="px-4 py-3">
        <div>
          <p className="font-medium text-foreground truncate max-w-xs">{source.name}</p>
          <p className="text-xs text-muted-foreground truncate max-w-xs">{source.url}</p>
        </div>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        {source.category && (
          <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getCategoryColor(source.category))}>
            {getCategoryLabel(source.category)}
          </span>
        )}
      </td>
      <td className="px-4 py-3 hidden lg:table-cell text-sm text-muted-foreground">{source.type}</td>
      <td className="px-4 py-3">
        <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium',
          source.active ? 'bg-green/10 text-green border-green/20' : 'bg-muted text-muted-foreground border-border'
        )}>
          {source.active ? 'Ativa' : 'Inativa'}
        </span>
      </td>
      <td className="px-4 py-3 hidden md:table-cell text-sm text-foreground">{source._count?.articles || 0}</td>
      <td className="px-4 py-3 hidden lg:table-cell text-sm text-muted-foreground">
        {source.lastFetched ? formatRelativeTime(source.lastFetched) : 'Nunca'}
      </td>
      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => onFetch(source.id)}
            disabled={isFetching || !source.active}
            className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground disabled:opacity-50"
            title="Coletar agora"
          >
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </button>
          <a href={source.url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" title="Abrir fonte">
            <ExternalLink className="h-4 w-4" />
          </a>
          <button onClick={() => onEdit(source)} className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" title="Editar">
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={() => { if (confirm('Tem certeza que deseja excluir esta fonte?')) onDelete(source.id); }}
            className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-destructive"
            title="Excluir"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="text-center py-16">
      <Database className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
      <h3 className="text-lg font-medium mb-1">Nenhuma fonte cadastrada</h3>
      <p className="text-muted-foreground mb-4">Adicione fontes RSS para começar a coletar notícias automaticamente.</p>
      <button onClick={onAdd} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
        Adicionar primeira fonte
      </button>
    </div>
  );
}

function TableSkeleton() {
  return (
    <tbody>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="animate-pulse">
          <td className="px-4 py-3"><div className="h-4 w-40 bg-muted rounded" /></td>
          <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 w-24 bg-muted rounded" /></td>
          <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 w-16 bg-muted rounded" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 bg-muted rounded" /></td>
          <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 w-12 bg-muted rounded" /></td>
          <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 w-24 bg-muted rounded" /></td>
          <td className="px-4 py-3"><div className="h-4 w-32 bg-muted rounded" /></td>
        </tr>
      ))}
    </tbody>
  );
}

function SourceFormModal({ source, onClose, onSubmit, isLoading }: {
  source: Source | null;
  onClose: () => void;
  onSubmit: (data: any) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    name: source?.name || '',
    url: source?.url || '',
    type: source?.type || 'RSS',
    category: source?.category || '',
    active: source?.active ?? true,
    fetchConfig: source?.fetchConfig ? JSON.stringify(source.fetchConfig, null, 2) : '{}',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        fetchConfig: JSON.parse(formData.fetchConfig),
      };
      if (source) {
        onSubmit({ id: source.id, data });
      } else {
        onSubmit(data);
      }
    } catch {
      alert('JSON inválido no campo Configuração');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-card rounded-xl border border-border w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-xl font-bold">{source ? 'Editar Fonte' : 'Nova Fonte'}</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome *</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              required
              className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">URL (RSS) *</label>
            <input
              type="url"
              value={formData.url}
              onChange={e => setFormData({ ...formData, url: e.target.value })}
              required
              className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Tipo</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as 'RSS' | 'API' | 'NEWSLETTER' | 'MANUAL' })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="RSS">RSS</option>
                <option value="API">API</option>
                <option value="NEWSLETTER">Newsletter</option>
                <option value="MANUAL">Manual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Categoria</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Não especificada</option>
                <option value="IA">IA</option>
                <option value="CYBERSEC">CiberSegurança</option>
                <option value="BOTH">Ambas</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="active"
              checked={formData.active}
              onChange={e => setFormData({ ...formData, active: e.target.checked })}
              className="rounded border-border text-primary focus:ring-primary"
            />
            <label htmlFor="active" className="text-sm">Ativa</label>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Configuração Extra (JSON)</label>
            <textarea
              value={formData.fetchConfig}
              onChange={e => setFormData({ ...formData, fetchConfig: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
              placeholder='{"headers": {"Authorization": "Bearer token"}}'
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-border">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={isLoading} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {isLoading ? 'Salvando...' : (source ? 'Atualizar' : 'Criar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}