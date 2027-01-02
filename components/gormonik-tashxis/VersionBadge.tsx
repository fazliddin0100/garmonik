'use client';

/**
 * Дастур версияси: «Тезкор 5.43». Босилса — ҳақиқатан юкланган модуллар ва сайт қачон янгилангани.
 * Пакет версияси — public/gormonik-tashxis/tezkor/versiya.json (пакет янгиланганда шу файл ўзгаради).
 */
import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

type VersionWindow = {
  TEZKOR_VERSIYA?: string; MEMO_VERSIYA?: string;
  SiydikBuyrak?: { ver?: string }; Chekap?: { ver?: string };
};
const COMMIT = process.env.NEXT_PUBLIC_BUILD_COMMIT || '';
const BUILT = process.env.NEXT_PUBLIC_BUILD_TIME || '';

function readModules(): [string, string][] {
  // Файлларнинг ўз рақами пакетникидан фарқ қилади (5.43 да tezkor_ui.js — 5.42): чалкаштирмасин деб фақат title да
  const w = window as unknown as VersionWindow;
  return [
    ['Тезкор', w.TEZKOR_VERSIYA || ''], ['Эслатма', w.MEMO_VERSIYA || ''],
    ['Сийдик ва буйрак', w.SiydikBuyrak?.ver || ''], ['Чекап', w.Chekap?.ver || ''],
  ];
}

export default function VersionBadge() {
  const [paket, setPaket] = useState('');
  const [modules, setModules] = useState<[string, string][]>([]);

  useEffect(() => {
    let alive = true;
    fetch('/gormonik-tashxis/tezkor/versiya.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { paket?: string } | null) => { if (alive && j?.paket) setPaket(j.paket); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <Popover onOpenChange={(open) => { if (open) setModules(readModules()); }}>
      <PopoverTrigger asChild>
        <button type="button" className="gt-version" title="Дастур версияси">
          <Info aria-hidden />Тезкор {paket || '…'}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 text-sm">
        <p className="mb-2 font-semibold">Дастур версияси</p>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
          <dt>Тезкор пакети</dt><dd className="font-semibold">{paket || 'аниқланмади'}</dd>
          {modules.map(([name, ver]) => (
            <div key={name} className="contents">
              <dt className="text-muted-foreground">{name}</dt><dd title={ver ? `файл рақами: ${ver}` : undefined}>{ver ? '✓ юкланган' : '✗ юкланмаган'}</dd>
            </div>
          ))}
          <dt className="mt-2 border-t pt-2">Сайт янгиланган</dt>
          <dd className="mt-2 border-t pt-2">
            {BUILT ? new Date(BUILT).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'short' }) : '—'}
          </dd>
          <dt>Код рақами</dt><dd className="font-mono">{COMMIT || '—'}</dd>
        </dl>
      </PopoverContent>
    </Popover>
  );
}
