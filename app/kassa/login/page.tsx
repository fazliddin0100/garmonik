"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Building2, Check, Lock, User } from "lucide-react";
import { Button } from "@/components/kassa/ui/button";
import { Input } from "@/components/kassa/ui/input";
import { Label } from "@/components/kassa/ui/label";
import { CLINIC_LOGO_PATH, getBranchName, getClinicName } from "@/lib/kassa/receipt-branding";

const HIGHLIGHTS = [
  "To‘lovlarni qabul qilish va chek chop etish",
  "Kunlik moliyaviy hisobotlar",
  "Har bir kassir o‘z roli bo‘yicha kiradi",
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const clinicName = getClinicName();
  const branchName = getBranchName();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/kassa/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Kirish amalga oshmadi");
        return;
      }

      router.push(data.role === "ADMIN" ? "/kassa-admin" : "/kassa");
      router.refresh();
    } catch {
      setError("Server bilan aloqa yo‘q");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" data-workspace="cashier">
      {/* Chap panel — brend */}
      <aside className="hidden flex-col justify-between bg-slate-900 p-12 text-white lg:flex xl:p-16">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CLINIC_LOGO_PATH} alt="" className="h-12 w-12 rounded-xl bg-white object-contain p-1" />
          <div>
            <p className="text-lg font-bold">{clinicName}</p>
            {branchName && <p className="text-sm text-slate-300">{branchName}</p>}
          </div>
        </div>

        <div className="max-w-lg">
          <h2 className="text-4xl font-bold leading-[1.15] xl:text-5xl">Kassa tizimi</h2>
          <p className="mt-4 text-[15px] leading-7 text-slate-300">
            To‘lovlar, cheklar va xarajatlar bitta joyda.
          </p>
          <ul className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {HIGHLIGHTS.map((text) => (
              <li key={text} className="flex items-center gap-4 py-4 text-[15px] text-slate-100">
                <Check className="size-5 shrink-0 text-emerald-300" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-slate-400">© {new Date().getFullYear()} {clinicName}</p>
      </aside>

      {/* O'ng panel — forma */}
      <main className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CLINIC_LOGO_PATH} alt="" className="h-12 w-12 rounded-xl bg-white object-contain p-1 ring-1 ring-slate-200" />
            <div>
              <p className="text-lg font-bold text-slate-900">{clinicName}</p>
              {branchName && <p className="text-sm text-slate-500">{branchName}</p>}
            </div>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Tizimga kirish</h1>
          <p className="mt-2 text-[15px] text-slate-500">Kassir yoki admin login va parolingizni kiriting.</p>

          {branchName && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-sm text-slate-700">
              <Building2 className="size-3.5" aria-hidden />
              {branchName}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div role="alert" className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle className="size-4 shrink-0" aria-hidden />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="login">Login</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  id="login"
                  className="pl-10"
                  placeholder="Loginingizni kiriting"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Parol</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  id="password"
                  type="password"
                  className="pl-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Kirish…" : "Tizimga kirish"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">Sessiya 30 daqiqadan keyin tugaydi.</p>
        </div>
      </main>
    </div>
  );
}
