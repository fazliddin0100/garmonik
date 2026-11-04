'use client';

/**
 * «Тўлиқ эпикриз тайёрлаш»: беморнинг барча қабулларини бирлаштириб, тўлиқ клиник тарих
 * (биринчи мурожаат → ҳар бир босқич → таҳлиллар ва вазн динамикаси → ҳозирги ҳолат → тавсиялар).
 * Шифокор матнни таҳрирлайди, кейин Word га чиқаради — нусхаси карточкада сақланади.
 */

import { useMemo, useState } from 'react';
import type { TashxisHub } from '@/lib/gormonik-tashxis/bridge';
import type { TashxisEpisode, TashxisPatient } from '@/lib/gormonik-tashxis/episode-types';
import { buildHistoryText, dateRu } from '@/lib/gormonik-tashxis/history-text';
import { buildDynamics, fmtNum, TREND_LABEL } from '@/lib/gormonik-tashxis/lab-dynamics';

type Stage = { qabul: string; sana: string; dorilar: string; ozgarish: string };
type Epi = {
  birinchi: string; dastlabki_holat: string; dastlabki_tahlil: string; tashxislar: string; bosqichlar: Stage[];
  tahlil_dinamika: string; vazn_dinamika: string; yoqolgan: string; saqlangan: string; hozirgi: string; tavsiya: string; xulosa: string;
};
const EMPTY: Epi = {
  birinchi: '', dastlabki_holat: '', dastlabki_tahlil: '', tashxislar: '', bosqichlar: [], tahlil_dinamika: '',
  vazn_dinamika: '', yoqolgan: '', saqlangan: '', hozirgi: '', tavsiya: '', xulosa: '',
};
const FIELDS: [keyof Omit<Epi, 'bosqichlar'>, string][] = [
  ['birinchi', 'Биринчи мурожаатдаги шикоятлар'],
  ['dastlabki_holat', 'Дастлабки объектив ҳолати'],
  ['dastlabki_tahlil', 'Дастлабки таҳлиллар'],
  ['tashxislar', 'Қўйилган ташхислар'],
  ['tahlil_dinamika', 'Таҳлиллар динамикаси'],
  ['vazn_dinamika', 'Вазн ва бошқа кўрсаткичлар динамикаси'],
  ['yoqolgan', 'Йўқолган шикоятлар'],
  ['saqlangan', 'Сақланиб қолган муаммолар'],
  ['hozirgi', 'Ҳозирги клиник ҳолати'],
  ['tavsiya', 'Кейинги тавсиялар'],
  ['xulosa', 'Клиник тарих (умумий матн)'],
];

function b64bytes(u: string): Uint8Array {
  const b = atob(u.split(',')[1] ?? '');
  const a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a;
}

