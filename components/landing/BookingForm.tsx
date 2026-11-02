'use client';

import FadeIn from '@/components/landing/FadeIn';
import { CheckCircle2, CalendarDays } from 'lucide-react';
import { FormEvent, useState } from 'react';

const SERVICES = [
  'Terapevt qabul',
  'Endokrinologiya',
  'Laboratoriya',
  'Pediatriya',
  'Check-up paket',
] as const;

type FormState = {
  name: string;
  phone: string;
  service: string;
  date: string;
};

const EMPTY: FormState = { name: '', phone: '', service: '', date: '' };

export default function BookingForm() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function validate(values: FormState) {
    const next: Partial<FormState> = {};
    if (!values.name.trim() || values.name.trim().length < 2) next.name = 'Ism kamida 2 belgidan iborat bo‘lsin';
    if (!/^\+?\d[\d\s-]{8,}$/.test(values.phone.trim())) next.phone = 'Telefon raqamini to‘g‘ri kiriting';
    if (!values.service) next.service = 'Xizmatni tanlang';
    if (!values.date) next.date = 'Sanani tanlang';
    return next;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    setSubmitting(false);
    setSuccess(true);
    setForm(EMPTY);
  }

  return (
    <section id="bron" className="relative py-16 md:py-24">
      <div className="cl-container grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <FadeIn>
          <span className="cl-section-label">Onlayn bron</span>
          <h2 className="mt-4 text-3xl font-extrabold text-[var(--text)] sm:text-4xl">Qabulga 1 daqiqada yoziling</h2>
          <p className="mt-3 text-base leading-7 text-[var(--muted)]">
            Formani to‘ldiring — operatorlarimiz tez orada bog‘lanadi va qulay vaqtni tasdiqlaydi.
          </p>
          <ul className="mt-6 space-y-3 text-sm font-semibold text-[var(--text)]">
            {['SMS orqali eslatma', 'Bepul konsultatsiya yo‘nalishi', 'Mos shifokorni tanlash'].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[var(--accent-1)]" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </FadeIn>

        <FadeIn delay={0.08}>
          <div className="cl-card p-5 sm:p-7">
            {success ? (
              <div className="rounded-2xl border border-[color-mix(in_srgb,var(--accent-1)_30%,white)] bg-[var(--surface)] p-6 text-center" role="status">
                <span className="mx-auto grid size-14 place-items-center rounded-full text-white" style={{ background: 'var(--grad-warm)' }}>
                  <CheckCircle2 className="size-7" aria-hidden="true" />
                </span>
                <h3 className="font-display mt-4 text-2xl font-extrabold text-[var(--text)]">Ariza qabul qilindi!</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Tez orada siz bilan bog‘lanamiz. Rahmat!</p>
                <button type="button" className="cl-btn cl-btn-secondary mt-5" onClick={() => setSuccess(false)}>
                  Yangi ariza
                </button>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={onSubmit} noValidate>
                <div>
                  <label htmlFor="booking-name" className="mb-1.5 block text-sm font-semibold text-[var(--text)]">Ism familiya</label>
                  <input
                    id="booking-name"
                    name="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full rounded-xl border border-[color-mix(in_srgb,var(--primary)_16%,#e7e5e4)] bg-white px-3.5 py-3 text-sm outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)]"
                    placeholder="Masalan, Madina Karimova"
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name ? <p className="mt-1 text-xs font-medium text-[var(--accent-3)]">{errors.name}</p> : null}
                </div>

                <div>
                  <label htmlFor="booking-phone" className="mb-1.5 block text-sm font-semibold text-[var(--text)]">Telefon</label>
                  <input
                    id="booking-phone"
                    name="phone"
                    autoComplete="tel"
                    inputMode="tel"
                    value={form.phone}
                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className="w-full rounded-xl border border-[color-mix(in_srgb,var(--primary)_16%,#e7e5e4)] bg-white px-3.5 py-3 text-sm outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)]"
                    placeholder="+998 90 123 45 67"
                    aria-invalid={Boolean(errors.phone)}
                  />
                  {errors.phone ? <p className="mt-1 text-xs font-medium text-[var(--accent-3)]">{errors.phone}</p> : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-service" className="mb-1.5 block text-sm font-semibold text-[var(--text)]">Xizmat</label>
                    <select
                      id="booking-service"
                      name="service"
                      value={form.service}
                      onChange={(e) => setForm((prev) => ({ ...prev, service: e.target.value }))}
                      className="w-full rounded-xl border border-[color-mix(in_srgb,var(--primary)_16%,#e7e5e4)] bg-white px-3.5 py-3 text-sm outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)]"
                      aria-invalid={Boolean(errors.service)}
                    >
                      <option value="">Tanlang</option>
                      {SERVICES.map((service) => (
                        <option key={service} value={service}>{service}</option>
                      ))}
                    </select>
                    {errors.service ? <p className="mt-1 text-xs font-medium text-[var(--accent-3)]">{errors.service}</p> : null}
                  </div>
                  <div>
                    <label htmlFor="booking-date" className="mb-1.5 block text-sm font-semibold text-[var(--text)]">Afzal sana</label>
                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
                      <input
                        id="booking-date"
                        name="date"
                        type="date"
                        value={form.date}
                        onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                        className="w-full rounded-xl border border-[color-mix(in_srgb,var(--primary)_16%,#e7e5e4)] bg-white py-3 pl-10 pr-3.5 text-sm outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)]"
                        aria-invalid={Boolean(errors.date)}
                      />
                    </div>
                    {errors.date ? <p className="mt-1 text-xs font-medium text-[var(--accent-3)]">{errors.date}</p> : null}
                  </div>
                </div>

                <button type="submit" className="cl-btn cl-btn-primary w-full" disabled={submitting}>
                  {submitting ? 'Yuborilmoqda…' : 'Ariza yuborish'}
                </button>
              </form>
            )}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
