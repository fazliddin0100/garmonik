'use client';

/**
 * Шифокор кабинети: «Ҳамшира анамнези» (Tezkor 5.12 · hamshira_anamnez.html 4.1, 10_HAMSHIRA_ANAMNEZ.txt).
 *
 *  - Бемор картаси очиқ бўлса — шу беморга ҳамшира юборган анамнезлар (янгиси олдин);
 *  - бемор ҳали очилмаган бўлса — охирги кунларда юборилган, картага боғланмаганлар («Очиш»).
 *
 * «Формага қўшиш»: ҳамшира тўлдирган майдонлар қабул формасига ўтади — БЎШ майдонга ёзилади,
 * тўла бўлса устига ёзилмайди (шикоят ва объектив кўрикка «Ҳамшира анамнези:» деб пастига қўшилади).
 * «Диабет асоратлари» модули майдонлари (монофиламент, вибрация, оёқ пульси …) ҳам тўлдирилади.
 * Ҳаёт анамнези шикоят майдонига ЁЗИЛМАЙДИ — фақат шу картада (data-anam="hamshira"): Тезкор формадаги
 * ҳамма textarea ни ўқийди ва «оилада диабет» кабиларни беморнинг ўз касаллиги деб олиши мумкин.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown, ClipboardCheck, FileInput, Link2, NotebookPen, RefreshCw, Siren, Unlink, UserRoundSearch,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { TashxisHub } from '@/lib/gormonik-tashxis/bridge';
import { cn } from '@/lib/utils';

type Obj = Record<string, unknown>;
type Doc = {
  id: string;
  tur: 'hamshira_qabul' | 'hamshira_kuzatuv';
  patientId: string | null;
  createdAt: string;
  createdByName: string;
  linkedAt: string | null;
  appliedAt: string | null;
  qizilSoni: number;
  payload: Obj;
};

const API = '/api/doctor/gormonik-tashxis/hamshira';
const s = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim();
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const when = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/* ------------------------------ Формага ёзиш ------------------------------ */

type FieldEl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const fieldOf = (name: string) => document.querySelector<FieldEl>(`#f [name="${name}"]`);

