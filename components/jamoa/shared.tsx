'use client';

/** Жамоа — умумий кичик компонентлар ва API ёрдамчиси. */
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { DayColor, LiveStatus } from '@/lib/jamoa/rules';

export const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
export const WD = ['душанба', 'сешанба', 'чоршанба', 'пайшанба', 'жума', 'шанба', 'якшанба'];
export const WD_SHORT = ['Ду', 'Се', 'Чо', 'Па', 'Жу', 'Ша', 'Як'];
export const human = (d: string) => { const x = new Date(d + 'T12:00:00Z'); return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}, ${WD[(x.getUTCDay() + 6) % 7]}`; };
export const dm = (d: string) => `${d.slice(8)}.${d.slice(5, 7)}`;
export const pc = (p: number | null | undefined) => (p == null ? '—' : `${Math.round(p * 100)}%`);
export const firstName = (full: string) => full.trim().split(/\s+/)[1] ?? full;
export const lastName = (full: string) => (full.trim().split(/\s+/).length > 1 ? full.trim().split(/\s+/)[0] : '');
export const initials = (full: string) => full.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase() || '?';
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' });
export const TIMES15 = Array.from({ length: 24 * 4 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`).filter((t) => t >= '07:00' && t <= '21:00');

export const colorRing: Record<DayColor, string> = {
  green: 'border-emerald-600 text-emerald-700', yellow: 'border-amber-500 text-amber-700', red: 'border-red-600 text-red-700',
  wait: 'border-emerald-600/40 text-emerald-700/70', off: 'border-border text-muted-foreground',
};
export const colorPill: Record<DayColor | 'g' | 'y' | 'r' | 'n', string> = {
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-100', g: 'bg-emerald-50 text-emerald-800 ring-emerald-100',
  yellow: 'bg-amber-50 text-amber-800 ring-amber-100', y: 'bg-amber-50 text-amber-800 ring-amber-100',
  red: 'bg-red-50 text-red-800 ring-red-100', r: 'bg-red-50 text-red-800 ring-red-100',
  wait: 'bg-muted text-muted-foreground ring-border', off: 'bg-muted text-muted-foreground ring-border', n: 'bg-muted text-foreground ring-border',
};
export const liveLabel: Record<LiveStatus, string> = { ahead: 'Ҳали вақти эмас', now: 'Ҳозир', late: 'Кечикяпти', done: 'Бажарилди', partial: 'Қисман', not_done: 'Бажарилмади' };
export const livePill: Record<LiveStatus, string> = { ahead: 'n', now: 'n', late: 'y', done: 'g', partial: 'y', not_done: 'r' };
export const liveCell: Record<LiveStatus | 'none', string> = {
  none: 'bg-muted/40', ahead: 'bg-muted', now: 'bg-sky-200', late: 'bg-amber-400', done: 'bg-emerald-500', partial: 'bg-amber-300', not_done: 'bg-red-500',
};

export function Pill({ tone, children, className }: { tone: keyof typeof colorPill; children: React.ReactNode; className?: string }) {
  return <Badge variant="outline" className={cn('border-transparent ring-1 ring-inset', colorPill[tone], className)}>{children}</Badge>;
}

export function Face({ name, color = 'wait', size = 'default', className }: { name: string; color?: DayColor; size?: 'sm' | 'default' | 'lg'; className?: string }) {
  return (
    <Avatar size={size} className={cn('border-2 bg-card after:hidden', colorRing[color], size === 'lg' && 'size-14 text-base', className)}>
      <AvatarFallback className="bg-transparent font-bold">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

/** API чақируви: credentials билан, хато бўлса throw */
export async function api<T = unknown>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const r = await fetch(path, {
    credentials: 'include', cache: 'no-store', ...rest,
    headers: { ...(json !== undefined ? { 'content-type': 'application/json' } : {}), ...(rest.headers ?? {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string })?.error || `HTTP ${r.status}`);
  return j as T;
}

/** Амал бажарилди — 5 сония «Қайтариш» тугмаси билан (ТЗ 7.6) */
export function toastUndo(label: string, auditId: string | null | undefined, onUndone?: () => void) {
  if (!auditId) { toast.success(label); return; }
  toast.success(label, {
    duration: 5000,
    action: {
      label: 'Қайтариш',
      onClick: async () => {
        try {
          await api('/api/jamoa/undo', { method: 'POST', json: { auditId } });
          toast('Қайтарилди');
          onUndone?.();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : 'Қайтариб бўлмади');
        }
      },
    },
  });
}

export function Hero({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <h1 className="text-3xl font-extrabold tracking-tight leading-tight sm:text-4xl">{children}</h1>
      {sub && <p className="text-sm text-muted-foreground sm:text-base">{sub}</p>}
    </div>
  );
}
