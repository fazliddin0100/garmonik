'use client';

/**
 * «Қалқонсимон без — УЗИ кўрик» (Тезкор 5.14 · tiroid_usi.js · 11_TIROID_UZI_XULOSA_NEXTJS.txt).
 *
 * Кўриниш — shadcn; мантиқ — асл tiroid_usi.js да (ҳисоб, ACR TI-RADS, ХУЛОСА / Тавсия, рус нусхаси),
 * у қўлда ўзгартирилмайди. Карта модулнинг ўз ҳолатини (window.TiroidUSI.state) таҳрирлайди ва ҳар
 * ўзгаришда TiroidUSI.sync() ни чақиради — у:
 *   - window.TIROID_USI = натижа (Тезкор ташхис, TI-RADS, ТАБ, АИТ ни шундан олади);
 *   - «Бошқа клиник белгилар» майдонидаги [УЗИ] қаторини янгилайди (бланка, Word, сақлаш).
 * Модулнинг эски DOM тугмаси чизилмайди: шу картадаги id="usiBtn" тугма уни ўрнатишдан тўхтатади.
 * Қабул сақланганда ҳолат (X.usi) ва натижа (X.usiR) базага ёзилади; олдинги УЗИлар —
 * /api/doctor/gormonik-tashxis/tiroid-uzi.
 * Карта майдонлари data-usr белгиси билан: Тезкор уларни бемор матни деб ўқимайди.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, History, Plus, RefreshCw, ScanLine, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { TashxisHub } from '@/lib/gormonik-tashxis/bridge';
import { cn } from '@/lib/utils';

/* ------------------------------ tiroid_usi.js турлари ------------------------------ */

type Bolak = 'ўнг' | 'чап' | 'бўйинча';
type Limfa = '' | 'norma' | 'katta' | 'shubha';
/** 5.16.0: паренхима белгилари (tiroid_usi.js D.par) */
type Par = { str: '' | 'bir' | 'notekis'; exo: '' | 'norma' | 'past' | 'yuqori'; kont: '' | 'tekis' | 'notekis'; qon: '' | 'norma' | 'kuchli'; soxta: number };
type Node = { o: string; bolak: Bolak; tar: number; exo: number; sh: number[]; avval: '' | 'ha' | 'yoq' };
type State = {
  on: boolean;
  o: string[];
  c: string[];
  b: string;
  ait: { exo: number; soxta: number; qon: number };
  /** 5.16.0: паренхима (касаллик номисиз) — ait шундан ҳисобланади */
  par: Par;
  otkir: number;
  limfa: Limfa;
  tug: Node[];
  /** 5.15: Word бланкада УЗИ блоки рус тилида (қабул билан базага сақланади) */
  ru: boolean;
};
type CalcNode = Node & { tr: number; tv: string; m: number };
type Calc = {
  xulosa: string; xulosa_ru: string; tavsiya: string; tavsiya_ru: string; qisqa: string; qisqa_ru: string;
  hajm: number | null; tirads: number | null; tugun_mm: number | null; ait: boolean; tab: boolean; otkir: boolean;
  T: CalcNode[];
};
type TiroidUSI = { state: State; calc(): Calc; sync(): void; reset(): void };
declare global {
  interface Window {
    TiroidUSI?: TiroidUSI;
  }
}

type Rec = {
  episodeId: string; seq: number; visitAt: string; xulosa: string; tavsiya: string; qisqa: string;
  hajm: number | null; tirads: number | null; tugun_mm: number | null; tab: boolean; limfa: Limfa; tugunSoni: number;
};

