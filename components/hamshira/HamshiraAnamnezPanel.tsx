'use client';

/**
 * Ҳамшира кабинети → «Ҳамшира анамнези» (Tezkor 5.12: hamshira_anamnez.html 4.1).
 *
 * Асл дастур ўзгармасдан iframe да ишлайди (/hamshira-ilova — app/hamshira-ilova/route.ts):
 * у тўлдирган ҳамма нарса базага ёзилади (қоралама, бемор базаси, анамнез), «Шифокорга юбориш»
 * эса /api/hamshira орқали шифокор картасига тушади. Шу компонент — унинг shadcn қобиғи:
 * сақланиш ҳолати, «Ҳозир сақлаш», алоҳида ойнада очиш ва охирги юборилганлар рўйхати.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloudCheck, CloudOff, ExternalLink, Loader2, NotebookPen, RefreshCw, Send, Siren, UserRoundCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type SaveState = 'saved' | 'pending' | 'saving' | 'error' | 'loading';
type SentRow = { id: string; tur: string; createdAt: string; linked: boolean; qizilSoni: number; fio: string };

const APP_URL = '/hamshira-ilova';

function StatusBadge({ state, error }: { state: SaveState; error: string }) {
  if (state === 'loading')
    return <Badge variant="outline"><Loader2 className="animate-spin" aria-hidden />Юкланмоқда</Badge>;
  if (state === 'saving' || state === 'pending')
    return <Badge variant="outline"><Loader2 className="animate-spin" aria-hidden />Сақланмоқда…</Badge>;
  if (state === 'error')
    return <Badge variant="destructive" title={error}><CloudOff aria-hidden />Сақланмади — қайта уринилади</Badge>;
  return <Badge variant="secondary"><CloudCheck aria-hidden />Базага сақланди</Badge>;
}

export default function HamshiraAnamnezPanel() {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [state, setState] = useState<SaveState>('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rows, setRows] = useState<SentRow[] | null>(null);
  const [frameKey, setFrameKey] = useState(0);

  const loadSent = useCallback(async () => {
    try {
      const r = await fetch('/api/hamshira?days=7', { credentials: 'include', cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      setRows(((await r.json()).docs ?? []) as SentRow[]);
    } catch {
      setRows([]);
    }
  }, []);

  useEffect(() => {
    void loadSent();
  }, [loadSent]);

  // iframe даги кўприкдан келадиган хабарлар (фақат шу сайтдан)
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as { source?: string; type?: string; state?: SaveState; error?: string; fio?: string; linked?: boolean };
      if (!d || d.source !== 'hamshira-ilova') return;
      if (d.type === 'status' && d.state) {
        setState(d.state);
        setError(d.error ?? '');
      } else if (d.type === 'sent') {
        setNotice(
          `${d.fio || 'Бемор'} — шифокорга юборилди${d.linked ? ' ва бемор картасига боғланди' : '. Шифокор картани очганда кўради'}.`,
        );
        void loadSent();
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [loadSent]);

  // бошқа бўлимга ўтишдан олдин кутиб турган ўзгаришлар базага ёзилсин
  useEffect(() => {
    const frame = frameRef.current;
    return () => {
      try {
        frame?.contentWindow?.postMessage({ source: 'hamshira-kabinet', type: 'flush' }, window.location.origin);
      } catch {
        /* iframe ёпилган */
      }
    };
  }, []);

  const flushNow = () => {
    frameRef.current?.contentWindow?.postMessage({ source: 'hamshira-kabinet', type: 'flush' }, window.location.origin);
  };

  return (
    <div className="space-y-4">
      <Card className="gap-4 overflow-hidden py-4">
        <CardHeader className="px-4 sm:px-5">
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="grid size-8 place-items-center rounded-lg bg-[var(--role-50,#ecfdf5)] text-[var(--role,#059669)]">
              <NotebookPen className="size-4" aria-hidden />
            </span>
            Ҳамшира анамнези
          </CardTitle>
          <CardDescription>
            Биринчи қабул ва такрорий кўрик / чиқиш. Ҳамма киритилган маълумот базага ўзи сақланади;
            «Шифокорга юбориш» босилганда шифокор бемор картасида кўради.
          </CardDescription>
          <CardAction className="flex flex-wrap items-center justify-end gap-2">
            <StatusBadge state={state} error={error} />
            <Button type="button" variant="outline" size="sm" onClick={flushNow} disabled={state === 'loading'}>
              <CloudCheck aria-hidden />Ҳозир сақлаш
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setState('loading'); setFrameKey((k) => k + 1); }}>
              <RefreshCw aria-hidden />Янгилаш
            </Button>
            <Button asChild variant="ghost" size="sm">
              <a href={APP_URL} target="_blank" rel="noopener">
                <ExternalLink aria-hidden />Алоҳида ойнада
              </a>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          {notice && (
            <div
              role="status"
              className="mx-4 mb-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 sm:mx-5">
              <Send className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="flex-1">{notice}</span>
              <button type="button" className="text-emerald-700 hover:underline" onClick={() => setNotice('')}>
                Ёпиш
              </button>
            </div>
          )}
          <iframe
            key={frameKey}
            ref={frameRef}
            src={APP_URL}
            title="Ҳамшира анамнези"
            onLoad={() => setState((s) => (s === 'loading' ? 'saved' : s))}
            className="block h-[calc(100dvh-15rem)] min-h-[640px] w-full border-y border-border bg-[#fafafa]"
          />
        </CardContent>
      </Card>

      <Card className="gap-3 py-4">
        <CardHeader className="px-4 sm:px-5">
          <CardTitle className="text-base">Шифокорга юборилганлар</CardTitle>
          <CardDescription>Охирги 7 кун ичида сиз юборган анамнезлар</CardDescription>
          <CardAction>
            <Button type="button" variant="ghost" size="sm" onClick={() => void loadSent()}>
              <RefreshCw aria-hidden />Янгилаш
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-4 sm:px-5">
          {rows === null ?
            <p className="text-sm text-muted-foreground">Юкланмоқда…</p>
          : rows.length === 0 ?
            <p className="text-sm text-muted-foreground">Ҳали юборилган анамнез йўқ.</p>
          : <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Бемор</TableHead>
                  <TableHead>Тури</TableHead>
                  <TableHead>Вақти</TableHead>
                  <TableHead>Ҳолати</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        {r.fio || '—'}
                        {r.qizilSoni > 0 && (
                          <Badge variant="destructive" title="Қизил белгилар бор">
                            <Siren aria-hidden />{r.qizilSoni}
                          </Badge>
                        )}
                      </span>
                    </TableCell>
                    <TableCell>{r.tur === 'hamshira_kuzatuv' ? 'Такрорий кўрик' : 'Биринчи қабул'}</TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {new Date(r.createdAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </TableCell>
                    <TableCell>
                      {r.linked ?
                        <Badge variant="secondary"><UserRoundCheck aria-hidden />Картага боғланди</Badge>
                      : <Badge variant="outline">Шифокор боғлайди</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          }
        </CardContent>
      </Card>
    </div>
  );
}
