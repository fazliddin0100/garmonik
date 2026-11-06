'use client';

import FadeIn from '@/components/landing/FadeIn';
import { Activity, Baby, Bone, Eye, HeartPulse, Microscope, Stethoscope, Syringe } from 'lucide-react';

const SERVICES = [
  { icon: Stethoscope, title: 'Terapevt qabul', desc: 'Umumiy tekshiruv, tashxis va davolash rejasini bir kunda olasiz.' },
  { icon: HeartPulse, title: 'Endokrinologiya', desc: 'Qandli diabet, qalqonsimon bez va gormonlar bo‘yicha mutaxassis yordami.' },
  { icon: Microscope, title: 'Laboratoriya', desc: 'Zamonaviy uskunalar bilan tezkor va aniq tahlillar.' },
  { icon: Eye, title: 'Oftalmologiya', desc: 'Ko‘z tekshiruvi, dioptriya tanlash va profilaktika.' },
  { icon: Bone, title: 'Ortopediya', desc: 'Bo‘g‘im og‘riqlari, travma va reabilitatsiya dasturlari.' },
  { icon: Baby, title: 'Pediatriya', desc: 'Bolalar uchun yumshoq yondashuv va to‘liq kuzatuv.' },
  { icon: Syringe, title: 'Vaksinatsiya', desc: 'Kattalar va bolalar uchun xavfsiz emlash jadvali.' },
  { icon: Activity, title: 'Check-up paketlar', desc: 'Yillik kompleks tekshiruvlar — vaqtingizni tejaydi.' },
] as const;

export default function Services() {
  return (
    <section id="xizmatlar" className="relative py-16 md:py-24">
      <div className="cl-container">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <span className="cl-section-label">Xizmatlar</span>
          <h2 className="mt-4 text-3xl font-extrabold text-[var(--text)] sm:text-4xl">Siz uchun tanlangan tibbiy yo‘nalishlar</h2>
          <p className="mt-3 text-base leading-7 text-[var(--muted)]">Har bir xizmat — aniq jarayon, tushunarli narx va shifokor nazorati bilan.</p>
        </FadeIn>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SERVICES.map((item, index) => {
            const Icon = item.icon;
            return (
              <FadeIn key={item.title} delay={index * 0.04}>
                <article className="cl-card h-full p-5">
                  <span
                    className="cl-icon grid size-12 place-items-center rounded-2xl text-white shadow-lg shadow-[color-mix(in_srgb,var(--primary)_30%,transparent)]"
                    style={{ background: index % 2 === 0 ? 'var(--grad-warm)' : 'linear-gradient(135deg, var(--accent-2), var(--accent-3))' }}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[var(--text)]">{item.title}</h3>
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