const API = '/api/doctor/gormonik-tashxis/tiroid-uzi';
/** 5.16.0 гача ишлатилган «АИТ белгилари» тугмалари (энди «Паренхима» дан aitOf билан тўлдирилади) */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const AIT: [keyof State['ait'], string][] = [['exo', 'эхогенлик пасайган'], ['soxta', 'сохта тугунлар (псевдотугун)'], ['qon', 'қон оқими кучайган']];
const LIMFA: [Exclude<Limfa, ''>, string][] = [['norma', 'ўзгармаган'], ['katta', 'катталашган'], ['shubha', 'шубҳали (юмалоқ, микрокальцинат, кистоз)']];
/* 5.17.0: ACR TI-RADS тўлиқ — «губкасимон» таркиб, «периферик кальцинат», «без ташқарисига чиқади» */
const TAR = ['кистоз', 'аралаш', 'солид', 'губкасимон'];
const EXO = ['изо/гипер', 'гипо', 'кескин гипо'];
const SH = ['баланд>кенг', 'нотекис чегара', 'микрокальцинат', 'макрокальцинат', 'периферик кальцинат', 'без ташқарисига чиқади'];
const P0 = (): Par => ({ str: '', exo: '', kont: '', qon: '', soxta: 0 });
/** Паренхима қаторлари: [калит, сарлавҳа, [қиймат, ёзув][]] */
const PAR_ROWS: [Exclude<keyof Par, 'soxta'>, string, [string, string][]][] = [
  ['str', 'Тузилиши:', [['bir', 'бир хил'], ['notekis', 'диффуз нотекис']]],
  ['exo', 'Эхогенлик:', [['norma', 'одатий (изоэхоген)'], ['past', 'пасайган'], ['yuqori', 'ошган']]],
  ['kont', 'Контур:', [['tekis', 'текис'], ['notekis', 'нотекис']]],
  ['qon', 'ЦДК қон оқими:', [['norma', 'одатий'], ['kuchli', 'кучайган']]],
];
/** tiroid_usi.js aitOf — эски «АИТ белгилари» майдони паренхимадан тўлдирилади (Тезкор ва база учун) */
const aitOf = (p: Par) => ({ exo: p.exo === 'past' ? 1 : 0, soxta: p.soxta ? 1 : 0, qon: p.qon === 'kuchli' ? 1 : 0 });
const parOf = (s: State): Par => s.par ?? P0();
const BOLAK: Bolak[] = ['ўнг', 'чап', 'бўйинча'];
const DIMS = ['эни', 'қалинлиги', 'узунлиги'];
const fmt = (n: number) => String(n).replace('.', ',');
const when = (iso: string) => new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });

const hasData = (s: State) =>
  s.on && (s.o.some(Boolean) || s.c.some(Boolean) || s.tug.some((t) => /\d/.test(t.o)) || Object.values(s.ait).some(Boolean) || Object.values(parOf(s)).some(Boolean) || !!s.otkir || !!s.limfa);

/** Танланган тугма — бренд ранги (асосий форма чиплари каби). */
const ON = 'data-[state=on]:border-emerald-600 data-[state=on]:bg-emerald-600 data-[state=on]:text-white';
const chip = cn('h-7 rounded-full border border-input px-3 text-[12.5px] font-medium shadow-none', ON);
const field = 'h-9 min-h-0 rounded-md px-2.5 py-1 text-sm';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <span className="min-w-36 text-[13px] font-semibold text-foreground/80">{label}</span>
      {children}
    </div>
  );
}

function CopyBtn({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        });
      }}>
      {done ? <Check aria-hidden /> : <Copy aria-hidden />}
      {done ? 'Нусха олинди' : label}
    </Button>
  );
}

