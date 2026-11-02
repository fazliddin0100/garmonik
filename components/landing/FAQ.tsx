'use client';

import FadeIn from '@/components/landing/FadeIn';
import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';

const ITEMS = [
  {
    q: 'Qabulga oldindan yozilish shartmi?',
    a: 'Ha, onlayn bron yoki call-markaz orqali yozilish tavsiya etiladi. Bu kutish vaqtini qisqartiradi.',
  },
  {
    q: 'Tahlil natijalari qachon tayyor bo‘ladi?',
    a: 'Ko‘pchilik tahlillar shu kuni, ayrim kompleks tekshiruvlar 1–2 ish kunida tayyor bo‘ladi.',
  },
  {
    q: 'Narxlar shaffofmi?',
    a: 'Ha. Har bir xizmat narxi oldindan aytiladi. Yashirin to‘lovlar yo‘q.',
  },
  {
    q: 'Bolalar uchun alohida sharoit bormi?',
    a: 'Pediatriya bo‘limida bolalarga mos muhit, yumshoq yondashuv va ota-onalar uchun maslahat mavjud.',
  },
  {
    q: 'Sug‘urta qabul qilinadimi?',
    a: 'Hamkor sug‘urta kompaniyalari ro‘yxatini call-markazdan bilib olishingiz mumkin.',
  },
] as const;

export default function FAQ() {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="relative py-16 md:py-24">
      <div className="cl-container max-w-3xl">
        <FadeIn className="text-center">
          <span className="cl-section-label">FAQ</span>
          <h2 className="mt-4 text-3xl font-extrabold text-[var(--text)] sm:text-4xl">Tez-tez so‘raladigan savollar</h2>
        </FadeIn>

        <div className="mt-8 space-y-3">
          {ITEMS.map((item, index) => {
            const isOpen = open === index;
            const panelId = `${baseId}-panel-${index}`;
            const buttonId = `${baseId}-button-${index}`;
            return (
              <FadeIn key={item.q} delay={index * 0.03}>
                <div className="cl-card overflow-hidden">
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : index)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-base font-bold text-[var(--text)] focus-visible:outline-3 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-[-2px]"
                    >
                      {item.q}
                      <ChevronDown className={`size-5 shrink-0 text-[var(--accent-1)] transition ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="border-t border-[color-mix(in_srgb,var(--accent-2)_16%,white)] px-5 pb-4 pt-3 text-sm leading-6 text-[var(--muted)]"
                  >
                    {item.a}
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
