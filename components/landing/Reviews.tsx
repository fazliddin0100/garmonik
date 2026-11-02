'use client';

import FadeIn from '@/components/landing/FadeIn';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { useState } from 'react';

const REVIEWS = [
  {
    name: 'Dilnoza A.',
    text: 'Qabul juda tez bo‘ldi. Shifokor hammasiini tushuntirdi, tahlillar bir kunda tayyor bo‘ldi. Klinika muhiti juda yoqimli!',
    role: 'Endokrinologiya',
  },
  {
    name: 'Sardor M.',
    text: 'Bolam bilan pediatrga bordik — munosabat yumshoq, navbat tartibli. Narxlar oldindan aytilgani juda yoqdi.',
    role: 'Pediatriya',
  },
  {
    name: 'Gulnora T.',
    text: 'Check-up paketi qulay: bitta kunda bir nechta tekshiruvdan o‘tdim. Natijalar ilovada ko‘rinadi.',
    role: 'Check-up',
  },
] as const;

export default function Reviews() {
  const [index, setIndex] = useState(0);
  const review = REVIEWS[index];

  function prev() {
    setIndex((value) => (value === 0 ? REVIEWS.length - 1 : value - 1));
  }

  function next() {
    setIndex((value) => (value === REVIEWS.length - 1 ? 0 : value + 1));
  }

  return (
    <section className="relative overflow-hidden bg-[var(--surface)] py-16 md:py-24">
      <div className="cl-blob -left-10 top-8 size-56 bg-[var(--accent-3)] opacity-20" />
      <div className="cl-container relative z-10">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <span className="cl-section-label">Sharhlar</span>
          <h2 className="mt-4 text-3xl font-extrabold text-[var(--text)] sm:text-4xl">Bemorlarimiz nima deydi</h2>
        </FadeIn>

        <FadeIn delay={0.08} className="mx-auto mt-10 max-w-3xl">
          <figure className="cl-card relative p-6 sm:p-8">
            <Quote className="absolute right-6 top-6 size-10 text-[var(--accent-1)]/30" aria-hidden="true" />
            <div className="flex gap-1" aria-label="5 yulduzli baho">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-[var(--highlight)] text-[var(--highlight)]" aria-hidden="true" />
              ))}
            </div>
            <blockquote className="mt-5 text-lg font-medium leading-8 text-[var(--text)] sm:text-xl">
              “{review.text}”
            </blockquote>
            <figcaption className="mt-6 flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-base font-bold text-[var(--text)]">{review.name}</p>
                <p className="text-sm text-[var(--muted)]">{review.role}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Oldingi sharh"
                  className="grid size-10 place-items-center rounded-full border border-[color-mix(in_srgb,var(--primary)_20%,white)] bg-white text-[var(--primary)] transition hover:bg-[var(--surface)] focus-visible:outline-3 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Keyingi sharh"
                  className="grid size-10 place-items-center rounded-full text-white transition hover:brightness-110 focus-visible:outline-3 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2"
                  style={{ background: 'var(--grad-warm)' }}
                >
                  <ChevronRight className="size-5" />
                </button>
              </div>
            </figcaption>
          </figure>
          <div className="mt-4 flex justify-center gap-2" aria-hidden="true">
            {REVIEWS.map((item, i) => (
              <span
                key={item.name}
                className={`h-2 rounded-full transition-all ${i === index ? 'w-8 bg-[var(--accent-1)]' : 'w-2 bg-[color-mix(in_srgb,var(--muted)_35%,white)]'}`}
              />
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
