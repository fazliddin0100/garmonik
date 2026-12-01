'use client';

/**
 * Тезкор бланкасидаги «+ Томчи / укол», «+ БАД», «+ Базадан дори» рўйхатларига қидирув.
 *
 * Асл tezkor_ui.js бу рўйхатларни оддий <select> қилиб чизади (узун рўйхатда дорини топиш қийин).
 * Вендор файли ўзгартирилмайди: шу компонент саҳифада пайдо бўлган ҳар бир шундай <select> нинг
 * ўрнига shadcn қидирувли тугма (Popover + Command) қўяди. Дори танланганда <select> нинг қиймати
 * ўрнатилиб, change ҳодисаси юборилади — қолганини Тезкорнинг ўзи бажаради (режага қўшиш, қайта чизиш).
 * Рўйхат ҳар сафар <select> нинг ўзидан олинади, демак Тезкор фильтрлари (жинс, ишлатилмайдиган
 * дорилар) сақланади. Кирилл ёки лотинча ёзиш мумкин («metformin» ҳам, «метформин» ҳам топилади).
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const IDS = ['tzTom', 'tzBad', 'tzAny'] as const;
const HOST_ATTR = 'data-gt-drugpick';

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'q',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ў: 'o', ф: 'f', х: 'x', ҳ: 'h', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
};
const latin = (s: string) => s.toLowerCase().split('').map((c) => CYR[c] ?? c).join('');

type Pick = { id: string; key: string; host: HTMLElement; select: HTMLSelectElement };
let seq = 0;
const hostKey = new WeakMap<HTMLElement, string>();
type Opt = { value: string; label: string };

function DrugPicker({ select }: { select: HTMLSelectElement }) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<Opt[]>([]);
  const title = select.options[0]?.textContent?.trim() || '+ Дори';

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setOpts(
            [...select.options]
              .filter((x) => x.value)
              .map((x) => ({ value: x.value, label: (x.textContent || x.value).trim() })),
          );
        }
        setOpen(o);
      }}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gt-drugpick h-8 justify-between gap-1.5 font-medium" aria-expanded={open}>
          {title}
          <ChevronsUpDown className="size-3.5 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[22rem] max-w-[calc(100vw-2rem)] p-0">
        <Command
          filter={(value, search, keywords) => {
            // аниқ мос келиш: ҳар бир сўз номда (кирилл ёки лотин ёзувида) бўлсин — тахминий мосликлар чиқмайди
            const hay = `${value} ${(keywords ?? []).join(' ')}`.toLowerCase();
            const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
            return words.every((w) => hay.includes(w) || hay.includes(latin(w))) ? 1 : 0;
          }}>
          <CommandInput placeholder="Дорини қидиринг…" />
          <CommandList className="max-h-72">
            <CommandEmpty>Топилмади</CommandEmpty>
            {opts.map((o) => (
              <CommandItem
                key={o.value}
                value={`${o.label} ${o.value}`}
                keywords={[latin(o.label), o.value]}
                onSelect={() => {
                  setOpen(false);
                  select.value = o.value;
                  select.dispatchEvent(new Event('change', { bubbles: true }));
                }}>
                {o.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default function TezkorDrugSearch() {
  const [picks, setPicks] = useState<Pick[]>([]);

  useEffect(() => {
    let queued = false;
    const scan = () => {
      queued = false;
      const next: Pick[] = [];
      for (const id of IDS) {
        const select = document.getElementById(id);
        if (!(select instanceof HTMLSelectElement)) continue;
        let host = select.previousElementSibling as HTMLElement | null;
        if (!host || !host.hasAttribute(HOST_ATTR)) {
          host = document.createElement('span');
          host.setAttribute(HOST_ATTR, id);
          host.style.display = 'inline-flex';
          select.before(host);
        }
        select.style.display = 'none';
        if (!hostKey.has(host)) hostKey.set(host, `${id}-${++seq}`);
        next.push({ id, key: hostKey.get(host)!, host, select });
      }
      setPicks((prev) =>
        prev.length === next.length && prev.every((p, i) => p.host === next[i].host && p.select === next[i].select) ? prev : next,
      );
    };
    // Тезкор панели ҳар ўзгаришда қайта чизилади — янги <select> ларни экранга чиқишидан олдин алмаштирамиз
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      queueMicrotask(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    scan();
    return () => {
      mo.disconnect();
    };
  }, []);

  return <>{picks.map((p) => createPortal(<DrugPicker select={p.select} />, p.host, p.key))}</>;
}
