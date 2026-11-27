'use client';

/**
 * Tezkor 5.9: «Аввалдан даволанади (тасдиқланган ташхис)» тугмалари.
 *
 * Tezkor (tezkor_ui.js) ўзи inline-стилли тугмалар чиқаради — сайтда улар ўрнига шу shadcn компоненти
 * ишлайди (window.GARMONIK_TASDIQ). Тугма «Мавжуд касалликлар ва ҳозир қабул қилаётган дорилари»
 * (name="chronic") майдонига «Тасдиқланган ташхис: …» қаторини қўшади ёки олиб ташлайди. Майдон
 * бошқа майдонлар каби эпизод снимкасида базага сақланади; Tezkor шу қатордан протоколни танлайди.
 * Рўйхат Tezkor нинг ўзидан олинади (window.TEZ_TASDIQ) — янги версияда ўзгарса, шу ерда ҳам ўзгаради.
 */

import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Check, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type TasdiqItem = [name: string, text: string, protocolId: string];

declare global {
  interface Window {
    TEZ_TASDIQ?: unknown;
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

function field(): HTMLTextAreaElement | HTMLInputElement | null {
  return document.querySelector<HTMLTextAreaElement | HTMLInputElement>('#f [name="chronic"]');
}

const base = (text: string) => text.split(' (')[0].trim().toLowerCase();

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
    if (!on) {
      el.focus();
      const i = el.value.lastIndexOf('…');
      if (i >= 0) el.setSelectionRange(i, i + 1);
    }
  }, []);

  if (!list.length) return null;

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
              onClick={() => toggle(item)}
              className={cn('rounded-full px-2.5', !on && 'text-foreground')}>
              {on ? <Check aria-hidden /> : <Plus aria-hidden />}
              {item[0]}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
