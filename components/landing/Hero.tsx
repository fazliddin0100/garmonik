'use client';

import FadeIn from '@/components/landing/FadeIn';
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  HeartPulse,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';

const BADGES = [
  { icon: Sparkles, value: '12+', label: 'yil tajriba' },
  { icon: Users, value: '48 000+', label: 'mamnun bemor' },
  { icon: ShieldCheck, value: '32', label: 'malakali shifokor' },
] as const;

const TRUST = ['Endokrinologiya', 'Laboratoriya', 'Pediatriya', 'Kardiologiya', 'Check-up', 'Terapiya', 'Oftalmologiya', 'Vaksinatsiya'];

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-24 md:pt-28">
      <div className="cl-grid-bg pointer-events-none absolute inset-0 -z-0" aria-hidden="true" />
      <div className="cl-blob -left-24 top-16 size-72 bg-[var(--accent-1)] opacity-25 md:size-96" />
      <div className="cl-blob right-[-6rem] top-24 size-72 bg-[var(--accent-2)] opacity-20 md:size-[26rem]" />
      <div className="cl-blob bottom-0 left-1/3 size-60 bg-[#5eead4] opacity-25" />

      <div className="cl-container relative z-10 grid items-center gap-12 pb-14 pt-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:pb-20 lg:pt-10">
        <FadeIn>
          <span className="cl-section-label">Zamonaviy xususiy klinika</span>
          <h1 className="mt-6 max-w-2xl text-[2.4rem] font-extrabold leading-[1.05] text-[var(--text)] sm:text-5xl lg:text-[3.75rem]">
            Sog‘ligingiz uchun{' '}
            <span className="text-gradient relative whitespace-nowrap">
              ishonchli
              <svg
                className="absolute -bottom-2 left-0 h-3 w-full text-[var(--accent-1)]/50"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                aria-hidden="true">
                <path d="M2 9 C 50 2, 150 2, 198 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </span>{' '}
            va zamonaviy tibbiy yordam
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg sm:leading-8">
            Endokrinologiya, diagnostika va oilaviy tibbiyot — bir joyda. Qulay muhit, tezkor qabul va shaffof narxlar.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href="#bron" className="cl-btn cl-btn-primary group">
              Qabulga yozilish
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </a>
            <a href="tel:+998901234567" className="cl-btn cl-btn-secondary">
              <Phone className="size-4" aria-hidden="true" />
              Bizga qo‘ng‘iroq qiling
            </a>
          </div>

          <ul className="mt-10 grid max-w-xl grid-cols-3 gap-3">
            {BADGES.map(({ icon: Icon, value, label }) => (
              <li
                key={label}
                className="rounded-2xl border border-[#e3eaee] bg-white/80 p-3 shadow-[0_1px_2px_rgb(15_35_52/0.04)] backdrop-blur sm:p-4">
                <span className="grid size-8 place-items-center rounded-xl bg-[var(--surface)] text-[var(--primary)]">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <p className="font-display mt-3 text-lg font-extrabold text-[var(--text)] sm:text-2xl">{value}</p>
                <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">{label}</p>
              </li>
            ))}
          </ul>
        </FadeIn>

        <FadeIn delay={0.12} className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative">
            <div
              className="relative aspect-[4/5] overflow-hidden rounded-[2rem] p-7 text-white shadow-[0_40px_80px_-32px_rgb(11_131_121/0.55)] sm:p-9"
              style={{ background: 'var(--grad-deep)' }}>
              <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(rgb(255_255_255/0.18)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(circle_at_70%_20%,black,transparent_70%)]" />
              <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-[#5eead4]/30 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-10 size-64 rounded-full bg-[#0b9bc2]/40 blur-3xl" />

              <div className="relative flex h-full flex-col">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white/90 ring-1 ring-white/15 backdrop-blur">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-300" />
                  </span>
                  Bugun ochiq · 08:00–20:00
                </span>
                <h2 className="font-display mt-6 text-3xl font-extrabold leading-tight sm:text-4xl">
                  Sog‘lom hayot — shu yerdan boshlanadi
                </h2>
                <p className="mt-4 max-w-xs text-sm leading-6 text-white/75">
                  Birinchi konsultatsiya uchun onlayn bron qiling. Natijalar va tavsiyalar bir platformada.
                </p>

                <div className="relative mx-auto mt-auto grid size-40 place-items-center sm:size-48">
                  <span className="absolute inset-0 animate-[spin_18s_linear_infinite] rounded-full border border-dashed border-white/25" />
                  <span className="absolute inset-5 rounded-full bg-white/5 ring-1 ring-white/15 backdrop-blur" />
                  <span className="relative grid size-20 place-items-center rounded-3xl bg-white text-[var(--primary)] shadow-2xl sm:size-24">
                    <HeartPulse className="size-10 sm:size-12" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/10 backdrop-blur">
                    <p className="text-2xl font-extrabold">15 daq</p>
                    <p className="text-xs text-white/70">O‘rtacha kutish</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/10 backdrop-blur">
                    <p className="text-2xl font-extrabold">24/7</p>
                    <p className="text-xs text-white/70">Call-markaz</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Suzib yuruvchi kartochkalar */}
            <div className="absolute -left-4 top-[46%] hidden animate-[float_6s_ease-in-out_infinite] items-center gap-3 rounded-2xl border border-white/70 bg-white/90 p-3 pr-4 shadow-[0_20px_40px_-20px_rgb(15_35_52/0.35)] backdrop-blur-xl sm:flex lg:-left-10">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <CalendarCheck2 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--text)]">Qabul tasdiqlandi</p>
                <p className="text-xs text-[var(--muted)]">Bugun, 14:30 · Endokrinolog</p>
              </div>
            </div>

            <div className="absolute -right-3 bottom-[27%] hidden animate-[float_7s_ease-in-out_infinite_-2s] items-center gap-3 rounded-2xl border border-white/70 bg-white/90 p-3 pr-4 shadow-[0_20px_40px_-20px_rgb(15_35_52/0.35)] backdrop-blur-xl sm:flex lg:-right-8">
              <span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-600">
                <Activity className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--text)]">Tahlil natijasi</p>
                <p className="text-xs text-[var(--muted)]">Barcha ko‘rsatkichlar me’yorda</p>
              </div>
            </div>

            <div className="absolute -top-4 right-6 hidden items-center gap-1.5 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-xs font-bold text-[var(--text)] shadow-lg sm:flex">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              4.9 · 2 300+ sharh
            </div>
          </div>
        </FadeIn>
      </div>

      {/* Yo'nalishlar lentasi */}
      <div className="relative z-10 border-y border-[#e3eaee] bg-white/70 py-4 backdrop-blur">
        <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
          <div className="cl-marquee gap-10">
            {[...TRUST, ...TRUST].map((item, index) => (
              <span key={`${item}-${index}`} className="flex shrink-0 items-center gap-3 text-sm font-semibold text-[var(--muted)]">
                <span className="size-1.5 rounded-full bg-[var(--accent-1)]" aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
