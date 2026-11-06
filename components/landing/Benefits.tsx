'use client';

import FadeIn from '@/components/landing/FadeIn';
import { Clock3, HeartHandshake, ShieldCheck, WalletCards } from 'lucide-react';

const BENEFITS = [
  { icon: Clock3, value: '15 daq', title: 'Tezkor qabul', desc: 'Navbatni onlayn boshqaramiz — ortiqcha kutish bo‘lmaydi.' },
  { icon: ShieldCheck, value: '100%', title: 'Xavfsiz protokol', desc: 'Sterillik, litsenziya va shaffof tibbiy jarayonlar.' },
  { icon: WalletCards, value: '0% yashirin', title: 'Aniq narxlar', desc: 'Xizmat narxi oldindan aytiladi, qo‘shimcha to‘lov yo‘q.' },
  { icon: HeartHandshake, value: '24/7', title: 'Doimiy aloqa', desc: 'Call-markaz va shifokor kuzatuvi bir platformada.' },
] as const;

export default function Benefits() {
  return (
    <section id="biz-haqimizda" className="relative py-16 md:py-24">
      <div className="cl-blob right-0 top-10 size-64 bg-[var(--accent-2)] opacity-20" />
      <div className="cl-container relative z-10">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <span className="cl-section-label">Nima uchun biz</span>
          <h2 className="mt-4 text-3xl font-extrabold text-[var(--text)] sm:text-4xl">Bemorga qulay, oilaga ishonchli</h2>
          <p className="mt-3 text-base leading-7 text-[var(--muted)]">Klinika sifatini raqamlar bilan o‘lchaymiz — vaqt, xavfsizlik, narx va aloqa.</p>
        </FadeIn>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {BENEFITS.map((item, index) => {
            const Icon = item.icon;
            return (
              <FadeIn key={item.title} delay={index * 0.05}>
                <article className="cl-card h-full p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="cl-icon grid size-12 place-items-center rounded-2xl text-white shadow-lg shadow-[color-mix(in_srgb,var(--primary)_30%,transparent)]" style={{ background: 'var(--grad-warm)' }}>
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <p className="font-display text-2xl font-extrabold text-[var(--primary)]">{item.value}</p>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[var(--text)]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.desc}</p>
                </article>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
