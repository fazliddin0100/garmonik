'use client';

/**
 * «Туғилган йили» майдони ёнидаги календар (shadcn/ui Calendar + Popover).
 *
 * Майдоннинг ўзи (`name="byear"`) ўзгармайди: шифокор йилни қўлда ёзиши ҳам мумкин.
 * Календардан сана танланса — майдонга йил ёзилади ва `input`/`change` ҳодисалари юборилади,
 * шунда дастур (ёш ҳисоби, автоматик сақлаш) қўлда ёзилгандагидек ишлайди.
 */

import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { uzCyrl } from 'react-day-picker/locale';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

type Props = { inputName: string };

function readYear(name: string): number | null {
  const el = document.querySelector<HTMLInputElement>(`form#f input[name="${name}"]`);
  const y = Number.parseInt(el?.value ?? '', 10);
  return Number.isFinite(y) && y > 1900 && y <= new Date().getFullYear() ? y : null;
}

export default function BirthYearPicker({ inputName }: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date>(() => new Date(1980, 0, 1));
  const [selected, setSelected] = useState<Date | undefined>();
  const today = new Date();

  const onOpenChange = (next: boolean) => {
    if (next) {
      const y = readYear(inputName);
      if (y) {
        const keep = selected && selected.getFullYear() === y ? selected : new Date(y, 0, 1);
        setMonth(keep);
        setSelected(selected && selected.getFullYear() === y ? selected : undefined);
      }
    }
    setOpen(next);
  };

  const pick = (d: Date | undefined) => {
    if (!d) return;
    setSelected(d);
    const el = document.querySelector<HTMLInputElement>(`form#f input[name="${inputName}"]`);
    if (el) {
      el.value = String(d.getFullYear());
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.focus();
    }
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Календардан танлаш" title="Календардан танлаш">
          <CalendarDays aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <Calendar
          mode="single"
          captionLayout="dropdown"
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          onSelect={pick}
          startMonth={new Date(1920, 0)}
          endMonth={today}
          disabled={{ after: today }}
          weekStartsOn={1}
          locale={uzCyrl}
        />
      </PopoverContent>
    </Popover>
  );
}
