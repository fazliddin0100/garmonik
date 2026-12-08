'use client';

/**
 * Kunlik ish hisoboti — har bir rol kun oxirida o'z vazifalari bo'yicha yuboradi.
 * Shifokor: bemorlar soni va tashxislar; kassir: tushum, rasxod, qoldiq; boshqalar: bajarilgan ishlar soni.
 * Ma'lumot /api/daily-reports orqali bazaga yoziladi; bosh shifokor uni tizim ma'lumoti bilan solishtiradi.
 */
import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { DailyReportPayload, MyDailyReport } from '@/lib/daily-reports/types';

const API = '/api/daily-reports';

type Fields = Record<keyof DailyReportPayload, string>;
const EMPTY: Fields = {
  done: '', problems: '', achievements: '', note: '', diagnoses: '',
  patients: '', income: '', expense: '', cashLeft: '', count: '',
};

const toFields = (p: DailyReportPayload | null): Fields => {
  const f = { ...EMPTY };
  if (!p) return f;
  for (const k of Object.keys(EMPTY) as (keyof Fields)[]) {
    const v = p[k];
    f[k] = v === null || v === undefined ? '' : String(v);
  }
  return f;
};

const fmtTime = (s: string) => new Date(s).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

export default function DailyReportForm({ onSaved }: { onSaved?: () => void } = {}) {
  const uid = useId();
  const [report, setReport] = useState<MyDailyReport | null>(null);
  const [f, setF] = useState<Fields>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    fetch(API, { credentials: 'include', cache: 'no-store' })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
        return j as { report: MyDailyReport };
      })
      .then((j) => {
        if (!alive) return;
        setReport(j.report);
        setF(toFields(j.report.payload));
      })
      .catch((e) => { if (alive) setError(`Yuklanmadi: ${e instanceof Error ? e.message : String(e)}`); });
    return () => { alive = false; };
  }, []);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setError('');
    try {
      const r = await fetch(API, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ payload: f }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
      setReport(j.report);
      setF(toFields(j.report.payload));
      setMsg('Hisobot yuborildi — bosh shifokor ko‘radi');
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const cat = report?.category ?? 'general';
  const id = (k: string) => `${uid}-${k}`;
  const numInput = (k: keyof Fields, label: string, hint?: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={id(k)}>{label}</Label>
      <Input id={id(k)} inputMode="decimal" value={f[k]} onChange={set(k)} placeholder={hint} />
    </div>
  );
  const textArea = (k: keyof Fields, label: string, placeholder: string, required = false) => (
    <div className="grid gap-1.5">
      <Label htmlFor={id(k)}>{label}{required ? ' *' : ''}</Label>
      <Textarea id={id(k)} value={f[k]} onChange={set(k)} placeholder={placeholder} rows={3} required={required} />
    </div>
  );

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <CardTitle>Kunlik hisobot{report ? ` — ${report.date}` : ''}</CardTitle>
        <CardDescription>
          {report ? `${report.userName} · ${report.roleLabel}. ` : ''}
          Kun oxirida bugungi ishingiz bo‘yicha hisobot yozing. Bosh shifokor uni tizimdagi ma’lumot bilan solishtiradi.
          {report?.submittedAt ? ` Yuborilgan: ${fmtTime(report.submittedAt)}${report.updatedAt && report.updatedAt !== report.submittedAt ? `, o‘zgartirilgan: ${fmtTime(report.updatedAt)}` : ''}.` : ''}
        </CardDescription>
      </CardHeader>
      <form onSubmit={submit}>
        <CardContent className="grid gap-4">
          {cat === 'doctor' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {numInput('patients', 'Bugun qabul qilingan bemorlar soni')}
              {textArea('diagnoses', 'Qo‘yilgan asosiy tashxislar', 'masalan: 2-tur qandli diabet — 3 ta; gipotireoz — 2 ta')}
            </div>
          )}
          {cat === 'cashier' && (
            <div className="grid gap-4 sm:grid-cols-3">
              {numInput('income', 'Bugungi tushum, so‘m')}
              {numInput('expense', 'Bugungi rasxod, so‘m')}
              {numInput('cashLeft', 'Kassadagi naqd qoldiq, so‘m')}
            </div>
          )}
          {cat === 'general' && numInput('count', 'Bajarilgan ishlar soni', 'bemor, tahlil, muolaja, qo‘ng‘iroq …')}
          {textArea('done', 'Bugun bajarilgan ishlar', 'vazifangiz bo‘yicha bugun nima qildingiz', true)}
          {textArea('problems', 'Xatolik va kamchiliklar', 'nima ishlamadi, qayerda kechikish yoki xato bo‘ldi')}
          {textArea('achievements', 'Yutuqlar', 'nimaga erishdingiz')}
          {textArea('note', 'Izoh / ertangi reja', 'ixtiyoriy')}
        </CardContent>
        <CardFooter className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy || !report}>
            {report?.submittedAt ? 'Hisobotni yangilash' : 'Hisobotni yuborish'}
          </Button>
          <span className="text-sm text-muted-foreground" role="status">{msg}</span>
          {error && <span className="text-sm text-destructive" role="alert">{error}</span>}
        </CardFooter>
      </form>
    </Card>
  );
}