export default function TiroidUziCard({ hub }: { hub: TashxisHub }) {
  const [, setVer] = useState(0);
  const bump = useCallback(() => setVer((v) => v + 1), []);
  const [ready, setReady] = useState(false);
  const [hist, setHist] = useState<Rec[]>([]);
  const [histOpen, setHistOpen] = useState(false);
  const [histLoading, setHistLoading] = useState(false);
  const [patientId, setPatientId] = useState<string | null>(hub.patient?.id ?? null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const histTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Тезкор модуллари асинхрон юкланади — TiroidUSI пайдо бўлгунча кутамиз
  useEffect(() => {
    if (window.TiroidUSI) {
      setReady(true);
      return;
    }
    let n = 0;
    const t = setInterval(() => {
      if (window.TiroidUSI || ++n > 120) {
        clearInterval(t);
        setReady(!!window.TiroidUSI);
      }
    }, 500);
    return () => clearInterval(t);
  }, []);

  // Қабул очилганда / қайта тикланганда модул ҳолати ўзгаради
  useEffect(() => {
    const on = () => bump();
    window.addEventListener('gt-usi-restore', on);
    document.addEventListener('tiroid-usi', on);
    return () => {
      window.removeEventListener('gt-usi-restore', on);
      document.removeEventListener('tiroid-usi', on);
    };
  }, [bump]);

  const loadHist = useCallback(async (pid: string | null) => {
    if (!pid) {
      setHist([]);
      return;
    }
    setHistLoading(true);
    try {
      const r = await fetch(`${API}?patientId=${encodeURIComponent(pid)}`, { credentials: 'include', cache: 'no-store' });
      const j = (await r.json().catch(() => ({}))) as { items?: Rec[] };
      setHist(r.ok && Array.isArray(j.items) ? j.items : []);
    } catch {
      setHist([]);
    } finally {
      setHistLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHist(patientId);
  }, [patientId, loadHist]);

  useEffect(
    () =>
      hub.on((e) => {
        if (e.type === 'patient') setPatientId(hub.patient?.id ?? null);
        if (e.type === 'saved' && hub.patient) {
          // автоматик сақлаш тез-тез бўлади — рўйхат бир оз кутиб янгиланади
          if (histTimer.current) clearTimeout(histTimer.current);
          histTimer.current = setTimeout(() => void loadHist(hub.patient?.id ?? null), 2500);
        }
      }),
    [hub, loadHist],
  );

  useEffect(() => () => {
    if (syncTimer.current) clearTimeout(syncTimer.current);
    if (histTimer.current) clearTimeout(histTimer.current);
  }, []);

  const U = ready ? window.TiroidUSI : undefined;
  const S = U?.state;

  /** Ҳолат ўзгарди: дарҳол қайта чизамиз, модул эса (қатор, Тезкор) — ёзиб бўлгандан кейин. */
  const edit = useCallback(
    (fn: (s: State) => void, delay = 0) => {
      const u = window.TiroidUSI;
      if (!u) return;
      fn(u.state);
      bump();
      if (syncTimer.current) clearTimeout(syncTimer.current);
      if (delay) {
        syncTimer.current = setTimeout(() => {
          u.sync();
          bump();
        }, delay);
      } else {
        u.sync();
        bump();
      }
    },
    [bump],
  );

  if (!U || !S) {
    return (
      <div className="mb-3 rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
        <span id="usiBtn" hidden />
        Қалқонсимон без — УЗИ кўрик: Тезкор модули юкланмоқда…
      </div>
    );
  }

  const has = hasData(S);
  const r = has ? U.calc() : null;
  // calc().T — ўлчами ёзилган тугунлар (тартиби сақланади)
  const nodeCalc: (CalcNode | null)[] = [];
  {
    let k = 0;
    for (const t of S.tug) nodeCalc.push(/\d/.test(t.o) && r ? (r.T[k++] ?? null) : null);
  }
  // жорий қабулнинг ўзи «олдинги» эмас
  const past = hist.filter((h) => h.episodeId !== hub.episodeId);
  const prev = past.find((h) => h.hajm != null);

  return (
    <div data-usr="card" className="mb-3 rounded-xl border bg-card text-card-foreground shadow-sm">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
          <ScanLine className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">Қалқонсимон без — УЗИ кўрик</div>
          <div className="text-xs text-muted-foreground">
            Ўлчам ва белгиларни киритинг — хулоса, тавсия ва бланка қатори ўзи тузилади
          </div>
        </div>
        {r?.tirads != null && (
          <Badge variant={r.tirads >= 4 ? 'destructive' : 'secondary'}>TI-RADS {r.tirads}</Badge>
        )}
        {S.on ?
          <Button type="button" variant="ghost" size="sm" onClick={() => edit(() => U.reset())}>
            <X aria-hidden />
            Олиб ташлаш
          </Button>
        : <Button
            id="usiBtn"
            type="button"
            variant="outline"
            size="sm"
            className="border-emerald-600 text-emerald-700"
            onClick={() => edit((s) => { s.on = true; })}>
            <Plus aria-hidden />
            УЗИ қўшиш
          </Button>
        }
        {S.on && <span id="usiBtn" hidden />}
      </div>

      {S.on && (
        <div className="space-y-3 border-t px-4 py-3">
          <div className="text-xs text-muted-foreground">мм ёки см — фарқи йўқ (эни × қалинлиги × узунлиги)</div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {(['o', 'c'] as const).map((k) => (
              <div key={k} className="flex flex-wrap items-center gap-1.5">
                <span className="w-10 text-[13px] font-semibold">{k === 'o' ? 'Ўнг' : 'Чап'}</span>
                {DIMS.map((p, i) => (
                  <span key={p} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-muted-foreground">×</span>}
                    <Input
                      data-usr="lob"
                      aria-label={`${k === 'o' ? 'Ўнг' : 'Чап'} бўлак ${p}`}
                      inputMode="decimal"
                      placeholder={p}
                      className={cn(field, 'w-24')}
                      value={S[k][i] ?? ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        edit((s) => { s[k][i] = v.trim(); }, 350);
                      }}
                    />
                  </span>
                ))}
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold">Бўйинча</span>
              <Input
                data-usr="isthmus"
                aria-label="Бўйинча, мм"
                inputMode="decimal"
                placeholder="мм"
                className={cn(field, 'w-[4.5rem]')}
                value={S.b}
                onChange={(e) => {
                  const v = e.target.value;
                  edit((s) => { s.b = v.trim(); }, 350);
                }}
              />
            </div>
          </div>

          {/* 5.16.0: «АИТ белгилари» ўрнига «Паренхима» — касаллик номисиз тасвирий белгилар (эски AIT тугмалари шу ердан тўлдирилади) */}
          <div className="text-[13px] font-semibold">Паренхима</div>
          {PAR_ROWS.map(([k, label, opts]) => (
            <Row key={k} label={label}>
              <ToggleGroup
                type="single"
                spacing={1}
                className="flex-wrap"
                value={parOf(S)[k]}
                onValueChange={(v: string) => edit((s) => {
                  const p = { ...parOf(s), [k]: v || '' } as Par;
                  s.par = p;
                  s.ait = aitOf(p);
                })}>
                {opts.map(([v, t]) => (
                  <ToggleGroupItem key={v} value={v} className={chip}>{t}</ToggleGroupItem>
                ))}
              </ToggleGroup>
              {k === 'str' && (
                <ToggleGroup
                  type="multiple"
                  spacing={1}
                  value={parOf(S).soxta ? ['soxta'] : []}
                  onValueChange={(v: string[]) => edit((s) => {
                    const p = { ...parOf(s), soxta: v.includes('soxta') ? 1 : 0 };
                    s.par = p;
                    s.ait = aitOf(p);
                  })}>
                  <ToggleGroupItem value="soxta" className={chip}>сохта тугунлар</ToggleGroupItem>
                </ToggleGroup>
              )}
            </Row>
          ))}
          <Row label="Оғриқли ўчоқ:">
            <ToggleGroup
              type="single"
              spacing={1}
              className="flex-wrap"
              value={S.otkir ? '1' : '0'}
              onValueChange={(v: string) => v && edit((s) => { s.otkir = v === '1' ? 1 : 0; })}>
              <ToggleGroupItem value="0" className={chip}>йўқ</ToggleGroupItem>
              <ToggleGroupItem value="1" className={chip}>бор (оғриқли, чегараси ноаниқ)</ToggleGroupItem>
            </ToggleGroup>
          </Row>
          <Row label="Бўйин лимфа тугунлари:">
            <ToggleGroup
              type="single"
              spacing={1}
              className="flex-wrap"
              value={S.limfa}
              onValueChange={(v: string) => edit((s) => { s.limfa = (v || '') as Limfa; })}>
              {LIMFA.map(([k, t]) => (
                <ToggleGroupItem key={k} value={k} className={chip}>{t}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Row>

          {S.tug.map((t, i) => {
            const c = nodeCalc[i];
            const set = (fn: (n: Node) => void, delay = 0) => edit((s) => { const n = s.tug[i]; if (n) fn(n); }, delay);
            return (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold">Тугун {i + 1}</span>
                  <Input
                    data-usr="node"
                    aria-label={`Тугун ${i + 1} ўлчами`}
                    placeholder="2×2 ёки 20×18"
                    className={cn(field, 'w-36')}
                    value={t.o}
                    onChange={(e) => {
                      const v = e.target.value;
                      set((n) => { n.o = v.trim(); }, 350);
                    }}
                  />
                  <ToggleGroup
                    type="single"
                    spacing={1}
                    value={t.bolak}
                    onValueChange={(v: string) => v && set((n) => { n.bolak = v as Bolak; })}>
                    {BOLAK.map((b) => (
                      <ToggleGroupItem key={b} value={b} className={chip}>{b}</ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  {c && (
                    <>
                      <Badge variant={c.tr >= 4 ? 'destructive' : 'secondary'}>TI-RADS {c.tr}</Badge>
                      {c.tv && <span className="text-xs font-medium text-muted-foreground">{c.tv}</span>}
                    </>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="ml-auto"
                    aria-label={`Тугун ${i + 1} ни ўчириш`}
                    onClick={() => edit((s) => { s.tug.splice(i, 1); })}>
                    <Trash2 aria-hidden />
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ToggleGroup
                    type="single"
                    spacing={1}
                    value={String(t.tar)}
                    onValueChange={(v: string) => v && set((n) => { n.tar = +v; })}>
                    {TAR.map((x, k) => (
                      <ToggleGroupItem key={x} value={String(k)} className={chip}>{x}</ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  {(t.tar === 1 || t.tar === 2) && (
                    <ToggleGroup
                      type="single"
                      spacing={1}
                      value={String(t.exo)}
                      onValueChange={(v: string) => v && set((n) => { n.exo = +v; })}>
                      {EXO.map((x, k) => (
                        <ToggleGroupItem key={x} value={String(k)} className={chip}>{x}эхоген</ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">Шубҳали:</span>
                  <ToggleGroup
                    type="multiple"
                    spacing={1}
                    className="flex-wrap"
                    value={t.sh.map(String)}
                    onValueChange={(v: string[]) => set((n) => { n.sh = v.map(Number).sort(); })}>
                    {SH.map((x, k) => (
                      <ToggleGroupItem key={x} value={String(k)} className={chip}>{x}</ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  <span className="text-xs text-muted-foreground">Олдин бормиди:</span>
                  <ToggleGroup
                    type="single"
                    spacing={1}
                    value={t.avval}
                    onValueChange={(v: string) => set((n) => { n.avval = (v || '') as Node['avval']; })}>
                    <ToggleGroupItem value="ha" className={chip}>ҳа</ToggleGroupItem>
                    <ToggleGroupItem value="yoq" className={chip}>йўқ (янги)</ToggleGroupItem>
                  </ToggleGroup>
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => edit((s) => { s.tug.push({ o: '', bolak: 'ўнг', tar: 2, exo: 0, sh: [], avval: '' }); })}>
            <Plus aria-hidden />
            Тугун
          </Button>
            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-foreground/80">
              <Switch data-usr="ru" checked={!!S.ru} onCheckedChange={(v) => edit((s) => { s.ru = v; })} />
              УЗИ заключение — русча (Word бланкада)
            </label>
          </div>

          <div role="status" aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">
            {r ?
              <div className="space-y-1.5">
                <div className="text-[13px] text-emerald-900/80"><b>Ўлчамлар:</b> {r.qisqa}</div>
                <div><b>ХУЛОСА:</b> {r.xulosa}</div>
                {r.tavsiya && <div><b>Тавсия:</b> {r.tavsiya}.</div>}
                {prev && r.hajm != null && prev.hajm != null && (
                  <div className="text-[13px] text-emerald-900/80">
                    Олдинги УЗИ ({when(prev.visitAt)}): ҳажм {fmt(prev.hajm)} мл → ҳозир {fmt(r.hajm)} мл
                    {' '}({r.hajm - prev.hajm >= 0 ? '+' : ''}{fmt(Math.round((r.hajm - prev.hajm) * 10) / 10)} мл)
                  </div>
                )}
                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <button type="button" className="group/ru inline-flex items-center gap-1 border-0 bg-transparent p-0 text-xs text-emerald-900/80 underline-offset-2 shadow-none hover:underline">
                      Заключение (рус)
                      <ChevronDown className="size-3.5 transition-transform group-data-[state=open]/ru:rotate-180" aria-hidden />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-1 space-y-1">
                    {r.qisqa_ru && <div className="text-[13px] text-emerald-900/80"><b>Щитовидная железа (УЗИ):</b> {r.qisqa_ru}</div>}
                    <div><b>ЗАКЛЮЧЕНИЕ:</b> {r.xulosa_ru}</div>
                    {r.tavsiya_ru && <div><b>Рекомендовано:</b> {r.tavsiya_ru}.</div>}
                  </CollapsibleContent>
                </Collapsible>
                <div className="flex flex-wrap gap-2 pt-1">
                  <CopyBtn label="Хулосадан нусха" text={`ХУЛОСА: ${r.xulosa}${r.tavsiya ? `\nТавсия: ${r.tavsiya}.` : ''}`} />
                  <CopyBtn label="Копия (рус)" text={`ЗАКЛЮЧЕНИЕ: ${r.xulosa_ru}${r.tavsiya_ru ? `\nРекомендовано: ${r.tavsiya_ru}.` : ''}`} />
                </div>
              </div>
            : <span className="text-muted-foreground">Ўлчамларни ёзинг — хулоса ва бланка қатори ўзи тузилади</span>}
          </div>
        </div>
      )}

      {patientId && (past.length > 0 || histLoading) && (
        <Collapsible open={histOpen} onOpenChange={setHistOpen} className="border-t">
          <div className="flex items-center gap-2 px-4 py-2">
            <History className="size-4 text-muted-foreground" aria-hidden />
            <span className="flex-1 text-[13px] font-medium">Олдинги УЗИ кўриклари</span>
            <Badge variant="secondary">{past.length}</Badge>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Янгилаш" disabled={histLoading} onClick={() => void loadHist(patientId)}>
              <RefreshCw className={cn(histLoading && 'animate-spin')} aria-hidden />
            </Button>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={histOpen ? 'Йиғиш' : 'Очиш'}>
                <ChevronDown className={cn('transition-transform', histOpen && 'rotate-180')} aria-hidden />
              </Button>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent className="space-y-2 px-4 pb-3">
            {past.map((h) => (
              <div key={h.episodeId} className="rounded-lg border px-3 py-2 text-sm">
                <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{when(h.visitAt)}</span>
                  <span>{h.seq}-қабул</span>
                  {h.hajm != null && <Badge variant="outline">ҳажм {fmt(h.hajm)} мл</Badge>}
                  {h.tirads != null && <Badge variant={h.tirads >= 4 ? 'destructive' : 'secondary'}>TI-RADS {h.tirads}</Badge>}
                  {h.tab && <Badge variant="destructive">ТАБ</Badge>}
                </div>
                <div><b>ХУЛОСА:</b> {h.xulosa}</div>
                {h.tavsiya && <div className="text-muted-foreground"><b>Тавсия:</b> {h.tavsiya}.</div>}
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
