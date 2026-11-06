'use client';

import { useLogin } from '@/hooks/useLogin';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  ShieldCheck,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { toast } from 'sonner';

const FEATURES = [
  { icon: Stethoscope, title: 'Yagona klinik platforma', desc: 'Shifokor, hamshira, laboratoriya va kassa — bitta tizimda.' },
  { icon: Activity, title: 'Real vaqt navbati', desc: 'Bemorlar oqimi va natijalar jonli yangilanadi.' },
  { icon: ShieldCheck, title: 'Himoyalangan ma’lumot', desc: 'Shifrlangan ulanish va rollar bo‘yicha kirish.' },
] as const;

export default function Login() {
  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, loading, error, clearError } = useLogin();

  async function handleSubmit() {
    try {
      if (!loginValue.trim() || !password.trim()) return;
      await login({ login: loginValue, password });
    } catch (err) {
      console.error('Login xatoligi:', err);
      toast.error(err instanceof Error ? err.message : 'Kutilmagan xatolik yuz berdi');
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') void handleSubmit();
  }

  const fieldClass = `no-focus-ring peer h-12 w-full rounded-2xl border bg-slate-50/80 pl-11 pr-4 text-[15px] text-slate-900 outline-none transition-all duration-300 placeholder:text-slate-400 hover:border-slate-300 focus:border-[var(--role)] focus:bg-white focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--role)_14%,transparent)] disabled:opacity-60 ${
    error ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'
  }`;

  return (
    <div className="workspace-theme relative grid min-h-dvh w-full min-w-0 bg-white lg:grid-cols-[1.05fr_1fr]" data-workspace="office">
      <style>{`
        @keyframes loginIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes loginShake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-6px)} 40%{transform:translateX(6px)} 60%{transform:translateX(-4px)} 80%{transform:translateX(4px)} }
        .login-in { animation: loginIn 0.7s cubic-bezier(0.16,1,0.3,1) both; }
        .login-in-1 { animation-delay: 0.06s } .login-in-2 { animation-delay: 0.12s } .login-in-3 { animation-delay: 0.18s } .login-in-4 { animation-delay: 0.24s }
        .login-shake { animation: loginShake 0.4s cubic-bezier(0.22,1,0.36,1); }
        @media (prefers-reduced-motion: reduce) { .login-in, .login-shake { animation: none !important; } }
      `}</style>

      {/* Chap panel — brend */}
      <aside className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16" style={{ background: 'linear-gradient(140deg, #061620 0%, #0b3a40 55%, #0b8379 100%)' }}>
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.06)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(circle_at_30%_30%,black,transparent_75%)]" />
        <div className="pointer-events-none absolute -right-24 -top-24 size-[28rem] animate-[blob_16s_ease-in-out_infinite] rounded-full bg-[#5eead4]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-[26rem] animate-[blob_20s_ease-in-out_infinite_-6s] rounded-full bg-[#0b9bc2]/30 blur-3xl" />

        <div className="login-in relative flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
            <Image src="/garmonik-logo-user.png" alt="" width={36} height={36} className="h-9 w-auto" />
          </span>
          <div>
            <p className="font-display text-lg font-bold text-white">Garmonik Plus</p>
            <p className="text-xs font-medium text-white/60">Klinika boshqaruv tizimi</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <span className="login-in login-in-1 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#5eead4] ring-1 ring-white/15 backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#5eead4] opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-[#5eead4]" />
            </span>
            Tizim faol
          </span>
          <h2 className="login-in login-in-2 font-display mt-6 text-4xl font-extrabold leading-[1.1] text-white xl:text-5xl">
            Sog‘liqni saqlashni{' '}
            <span className="text-gradient-light">aqlli boshqaring</span>
          </h2>
          <p className="login-in login-in-3 mt-5 text-base leading-7 text-white/70">
            Bemorlar, navbatlar, tahlillar va moliya — barchasi bitta zamonaviy ish maydonida.
          </p>

          <ul className="mt-10 space-y-3">
            {FEATURES.map(({ icon: Icon, title, desc }, index) => (
              <li
                key={title}
                className="login-in flex items-start gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur transition-colors duration-300 hover:bg-white/10"
                style={{ animationDelay: `${0.3 + index * 0.08}s` }}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#5eead4] to-[#0b9bc2] text-[#061620] shadow-lg">
                  <Icon className="size-5" />
                </span>
                <div>
                  <p className="font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-sm text-white/60">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} Garmonik Plus Klinik</p>
      </aside>

      {/* O'ng panel — forma */}
      <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10 sm:px-10">
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-50 [mask-image:radial-gradient(circle_at_50%_40%,black,transparent_70%)] lg:opacity-30" />
        <div className="pointer-events-none absolute -right-32 -top-32 size-80 rounded-full bg-teal-200/40 blur-3xl lg:hidden" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 size-80 rounded-full bg-cyan-200/40 blur-3xl lg:hidden" />

        <div className="relative w-full max-w-[26rem]">
          <div className="login-in mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-12 place-items-center rounded-2xl bg-white shadow-[var(--shadow-md)] ring-1 ring-slate-100">
              <Image src="/garmonik-logo-user.png" alt="" width={36} height={36} className="h-9 w-auto" priority />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-slate-900">Garmonik Plus</p>
              <p className="text-xs font-medium text-slate-500">Klinika boshqaruv tizimi</p>
            </div>
          </div>

          <div className="login-in login-in-1 inline-flex size-12 items-center justify-center rounded-2xl bg-[var(--role-50)] text-[var(--role)] ring-1 ring-[var(--role-100)]">
            <HeartPulse className="size-6" />
          </div>
          <h1 className="login-in login-in-2 font-display mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-[2.1rem]">
            Xush kelibsiz 👋
          </h1>
          <p className="login-in login-in-2 mt-2 text-[15px] text-slate-500">
            Shaxsiy kabinetingizga kirish uchun ma’lumotlaringizni kiriting.
          </p>

          {error && (
            <div className="login-shake mt-6 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
              <AlertCircle className="size-4 shrink-0" />
              <span className="min-w-0 flex-1">{error.message}</span>
              <button type="button" onClick={clearError} className="grid size-6 place-items-center rounded-full text-rose-500 transition hover:bg-rose-100" aria-label="Yopish">
                <X className="size-3.5" />
              </button>
            </div>
          )}

          <form
            className="mt-8 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmit();
            }}>
            <div className="login-in login-in-3">
              <label htmlFor="login-user" className="mb-2 block text-sm font-semibold text-slate-700">
                Login
              </label>
              <div className="relative">
                <input
                  id="login-user"
                  className={fieldClass}
                  type="text"
                  placeholder="Loginingizni kiriting"
                  value={loginValue}
                  onChange={(e) => {
                    setLoginValue(e.target.value);
                    clearError();
                  }}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  autoComplete="username"
                />
                <User className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400 transition-colors peer-focus:text-[var(--role)]" />
              </div>
            </div>

            <div className="login-in login-in-4">
              <label htmlFor="login-pass" className="mb-2 block text-sm font-semibold text-slate-700">
                Parol
              </label>
              <div className="relative">
                <input
                  id="login-pass"
                  className={`${fieldClass} !pr-12`}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError();
                  }}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  autoComplete="current-password"
                />
                <Lock className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400 transition-colors peer-focus:text-[var(--role)]" />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}>
                  {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="login-in group relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl text-[15px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(11_131_121/0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-12px_rgb(11_131_121/0.8)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-70"
              style={{ background: 'linear-gradient(135deg, #0b8379 0%, #0b9bc2 100%)', animationDelay: '0.3s' }}>
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(110deg,transparent_25%,rgb(255_255_255/0.35)_50%,transparent_75%)] transition-transform duration-700 group-hover:translate-x-full" />
              {loading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Kirilmoqda...
                </>
              ) : (
                <>
                  Tizimga kirish
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="login-in mt-8 flex items-center justify-center gap-4 text-xs text-slate-500" style={{ animationDelay: '0.36s' }}>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-500" />
              256-bit SSL
            </span>
            <span className="size-1 rounded-full bg-slate-300" />
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Xavfsiz ulanish
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
