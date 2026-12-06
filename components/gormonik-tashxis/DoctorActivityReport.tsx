'use client';

/**
 * «Шифокорлар фаолияти» — бош шифокор ҳисоботи (чап менюда «Қатъий назорат» дан кейин, фақат муҳаррирга).
 * Ҳар бир шифокор ва филиал бўйича: нечта бемор/қабул, қандай ташхис қўйилган, камчиликлар ва ютуқлар.
 * Маълумот базадан (/api/doctor/gormonik-tashxis/activity) ўқилади; кўриниш — бўлимдаги мавжуд карта ва жадвал стили, янги ранг/стил йўқ.
 */
import { useEffect, useState } from 'react';
import { requestOpenPatient } from '@/lib/strict-monitoring/api-client';
import type { DoctorActivity } from '@/lib/gormonik-tashxis/doctor-activity';

const API = '/api/doctor/gormonik-tashxis';

const STATUS: Record<string, string> = {
  draft: 'тугалланмаган',
  awaiting_labs: 'таҳлил кутилмоқда',
  plan_ready: 'режа тайёр',
  approved: 'тасдиқланган',
};

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const fmt = (s: string) =>
  new Date(s).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

export default function DoctorActivityReport({ onOpenPatient }: { onOpenPatient?: (patientId: string) => void } = {}) {
  const [canEdit, setCanEdit] = useState(false);
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(1); return iso(d); });
  const [to, setTo] = useState(() => iso(new Date()));
  const [branch, setBranch] = useState('');
  const [doctor, setDoctor] = useState('');
  const [rows, setRows] = useState<DoctorActivity[] | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`${API}/me`, { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => { if (alive) setCanEdit(!!me?.canEdit); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const load = async () => {
    setBusy(true);
    setMsg('Юкланмоқда…');
    try {
      const q = new URLSearchParams({ from, to, branch });
      const r = await fetch(`${API}/activity?${q}`, { credentials: 'include', cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
      setRows(j.doctors ?? []);
      setMsg(j.truncated ? 'Давр жуда катта — охирги 5000 та қабул ҳисобланди, санани қисқартиринг.' : '');
    } catch (e) {
      setRows(null);
      setMsg(`Юкланмади: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (canEdit) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- биринчи очилишда бир марта
  }, [canEdit]);

  if (!canEdit) return null;

  const openPatient = (patientId: string) => {
    if (onOpenPatient) return onOpenPatient(patientId);
    requestOpenPatient(patientId);
    document.querySelector<HTMLButtonElement>('.gt-root [data-tab="pat"]')?.click();
  };

  const doctorNames = [...new Set((rows ?? []).map((d) => d.doctorName))].sort((a, b) => a.localeCompare(b));
  const list = (rows ?? []).filter((d) => !doctor || d.doctorName === doctor);
  const sum = (k: keyof DoctorActivity) => list.reduce((s, d) => s + (Number(d[k]) || 0), 0);

  return (
    <div className="card mb-4 px-[18px] py-4">
      <h3 className="mt-0 mb-1.5">Шифокорлар фаолияти</h3>
      <p className="hint mt-0">
        Ҳар бир шифокор ва филиал бўйича: нечта бемор қабул қилгани, қандай ташхис қўйгани, қаерда камчиликка йўл қўйгани ва қаерда ютуққа эришгани.
        Филиал — қабулдаги «Филиал» танлови бўйича.
      </p>
      <div className="gt-grid">
        <label>Дан<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Гача<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <label>
          Филиал
          <select value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">барчаси</option>
            <option value="tash">Тошкент филиали</option>
            <option value="bux">Бухоро филиали</option>
          </select>
        </label>
        <label>
          Шифокор
          <select value={doctor} onChange={(e) => setDoctor(e.target.value)}>
            <option value="">барчаси</option>
            {doctorNames.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <div className="actions">
        <button type="button" className="primary" onClick={() => void load()} disabled={busy}>Кўрсатиш</button>
        <span className="hint" role="status">{msg || (rows ? `${list.length} та шифокор/филиал, ${sum('visits')} та қабул, ${sum('patients')} та бемор` : '')}</span>
      </div>

      {rows && list.length === 0 && !busy && <p className="hint">Бу даврда қабул йўқ.</p>}

      {list.length > 0 && (
        <>
          <div className="tw mt-3">
            <table className="t">
              <thead>
                <tr>
                  <th>Шифокор</th><th>Филиал</th><th>Бемор</th><th>Қабул (биринчи / қайта)</th><th>Тасдиқланган</th><th>Тугалланмаган</th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => (
                  <tr key={`${d.doctorId}|${d.branch}`}>
                    <td>{d.doctorName}</td>
                    <td>{d.branchName}</td>
                    <td>{d.patients}</td>
                    <td>{d.visits} ({d.first} / {d.revisit})</td>
                    <td>{d.approved}</td>
                    <td>{d.open}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-4 mb-1.5">Камчиликлар</h3>
          <p className="hint mt-0">
            Қизил/сариқ — дастур ташхис ва даво бўйича берган огоҳлантиришлар; «Беморга чиқмаган» — эслатма назоратчиси тўхтатган жумлалар;
            «Протоколдан четга» — шифокор протоколга қўшган ёки олиб ташлаган дорилар; «Кечиккан» — қайта кўрик санаси ўтиб кетган назорат.
          </p>
          <div className="tw">
            <table className="t">
              <thead>
                <tr>
                  <th>Шифокор</th><th>Филиал</th><th>Қизил</th><th>Сариқ</th><th>Беморга чиқмаган</th><th>Протоколдан четга (+/−)</th><th>Кечиккан назорат</th><th>Бекор қилинган назорат</th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => (
                  <tr key={`${d.doctorId}|${d.branch}`}>
                    <td>{d.doctorName}</td>
                    <td>{d.branchName}</td>
                    <td>{d.red}</td>
                    <td>{d.yellow}</td>
                    <td>{d.guard}</td>
                    <td>{d.added} / {d.removed}</td>
                    <td>{d.monOverdue}</td>
                    <td>{d.monCancelled}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-4 mb-1.5">Ютуқлар</h3>
          <p className="hint mt-0">
            Таҳлил динамикаси — қайта кўрикда кўрсаткичлар (HbA1c, ТТГ, қон босими …) бўйича баҳо; «Якунланган назорат» — бемор қайта кўрикка келиб, қабул тасдиқланган.
          </p>
          <div className="tw">
            <table className="t">
              <thead>
                <tr>
                  <th>Шифокор</th><th>Филиал</th><th>Мақсадда</th><th>Яхшиланди</th><th>Ёмонлашди</th><th>Якунланган назорат</th><th>Фаол назорат</th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => (
                  <tr key={`${d.doctorId}|${d.branch}`}>
                    <td>{d.doctorName}</td>
                    <td>{d.branchName}</td>
                    <td>{d.dynTarget}</td>
                    <td>{d.dynImproved}</td>
                    <td>{d.dynWorsened}</td>
                    <td>{d.monCompleted}</td>
                    <td>{d.monActive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-4 mb-1.5">Ҳар бир шифокор нима қилди</h3>
          {list.map((d) => (
            <details key={`${d.doctorId}|${d.branch}`}>
              <summary>{d.doctorName} — {d.branchName}: {d.visits} та қабул, {d.patients} та бемор</summary>
              {d.topDx.length > 0 && (
                <p className="hint mt-0">
                  Энг кўп қўйилган ташхислар: {d.topDx.map((x) => `${x.dx} (${x.n})`).join('; ')}
                </p>
              )}
              <div className="drugwrap">
                <table className="dlist">
                  <thead>
                    <tr>
                      <th>Сана</th><th>Карта</th><th>Бемор</th><th>Қабул</th><th>Асосий ташхис</th><th>Ҳолати</th><th>Қизил / сариқ</th><th>Динамика (+/−)</th><th />
                    </tr>
                  </thead>
                  <tbody>
                    {d.list.map((v) => (
                      <tr key={v.episodeId}>
                        <td className="g">{fmt(v.at)}</td>
                        <td>{v.cardNo}</td>
                        <td>{v.patient}</td>
                        <td>{v.kind === 'revisit' ? 'қайта' : 'биринчи'}</td>
                        <td>{v.dx || '—'}</td>
                        <td>{STATUS[v.status] ?? v.status}</td>
                        <td>{v.red} / {v.yellow}</td>
                        <td>{v.improved} / {v.worsened}</td>
                        <td><button type="button" onClick={() => openPatient(v.patientId)}>Карточка</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {d.visits > d.list.length && <p className="hint">Охирги {d.list.length} та қабул кўрсатилди.</p>}
            </details>
          ))}
        </>
      )}
    </div>
  );
}
