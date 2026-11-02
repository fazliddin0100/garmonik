'use client';

import FadeIn from '@/components/landing/FadeIn';
import { Phone, ShieldCheck, Sparkles, Users } from 'lucide-react';

const BADGES = [
  { icon: Sparkles, label: '12+ yil tajriba' },
  { icon: Users, label: '48 000+ bemor' },
  { icon: ShieldCheck, label: '32 malakali shifokor' },
] as const;

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-24 md:pt-28">
      <div className="cl-blob -left-16 top-20 size-56 bg-[var(--accent-1)] opacity-30 md:size-72" />
      <div className="cl-blob right-[-4rem] top-32 size-64 bg-[var(--accent-3)] opacity-25 md:size-80" />
      <div className="cl-blob bottom-10 left-1/3 size-52 bg-[var(--highlight)] opacity-35" />

      <div className="cl-container relative z-10 grid items-center gap-10 pb-16 pt-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:pb-24">
        <FadeIn>
          <span className="cl-section-label">Zamonaviy xususiy klinika</span>
          <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.08] text-[var(--text)] sm:text-5xl lg:text-[3.4rem]">
            Sog‘ligingiz uchun{' '}
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'var(--grad-warm)' }}>
              yorqin va ishonchli
            </span>{' '}
            tibbiy yordam
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg">
            Endokrinologiya, diagnostika va oilaviy tibbiyot — bir joyda. Qulay muhit, tezkor qabul va shaffof narxlar.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#bron" className="cl-btn cl-btn-primary">
              Qabulga yozilish
            </a>
            <a href="tel:+998901234567" className="cl-btn cl-btn-secondary">
              <Phone className="size-4" aria-hidden="true" />
              Bizga qo‘ng‘iroq qiling
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2.5">
            {BADGES.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--primary)_14%,white)] bg-white/90 px-3 py-2 text-sm font-semibold text-[var(--text)] shadow-sm"
              >
                <span className="grid size-7 place-items-center rounded-full text-white" style={{ background: 'var(--grad-warm)' }}>
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </FadeIn>

        <FadeIn delay={0.12} className="relative">
          <div className="relative overflow-hidden rounded-[2rem] border border-[color-mix(in_srgb,var(--accent-1)_25%,white)] bg-[var(--surface)] p-5 shadow-[0_30px_60px_-28px_rgba(109,40,217,0.35)] sm:p-7">
            <div className="absolute -right-8 -top-8 size-36 rounded-full bg-[var(--accent-2)]/30 blur-2xl" />
            <div className="absolute -bottom-10 left-8 size-40 rounded-full bg-[var(--accent-3)]/25 blur-2xl" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[var(--primary)] via-[var(--accent-3)] to-[var(--accent-1)] p-6 text-white">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/80">Bugun ochiq</p>
              <h2 className="font-display mt-3 text-3xl font-extrabold leading-tight">Sog‘lom hayot — shu yerdan boshlanadi</h2>
              <p className="mt-4 max-w-xs text-sm leading-6 text-white/85">
                Birinchi konsultatsiya uchun onlayn bron qiling. Natijalar va tavsiyalar bir platformada.
              </p>
              <div className="mt-auto absolute inset-x-6 bottom-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
                  <p className="text-2xl font-extrabold">15 daq</p>
                  <p className="text-xs text-white/80">O‘rtacha kutish</p>
                </div>
                <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
                  <p className="text-2xl font-extrabold">24/7</p>
                  <p className="text-xs text-white/80">Call-markaz</p>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
