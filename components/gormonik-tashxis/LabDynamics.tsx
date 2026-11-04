'use client';

/** Таҳлиллар ва кўрсаткичлар динамикаси: қабуллар бўйича жадвал + танланган кўрсаткич графиги. */

import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TashxisEpisode } from '@/lib/gormonik-tashxis/episode-types';
import { dateRu } from '@/lib/gormonik-tashxis/history-text';
import { buildDynamics, fmtNum, TREND_LABEL, type Trend } from '@/lib/gormonik-tashxis/lab-dynamics';

const TREND_TONE: Record<Trend, string> = {
  improved: 'text-gt-brand',
  normalized: 'text-gt-brand',
  unchanged: 'text-gt-muted',
  worse: 'text-gt-warn',
  new: 'text-gt-muted',
};
const TREND_ICON: Record<Trend, string> = { improved: '↗', normalized: '✓', unchanged: '→', worse: '↘', new: '•' };

export default function LabDynamics({ episodes, sex }: { episodes: TashxisEpisode[]; sex: string }) {
  const eps = useMemo(() => [...episodes].sort((a, b) => a.seq - b.seq), [episodes]);
  const rows = useMemo(
    () => buildDynamics(eps.map((e) => ({ seq: e.seq, date: dateRu(e.createdAt), snapshot: e.payload?.snapshot ?? null })), sex),
    [eps, sex],
  );
  const multi = rows.filter((r) => r.points.filter((p) => p.value != null).length > 1);
  const [sel, setSel] = useState<string>('');
  const chosen = rows.find((r) => r.key === (sel || multi[0]?.key || rows[0]?.key));

  if (!rows.length) {
    return <div className="hint mt-3">Таҳлил ва кўрсаткичлар ҳали киритилмаган.</div>;
  }

  const data = chosen ? chosen.points.map((p) => ({ name: `${p.seq}-қабул`, date: p.date, value: p.value })) : [];
  const vals = data.map((d) => d.value).filter((v): v is number => v != null);
  const lo = chosen?.range?.lo, hi = chosen?.range?.hi;
  const yMin = Math.min(...vals, lo ?? Infinity), yMax = Math.max(...vals, hi ?? -Infinity);
  const pad = (yMax - yMin) * 0.15 || Math.abs(yMax) * 0.1 || 1;

  return (
    <div className="mt-3 space-y-3">
      <div className="tw">
        <table className="t">
          <thead>
            <tr>
              <th>Кўрсаткич</th>
              {eps.map((e) => <th key={e.id} className="whitespace-nowrap">{e.seq}-қабул<br /><span className="font-normal">{dateRu(e.createdAt)}</span></th>)}
              <th>Меъёр</th>
              <th>Хулоса</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={chosen?.key === r.key ? 'bg-gt-brand-soft' : undefined}>
                <td>
                  <button type="button" className="gt-linkbtn" onClick={() => setSel(r.key)} title="Графикда кўриш">
                    {r.label}
                  </button>{' '}
                  <span className="hint">{r.unit}</span>
                </td>
                {r.points.map((p) => <td key={p.seq} className="text-right tabular-nums">{fmtNum(p.value)}</td>)}
                <td className="g whitespace-nowrap">{r.norm || '—'}</td>
                <td className="whitespace-nowrap">
                  {r.trend && <span className={`font-semibold ${TREND_TONE[r.trend]}`}>{TREND_ICON[r.trend]} {TREND_LABEL[r.trend]}</span>}
                  {r.needsCheck && <span className="bad ml-1.5" style={{ color: 'var(--warn)' }}>қўшимча текширув талаб қилади</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {chosen && vals.length > 0 && (
        <figure className="m-0 rounded-xl border border-gt-line bg-gt-panel p-3">
          <figcaption className="mb-1 font-semibold">
            {chosen.label} динамикаси <span className="hint font-normal">({chosen.unit}{chosen.norm ? `; меъёр ${chosen.norm} — оч фонда` : ''})</span>
          </figcaption>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <LineChart data={data} margin={{ top: 12, right: 24, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="0" vertical={false} />
                {(lo != null || hi != null) && (
                  <ReferenceArea y1={lo ?? yMin - pad} y2={hi ?? yMax + pad} fill="var(--brand-soft)" fillOpacity={0.9} ifOverflow="hidden" />
                )}
                <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
                <YAxis domain={[Math.floor((yMin - pad) * 10) / 10, Math.ceil((yMax + pad) * 10) / 10]} tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={52} />
                <Tooltip
                  formatter={(v) => [`${fmtNum(typeof v === 'number' ? v : Number(v))} ${chosen.unit}`, chosen.label]}
                  labelFormatter={(label, payload) => `${label} · ${payload?.[0]?.payload?.date ?? ''}`}
                  contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--ink)' }}
                />
                <Line type="monotone" dataKey="value" stroke="var(--brand)" strokeWidth={2} connectNulls dot={{ r: 4, strokeWidth: 2, stroke: 'var(--panel)', fill: 'var(--brand)' }} activeDot={{ r: 6 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="hint mb-0 mt-1">Жадвалдаги кўрсаткич номини босинг — графикда кўринади. Хулоса охирги икки қийматни меъёрга нисбатан солиштиради.</p>
        </figure>
      )}
    </div>
  );
}
