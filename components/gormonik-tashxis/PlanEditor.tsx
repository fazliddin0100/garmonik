'use client';

/**
 * Режа муҳаррири: шифокор AI тузган ташхис ва даволаш режасини текширади, ўзгартиради,
 * дори қўшади/олиб ташлайди, дозани ўзгартиради, қўшимча тавсия ёзади — кейин тасдиқлайди
 * ва Word бланкага чиқаради (Word шу таҳрирланган режадан тузилади).
 */

import { useEffect, useRef, useState } from 'react';
import { memoText, type PlanDrug, type PlanDx, type PlanResult } from '@/lib/gormonik-tashxis/bridge';

type Props = {
  initial: PlanResult;
  approveMode: boolean;
  onClose: () => void;
  onSave: (r: PlanResult, opts: { approve: boolean; word: boolean }) => void;
};

const lines = (a?: string[]) => (a ?? []).filter(Boolean).join('\n');
const toLines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);

function Lines({ label, value, onChange, rows = 3 }: { label: string; value: string[] | undefined; onChange: (v: string[]) => void; rows?: number }) {
  const [text, setText] = useState(lines(value));
  return (
    <label>
      {label} <span className="hint">(ҳар бири алоҳида қаторда)</span>
      <textarea rows={rows} value={text} onChange={(e) => { setText(e.target.value); onChange(toLines(e.target.value)); }} />
    </label>
  );
}

/** «A — B» қаторлари ↔ [{a, b}] (дорилар жадвали, одатлар, алмаштиришлар). */
function PairLines<K extends string>({ label, hint, value, keys, sep, onChange, rows = 3 }: {
  label: string; hint: string; value: unknown[] | undefined; keys: [K, K]; sep: string;
  onChange: (v: Record<K, string>[]) => void; rows?: number;
}) {
  const [text, setText] = useState(() => (value ?? []).map((x) => {
    if (typeof x === 'string') return x;
    const o = (x ?? {}) as Record<string, string | undefined>;
    return [o[keys[0]], o[keys[1]]].filter(Boolean).join(` ${sep} `);
  }).filter(Boolean).join('\n'));
  const parse = (t: string) => toLines(t).map((line) => {
    const i = line.indexOf(sep);
    const a = i >= 0 ? line.slice(0, i).trim() : '';
    const b = i >= 0 ? line.slice(i + sep.length).trim() : line;
    return { [keys[0]]: a, [keys[1]]: b } as Record<K, string>;
  });
  return (
    <label>
      {label} <span className="hint">({hint})</span>
      <textarea rows={rows} value={text} onChange={(e) => { setText(e.target.value); onChange(parse(e.target.value)); }} />
    </label>
  );
}

function DxList({ label, items, onChange }: { label: string; items: PlanDx[]; onChange: (v: PlanDx[]) => void }) {
  return (
    <div>
      <div className="mb-1 text-[12.5px] text-gt-muted">{label}</div>
      {items.map((x, i) => (
        <div key={i} className="mb-1.5 flex gap-1.5">
          <input value={x.t} onChange={(e) => onChange(items.map((y, j) => (j === i ? { ...y, t: e.target.value } : y)))} placeholder="ташхис" />
          <input className="max-w-[110px]" value={x.icd ?? ''} onChange={(e) => onChange(items.map((y, j) => (j === i ? { ...y, icd: e.target.value } : y)))} placeholder="МКБ-10" />
          <button type="button" aria-label="Олиб ташлаш" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, { t: '', icd: '' }])}>＋ Қўшиш</button>
    </div>
  );
}

