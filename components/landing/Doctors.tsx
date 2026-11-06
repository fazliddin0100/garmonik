'use client';

import FadeIn from '@/components/landing/FadeIn';
import { Star } from 'lucide-react';

const DOCTORS = [
  { name: 'Dr. Madina Karimova', specialty: 'Endokrinolog', years: '14 yil', tone: 'from-[#0a2230] to-[#0b8379]' },
  { name: 'Dr. Jasur Aliyev', specialty: 'Terapevt', years: '11 yil', tone: 'from-[#0c4a6e] to-[#0b9bc2]' },
  { name: 'Dr. Nilufar Rahimova', specialty: 'Pediatr', years: '9 yil', tone: 'from-[#064e3b] to-[#10b981]' },
  { name: 'Dr. Bobur Umarov', specialty: 'Kardiolog', years: '16 yil', tone: 'from-[#1e1b4b] to-[#4f46e5]' },
] as const;

export default function Doctors() {
  return (
    <section id="shifokorlar" className="relative bg-[var(--surface)] py-16 md:py-24">
      <div className="cl-container">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <span className="cl-section-label">Shifokorlar</span>
          <h2 className="mt-4 text-3xl font-extrabold text-[var(--text)] sm:text-4xl">Tajribali mutaxassislar jamoasi</h2>
          <p className="mt-3 text-base leading-7 text-[var(--muted)]">Har bir shifokor — bemorga vaqt ajratadi, tushuntiradi va kuzatib boradi.</p>
        </FadeIn>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {DOCTORS.map((doctor, index) => (
            <FadeIn key={doctor.name} delay={index * 0.05}>
              <article className="cl-card group overflow-hidden p-3">
                <div className={`relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-gradient-to-br ${doctor.tone}`}>
                  <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgb(255_255_255/0.25)_1px,transparent_1px)] [background-size:16px_16px]" />
                  <span className="absolute left-1/2 top-[38%] grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/15 font-display text-3xl font-extrabold text-white ring-1 ring-white/25 backdrop-blur transition-transform duration-500 group-hover:scale-110">
                    {doctor.name.replace('Dr. ', '').split(' ').map((part) => part[0]).join('')}
                  </span>
                  <div className="absolute inset-0 flex items-end p-4">
                    <div className="w-full rounded-2xl bg-white/15 p-3 text-white backdrop-blur-md">
                      <p className="font-display text-lg font-bold leading-tight">{doctor.name}</p>
                      <p className="mt-1 text-sm text-white/85">{doctor.specialty}</p>
                    </div>
                  </div>
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[var(--primary-deep)]">
                    <Star className="size-3 fill-[var(--highlight)] text-[var(--highlight)]" aria-hidden="true" />
                    4.9
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-2 py-4">
                  <p className="text-sm font-semibold text-[var(--muted)]">{doctor.years} tajriba</p>
                  <a href="#bron" className="cl-btn cl-btn-primary !px-3 !py-2 text-xs">
                    Bron qilish
                  </a>
                </div>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
