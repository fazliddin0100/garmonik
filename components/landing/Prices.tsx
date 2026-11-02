'use client';

import FadeIn from '@/components/landing/FadeIn';
import { Check } from 'lucide-react';

const PLANS = [
  {
    name: 'Konsultatsiya',
    price: '180 000',
    popular: false,
    items: ['Shifokor ko‘rigi', 'Dastlabki tashxis', 'Tavsiyalar varaqasi'],
  },
  {
    name: 'Check-up Light',
    price: '650 000',
    popular: true,
    items: ['Asosiy tahlillar', 'Terapevt + endokrinolog', 'Natija izohi', 'SMS eslatma'],
  },
  {
    name: 'Check-up Full',
    price: '1 250 000',
    popular: false,
    items: ['Kengaytirilgan tahlillar', '3 mutaxassis', 'Yillik reja', 'Prioritet navbat'],
  },
] as const;

export default function Prices() {
  return (
    <section id="narxlar" className="relative bg-[var(--surface)] py-16 md:py-24">
      <div className="cl-container">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <span className="cl-section-label">Narxlar</span>
          <h2 className="mt-4 text-3xl font-extrabold text-[var(--text)] sm:text-4xl">Shaffof va tushunarli paketlar</h2>
          <p className="mt-3 text-base leading-7 text-[var(--muted)]">Narxlar orientir sifatida. Aniq summa qabulda tasdiqlanadi.</p>
        </FadeIn>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {PLANS.map((plan, index) => (
            <FadeIn key={plan.name} delay={index * 0.06}>
              <article className={`cl-card relative h-full p-6 ${plan.popular ? 'ring-2 ring-[var(--accent-1)]' : ''}`}>
                {plan.popular ? (
                  <span className="absolute -top-3 right-5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white" style={{ background: 'var(--grad-warm)' }}>
                    Mashhur
                  </span>
                ) : null}
                <h3 className="font-display text-xl font-bold text-[var(--text)]">{plan.name}</h3>
                <p className="mt-4 font-display text-3xl font-extrabold text-[var(--primary)]">
                  {plan.price}
                  <span className="ml-1 text-sm font-semibold text-[var(--muted)]">so‘m</span>
                </p>
                <ul className="mt-5 space-y-2.5">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-[var(--text)]">
                      <Check className="mt-0.5 size-4 shrink-0 text-[var(--accent-1)]" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <a href="#bron" className={`cl-btn mt-6 w-full ${plan.popular ? 'cl-btn-primary' : 'cl-btn-secondary'}`}>
                  Tanlash
                </a>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
