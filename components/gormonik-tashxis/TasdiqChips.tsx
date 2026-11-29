'use client';

/**
 * Tezkor 5.9: «Аввалдан даволанади (тасдиқланган ташхис)» тугмалари.
 *
 * Tezkor (tezkor_ui.js) ўзи inline-стилли тугмалар чиқаради — сайтда улар ўрнига шу shadcn компоненти
 * ишлайди (window.GARMONIK_TASDIQ). Тугма «Мавжуд касалликлар ва ҳозир қабул қилаётган дорилари»
 * (name="chronic") майдонига «Тасдиқланган ташхис: …» қаторини қўшади ёки олиб ташлайди. Майдон
 * бошқа майдонлар каби эпизод снимкасида базага сақланади; Tezkor шу қатордан протоколни танлайди.
 * Рўйхат Tezkor нинг ўзидан олинади (window.TEZ_TASDIQ) — янги версияда ўзгарса, шу ерда ҳам ўзгаради.
 * Tezkor 5.9.4+: касаллик танланганда унинг тайёр дори номлари (window.TEZ_TASDIQ_D) чиқади — босилган дори
 * шу касалликнинг «Тасдиқланган ташхис: …» қаторига қўшилади (номи тўғри ёзилади, Tezkor уни танийди).
 */

import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Check, Pill, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type TasdiqItem = [name: string, text: string, protocolId: string];

declare global {
  interface Window {
    TEZ_TASDIQ?: unknown;
    TEZ_TASDIQ_D?: unknown;
    GARMONIK_TASDIQ?: boolean;
  }
}

export const TASDIQ_PREFIX = 'Тасдиқланган ташхис: ';

/** window.TEZ_TASDIQ ни текшириб, фақат тўғри шаклдаги қаторларни қайтаради. */
export function readTasdiqList(): TasdiqItem[] {
  const raw = typeof window === 'undefined' ? null : window.TEZ_TASDIQ;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (x): x is TasdiqItem =>
        Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' && x[0].length <= 60 && x[1].length <= 200,
    )
    .slice(0, 40);
}

/** window.TEZ_TASDIQ_D: касаллик номи → тайёр дори номлари (масалан «Эутирокс … мкг эрталаб»). */
export function readTasdiqDrugs(): Record<string, string[]> {
  const raw = typeof window === 'undefined' ? null : window.TEZ_TASDIQ_D;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 60)) {
    if (k.length > 60 || !Array.isArray(v)) continue;
    const list = v.filter((d): d is string => typeof d === 'string' && d.length > 0 && d.length <= 80).slice(0, 30);
    if (list.length) out[k] = list;
  }
  return out;
}

function field(): HTMLTextAreaElement | HTMLInputElement | null {
  return document.querySelector<HTMLTextAreaElement | HTMLInputElement>('#f [name="chronic"]');
}

const base = (text: string) => text.split(' (')[0].trim().toLowerCase();
const isTasdiqLine = (l: string) => l.trim().toLowerCase().startsWith(TASDIQ_PREFIX.trim().toLowerCase());
/** Дори номининг ўзгармас қисми («Эутирокс … мкг» → «эутирокс»): қаторда борлигини текшириш учун. */
const drugKey = (d: string) => d.split('…')[0].trim().toLowerCase();
/** Қаторнинг шифокор қўшган қисми: тайёр шаблон («…: Гипотиреоз (Эутирокс … мкг)») олиб ташланади,
 *  акс ҳолда шаблондаги дори номи «қўшилган» деб ҳисобланиб, тугма ёпилиб қоларди. */
function addedPart(line: string, item: TasdiqItem): string {
  const l = line.trim().toLowerCase();
  const tpl = (TASDIQ_PREFIX + item[1]).toLowerCase();
  return l.startsWith(tpl) ? l.slice(tpl.length) : l.replace(base(item[1]), '');
}

/** Майдон матнидаги «Тасдиқланган ташхис:» қаторига мос тугма борми. */
function isOn(value: string, item: TasdiqItem) {
  const k = base(item[1]);
  return value
    .split('\n')
    .some((l) => l.trim().toLowerCase().startsWith(TASDIQ_PREFIX.trim().toLowerCase()) && l.toLowerCase().includes(k));
}

