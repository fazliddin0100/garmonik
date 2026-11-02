'use client';

import { Clock3, MapPin, Phone, Send } from 'lucide-react';

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer id="aloqa" className="relative overflow-hidden border-t border-[color-mix(in_srgb,var(--accent-2)_18%,white)] bg-[var(--text)] text-white">
      <div className="cl-blob right-10 top-0 size-56 bg-[var(--accent-3)] opacity-30" />
      <div className="cl-blob -left-8 bottom-0 size-64 bg-[var(--accent-1)] opacity-25" />

      <div className="cl-container relative z-10 grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-2xl font-extrabold">
            Garmonik<span className="text-[var(--highlight)]">Klinika</span>
          </p>
          <p className="mt-3 text-sm leading-6 text-white/75">
            Yorqin, ishonchli va bemorparvar tibbiy xizmat. Oilangiz sog‘ligi — bizning ustuvor vazifamiz.
          </p>
          <div className="mt-4 flex gap-2">
            <a href="https://t.me/" aria-label="Telegram" className="grid size-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-3 focus-visible:outline-[var(--highlight)] focus-visible:outline-offset-2">
              <Send className="size-4" />
            </a>
            <a href="https://instagram.com/" aria-label="Instagram" className="grid size-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-3 focus-visible:outline-[var(--highlight)] focus-visible:outline-offset-2">
              <InstagramGlyph className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold">Aloqa</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/80">
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 text-[var(--highlight)]" aria-hidden="true" />
              <a href="tel:+998901234567" className="hover:text-white">+998 90 123 45 67</a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 text-[var(--highlight)]" aria-hidden="true" />
              <span>Toshkent, Chilonzor tumani, Bunyodkor ko‘chasi 12</span>
            </li>
            <li className="flex items-start gap-2">
              <Clock3 className="mt-0.5 size-4 text-[var(--highlight)]" aria-hidden="true" />
              <span>Du–Sha: 08:00–20:00<br />Yakshanba: 09:00–15:00</span>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold">Tezkor havolalar</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/80">
            <li><a href="#xizmatlar" className="hover:text-white">Xizmatlar</a></li>
            <li><a href="#shifokorlar" className="hover:text-white">Shifokorlar</a></li>
            <li><a href="#narxlar" className="hover:text-white">Narxlar</a></li>
            <li><a href="#bron" className="hover:text-white">Qabulga yozilish</a></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold">Xarita</h3>
          <div
            className="mt-4 flex aspect-[4/3] items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-sm font-semibold text-white/80"
            role="img"
            aria-label="Klinika joylashuvi xarita joyi"
          >
            Xarita joyi (placeholder)
          </div>
        </div>
      </div>

      <div className="relative z-10 border-t border-white/10">
        <div className="cl-container flex flex-col gap-2 py-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Garmonik Klinika. Barcha huquqlar himoyalangan.</p>
          <p>Ishonchli tibbiyot · Yorqin tajriba</p>
        </div>
      </div>
    </footer>
  );
}