export default function EpicrisisPanel({ hub, patient, episodes, onSaved }: {
  hub: TashxisHub; patient: TashxisPatient; episodes: TashxisEpisode[]; onSaved: (blob: Blob, fileName: string) => void;
}) {
  const [epi, setEpi] = useState<Epi | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const eps = useMemo(() => [...episodes].sort((a, b) => a.seq - b.seq), [episodes]);
  const dyn = useMemo(
    () => buildDynamics(eps.map((e) => ({ seq: e.seq, date: dateRu(e.createdAt), snapshot: e.payload?.snapshot ?? null })), patient.sex)
      .filter((r) => r.points.filter((p) => p.value != null).length > 1),
    [eps, patient.sex],
  );

  async function generate() {
    if (!hub.sample) {
      setMsg('AI уланмаган — серверда ANTHROPIC_API_KEY созланг.');
      return;
    }
    if (!eps.length) return;
    setBusy(true);
    setMsg('Эпикриз тайёрланмоқда… (30–90 сония)');
    const history = buildHistoryText(eps, patient.sex);
    const prompt = `Сен Гормоник Плюс клиникасининг тажрибали эндокринологисан. Қуйида беморнинг БАРЧА қабуллари (биринчидан охиригача) берилган. Улар асосида ТЎЛИҚ ЭПИКРИЗ (клиник тарих) туз — ўзбек тилида, кирилл ёзувида, тиббий услубда.
Қоидалар: фақат берилган маълумотга таян, ҳеч нарсани ўйлаб топма; маълумот бўлмаса «маълумот йўқ» деб ёз. Саналар ва рақамларни ўзгартирма. Ташхисларни МКБ-10 коди билан ёз.
"bosqichlar" — ҳар бир қабул учун алоҳида: қайси қабул, сана, шу босқичда тайинланган дорилар (доза билан), режадаги ўзгариш ва унинг сабаби (олдинги босқичга нисбатан).
"xulosa" — «Бемор биринчи қабулда ... шикоятлар билан келган. Биринчи босқичда ... тайинланган. Иккинчи қабулда шикоятлари ва таҳлиллари қуйидагича ўзгарган ... Учинчи ва кейинги босқичларда даволаш режаси шундай ўзгартирилган ...» тартибида 1–3 хатбошли тўлиқ клиник тарих.
Фақат JSON қайтар: {"birinchi":"","dastlabki_holat":"","dastlabki_tahlil":"","tashxislar":"","bosqichlar":[{"qabul":"","sana":"","dorilar":"","ozgarish":""}],"tahlil_dinamika":"","vazn_dinamika":"","yoqolgan":"","saqlangan":"","hozirgi":"","tavsiya":"","xulosa":""}

БЕМОР: ${patient.sex || 'жинси кўрсатилмаган'}, туғилган йили ${patient.byear || '—'}; қабуллар сони: ${eps.length}.

ҚАБУЛЛАР:
${history}`;
    try {
      const r = (await hub.sample.json(prompt, { modelTier: 'complex', cache: false })) as Partial<Epi> | null;
      setEpi({ ...EMPTY, ...(r ?? {}), bosqichlar: Array.isArray(r?.bosqichlar) ? r!.bosqichlar : [] });
      setMsg('Тайёр — матнни текшириб, керак бўлса тузатинг ва Word га чиқаринг.');
    } catch (error) {
      setMsg(`Эпикриз тузилмади: ${error instanceof Error ? error.message : 'қайта уриниб кўринг'}`);
    } finally {
      setBusy(false);
    }
  }

  async function toWord() {
    // docx 9.5.1 CDN orqali yuklanadi (load-libs.ts) — tiplari loyihada yo‘q.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const D = (window as unknown as { docx?: any }).docx;
    if (!epi || !D) {
      setMsg('Word кутубхонаси юкланмаган — саҳифани янгиланг.');
      return;
    }
    const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, BorderStyle } = D;
    const GREEN = '00523A';
    const run = (t: string, o: { b?: boolean; size?: number; c?: string } = {}) =>
      new TextRun({ text: String(t ?? ''), font: 'Calibri', size: Math.round((o.size ?? 12) * 2), bold: !!o.b, color: o.c ?? '000000' });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const P = (r: unknown[], o: { before?: number; after?: number; al?: any } = {}) =>
      new Paragraph({ children: r, spacing: { before: (o.before ?? 0) * 20, after: (o.after ?? 3) * 20 }, alignment: o.al });
    const HD = (t: string) => P([run(t, { b: true, c: GREEN, size: 12.5 })], { before: 8, after: 3 });
    const LB = { style: BorderStyle.SINGLE, size: 4, color: 'BBBBBB' };
    const borders = { top: LB, bottom: LB, left: LB, right: LB, insideHorizontal: LB, insideVertical: LB };
    const cell = (t: string, w: number, head = false) => new TableCell({
      width: { size: w, type: WidthType.DXA },
      shading: head ? { type: ShadingType.CLEAR, fill: 'DDEEE4', color: 'auto' } : undefined,
      margins: { top: 50, bottom: 50, left: 90, right: 90 },
      children: [P([run(t, { b: head, size: 10.5 })], { after: 0 })],
    });
    const table = (rows: string[][], widths: number[]) => new Table({
      width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, borders,
      rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0, children: r.map((v, j) => cell(v, widths[j], i === 0)) })),
    });
    const K: unknown[] = [];
    if (hub.HDR) K.push(new Paragraph({ children: [new ImageRun({ type: 'jpg', data: b64bytes(hub.HDR), transformation: { width: 672, height: 148 } })] }));
    K.push(P([run('ТЎЛИҚ ЭПИКРИЗ', { b: true, size: 16, c: GREEN })], { al: AlignmentType.CENTER, before: 4, after: 4 }));
    const first = eps[0], last = eps[eps.length - 1];
    K.push(P([run('Бемор: ', { b: true }), run(patient.fullName), run('   Туғилган йили: ', { b: true }), run(patient.byear || '—'), run('   Карта: ', { b: true }), run(patient.cardNo)]));
    K.push(P([run('Кузатув даври: ', { b: true }), run(`${dateRu(first?.createdAt)} — ${dateRu(last?.createdAt)}`), run('   Қабуллар сони: ', { b: true }), run(String(eps.length))], { after: 6 }));
    for (const [k, label] of FIELDS.slice(0, 4)) if (epi[k]) { K.push(HD(label.toUpperCase())); K.push(P([run(epi[k])])); }
    if (epi.bosqichlar.length) {
      K.push(HD('ДАВОЛАШ БОСҚИЧЛАРИ'));
      K.push(table([['Қабул', 'Сана', 'Тайинланган дорилар', 'Ўзгариш ва сабаби'], ...epi.bosqichlar.map((s) => [s.qabul, s.sana, s.dorilar, s.ozgarish])], [1300, 1300, 3900, 3580]));
    }
    if (dyn.length) {
      K.push(HD('КЎРСАТКИЧЛАР ДИНАМИКАСИ'));
      K.push(table([['Кўрсаткич', ...eps.map((e) => `${e.seq}-қабул`), 'Хулоса'],
        ...dyn.map((r) => [`${r.label}, ${r.unit}`, ...r.points.map((p) => fmtNum(p.value)), r.trend ? TREND_LABEL[r.trend] : '—'])],
        [2600, ...eps.map(() => Math.max(700, Math.floor(5480 / Math.max(eps.length, 1)))), 2000]));
    }
    for (const [k, label] of FIELDS.slice(4)) if (epi[k]) { K.push(HD(label.toUpperCase())); K.push(P([run(epi[k])])); }
    const doctor = hub.bridge?.val('doctor') || '________________________';
    K.push(P([run(`Шифокор: ${doctor}`, { b: true, size: 11.5 }), run('   Имзо: __________   Сана: ' + new Date().toLocaleDateString('ru-RU'), { size: 11.5 })], { before: 10 }));
    const doc = new Document({
      styles: { default: { document: { run: { font: 'Calibri', size: 24 } } } },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 567, bottom: 567, left: 907, right: 907 } } }, children: K }],
    });
    const blob = await Packer.toBlob(doc);
    const fileName = `epikriz_${patient.fullName.replace(/[\\/:*?"<>|]/g, '').trim()}_${new Date().toLocaleDateString('ru-RU').replace(/\./g, '-')}.docx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    onSaved(blob, fileName);
    setMsg('Word юклаб олинди ва карточкага сақланди.');
  }

  return (
    <div className="mt-3 rounded-xl border border-gt-line p-3">
      <div className="actions mt-0">
        <button type="button" className="primary" disabled={busy || !eps.length} onClick={() => void generate()}>
          {epi ? 'Эпикризни қайта тайёрлаш' : 'Тўлиқ эпикризни тайёрлаш'}
        </button>
        {epi && <button type="button" disabled={busy} onClick={() => void toWord()}>Word га чиқариш</button>}
        <span className="hint">{msg || `${eps.length} та қабул бирлаштирилади: шикоятлар, кўрик, таҳлиллар, ташхис, ҳар босқичдаги дорилар ва динамика.`}</span>
      </div>
      {epi && (
        <div className="mt-3 space-y-2.5">
          {FIELDS.slice(0, 4).map(([k, label]) => (
            <label key={k}>{label}<textarea rows={3} value={epi[k]} onChange={(e) => setEpi({ ...epi, [k]: e.target.value })} /></label>
          ))}
          <div>
            <div className="mb-1 text-[12.5px] text-gt-muted">Ҳар бир босқичда тайинланган дорилар ва режадаги ўзгаришлар</div>
            {epi.bosqichlar.map((s, i) => (
              <div key={i} className="mb-1.5 grid grid-cols-[0.8fr_0.8fr_2fr_2fr_auto] gap-1.5 max-[700px]:grid-cols-1">
                {(['qabul', 'sana', 'dorilar', 'ozgarish'] as const).map((f) => (
                  <textarea key={f} rows={2} value={s[f]} aria-label={f}
                    onChange={(e) => setEpi({ ...epi, bosqichlar: epi.bosqichlar.map((x, j) => (j === i ? { ...x, [f]: e.target.value } : x)) })} />
                ))}
                <button type="button" aria-label="Олиб ташлаш" onClick={() => setEpi({ ...epi, bosqichlar: epi.bosqichlar.filter((_, j) => j !== i) })}>✕</button>
              </div>
            ))}
            <button type="button" onClick={() => setEpi({ ...epi, bosqichlar: [...epi.bosqichlar, { qabul: '', sana: '', dorilar: '', ozgarish: '' }] })}>＋ Босқич қўшиш</button>
          </div>
          {FIELDS.slice(4).map(([k, label]) => (
            <label key={k}>{label}<textarea rows={k === 'xulosa' ? 6 : 3} value={epi[k]} onChange={(e) => setEpi({ ...epi, [k]: e.target.value })} /></label>
          ))}
        </div>
      )}
    </div>
  );
}