export default function TasdiqChips() {
  const [list, setList] = useState<TasdiqItem[]>([]);
  const [value, setValue] = useState('');
  const [drugs, setDrugs] = useState<Record<string, string[]>>({});
  /** Охирги танланган касаллик — унинг дори номлари кўрсатилади. */
  const [active, setActive] = useState<string | null>(null);

  // Tezkor ўз тугмаларини чиқармасин
  useEffect(() => {
    window.GARMONIK_TASDIQ = true;
  }, []);

  // Tezkor файллари кейинроқ юкланади — рўйхат пайдо бўлгунча кутамиз (20 с гача)
  useEffect(() => {
    let n = 0;
    const t = window.setInterval(() => {
      const l = readTasdiqList();
      if (l.length || ++n > 40) {
        setList(l);
        setDrugs(readTasdiqDrugs());
        window.clearInterval(t);
      }
    }, 500);
    return () => window.clearInterval(t);
  }, []);

  // Майдон қўлда ёзилганда ёки қабул қайта очилганда (дастур қийматни ўзи қўяди) ҳолатни янгилаш
  useEffect(() => {
    const sync = () => setValue(field()?.value ?? '');
    sync();
    const onInput = (e: Event) => {
      if ((e.target as HTMLElement | null)?.getAttribute?.('name') === 'chronic') sync();
    };
    document.addEventListener('input', onInput);
    const t = window.setInterval(sync, 1000);
    return () => {
      document.removeEventListener('input', onInput);
      window.clearInterval(t);
    };
  }, []);

  const toggle = useCallback((item: TasdiqItem) => {
    const el = field();
    if (!el) return;
    const line = TASDIQ_PREFIX + item[1];
    const k = base(item[1]);
    const lines = el.value.replace(/\s+$/, '').split('\n');
    const on = lines.some((l) => l.trim().toLowerCase().startsWith(TASDIQ_PREFIX.trim().toLowerCase()) && l.toLowerCase().includes(k));
    const next = on
      ? lines.filter((l) => !(l.trim().toLowerCase().startsWith(TASDIQ_PREFIX.trim().toLowerCase()) && l.toLowerCase().includes(k)))
      : [...lines.filter((l) => l.trim()), line];
    el.value = next.join('\n').replace(/^\n+/, '');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    setValue(el.value);
    setActive(on ? null : item[0]);
    if (!on) {
      el.focus();
      const i = el.value.lastIndexOf('…');
      if (i >= 0) el.setSelectionRange(i, i + 1);
    }
  }, []);

  /** Дори номини шу касалликнинг «Тасдиқланган ташхис: …» қатори охирига қўшади (иккинчи марта қўшилмайди). */
  const addDrug = useCallback((item: TasdiqItem, drug: string) => {
    const el = field();
    if (!el) return;
    const k = base(item[1]);
    const lines = el.value.split('\n');
    let i = lines.findIndex((l) => isTasdiqLine(l) && l.toLowerCase().includes(k));
    if (i < 0) {
      lines.push(TASDIQ_PREFIX + item[1]);
      i = lines.length - 1;
    }
    if (addedPart(lines[i], item).includes(drugKey(drug))) return;
    const v = lines[i].replace(/\s+$/, '');
    lines[i] = v + (/[:(]$/.test(v) ? ' ' : '; ') + drug;
    el.value = lines.join('\n');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    setValue(el.value);
    el.focus();
    const end = lines.slice(0, i + 1).join('\n').length;
    const dot = el.value.lastIndexOf('…', end);
    if (dot >= end - lines[i].length) el.setSelectionRange(dot, dot + 1);
  }, []);

  if (!list.length) return null;

  const activeItem = active ? list.find((x) => x[0] === active) : undefined;
  const activeOn = activeItem ? isOn(value, activeItem) : false;
  const activeDrugs = activeItem && activeOn ? drugs[activeItem[0]] ?? [] : [];
  const activeRaw = activeItem ? value.split('\n').find((l) => isTasdiqLine(l) && l.toLowerCase().includes(base(activeItem[1]))) : undefined;
  const activeLine = activeItem && activeRaw ? addedPart(activeRaw, activeItem) : '';

  return (
    <div id="tasdiqBox" className="mb-2.5 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-3" role="group" aria-labelledby="tasdiqTitle">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span id="tasdiqTitle" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
          <BadgeCheck className="size-4" aria-hidden />
          Аввалдан даволанади (тасдиқланган ташхис)
        </span>
        <span className="text-xs text-muted-foreground">
          босинг ва «…» ни тўлдиринг — янги шикоят шу касаллик фонида дифференциал қилинади
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {list.map((item) => {
          const on = isOn(value, item);
          return (
            <Button
              key={item[0]}
              type="button"
              size="xs"
              variant={on ? 'default' : 'outline'}
              aria-pressed={on}
              title={TASDIQ_PREFIX + item[1]}
              onClick={() => (on && active !== item[0] && drugs[item[0]]?.length ? setActive(item[0]) : toggle(item))}
              className={cn('rounded-full px-2.5', !on && 'text-foreground')}>
              {on ? <Check aria-hidden /> : <Plus aria-hidden />}
              {item[0]}
            </Button>
          );
        })}
      </div>
      {activeItem && activeDrugs.length > 0 && (
        <div className="mt-2.5 border-t border-dashed border-primary/25 pt-2.5" role="group" aria-labelledby="tasdiqDoriTitle">
          <div id="tasdiqDoriTitle" className="mb-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
            <Pill className="size-3.5" aria-hidden />
            {activeItem[0]} — дори номи <span className="font-normal text-muted-foreground">(тўғри ёзилади, «…» ни тўлдиринг)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeDrugs.map((d) => {
              const has = activeLine.includes(drugKey(d));
              return (
                <Button
                  key={d}
                  type="button"
                  size="xs"
                  variant={has ? 'secondary' : 'outline'}
                  aria-pressed={has}
                  disabled={has}
                  onClick={() => addDrug(activeItem, d)}
                  className="rounded-full px-2.5 font-normal text-foreground">
                  {has ? <Check aria-hidden /> : <Plus aria-hidden />}
                  {d}
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