export default function PlanEditor({ initial, approveMode, onClose, onSave }: Props) {
  const [r, setR] = useState<PlanResult>(() => JSON.parse(JSON.stringify(initial ?? {})));
  const ref = useRef<HTMLDivElement>(null);
  const set = <K extends keyof PlanResult>(k: K, v: PlanResult[K]) => setR((o) => ({ ...o, [k]: v }));
  const setEs = (k: string, v: unknown) => setR((o) => ({ ...o, eslatma: { ...(o.eslatma ?? {}), [k]: v } }));
  const drugs = r.dori ?? [];
  const setDrug = (i: number, patch: Partial<PlanDrug>) => set('dori', drugs.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const es = r.eslatma ?? {};

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const clean = (): PlanResult => ({
    ...r,
    asorat: (r.asorat ?? []).filter((x) => x.t?.trim()),
    yondosh: (r.yondosh ?? []).filter((x) => x.t?.trim()),
    dori: drugs.filter((d) => d.inn?.trim()),
    maqsad: (r.maqsad ?? []).filter((m) => m.k?.trim()),
  });

  return (
    <div className="gt-modal" role="dialog" aria-modal="true" aria-label="Ташхис ва даволаш режасини таҳрирлаш">
      <div className="gt-modal-box" ref={ref} tabIndex={-1}>
        <div className="flex items-center justify-between gap-3 border-b border-gt-line pb-2">
          <h2 className="m-0 text-[18px]">{approveMode ? 'Режани текшириш ва тасдиқлаш' : 'Режани таҳрирлаш'}</h2>
          <button type="button" onClick={onClose} aria-label="Ёпиш">✕</button>
        </div>

        <div className="gt-modal-body space-y-4">
          <section className="space-y-2">
            <h3 className="m-0 text-[15px]">Ташхис</h3>
            <div className="flex gap-1.5">
              <label className="flex-1">Асосий ташхис<input value={r.asosiy?.t ?? ''} onChange={(e) => set('asosiy', { ...(r.asosiy ?? { t: '' }), t: e.target.value })} /></label>
              <label className="max-w-[130px]">МКБ-10<input value={r.asosiy?.icd ?? ''} onChange={(e) => set('asosiy', { ...(r.asosiy ?? { t: '' }), icd: e.target.value })} /></label>
            </div>
            <label>Касаллик босқичи ва оғирлик даражаси<input value={r.bosqich ?? ''} onChange={(e) => set('bosqich', e.target.value)} /></label>
            <DxList label="Асоратлар" items={r.asorat ?? []} onChange={(v) => set('asorat', v)} />
            <DxList label="Ёндош (йўлдош) касалликлар" items={r.yondosh ?? []} onChange={(v) => set('yondosh', v)} />
            <Lines label="Хавф омиллари" value={r.xavf_omil} onChange={(v) => set('xavf_omil', v)} />
          </section>

          <section className="space-y-2">
            <h3 className="m-0 text-[15px]">Даволаш мақсади</h3>
            {(r.maqsad ?? []).map((m, i) => (
              <div key={i} className="grid grid-cols-[1.2fr_1fr_1fr_1.2fr_auto] gap-1.5 max-[700px]:grid-cols-2">
                {(['k', 'hozir', 'target', 'foyda'] as const).map((f) => (
                  <input key={f} value={m[f] ?? ''} placeholder={{ k: 'кўрсаткич', hozir: 'ҳозир', target: 'мақсад', foyda: 'нима беради' }[f]}
                    onChange={(e) => set('maqsad', (r.maqsad ?? []).map((x, j) => (j === i ? { ...x, [f]: e.target.value } : x)))} />
                ))}
                <button type="button" aria-label="Олиб ташлаш" onClick={() => set('maqsad', (r.maqsad ?? []).filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            <button type="button" onClick={() => set('maqsad', [...(r.maqsad ?? []), { k: '', hozir: '', target: '', foyda: '' }])}>＋ Мақсад қўшиш</button>
          </section>

          <section className="space-y-2">
            <h3 className="m-0 text-[15px]">Дори-дармонлар</h3>
            {drugs.map((d, i) => (
              <div key={i} className="rounded-xl border border-gt-line p-2">
                <div className="grid grid-cols-[110px_1.3fr_1fr_0.9fr_auto] gap-1.5 max-[700px]:grid-cols-2">
                  <select value={d.tur ?? 'таблетка'} onChange={(e) => setDrug(i, { tur: e.target.value })} aria-label="Тури">
                    <option>таблетка</option><option>укол</option><option>томчи</option>
                  </select>
                  <input value={d.inn} onChange={(e) => setDrug(i, { inn: e.target.value })} placeholder="халқаро номи" aria-label="Дори номи" />
                  <input value={d.savdo ?? ''} onChange={(e) => setDrug(i, { savdo: e.target.value })} placeholder="савдо номи" aria-label="Савдо номи" />
                  <input value={d.doza ?? ''} onChange={(e) => setDrug(i, { doza: e.target.value })} placeholder="доза" aria-label="Доза" />
                  <button type="button" aria-label="Дорини олиб ташлаш" onClick={() => set('dori', drugs.filter((_, j) => j !== i))}>✕</button>
                </div>
                <div className="mt-1.5 grid grid-cols-[2fr_1fr_1.3fr_auto] gap-1.5 max-[700px]:grid-cols-1">
                  <input value={d.qanday ?? ''} onChange={(e) => setDrug(i, { qanday: e.target.value })} placeholder="қандай қабул қилинади" aria-label="Қабул тартиби" />
                  <input value={d.muddat ?? ''} onChange={(e) => setDrug(i, { muddat: e.target.value })} placeholder="муддат" aria-label="Муддат" />
                  <input value={d.nima ?? ''} onChange={(e) => setDrug(i, { nima: e.target.value })} placeholder="нима учун" aria-label="Нима учун" />
                  <label className="flex-row items-center gap-1 text-gt-ink"><input type="checkbox" className="w-auto" checked={!!d.bad} onChange={(e) => setDrug(i, { bad: e.target.checked })} /> БАД</label>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => set('dori', [...drugs, { tur: 'таблетка', inn: '', savdo: '', doza: '', qanday: '', muddat: '', nima: '', bad: false }])}>＋ Дори қўшиш</button>
          </section>

          <section className="grid grid-cols-2 gap-2 max-[700px]:grid-cols-1">
            <h3 className="col-span-full m-0 text-[15px]">Овқатланиш, жисмоний фаоллик, уйқу ва кун тартиби</h3>
            <label>Мумкин эмас<textarea rows={2} value={es.mumkin_emas ?? ''} onChange={(e) => setEs('mumkin_emas', e.target.value)} /></label>
            <label>Ҳафтада 1–2 марта<textarea rows={2} value={es.haftada ?? ''} onChange={(e) => setEs('haftada', e.target.value)} /></label>
            <label>Ҳар куни мумкин<textarea rows={2} value={es.harkun ?? ''} onChange={(e) => setEs('harkun', e.target.value)} /></label>
            <label>Овқат миқдори / изоҳ<textarea rows={2} value={es.minmax ?? ''} onChange={(e) => setEs('minmax', e.target.value)} /></label>
            <Lines label="Жисмоний фаоллик (ҳафталар бўйича)" value={es.harakat?.map(memoText)} onChange={(v) => setEs('harakat', v)} />
            <Lines label="Уйқу ва кун тартиби" value={es.uyqu} onChange={(v) => setEs('uyqu', v)} />
            <Lines label="Қанд назорати" value={es.qand} onChange={(v) => setEs('qand', v)} />
            <Lines label="Бемор учун махсус тавсия" value={es.maxsus} onChange={(v) => setEs('maxsus', v)} />
          </section>

          <section className="grid grid-cols-2 gap-2 max-[700px]:grid-cols-1">
            <h3 className="col-span-full m-0 text-[15px]">Беморнинг соғлиқ режаси (Word 2-бет)</h3>
            <label className="col-span-full">Мотивация (1–2 жумла)<textarea rows={2} value={es.motiv ?? ''} onChange={(e) => setEs('motiv', e.target.value)} /></label>
            <PairLines label="Дориларни қачон ичиш" hint="вақт — дорилар" keys={['vaqt', 'dorilar']} sep="—" value={es.dori_jadval} onChange={(v) => setEs('dori_jadval', v)} />
            <PairLines label="Кунлик одатлар" hint="вақт — иш" keys={['vaqt', 'ish']} sep="—" value={es.odatlar} onChange={(v) => setEs('odatlar', v)} />
            <PairLines label="Ўрнига ейинг" hint="олдин → ўрнига" keys={['oldin', 'orniga']} sep="→" value={es.almashtir} onChange={(v) => setEs('almashtir', v)} />
            <Lines label="Уйда кузатиладиган кўрсаткичлар (4 ҳафталик жадвал)" value={es.kuzatuv} onChange={(v) => setEs('kuzatuv', v)} />
            {([['nonushta', 'Нонушта'], ['tushlik', 'Тушлик'], ['kechki', 'Кечки овқат'], ['oraliq', 'Оралиқ']] as const).map(([k, l]) => (
              <label key={k}>Меню — {l}<input value={es.menyu?.[k] ?? ''} onChange={(e) => setEs('menyu', { ...(es.menyu ?? {}), [k]: e.target.value })} /></label>
            ))}
          </section>

          <section className="grid grid-cols-2 gap-2 max-[700px]:grid-cols-1">
            <h3 className="col-span-full m-0 text-[15px]">Назорат ва қайта кўрик</h3>
            <label>Назорат таҳлиллари ва муддатлари<textarea rows={3} value={r.nazorat ?? ''} onChange={(e) => set('nazorat', e.target.value)} /></label>
            <label>Қайта кўрик санаси<input value={r.korik ?? ''} onChange={(e) => set('korik', e.target.value)} placeholder="КК.ОО.ЙЙЙЙ" /></label>
            <Lines label="Дарҳол мурожаат қилиш белгилари" value={r.xavf} onChange={(v) => set('xavf', v)} />
            <Lines label="Тасдиқлаш учун керак" value={r.kerak} onChange={(v) => set('kerak', v)} />
            <Lines label="Шифокорга огоҳлантириш" value={r.ogoh} onChange={(v) => set('ogoh', v)} />
            <label>Қўшимча тавсия (бланкада изоҳ)<textarea rows={3} value={r.izoh ?? ''} onChange={(e) => set('izoh', e.target.value)} /></label>
          </section>
        </div>

        <div className="actions border-t border-gt-line pt-3">
          <button type="button" onClick={() => onSave(clean(), { approve: false, word: false })}>Ўзгаришларни сақлаш</button>
          <button type="button" onClick={() => onSave(clean(), { approve: true, word: false })}>Тасдиқлаш</button>
          <button type="button" className="primary" onClick={() => onSave(clean(), { approve: true, word: true })}>Тасдиқлаш ва Word бланка</button>
          <span className="hint">Тасдиқланган режа ва Word нусхаси бемор карточкасида сақланади.</span>
        </div>
      </div>
    </div>
  );
}