function fire(el: FieldEl) {
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Бўш майдонга ёзади; `append` бўлса тўла майдоннинг пастига қўшади (такрорланмайди). true — ўзгарди. */
function put(name: string, value: string, append?: 'line' | 'semi'): boolean {
  const el = fieldOf(name);
  const v = value.trim();
  if (!el || !v) return false;
  const cur = el.value.trim();
  if (!cur) {
    if (el instanceof HTMLSelectElement && ![...el.options].some((o) => o.value === v)) return false;
    el.value = v;
  } else if (append && !cur.includes(v.slice(0, 60))) {
    el.value = append === 'line' ? `${cur}\n\nҲамшира анамнези:\n${v}` : `${cur}; ${v}`;
  } else {
    return false;
  }
  fire(el);
  return true;
}

/** Ҳамшира дастуридаги модул ёрлиғи → «Диабет асоратлари» модули майдони ва жавоблар мослиги. */
const MODUL: Record<string, { n: string; map?: Record<string, string> }> = {
  'Монофиламент 10 г': { n: 'dm_mono', map: { сезади: 'норма', пасайган: 'пасайган', сезмайди: 'йўқ' } },
  'Вибрация 128 Гц': { n: 'dm_vibr', map: { норма: 'норма', пасайган: 'пасайган', сезмайди: 'йўқ' } },
  'Оёқ пульси (товон, тўпиқ)': { n: 'dm_pulse', map: { норма: 'норма', сусайган: 'сусайган', йўқ: 'йўқ' } },
  'Ҳозир яра': { n: 'dm_ulcer_now', map: { йўқ: 'йўқ', бор: 'бор' } },
  'Ярада инфекция белгилари': { n: 'dm_ulcer_inf', map: { йўқ: 'йўқ', бор: 'бор' } },
  'Олдин яра / ампутация': { n: 'dm_ulcer_hx', map: { йўқ: 'йўқ', бор: 'бор' } },
  'Оёқ деформацияси': { n: 'dm_deform', map: { йўқ: 'йўқ', бор: 'бор' } },
  'Кўз туби натижаси': {
    n: 'dm_eye_res',
    map: { 'ретинопатия йўқ': 'ретинопатия йўқ', нпдр: 'НПДР', ппдр: 'ППДР', 'макуляр шиш': 'макуляр шиш', 'лазер ўтказилган': 'лазер ўтказилган' },
  },
  'А/К 1, мг/ммоль': { n: 'acr' },
};

/** Ҳамшира юборган маълумотни қабул формасига ўтказади; нечта майдон тўлдирилганини қайтаради. */
function applyToForm(payload: Obj): number {
  const form = (payload.form && typeof payload.form === 'object' ? payload.form : {}) as Obj;
  let n = 0;
  // 5.19.2: такрорий кўрикдаги креатинин (cr) ҳам шифокор формасига ўтади
  for (const k of ['name', 'sex', 'byear', 'age', 'weight', 'height', 'waist', 'bp', 'pulse', 'glu', 'hba1c', 'cr', 'allergy', 'dmtype']) {
    if (put(k, s(form[k]))) n++;
  }
  if (put('complaint', s(form.complaint), 'line')) n++;
  if (put('objective', s(form.objective), 'semi')) n++;

  const modul = (payload.modul && typeof payload.modul === 'object' ? payload.modul : {}) as Obj;
  let dm = 0;
  for (const [label, raw] of Object.entries(modul)) {
    const m = MODUL[label];
    if (!m) continue;
    const v = s(raw);
    const val = m.map ? m.map[v.toLowerCase()] ?? '' : v;
    if (put(m.n, val)) {
      n++;
      if (m.n.startsWith('dm_')) dm++;
    }
  }
  // «Диабет асоратлари» мавзу модули ёқилади (майдонлари кўринсин ва Тезкор ўқисин)
  const tm = fieldOf('tm_on_dm');
  if (dm && tm instanceof HTMLInputElement && !tm.checked) {
    tm.checked = true;
    fire(tm);
  }
  return n;
}

/* ------------------------------ Кўриниш ------------------------------ */

function DocView({
  doc, onApply, onUnlink, busy,
}: {
  doc: Doc;
  onApply: (d: Doc) => void;
  onUnlink?: (d: Doc) => void;
  busy: boolean;
}) {
  const p = doc.payload;
  const qizil = arr(p.qizil).map(s).filter(Boolean);
  const asorat = arr(p.asorat).filter((x): x is Obj => !!x && typeof x === 'object');
  const ehtimol = arr(p.ehtimol).map(s).filter(Boolean);
  // xulosa — {ney, tovon, yurak, buyrak, kuz, shoshilinch}: қайси аъзода асорат топилди
  const XL: Record<string, string> = {
    ney: 'Нейропатия', tovon: 'Товон хавфи', yurak: 'Юрак-қон томир', buyrak: 'Буйрак', kuz: 'Кўз', shoshilinch: 'Шошилинч ҳолат',
  };
  const xulosa = p.xulosa && typeof p.xulosa === 'object'
    ? Object.entries(p.xulosa as Obj).filter(([k, v]) => v === true && XL[k]).map(([k]) => XL[k])
    : [];
  const form = (p.form && typeof p.form === 'object' ? p.form : {}) as Obj;
  const anamnez = s(form.anamnez);
  const complaint = s(form.complaint);
  const ballar = p.ballar && typeof p.ballar === 'object' ? Object.entries(p.ballar as Obj).filter(([, v]) => s(v)) : [];
  // Диализ беморида фистула қўли — шу қўлда босим ўлчанмайди, игна санчилмайди (ҳамшира дастуридаги xom.lab)
  const lab = (p.xom && typeof p.xom === 'object' && (p.xom as Obj).lab && typeof (p.xom as Obj).lab === 'object' ? (p.xom as Obj).lab : {}) as Obj;
  const dializ = s(lab.dializ);
  const fistula = dializ && dializ !== 'yoq' ? s(lab.fistula) : '';
  const fistulaQol = fistula === 'chap' ? 'ЧАП' : fistula === 'ong' ? 'ЎНГ' : '';

  return (
    <div className="space-y-3">
      {qizil.length > 0 && (
        <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
          <Siren aria-hidden />
          <AlertTitle>Қизил белгилар — ҳамшира шифокорни чақирган</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">{qizil.map((x) => <li key={x}>{x}</li>)}</ul>
          </AlertDescription>
        </Alert>
      )}
      {fistulaQol && (
        <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
          <Siren aria-hidden />
          <AlertTitle>Диализ бемори — фистула {fistulaQol} қўлда</AlertTitle>
          <AlertDescription>Шу қўлда қон босими ўлчанмайди, игна санчилмайди, қон олинмайди.</AlertDescription>
        </Alert>
      )}
      {xulosa.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-semibold">Скрининг хулосаси:</span>
          {xulosa.map((x) => (
            <Badge key={x} variant={x === 'Шошилинч ҳолат' ? 'destructive' : 'outline'}>{x}</Badge>
          ))}
        </div>
      )}
      {complaint && (
        <div className="text-sm">
          <div className="mb-1 font-semibold">Шикоятлар ва келиш сабаби</div>
          <p className="whitespace-pre-line text-muted-foreground">{complaint}</p>
        </div>
      )}
      {asorat.length > 0 && (
        <div className="text-sm">
          <div className="mb-1 font-semibold">Диабет асоратлари скрининги</div>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Аъзо</TableHead>
                  <TableHead>Натижа / босқич</TableHead>
                  <TableHead>Асос</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {asorat.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{s(r.o)}</TableCell>
                    <TableCell className="whitespace-normal">{s(r.n)}</TableCell>
                    <TableCell className="whitespace-normal text-muted-foreground">{s(r.a)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
      {ehtimol.length > 0 && (
        <div className="text-sm">
          <div className="mb-1 font-semibold">Анамнездан эҳтимоллар (шифокор эътиборига)</div>
          <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">{ehtimol.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {ballar.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ballar.map(([k, v]) => <Badge key={k} variant="outline" className="uppercase">{k}: {s(v)}</Badge>)}
        </div>
      )}
      {anamnez && (
        /* textarea ЭМАС: Тезкор бу матнни беморнинг ўз касаллиги деб ўқимаслиги учун */
        <div data-anam="hamshira" className="rounded-lg border border-dashed px-3 py-2 text-sm">
          <div className="mb-1 font-semibold">Ҳаёт анамнези ва бошқалар</div>
          <p className="whitespace-pre-line text-muted-foreground">{anamnez}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="button" size="sm" onClick={() => onApply(doc)} disabled={busy}>
          <FileInput aria-hidden />Формага қўшиш
        </Button>
        {onUnlink && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onUnlink(doc)} disabled={busy}>
            <Unlink aria-hidden />Бу бемор эмас
          </Button>
        )}
        <span className="text-xs text-muted-foreground">
          Бўш майдонлар тўлдирилади, тўласи устига ёзилмайди.
        </span>
      </div>
    </div>
  );
}

export default function HamshiraAnamnezCard({ hub }: { hub: TashxisHub }) {
  const [patientId, setPatientId] = useState<string | null>(hub.patient?.id ?? null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  /** Бемор картаси ҳали очилмаганда формага қўшилган анамнез — карта сақлангач унга боғланади. */
  const pendingLink = useRef<string | null>(null);

  const load = useCallback(async (pid: string | null) => {
    setLoading(true);
    try {
      const q = pid ? `?patientId=${encodeURIComponent(pid)}` : '?unlinked=1&days=3';
      const r = await fetch(API + q, { credentials: 'include', cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const list = ((await r.json()).docs ?? []) as Doc[];
      setDocs(list);
      setOpenId((cur) => (cur && list.some((d) => d.id === cur) ? cur : pid ? list[0]?.id ?? null : null));
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const patch = useCallback(async (id: string, body: Obj) => {
    const r = await fetch(`${API}/${id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.error || 'Сақланмади');
  }, []);

  // бемор картаси ўзгарганда (очилди / янги бемор сақланди / ёпилди)
  useEffect(() => {
    const sync = () => {
      const pid = hub.patient?.id ?? null;
      setPatientId((cur) => (cur === pid ? cur : pid));
    };
    sync();
    return hub.on((e) => {
      if (e.type === 'patient' || e.type === 'ready') sync();
    });
  }, [hub]);

  useEffect(() => {
    void (async () => {
      // формага қўшилган анамнез — янги очилган картага боғланади
      const link = pendingLink.current;
      if (patientId && link) {
        pendingLink.current = null;
        try {
          await patch(link, { patientId });
        } catch {
          /* кейин қўлда боғланади */
        }
      }
      await load(patientId);
    })();
  }, [patientId, load, patch]);

  const apply = async (d: Doc) => {
    setBusy(true);
    try {
      const n = applyToForm(d.payload);
      hub.emit({ type: 'change', why: 'form' });
      const pid = hub.patient?.id ?? null;
      await patch(d.id, pid && !d.patientId ? { applied: true, patientId: pid } : { applied: true });
      if (!pid) pendingLink.current = d.id;
      setMsg(n ? `${n} та майдон формага қўшилди.` : 'Формада бу маълумотлар аллақачон бор — ҳеч нарса ўзгармади.');
      await load(pid);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Хато');
    } finally {
      setBusy(false);
    }
  };

  const unlink = async (d: Doc) => {
    setBusy(true);
    try {
      await patch(d.id, { patientId: null });
      setMsg('Анамнез бу бемор картасидан олинди.');
      await load(patientId);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Хато');
    } finally {
      setBusy(false);
    }
  };

  if (!docs.length) return null;

  const title = patientId ? 'Ҳамшира анамнези' : 'Ҳамширадан келган анамнезлар';
  const desc = patientId
    ? 'Шу беморга ҳамшира тўлдирган анамнез'
    : 'Охирги 3 кун, ҳали бемор картасига боғланмаган — беморни очинг ёки «Очиш» ни босинг';

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mb-3 rounded-xl border bg-card text-card-foreground shadow-sm">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
          <NotebookPen className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">{title}</div>
          <div className="text-xs text-muted-foreground">{desc}</div>
        </div>
        <Badge variant="secondary">{docs.length}</Badge>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Янгилаш" onClick={() => void load(patientId)} disabled={loading}>
          <RefreshCw className={cn(loading && 'animate-spin')} aria-hidden />
        </Button>
        <CollapsibleTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={open ? 'Йиғиш' : 'Очиш'}>
            <ChevronDown className={cn('transition-transform', open && 'rotate-180')} aria-hidden />
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="border-t px-4 py-3">
        {msg && (
          <div role="status" className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {msg}
          </div>
        )}
        <div className="space-y-2">
          {docs.map((d) => {
            const fio = s((d.payload.bemor as Obj | undefined)?.fio);
            const isOpen = openId === d.id;
            return (
              <div key={d.id} className={cn('rounded-lg border', isOpen && 'border-emerald-300')}>
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center gap-2 px-3 py-2 text-left text-sm"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : d.id)}>
                  {patientId ?
                    <ClipboardCheck className="size-4 text-emerald-700" aria-hidden />
                  : <UserRoundSearch className="size-4 text-emerald-700" aria-hidden />}
                  <span className="font-medium">{patientId ? (d.tur === 'hamshira_kuzatuv' ? 'Такрорий кўрик' : 'Биринчи қабул') : fio || '—'}</span>
                  {!patientId && (
                    <span className="text-muted-foreground">{d.tur === 'hamshira_kuzatuv' ? 'такрорий кўрик' : 'биринчи қабул'}</span>
                  )}
                  <span className="tabular-nums text-muted-foreground">{when(d.createdAt)}</span>
                  {d.createdByName && <span className="text-muted-foreground">· {d.createdByName}</span>}
                  <span className="ml-auto flex items-center gap-1.5">
                    {d.qizilSoni > 0 && <Badge variant="destructive"><Siren aria-hidden />{d.qizilSoni}</Badge>}
                    {d.appliedAt && <Badge variant="secondary"><FileInput aria-hidden />Формага қўшилган</Badge>}
                    {patientId && d.linkedAt && <Badge variant="outline"><Link2 aria-hidden />Картада</Badge>}
                    <span className="text-xs text-emerald-700">{isOpen ? 'Йиғиш' : 'Очиш'}</span>
                  </span>
                </button>
                {isOpen && (
                  <div className="border-t px-3 py-3">
                    <DocView doc={d} onApply={apply} onUnlink={patientId ? unlink : undefined} busy={busy} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
