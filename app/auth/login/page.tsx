'use client';

import { useLogin } from '@/hooks/useLogin';
import Image from 'next/image';
import { useState } from 'react';
import { toast } from 'sonner';

export default function Login() {
  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading, error, clearError } = useLogin();

  async function handleSubmit() {
    try {
      if (!loginValue.trim() || !password.trim()) return;
      await login({ login: loginValue, password });
    } catch (err) {
      console.error('Login xatoligi:', err);
      toast.error(
        err instanceof Error ? err.message : 'Kutilmagan xatolik yuz berdi',
      );
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSubmit();
  }

  return (
    <div className="workspace-theme relative flex min-h-dvh w-full min-w-0 items-center justify-center overflow-hidden p-4 sm:p-8" data-workspace="office">
      <style>{`
        .login-surface {
          --login-ink: #041526;
          --login-accent: #0ea5e9;
          --login-deep: #0369a1;
          --login-soft: #bae6fd;
        }
        .field-input {
          width: 100%;
          border-radius: 12px;
          padding: 12px 14px 12px 40px;
          font-size: 14px;
          outline: none;
          transition: border-color 0.25s, background 0.25s, box-shadow 0.25s, transform 0.25s;
          background: rgb(255 255 255 / 0.72);
          border: 1px solid rgb(15 42 47 / 0.12);
          color: var(--login-ink);
        }
        .field-input::placeholder { color: rgb(15 42 47 / 0.35); }
        .field-input:focus {
          border-color: color-mix(in srgb, var(--login-accent) 70%, white);
          background: rgb(255 255 255 / 0.92);
          box-shadow: 0 0 0 4px color-mix(in srgb, var(--login-accent) 18%, transparent);
          transform: translateY(-1px);
        }
        .field-input.error {
          border-color: rgb(220 38 38 / 0.55);
          box-shadow: 0 0 0 3px rgb(220 38 38 / 0.12);
        }
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(28px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes fieldIn {
          from { opacity: 0; transform: translateX(-10px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        @keyframes brandFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        .anim-card { animation: cardIn 0.7s cubic-bezier(0.22,1,0.36,1) both; }
        .anim-field-1 { animation: fieldIn 0.5s 0.12s cubic-bezier(0.22,1,0.36,1) both; }
        .anim-field-2 { animation: fieldIn 0.5s 0.2s cubic-bezier(0.22,1,0.36,1) both; }
        .anim-btn { animation: fieldIn 0.5s 0.28s cubic-bezier(0.22,1,0.36,1) both; }
        .anim-shake { animation: shake 0.4s cubic-bezier(0.22,1,0.36,1); }
        .brand-float { animation: brandFloat 3.6s ease-in-out infinite; }
        .btn-login {
          position: relative;
          overflow: hidden;
          width: 100%;
          padding: 13px;
          border: none;
          border-radius: 12px;
          color: #fff;
          font-family: var(--font-syne), var(--font-roboto), sans-serif;
          font-weight: 700;
          font-size: 15px;
          letter-spacing: 0.2px;
          cursor: pointer;
          background: linear-gradient(135deg, var(--login-deep) 0%, var(--login-accent) 100%);
          box-shadow: 0 12px 28px -12px color-mix(in srgb, var(--login-accent) 70%, transparent);
          transition: transform 0.2s, box-shadow 0.25s, opacity 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .btn-login::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(120deg, transparent 30%, rgb(255 255 255 / 0.35) 50%, transparent 70%);
          transform: translateX(-120%);
          transition: transform 0.7s cubic-bezier(0.22,1,0.36,1);
        }
        .btn-login:hover:not(:disabled)::after { transform: translateX(120%); }
        .btn-login:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 16px 34px -12px color-mix(in srgb, var(--login-accent) 80%, transparent);
        }
        .btn-login:active:not(:disabled) { transform: scale(0.98); }
        .btn-login:disabled { opacity: 0.65; cursor: not-allowed; }
        .error-box {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 10px;
          background: rgb(239 68 68 / 0.08);
          border: 1px solid rgb(239 68 68 / 0.2);
          color: #dc2626;
          font-size: 13px;
          margin-bottom: 16px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .spinner {
          width: 15px; height: 15px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          flex-shrink: 0;
        }
        @media (prefers-reduced-motion: reduce) {
          .anim-card, .anim-field-1, .anim-field-2, .anim-btn, .brand-float, .btn-login::after { animation: none !important; transition: none !important; }
        }
      `}</style>

      <div className="absolute inset-0 -z-20">
        <Image
          src="/image/bagr2.jpg"
          alt=""
          fill
          className="object-cover object-center scale-105"
          priority
        />
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(135deg,rgba(3,21,38,0.72),rgba(14,165,233,0.45),rgba(37,99,235,0.4))]" />
      <div className="pointer-events-none absolute -left-24 top-16 -z-10 size-72 rounded-full bg-sky-400/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 -z-10 size-80 rounded-full bg-blue-500/35 blur-3xl" />

      <div className="login-surface anim-card relative z-10 w-full max-w-md overflow-hidden rounded-[1.6rem] border border-sky-200/60 bg-white/85 p-6 shadow-[0_30px_80px_-24px_rgba(3,105,161,0.65)] backdrop-blur-xl sm:p-9">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-400 to-cyan-300" />

        <div className="brand-float mb-5 flex items-center justify-center">
          <Image
            src="/garmonik-logo-user.png"
            alt="Garmonik"
            width={108}
            height={108}
            priority
            className="h-auto w-auto drop-shadow-sm"
            style={{ width: 'auto', height: 'auto' }}
          />
        </div>

        <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-sky-700">
          Garmonik Medical
        </p>
        <h1 className="font-display text-center text-3xl font-extrabold leading-tight text-slate-900">
          Tizimga kirish
        </h1>
        <p className="mb-7 mt-2 text-center text-sm font-light text-slate-500">
          Shaxsiy kabinetingizga kiring — ish maydoningiz sizni kutmoqda
        </p>

        {error && (
          <div className="error-box anim-shake">
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="7.5" cy="7.5" r="6.5" stroke="#dc2626" strokeWidth="1.3" />
              <path d="M7.5 4.5v3.5" stroke="#dc2626" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="7.5" cy="10.5" r="0.7" fill="#dc2626" />
            </svg>
            <span>{error.message}</span>
            <button
              type="button"
              onClick={clearError}
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', padding: '0 2px', lineHeight: 1 }}
            >
              ✕
            </button>
          </div>
        )}

        <div className="mb-6 flex flex-col gap-3.5">
          <div className="anim-field-1">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">Login</p>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-sky-600/70">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <rect x="1" y="3" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M1.5 4L8 9L14.5 4" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </span>
              <input
                className={`field-input${error ? ' error' : ''}`}
                type="text"
                placeholder="login..."
                value={loginValue}
                onChange={(e) => {
                  setLoginValue(e.target.value);
                  clearError();
                }}
                onKeyDown={handleKeyDown}
                disabled={loading}
                autoComplete="username"
              />
            </div>
          </div>

          <div className="anim-field-2">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">Parol</p>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-sky-600/70">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <rect x="3" y="7" width="10" height="7" rx="2" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  <circle cx="8" cy="10.5" r="1" fill="currentColor" />
                </svg>
              </span>
              <input
                className={`field-input${error ? ' error' : ''}`}
                type="password"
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
            </div>
          </div>
        </div>

        <div className="anim-btn mb-3">
          <button type="button" className="btn-login" onClick={() => void handleSubmit()}>
            {loading ?
              <>
                <span className="spinner" />
                Kirilmoqda...
              </>
            : 'Tizimga kirish'}
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          {['256-bit SSL', 'Xavfsiz ulanish'].map((label, i) => (
            <div key={label} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-[11px] text-slate-300">•</span>}
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <div className="size-1.5 rounded-full bg-sky-500" />
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
