'use client';

import { HeartPulse, Menu, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const NAV = [
  { href: '#xizmatlar', label: 'Xizmatlar' },
  { href: '#shifokorlar', label: 'Shifokorlar' },
  { href: '#biz-haqimizda', label: 'Biz haqimizda' },
  { href: '#narxlar', label: 'Narxlar' },
  { href: '#aloqa', label: 'Aloqa' },
] as const;

const LANGS = ['UZ', 'RU', 'EN'] as const;

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<(typeof LANGS)[number]>('UZ');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || open ? 'bg-[var(--bg)]/95 shadow-[0_12px_40px_-28px_rgba(76,29,149,0.45)] backdrop-blur-xl' : 'bg-transparent'
      }`}
    >
      <div className="cl-container flex h-16 items-center justify-between gap-3 md:h-[4.5rem]">
        <a href="#top" className="group flex items-center gap-2.5 rounded-full focus-visible:outline-3 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2">
          <span className="grid size-10 place-items-center rounded-2xl text-white shadow-lg shadow-[color-mix(in_srgb,var(--accent-3)_35%,transparent)]" style={{ background: 'var(--grad-warm)' }}>
            <HeartPulse className="size-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-[var(--text)] md:text-xl">
            Garmonik<span className="text-[var(--accent-1)]">Klinika</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Asosiy navigatsiya">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--primary)] focus-visible:outline-3 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <div className="flex rounded-full border border-[color-mix(in_srgb,var(--primary)_18%,white)] bg-white p-1" role="group" aria-label="Til tanlash">
            {LANGS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLang(item)}
                aria-pressed={lang === item}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline-3 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2 ${
                  lang === item ? 'bg-[var(--primary)] text-white' : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <a href="#bron" className="cl-btn cl-btn-primary">
            Qabulga yozilish
          </a>
        </div>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-full border border-[color-mix(in_srgb,var(--primary)_18%,white)] bg-white text-[var(--primary)] lg:hidden focus-visible:outline-3 focus-visible:outline-[var(--ring)] focus-visible:outline-offset-2"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open ? (
        <div id="mobile-nav" className="border-t border-[color-mix(in_srgb,var(--accent-2)_18%,white)] bg-[var(--bg)] lg:hidden">
          <nav className="cl-container flex flex-col gap-1 py-4" aria-label="Mobil navigatsiya">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-semibold text-[var(--text)] hover:bg-[var(--surface)]"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2">
              {LANGS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLang(item)}
                  aria-pressed={lang === item}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${lang === item ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface)] text-[var(--muted)]'}`}
                >
                  {item}
                </button>
              ))}
            </div>
            <a href="tel:+998901234567" className="cl-btn cl-btn-secondary mt-3 w-full" onClick={() => setOpen(false)}>
              <Phone className="size-4" aria-hidden="true" />
              Qo‘ng‘iroq qilish
            </a>
            <a href="#bron" className="cl-btn cl-btn-primary mt-2 w-full" onClick={() => setOpen(false)}>
              Qabulga yozilish
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
