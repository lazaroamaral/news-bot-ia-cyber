import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const d = new Date(date);
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...options,
  });
}

export function formatDateTime(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'agora mesmo';
  if (diffMins < 60) return `${diffMins}min atrás`;
  if (diffHours < 24) return `${diffHours}h atrás`;
  if (diffDays < 7) return `${diffDays}d atrás`;
  return formatDate(d);
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

export function getCategoryColor(category: string): string {
  switch (category) {
    case 'IA': return 'bg-primary/10 text-primary border-primary/20';
    case 'CYBERSEC': return 'bg-cyber/10 text-cyber border-cyber/20';
    case 'BOTH': return 'bg-purple/10 text-purple border-purple/20';
    default: return 'bg-muted text-muted-foreground border-border';
  }
}

export function getCategoryLabel(category: string): string {
  switch (category) {
    case 'IA': return '🤖 IA';
    case 'CYBERSEC': return '🔒 Cybersec';
    case 'BOTH': return '🤖🔒 IA + Cyber';
    default: return category;
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'APPROVED': return 'bg-green/10 text-green border-green/20';
    case 'PENDING': return 'bg-yellow/10 text-yellow border-yellow/20';
    case 'REJECTED': return 'bg-red/10 text-red border-red/20';
    case 'ARCHIVED': return 'bg-muted text-muted-foreground border-border';
    default: return 'bg-muted text-muted-foreground border-border';
  }
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'APPROVED': return 'Aprovado';
    case 'PENDING': return 'Pendente';
    case 'REJECTED': return 'Rejeitado';
    case 'ARCHIVED': return 'Arquivado';
    default: return status;
  }
}