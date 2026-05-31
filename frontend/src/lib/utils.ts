import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function formatDate(date: string | Date | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('ru-RU', opts || { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateShort(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' });
}

export function formatDateInput(date: string | Date | null | undefined): string {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString().split('T')[0];
}

export function formatKg(kg: number | string): string {
  const n = Number(kg);
  if (n >= 1000) return `${(n / 1000).toFixed(1)} т`;
  return `${Math.round(n)} кг`;
}

export function formatKgPlain(kg: number | string): string {
  return Number(kg).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' кг';
}

export function vesselStatusLabel(s: string) {
  const map: Record<string, { label: string; cls: string }> = {
    in_port: { label: 'В порту', cls: 'badge-port' },
    at_sea: { label: 'В море', cls: 'badge-sea' },
    maintenance: { label: 'На обслуживании', cls: 'badge-maint' },
  };
  return map[s] || { label: s, cls: 'badge' };
}

export function tripStatusLabel(s: string) {
  const map: Record<string, { label: string; cls: string }> = {
    active: { label: 'Активный', cls: 'badge-active' },
    completed: { label: 'Завершён', cls: 'badge-completed' },
    cancelled: { label: 'Отменён', cls: 'badge-completed' },
  };
  return map[s] || { label: s, cls: 'badge' };
}

export function qualityLabel(q: string) {
  const map: Record<string, { label: string; cls: string }> = {
    excellent: { label: 'Отличное', cls: 'badge-quality-excellent' },
    good: { label: 'Хорошее', cls: 'badge-quality-good' },
    poor: { label: 'Плохое', cls: 'badge-quality-poor' },
  };
  return map[q] || { label: q, cls: 'badge' };
}

export function roleLabel(role: string) {
  const map: Record<string, string> = {
    crew: 'Член команды',
    captain: 'Капитан',
    admin: 'Администратор',
  };
  return map[role] || role;
}
