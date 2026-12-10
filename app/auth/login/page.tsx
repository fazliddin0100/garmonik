'use client';

import { useLogin } from '@/hooks/useLogin';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Lock, User, X } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { toast } from 'sonner';

const HIGHLIGHTS = [
  'Shifokor, hamshira, laboratoriya va kassa bitta tizimda',
  'Navbat va natijalar tizimda bir xil ko‘rinadi',
  'Har bir xodim o‘z roli bo‘yicha kiradi',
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

  const fieldClass = `peer h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-[15px] text-slate-900 outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-slate-400 focus:border-teal-600 focus:shadow-[0_0_0_3px_rgb(13_148_136/0.18)] disabled:opacity-60 ${
    error ? 'border-rose-300' : 'border-slate-300 hover:border-slate-400'
  }`;

  return (
    <div className="grid min-h-dvh w-full min-w-0 bg-slate-50 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <style>{`
        @keyframes formIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        .form-in { animation: formIn 0.4s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .form-in { animation: none; } }
      `}</style>

      {/* Chap panel — brend */}
      <aside className="hidden flex-col justify-between bg-teal-950 p-12 text-white lg:flex xl:p-16">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-xl bg-white">
            <Image src="/garmonik-logo-user.png" alt="" width={36} height={36} className="h-9 w-auto" />
          </span>
          <div>
            <p className="text-lg font-bold">Garmonik Plus</p>
            <p className="text-sm text-teal-200">Klinika boshqaruv tizimi</p>
          </div>
        </div>

        <div className="max-w-lg">
          <h2 className="text-4xl font-bold leading-[1.15] xl:text-5xl">
            Klinika ishini bir joydan boshqaring
          </h2>
          <ul className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {HIGHLIGHTS.map((text) => (
              <li key={text} className="flex items-center gap-4 py-4 text-[15px] text-teal-50">
                <Check className="size-5 shrink-0 text-teal-300" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-teal-300/70">© {new Date().getFullYear()} Garmonik Plus Klinik</p>
      </aside>

      {/* O'ng panel — forma */}
      <main className="flex min-h-dvh items-center justify-center px-6 py-12 sm:px-10">
        <div className="form-in w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid size-12 place-items-center rounded-xl bg-white ring-1 ring-slate-200">
              <Image src="/garmonik-logo-user.png" alt="" width={36} height={36} className="h-9 w-auto" priority />
            </span>
            <div>
              <p className="text-lg font-bold text-slate-900">Garmonik Plus</p>
              <p className="text-sm text-slate-500">Klinika boshqaruv tizimi</p>
            </div>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Tizimga kirish</h1>
          <p className="mt-2 text-[15px] text-slate-500">Login va parolingizni kiriting.</p>

          {error && (
            <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
              <AlertCircle className="size-4 shrink-0" />
              <span className="min-w-0 flex-1">{error.message}</span>
              <button
                type="button"
                onClick={clearError}
                className="grid size-6 place-items-center rounded-full text-rose-600 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-rose-600"
                aria-label="Yopish">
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
            <div>
              <label htmlFor="login-user" className="mb-2 block text-sm font-medium text-slate-700">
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
                <User className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400 peer-focus:text-teal-700" />
              </div>
            </div>

            <div>
              <label htmlFor="login-pass" className="mb-2 block text-sm font-medium text-slate-700">
                Parol
              </label>
              <div className="relative">
                <input
                  id="login-pass"
                  className={`${fieldClass} pr-12`}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Parolingizni kiriting"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError();
                  }}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  autoComplete="current-password"
                />
                <Lock className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400 peer-focus:text-teal-700" />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-teal-600"
                  aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}>
                  {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:pointer-events-none disabled:opacity-70">
              {loading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Kirilmoqda…
                </>
              ) : (
                <>
                  Tizimga kirish
                  <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
