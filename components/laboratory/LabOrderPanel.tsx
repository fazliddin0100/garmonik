'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ElementType } from 'react';
import { FlaskConical, Plus, Trash2, RefreshCw, CheckCircle2, Clock, XCircle, Search, ChevronDown, Download } from 'lucide-react';
import { parseOtherLabResults } from '@/lib/gormonik-plus/other-lab-results';
import { downloadGormonikDocx, loadGormonikDocxAssets, type GormonikWordBlock } from '@/lib/gormonik-plus/word-export';
import { buildLabReferralBlocks, buildPatientPlanBlocks } from '@/lib/gormonik-plus/word-plan-template';

// в”Ђв”Ђв”Ђ Types в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

type PriceItem = {
  id: string;
  name: string;
  price: number;
  group_name: string;
  prep: string;
};

type SelectedItem = PriceItem & { on: boolean; why: string; zarur: boolean };

type LabOrder = {
  id: string;
  patient_name: string;
  patient_byear: string;
  complaint: string;
  objective: string;
  items: { name: string; price: number; why: string; zarur: boolean; prep: string }[];
  total_price: number;
  preparation: string;
  initial_thought: string;
  note: string;
  status: 'pending' | 'done' | 'cancelled';
  created_at: string;
};

type DoctorVisitRecord = {
  id: string;
  patient_name: string;
  patient_byear: string;
  category: string;
  clinical_data: Record<string, unknown>;
  diagnosis_data: Record<string, unknown>;
  created_at: string;
};

const DOCTOR_FIELD_LABELS: Record<string, string> = {
  age: 'Ёши', sex: 'Жинси', weight: 'Вазн, кг', height: 'Бўй, см', waist: 'Бел айланаси, см', bp: 'Қон босими', pulse: 'Пульс, /дақ',
  allergy: 'Аллергия', complaint: 'Шикоят ва анамнез', objective: 'Объектив кўрик (қисқача)', dmtype: 'Диабет тури', preg: 'Ҳомиладорлик', hair: 'Ҳайз цикли / соч ҳолати',
  hba1c: 'HbA1c, %', glucose: 'Глюкоза, ммоль/л', insulin: 'Инсулин, мкМЕ/мл', c_peptide: 'С-пептид', tsh: 'ТТГ, мМЕ/л', ft4: 'Эркин Т4', tpo: 'Анти-ТПО',
  hemoglobin: 'Гемоглобин, г/л', creatinine: 'Креатинин, мкмоль/л', ferritin: 'Ферритин', mcv: 'MCV', b12: 'B12', vitamin_d: 'D витамин 25-OH', gad: 'Анти-GAD',
  ketones: 'Кетон, ммоль/л', potassium: 'Калий, ммоль/л', sodium: 'Натрий, ммоль/л', calcium: 'Кальций, ммоль/л', phosphorus: 'Фосфор', acr: 'Альбумин/креатинин', ldl: 'ЛПНП',
  alt: 'АЛТ', testosterone: 'Тестостерон', prolactin: 'Пролактин', hematocrit: 'Гематокрит, %', pbf: 'Ёғ массаси, % (InBody)', smm: 'Скелет мушаги, кг (InBody)',
  visceral_fat: 'Висцерал ёғ даражаси', other_labs: 'Бошқа натижалар',
};

function displayValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(displayValue).filter(Boolean).join(', ');
  return JSON.stringify(value);
}

const fmt = (n: number) =>
  n.toLocaleString('uz-UZ').replace(/,/g, ' ');

const GROUP_OPTIONS = [
  'Gematologiya', 'Biokimyo', 'Gormonlar', 'Qalqonsimon bez',
  'Diabet', 'Vitamin va mikroelementlar', 'Siydik', 'Immunologiya va infektsiyalar',
  'Koagulogamma', 'Boshqa',
];

// в”Ђв”Ђв”Ђ Sub-component: Narxnoma tab в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

function PriceTab() {
  const [items, setItems] = useState<PriceItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newGroup, setNewGroup] = useState('Boshqa');
  const [newPrep, setNewPrep] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  async function importPriceList(files: File[], replace: boolean) {
    setMsg('Narxnoma fayli o‘qilmoqda…');
    try {
      const XLSX = await import('xlsx');
      const tableFiles = files.filter(file => /\.(xlsx|xls|ods|csv|txt)$/i.test(file.name));
      const visualFiles = files.filter(file => file.type === 'application/pdf' || file.type.startsWith('image/'));
      if (tableFiles.length + visualFiles.length !== files.length) throw new Error('Excel, CSV, PDF ёки расм файлларини танланг');
      const imported = (await Promise.all(tableFiles.map(async file => {
        const workbook = XLSX.read(await file.arrayBuffer());
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
        return rows.map(row => ({
          name: String(row.name ?? row.name_uz ?? row['Tahlil nomi'] ?? row['Таҳлил номи'] ?? '').trim(),
          price: Number(row.price ?? row['Narxi'] ?? row['Нархи'] ?? 0) || 0,
          group_name: String(row.group_name ?? row.group ?? row['Guruh'] ?? row['Гуруҳ'] ?? 'Boshqa').trim(),
          prep: String(row.prep ?? row['Tayyorgarlik'] ?? row['Тайёргарлик'] ?? '').trim(),
        }));
      }))).flat().filter(row => row.name);
      if (visualFiles.length) {
        const form = new FormData();
        form.set('action', 'extract-catalog');
        visualFiles.forEach(file => form.append('files', file));
        const response = await fetch('/api/doctor/gormonik-plus/assist', { method: 'POST', body: form });
        const data = await response.json() as { items?: { name: string; price: number; group_name: string; prep: string }[]; error?: string };
        if (!response.ok) throw new Error(data.error ?? 'AI narxnomani o‘qiy olmadi');
        imported.push(...(data.items ?? []).map(item => ({ ...item, name: item.name.trim() })).filter(item => item.name));
      }
      if (!imported.length) {
        setMsg('Faylda tahlil nomlari topilmadi. Ustunlar: name, price, group_name, prep.');
        return;
      }
      if (replace) {
        for (const item of items) {
          const response = await fetch(`/api/lab-price?id=${encodeURIComponent(item.id)}`, { method: 'DELETE', credentials: 'include' });
          if (!response.ok) throw new Error('Eski narxnoma bandlarini o‘chirib bo‘lmadi');
        }
      }
      let count = 0;
      for (const item of imported) {
        const response = await fetch('/api/lab-price', {
          method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
        if (!response.ok) throw new Error('Narxnoma bandini saqlab bo‘lmadi');
        count++;
      }
      await load();
      setMsg(`${count} ta tahlil import qilindi`);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Faylni o‘qib bo‘lmadi');
    }
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lab-price', { credentials: 'include' });
      const data = await res.json() as { items?: PriceItem[] };
      setItems(data.items ?? []);
    } catch {
      setMsg('Нархнома юкланмади');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function seedGormonikPrices(replace: boolean) {
    setSeeding(true);
    setMsg(replace ? 'Gormonik narxnoma almashtirilmoqda…' : 'Gormonik narxnoma qo‘shilmoqda…');
    try {
      const response = await fetch('/api/lab-price', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seed: 'gormonik', replace }),
      });
      const data = await response.json() as { items?: PriceItem[]; inserted?: number; total?: number; error?: string };
      if (!response.ok) throw new Error(data.error ?? 'Narxnoma yuklanmadi');
      setItems(data.items ?? []);
      setMsg(`Gormonik narxnoma: ${data.inserted ?? 0} ta qo‘shildi (jami ${data.total ?? data.items?.length ?? 0})`);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Narxnoma yuklanmadi');
    } finally {
      setSeeding(false);
    }
  }

  async function addItem() {
    if (!newName.trim()) { setMsg('Таҳлил номини киритинг'); return; }
    try {
      const res = await fetch('/api/lab-price', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, price: Number(newPrice) || 0, group_name: newGroup, prep: newPrep }),
      });
      const data = await res.json() as { item?: PriceItem; error?: string };
      if (data.item) {
        setItems(prev => [...prev, data.item!].sort((a, b) =>
          a.group_name.localeCompare(b.group_name) || a.name.localeCompare(b.name)
        ));
        setNewName(''); setNewPrice(''); setNewPrep('');
        setMsg(`Қўшилди: ${data.item.name}`);
      } else {
        setMsg(data.error ?? 'Хатолик');
      }
    } catch {
      setMsg('Сервер хатоси');
    }
  }

  async function deleteItem(id: string) {
    try {
      await fetch(`/api/lab-price?id=${id}`, { method: 'DELETE', credentials: 'include' });
      setItems(prev => prev.filter(i => i.id !== id));
    } catch {
      setMsg('Ўчириб бўлмади');
    }
  }

  const filtered = items.filter(i =>
    !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.group_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Янги таҳлил қўшиш */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <h3 className="font-semibold text-slate-800 text-sm">Янги таҳлил қўшиш</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <input
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none lg:col-span-1"
            placeholder="Таҳлил номи *"
            value={newName}
            onChange={e => setNewName(e.target.value)}
          />
          <input
            type="number"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            placeholder="Нархи (сўм)"
            value={newPrice}
            onChange={e => setNewPrice(e.target.value)}
          />
          <select
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            value={newGroup}
            onChange={e => setNewGroup(e.target.value)}
          >
            {GROUP_OPTIONS.map(g => <option key={g}>{g}</option>)}
          </select>
          <input
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            placeholder="Тайёргарлик (ихтиёрий)"
            value={newPrep}
            onChange={e => setNewPrep(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={addItem}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            <Plus className="size-4" /> Қўшиш
          </button>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void seedGormonikPrices(true)}
            className="flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-60"
          >
            {seeding ? <RefreshCw className="size-4 animate-spin" /> : <FlaskConical className="size-4" />}
            Gormonik narxnomani yuklash
          </button>
          <button onClick={load} className="text-slate-400 hover:text-slate-600 transition-colors" aria-label="Yangilash">
            <RefreshCw className="size-4" />
          </button>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input type="checkbox" checked={replaceExisting} onChange={event => setReplaceExisting(event.target.checked)} />
            Эски нархномани алмаштириш
          </label>
          <label className="cursor-pointer rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            Excel / CSV / PDF / расм импорт
            <input className="hidden" type="file" multiple accept=".xlsx,.xls,.ods,.csv,.txt,application/pdf,image/*" onChange={event => {
              const files = Array.from(event.target.files ?? []);
              if (files.length) void importPriceList(files, replaceExisting);
              event.currentTarget.value = '';
            }} />
          </label>
          {msg && <span className="text-xs text-emerald-700">{msg}</span>}
        </div>
        <p className="text-xs text-slate-500">
          «Gormonik narxnomani yuklash» — PDF dagi laboratoriya tahlillarini (қон, сийдик, гемоглобин, ТТГ…) Нархномага киритади.
        </p>
      </div>

      {/* Ro'yxat */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <Search className="size-4 text-slate-400 shrink-0" />
          <input
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
            placeholder="Қидириш…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <span className="text-xs text-slate-400">{filtered.length} ta</span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Юкланмоқда…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">Нархнома бўш ёки натижа топилмади.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2.5 text-left">Таҳлил номи</th>
                  <th className="px-4 py-2.5 text-right">Нархи</th>
                  <th className="px-4 py-2.5 text-left">Гуруҳ</th>
                  <th className="px-4 py-2.5 text-left hidden sm:table-cell">Тайёргарлик</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 font-medium text-slate-800">{item.name}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{fmt(item.price)}</td>
                    <td className="px-4 py-2.5 text-slate-500 text-xs">{item.group_name}</td>
                    <td className="px-4 py-2.5 text-slate-400 text-xs hidden sm:table-cell">{item.prep || '—'}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="text-slate-300 hover:text-red-500 transition-colors"
                        title="O'chirish"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// в”Ђв”Ђв”Ђ Sub-component: Yangi buyurtma в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

type OrderPatient = { name: string; year: string; complaint: string; objective: string; clinical_data?: Record<string, string> };

function NewOrderTab({
  onSaved,
  patient,
  showPatientFields = true,
}: {
  onSaved: () => void;
  patient?: OrderPatient;
  showPatientFields?: boolean;
}) {
  const [priceItems, setPriceItems] = useState<PriceItem[]>([]);
  const [selected, setSelected] = useState<SelectedItem[]>([]);
  const [search, setSearch] = useState('');
  const [showCatalog, setShowCatalog] = useState(false);

  const [patientName, setPatientName] = useState(patient?.name ?? '');
  const [patientByear, setPatientByear] = useState(patient?.year ?? '');
  const [complaint, setComplaint] = useState(patient?.complaint ?? '');
  const [objective, setObjective] = useState(patient?.objective ?? '');
  const [note, setNote] = useState('');

  const [saving, setSaving] = useState(false);
  const [recommending, setRecommending] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [aiPreparation, setAiPreparation] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<{ name: string; why: string }[]>([]);
  const [msg, setMsg] = useState('');
  const [manualTouched, setManualTouched] = useState(false);
  const lastAutoKey = useRef('');
  const recommendRef = useRef<(opts?: { silent?: boolean }) => Promise<void>>(async () => {});

  useEffect(() => {
    if (!patient) return;
    setPatientName(patient.name);
    setPatientByear(patient.year);
    setComplaint(patient.complaint);
    setObjective(patient.objective);
  }, [patient?.name, patient?.year, patient?.complaint, patient?.objective]);

  useEffect(() => {
    fetch('/api/lab-price', { credentials: 'include' })
      .then(r => r.json() as Promise<{ items?: PriceItem[] }>)
      .then(d => setPriceItems(d.items ?? []))
      .catch(() => {});
  }, []);

  function toggleItem(item: PriceItem) {
    setManualTouched(true);
    setSelected(prev => {
      const ex = prev.find(s => s.id === item.id);
      if (ex) return prev.filter(s => s.id !== item.id);
      return [...prev, { ...item, on: true, why: '', zarur: true }];
    });
  }

  const total = selected.filter(s => s.on).reduce((sum, s) => sum + s.price, 0);

  const filteredPrice = priceItems.filter(i =>
    !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.group_name.toLowerCase().includes(search.toLowerCase())
  );

  async function recommendTests(opts?: { silent?: boolean }) {
    if (!patientName.trim()) {
      if (!opts?.silent) setMsg('Аввал бемор Ф.И.Ш.ни киритинг');
      return;
    }
    if (!complaint.trim() && !objective.trim()) {
      if (!opts?.silent) setMsg('Аввал «Шикоят ва анамнез» ёки «Объектив кўрик»ни киритинг');
      return;
    }
    if (!priceItems.length) {
      if (!opts?.silent) setMsg('Аввал лаборатория нархномасини тўлдиринг');
      return;
    }
    setRecommending(true);
    if (!opts?.silent) setMsg('');
    setAiSummary('');
    setAiSuggestions([]);
    try {
      const form = new FormData();
      form.set('action', 'recommend');
      form.set('clinical', JSON.stringify({
        patient_name: patientName,
        patient_byear: patientByear,
        complaint,
        objective,
        note,
        clinical_data: patient?.clinical_data ?? {},
        visit_stage: 'first_visit_no_diagnosis',
      }));
      form.set('catalog', JSON.stringify(priceItems));
      form.set('instruction', note);
      const response = await fetch('/api/doctor/gormonik-plus/assist', { method: 'POST', body: form });
      const data = await response.json() as {
        items?: (PriceItem & { why: string; zarur: boolean })[];
        suggestions?: { name: string; why: string }[];
        initial_thought?: string;
        preparation?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? 'AI тавсияси олинмади');
      const recommendations = data.items ?? [];
      const suggestions = data.suggestions ?? [];
      setSelected(previous => {
        const previousById = new Map(previous.map(item => [item.id, item]));
        const offIds = new Set(previous.filter(item => !item.on).map(item => item.id));
        const suggested = recommendations.filter(item => !offIds.has(item.id)).map(item => {
          const prior = previousById.get(item.id);
          return {
            ...item,
            on: prior ? prior.on : true,
            why: prior?.why?.trim() ? prior.why : item.why,
            zarur: prior ? prior.zarur : item.zarur,
          };
        });
        const keepManual = previous.filter(item => item.on && !suggested.some(next => next.id === item.id));
        return [...suggested, ...keepManual];
      });
      setShowCatalog(true);
      setAiSuggestions(suggestions);
      setAiSummary(data.initial_thought?.trim()
        || (recommendations.length
          ? `Шикоят/кўрик асосида нархномадан ${recommendations.length} та таҳлил таклиф қилинди. Қўшиш, ўзгартириш ёки ўчириш мумкин.`
          : suggestions.length
            ? 'Нархномада мос таҳлил топилмади. Қуйидагилар ихтиёрий таклифлар; кераклисини қўшишингиз мумкин.'
            : 'Маълумот асосида аниқ таклиф топилмади. Нархномадан таҳлилни қўлда танлашингиз мумкин.'));
      setAiPreparation(data.preparation ?? '');
      setMsg(recommendations.length ? `${recommendations.length} та таҳлил таклиф қилинди` : 'AI таҳлили тайёр');
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'AI хизматига уланиб бўлмади');
    } finally {
      setRecommending(false);
    }
  }

  recommendRef.current = recommendTests;

  useEffect(() => {
    const key = `${patientName.trim()}|${complaint.trim()}|${objective.trim()}|${priceItems.length}`;
    if (!patientName.trim() || (!complaint.trim() && !objective.trim()) || !priceItems.length) return;
    if (manualTouched) return;
    if (key === lastAutoKey.current) return;
    const timer = window.setTimeout(() => {
      lastAutoKey.current = key;
      void recommendRef.current({ silent: true });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [patientName, complaint, objective, priceItems.length, manualTouched]);

  async function save() {
    const active = selected.filter(s => s.on);
    if (!patientName.trim()) { setMsg('Bemor ismini kiriting'); return; }
    if (active.length === 0) { setMsg('Kamida 1 ta tahlil tanlang'); return; }

    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/lab-orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_name: patientName,
          patient_byear: patientByear,
          complaint,
          objective,
          note,
          items: active.map(s => ({
            item_id: s.id,
            name: s.name,
            price: s.price,
            why: s.why || '',
            zarur: s.zarur,
            prep: s.prep || '',
          })),
          total_price: total,
          preparation: aiPreparation,
          initial_thought: aiSummary,
        }),
      });
      const data = await res.json() as { order?: LabOrder; error?: string };
      if (data.order) {
        setMsg('Buyurtma saqlandi!');
        if (showPatientFields) {
          setPatientName(''); setPatientByear(''); setComplaint('');
          setObjective('');
        }
        setNote(''); setSelected([]); setAiSummary(''); setAiPreparation(''); setAiSuggestions([]);
        setTimeout(onSaved, 800);
      } else {
        setMsg(data.error ?? 'Xatolik');
      }
    } catch {
      setMsg('Server xatosi');
    } finally {
      setSaving(false);
    }
  }

  async function exportReferral() {
    const active = selected.filter(item => item.on);
    if (!patientName.trim() || active.length === 0) {
      setMsg('Yo‘llanma uchun bemor va kamida bitta tahlilni kiriting');
      return;
    }
    const blocks = buildLabReferralBlocks({
      patientName,
      patientYear: patientByear,
      complaint,
      objective,
      note,
      items: active.map(item => ({ name: item.name, prep: item.prep, price: item.price })),
      total,
    });
    downloadGormonikDocx(
      blocks,
      `Tahlil-yollanma-${patientName.trim().replace(/[^\p{L}\p{N}-]+/gu, '-')}.docx`,
      await loadGormonikDocxAssets(),
    );
    setMsg('Йўлланма Word намунаси бўйича юклаб олинди');
  }

  return (
    <div className="gormonik-plus-theme space-y-4">
      {/* Бемор маълумотлари */}
      {showPatientFields && <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <div>
          <h3 className="font-semibold text-slate-800 text-sm">Бемор шикояти ва кўрик</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Қуйидаги шикоят ва объектив кўрикка қараб AI клиникада топширилиши керак бўлган таҳлилларни
            (масалан: умумий қон таҳлили, сийдик, гемоглобин, глюкоза, ТТГ ва б.) таклиф қилади.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            placeholder="Ф.И.Ш. *"
            value={patientName}
            onChange={e => setPatientName(e.target.value)}
          />
          <input
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            placeholder="Туғилган йили"
            value={patientByear}
            onChange={e => setPatientByear(e.target.value)}
          />
        </div>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600">Шикоят ва анамнез</span>
          <textarea
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none resize-y"
            rows={3}
            placeholder="Масалан: чарчоқ, оғиз қуриши, тез-тез сийиш…"
            value={complaint}
            onChange={e => { setManualTouched(false); setComplaint(e.target.value); }}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600">Объектив кўрик (қисқача)</span>
          <textarea
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none resize-y"
            rows={3}
            placeholder="Масалан: АҚБ, пульс, тери, шиш…"
            value={objective}
            onChange={e => { setManualTouched(false); setObjective(e.target.value); }}
          />
        </label>
      </div>}

      {/* Таҳлилларни танлаш */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <button
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          onClick={() => setShowCatalog(v => !v)}
        >
          <span className="flex items-center gap-2">
            <FlaskConical className="size-4 text-emerald-600" />
            Нархномадан таҳлил танлаш
            {selected.length > 0 && (
              <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                {selected.filter(s => s.on).length} ta
              </span>
            )}
          </span>
          <ChevronDown className={`size-4 text-slate-400 transition-transform ${showCatalog ? 'rotate-180' : ''}`} />
        </button>
        <div className="border-t border-slate-100 px-4 py-3">
          <button
            type="button"
            onClick={() => { setManualTouched(false); void recommendTests(); }}
            disabled={recommending}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {recommending ? <RefreshCw className="size-4 animate-spin" /> : <FlaskConical className="size-4" />}
            {recommending ? 'Таҳлиллар танланмоқда…' : 'AI: керакли лаборатория таҳлилларини чиқариш'}
          </button>
          <p className="mt-2 text-xs text-slate-500">
            Шикоят асосида қон, сийдик, гемоглобин ва бошқа нархномадаги таҳлиллар таклиф қилинади.
            Кейин шифокор танлайди, қўшади, ўзгартиради ёки ўчиради.
          </p>
          {aiSummary ? <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">{aiSummary}</p> : null}
        </div>

        {showCatalog && (
          <div className="border-t border-slate-100">
            <div className="flex items-center gap-3 px-4 py-2 border-b border-slate-50">
              <Search className="size-4 text-slate-400 shrink-0" />
              <input
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                placeholder="Қидириш…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="max-h-64 overflow-y-auto">
              {filteredPrice.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400">Нархнома бўш</div>
              ) : filteredPrice.map(item => {
                const isSelected = selected.some(s => s.id === item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleItem(item)}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 ${isSelected ? 'bg-emerald-50' : ''}`}
                  >
                    <span className={`size-4 shrink-0 rounded border ${isSelected ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300'} flex items-center justify-center`}>
                      {isSelected && <span className="block size-2 rounded-sm bg-white" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-medium text-slate-800">{item.name}</span>
                      <span className="block text-xs text-slate-400">{item.group_name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-slate-600 text-xs">{fmt(item.price)} сўм</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Танланган таҳлиллар */}
      {selected.length > 0 && (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 overflow-hidden">
          <div className="px-4 py-3 border-b border-emerald-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-emerald-800">Танланган таҳлиллар</span>
            <span className="text-sm font-bold text-emerald-700">Жами: {fmt(total)} сўм</span>
          </div>
          <div className="divide-y divide-emerald-50">
            {selected.map((s, i) => (
              <div key={s.id} className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-start">
                <div className="flex flex-1 items-start gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={s.on}
                    className="mt-1 accent-emerald-600"
                    aria-label={`${s.name} танланган`}
                    onChange={e => {
                      setManualTouched(true);
                      setSelected(prev => prev.map((x, xi) => xi === i ? { ...x, on: e.target.checked } : x));
                    }}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-800">{s.name}</span>
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <input
                          type="checkbox"
                          checked={s.zarur}
                          className="accent-emerald-600"
                          onChange={e => {
                            setManualTouched(true);
                            setSelected(prev => prev.map((x, xi) => xi === i ? { ...x, zarur: e.target.checked } : x));
                          }}
                        />
                        Зарур
                      </label>
                    </div>
                    {s.prep ? <p className="text-xs text-slate-400">{s.prep}</p> : null}
                    <input
                      className="w-full rounded-lg border border-emerald-100 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-400"
                      placeholder="Нега бу таҳлил? (ўзгартириш мумкин)"
                      value={s.why}
                      onChange={e => {
                        setManualTouched(true);
                        setSelected(prev => prev.map((x, xi) => xi === i ? { ...x, why: e.target.value } : x));
                      }}
                    />
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
                  <span className="tabular-nums text-xs text-slate-600">{fmt(s.price)}</span>
                  <button
                    type="button"
                    aria-label={`${s.name}ни ўчириш`}
                    onClick={() => {
                      setManualTouched(true);
                      setSelected(prev => prev.filter((_, xi) => xi !== i));
                    }}
                    className="text-slate-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {aiSuggestions.length > 0 && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 sm:p-5">
          <div className="mb-3 flex items-start gap-2.5">
            <FlaskConical className="mt-0.5 size-4 shrink-0 text-sky-700" />
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Каталогда йўқ эҳтимолий таклифлар</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">Бу таклифлар буюртмага автоматик кирмайди. Шифокор маъқуллаганини изоҳ майдонига қўшиши мумкин.</p>
            </div>
          </div>
          <div className="space-y-2">
            {aiSuggestions.map((suggestion, index) => (
              <div key={`${suggestion.name}-${index}`} className="flex flex-col gap-2 rounded-xl border border-sky-100 bg-white p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">{suggestion.name}</p>
                  {suggestion.why && <p className="mt-0.5 text-xs leading-5 text-slate-500">{suggestion.why}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManualTouched(true);
                      setNote(previous => previous.includes(suggestion.name) ? previous : `${previous}${previous.trim() ? '\n' : ''}${suggestion.name}${suggestion.why ? ` — ${suggestion.why}` : ''}`);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
                  >
                    <Plus className="size-3.5" /> Изоҳга қўшиш
                  </button>
                  <button
                    type="button"
                    aria-label={`${suggestion.name} таклифини ўчириш`}
                    onClick={() => setAiSuggestions(prev => prev.filter((_, i) => i !== index))}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-2.5 py-2 text-slate-400 transition hover:border-rose-200 hover:text-rose-600"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Изоҳ ва сақлаш */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <label className="block text-xs font-semibold text-slate-600">Изоҳ / танланган таклифлар</label>
        <textarea
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none resize-none"
          rows={2}
          placeholder="Изоҳ ёки маъқулланган AI таклифини шу ерга киритинг…"
          value={note}
          onChange={e => setNote(e.target.value)}
        />
        <div className="flex items-center gap-3">
          <button
            onClick={() => void exportReferral()}
            disabled={selected.filter(item => item.on).length === 0}
            className="ui-btn ui-btn-ghost disabled:opacity-50"
          >
            Йўлланма (Word)
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="ui-btn ui-btn-primary cta-pulse disabled:opacity-60"
          >
            {saving ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
            Буюртмани сақлаш
          </button>
          {msg && (
            <span className={`text-xs font-medium ${msg.includes('сақланди') ? 'text-emerald-700' : 'text-red-600'}`}>
              {msg}
            </span>
          )}
        </div>
        {aiSummary && <p className="text-xs text-slate-500">{aiSummary}</p>}
      </div>
    </div>
  );
}

// в”Ђв”Ђв”Ђ Sub-component: Buyurtmalar tarixi в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

const STATUS_LABELS: Record<string, { label: string; icon: ElementType; color: string }> = {
  pending: { label: 'Кутилмоқда', icon: Clock, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  done: { label: 'Бажарилди', icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  cancelled: { label: 'Бекор қилинди', icon: XCircle, color: 'text-slate-500 bg-slate-50 border-slate-200' },
};

function OrderHistoryTab() {
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [patientVisits, setPatientVisits] = useState<Record<string, DoctorVisitRecord[]>>({});
  const [loadingPatient, setLoadingPatient] = useState<string | null>(null);
  const [patientLoadError, setPatientLoadError] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lab-orders?mine=1', { credentials: 'include' });
      const data = await res.json() as { orders?: LabOrder[] };
      setOrders(data.orders ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function toggleOrder(order: LabOrder) {
    if (expanded === order.id) { setExpanded(null); return; }
    setExpanded(order.id);
    if (patientVisits[order.id] || loadingPatient === order.id) return;
    setLoadingPatient(order.id);
    setPatientLoadError(previous => ({ ...previous, [order.id]: '' }));
    try {
      const response = await fetch('/api/doctor/gormonik-plus/visits', { credentials: 'include', cache: 'no-store' });
      const data = await response.json() as { visits?: DoctorVisitRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error ?? 'Бемор маълумотларини юклаб бўлмади');
      const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('uz');
      const matching = (data.visits ?? []).filter(visit =>
        normalize(visit.patient_name) === normalize(order.patient_name)
        && (!visit.patient_byear || !order.patient_byear || normalize(visit.patient_byear) === normalize(order.patient_byear))
      ).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setPatientVisits(previous => ({ ...previous, [order.id]: matching }));
    } catch (error) {
      setPatientLoadError(previous => ({ ...previous, [order.id]: error instanceof Error ? error.message : 'Бемор маълумотлари юкланмади' }));
    } finally {
      setLoadingPatient(null);
    }
  }

  async function downloadPatientWord(order: LabOrder) {
    const visits = patientVisits[order.id] ?? [];
    const visit = visits[0];
    const labExtra: GormonikWordBlock[] = [
      { type: 'heading', text: 'ТАҲЛИЛ БУЮРТМАСИ' },
      { type: 'paragraph', text: `Буюртма санаси: ${new Date(order.created_at).toLocaleString('uz-UZ')}     Ҳолати: ${STATUS_LABELS[order.status]?.label ?? order.status}` },
      { type: 'table', headers: ['№', 'Таҳлил', 'Асос', 'Тайёргарлик', 'Нархи'], rows: order.items.map((item, index) => [String(index + 1), item.name, item.why || '—', item.prep || '—', `${fmt(item.price)} сўм`]) },
      { type: 'paragraph', text: `Жами: ${fmt(order.total_price)} сўм`, bold: true },
    ];
    if (order.preparation) labExtra.push({ type: 'heading', text: 'ТАЙЁРГАРЛИК БЎЙИЧА КЎРСАТМА' }, { type: 'paragraph', text: order.preparation });
    if (order.initial_thought) labExtra.push({ type: 'heading', text: 'ТАҲЛИЛ БЎЙИЧА ХУЛОСА' }, { type: 'paragraph', text: order.initial_thought });
    if (order.note) labExtra.push({ type: 'heading', text: 'ШИФОКОР ИЗОҲИ' }, { type: 'paragraph', text: order.note });

    const clinicalFromVisit = Object.fromEntries(
      Object.entries(visit?.clinical_data ?? {}).map(([key, value]) => [key, displayValue(value)]),
    );
    const diagnosisRaw = visit?.diagnosis_data ?? {};
    const prescriptions = Array.isArray(diagnosisRaw.prescriptions)
      ? diagnosisRaw.prescriptions.flatMap((entry, index) => {
          if (!entry || typeof entry !== 'object') return [];
          const item = entry as Record<string, unknown>;
          const name = displayValue(item.name);
          if (!name) return [];
          return [{
            id: displayValue(item.id) || `prescription-${index}`,
            name,
            type: displayValue(item.type),
            dose: displayValue(item.dose),
            route: displayValue(item.route),
            schedule: displayValue(item.schedule),
            duration: displayValue(item.duration),
            quantity: displayValue(item.quantity),
            unit: displayValue(item.unit),
            instructions: displayValue(item.instructions),
          }];
        })
      : [];

    const blocks = buildPatientPlanBlocks({
      patient: {
        name: order.patient_name,
        year: order.patient_byear,
        date: new Date(order.created_at).toLocaleDateString('uz-UZ'),
      },
      clinical: {
        ...clinicalFromVisit,
        allergy: clinicalFromVisit.allergy || '',
        complaint: clinicalFromVisit.complaint || order.complaint || '',
        objective: clinicalFromVisit.objective || order.objective || '',
      },
      diagnosis: {
        diagnosis: displayValue(diagnosisRaw.diagnosis),
        goal: displayValue(diagnosisRaw.goal),
        period: displayValue(diagnosisRaw.period),
        plan: displayValue(diagnosisRaw.plan),
        report: displayValue(diagnosisRaw.report),
        category: displayValue(diagnosisRaw.category),
      },
      prescriptions,
      includePatientMemo: true,
      extraSections: labExtra,
    });

    downloadGormonikDocx(
      blocks,
      `Gormonik-${order.patient_name.trim().replace(/[^\p{L}\p{N}-]+/gu, '-')}-laboratoriya.docx`,
      await loadGormonikDocxAssets(),
    );
  }

  async function changeStatus(id: string, status: 'done' | 'cancelled') {
    setUpdating(id);
    try {
      const res = await fetch(`/api/lab-orders?id=${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json() as { order?: LabOrder };
      if (data.order) {
        setOrders(prev => prev.map(o => o.id === id ? data.order! : o));
      }
    } finally {
      setUpdating(null);
    }
  }

  if (loading) return <div className="p-10 text-center text-sm text-slate-400">Юкланмоқда…</div>;
  if (orders.length === 0) return (
    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
      <FlaskConical className="mx-auto mb-3 size-10 text-slate-200" />
      <p className="text-sm text-slate-400">Hozircha buyurtma yo'q</p>
    </div>
  );

  return (
    <div className="space-y-3">
      {orders.map(order => {
        const st = STATUS_LABELS[order.status] ?? STATUS_LABELS.pending;
        const Icon = st.icon;
        const isOpen = expanded === order.id;
        const activeItems = order.items.filter((_, i) => i >= 0);

        return (
          <div key={order.id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <button
              className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-slate-50 transition-colors"
              onClick={() => void toggleOrder(order)}
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-800 text-sm">{order.patient_name}</span>
                  {order.patient_byear && <span className="text-xs text-slate-400">{order.patient_byear}-yil</span>}
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${st.color}`}>
                    <Icon className="size-3" />{st.label}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap gap-2 text-xs text-slate-400">
                  <span>{new Date(order.created_at).toLocaleDateString('uz-UZ')}</span>
                  <span>В·</span>
                  <span>{order.items.length} ta tahlil</span>
                  <span>В·</span>
                  <span className="font-medium text-slate-600">{fmt(order.total_price)} so'm</span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">
                  {order.items.slice(0, 2).map(item => item.name).join(' · ')}
                  {order.items.length > 2 ? ` · ва яна ${order.items.length - 2} та` : ''}
                </p>
              </div>
              <ChevronDown className={`mt-0.5 size-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-800">Беморнинг сақланган маълумотлари</p>
                  <button
                    type="button"
                    onClick={() => void downloadPatientWord(order)}
                    disabled={loadingPatient === order.id}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                  >
                    {loadingPatient === order.id ? <RefreshCw className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                    Word ҳужжатни юклаб олиш
                  </button>
                </div>
                {loadingPatient === order.id && <p role="status" className="text-xs text-slate-500">Беморнинг қабул маълумотлари юкланмоқда…</p>}
                {patientLoadError[order.id] && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{patientLoadError[order.id]}</p>}
                {!loadingPatient && !patientLoadError[order.id] && patientVisits[order.id]?.length === 0 && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">Бу Ф.И.Ш. ва туғилган йил бўйича сақланган шифокор қабули топилмади. Word ҳужжатида лаборатория буюртмаси ва ундаги шикоят/кўрик маълумотлари чиқади.</p>}
                {(patientVisits[order.id] ?? []).map((visit, visitIndex) => {
                  const clinical = Object.entries(visit.clinical_data ?? {}).map(([key, value]) => ({ key, label: DOCTOR_FIELD_LABELS[key] ?? key, value: displayValue(value) })).filter(item => item.value);
                  const otherLab = clinical.find(item => item.key === 'other_labs');
                  const otherLabRows = otherLab ? parseOtherLabResults(otherLab.value) : [];
                  const regularClinical = clinical.filter(item => item.key !== 'other_labs');
                  const diagnosis = visit.diagnosis_data ?? {};
                  const diagnosisFields = Object.entries(diagnosis).filter(([key]) => key !== 'prescriptions').map(([key, value]) => ({ label: ({ diagnosis: 'Ташхис', goal: 'Даволаш мақсади', period: 'Назорат муддати', plan: 'Даволаш режаси', category: 'Бўлим / тур', report: 'Қўшимча ҳисобот' } as Record<string, string>)[key] ?? key, value: displayValue(value) })).filter(item => item.value);
                  const visitPrescriptions = Array.isArray(diagnosis.prescriptions) ? diagnosis.prescriptions.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object') : [];
                  return <section key={visit.id} className="rounded-xl border border-emerald-100 bg-white p-3.5 sm:p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold uppercase tracking-wide text-emerald-800">Қабул маълумотлари {patientVisits[order.id].length > 1 ? `· ${visitIndex + 1}` : ''}</h3><span className="text-xs text-slate-500">{new Date(visit.created_at).toLocaleString('uz-UZ')} · {visit.category}</span></div>
                    {regularClinical.length ? <dl className="grid gap-x-5 gap-y-2 sm:grid-cols-2">{regularClinical.map(item => <div key={item.label} className="border-b border-slate-100 pb-2"><dt className="text-[11px] font-semibold text-slate-400">{item.label}</dt><dd className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-5 text-slate-700">{item.value}</dd></div>)}</dl> : !otherLabRows.length ? <p className="text-xs text-slate-500">Клиник маълумотлар киритилмаган.</p> : null}
                    {otherLabRows.length > 0 && <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200"><table className="min-w-[700px] w-full text-left text-xs"><thead className="bg-emerald-50 text-emerald-900"><tr><th className="px-2.5 py-2">Таҳлил</th><th className="px-2.5 py-2">Натижа</th><th className="px-2.5 py-2">Гуруҳ</th><th className="px-2.5 py-2">Содда изоҳ</th></tr></thead><tbody className="divide-y divide-slate-100">{otherLabRows.map((item, index) => <tr key={`${item.name}-${index}`} className="align-top"><td className="px-2.5 py-2 font-semibold text-slate-800">{item.name}</td><td className="px-2.5 py-2 text-slate-700">{item.value || '—'}</td><td className="px-2.5 py-2 text-slate-600">{item.group}</td><td className="min-w-64 px-2.5 py-2 leading-5 text-slate-600">{item.purpose}</td></tr>)}</tbody></table></div>}
                    {diagnosisFields.length > 0 && <div className="mt-3 rounded-lg bg-slate-50 p-3"><h4 className="mb-2 text-xs font-semibold text-slate-600">Ташхис ва даволаш режаси</h4><dl className="space-y-2">{diagnosisFields.map(item => <div key={item.label}><dt className="text-[11px] font-semibold text-slate-400">{item.label}</dt><dd className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-5 text-slate-700">{item.value}</dd></div>)}</dl></div>}
                    {visitPrescriptions.length > 0 && <div className="mt-3"><h4 className="mb-1.5 text-xs font-semibold text-slate-600">Дори тайинлови</h4><ul className="list-inside list-disc space-y-1 text-sm text-slate-700">{visitPrescriptions.map((item, index) => <li key={String(item.id ?? index)}><b>{displayValue(item.name)}</b>{[item.dose, item.route, item.schedule, item.duration, item.quantity, item.instructions].map(displayValue).filter(Boolean).map((value, i) => <span key={`${index}-${i}`} className="text-slate-500"> · {value}</span>)}</li>)}</ul></div>}
                  </section>;
                })}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-100 bg-white p-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Бемор</span>
                    <p className="mt-1 text-sm font-medium text-slate-800">{order.patient_name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">Туғилган йили: {order.patient_byear || 'кўрсатилмаган'}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-white p-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Буюртма маълумоти</span>
                    <p className="mt-1 text-sm text-slate-700">Сана: {new Date(order.created_at).toLocaleString('uz-UZ')}</p>
                    <p className="mt-0.5 text-xs text-slate-500">Ҳолати: {st.label}</p>
                  </div>
                  {order.complaint && <div className="rounded-xl border border-slate-100 bg-white p-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Шикоят ва анамнез</span>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{order.complaint}</p>
                  </div>}
                  {order.objective && <div className="rounded-xl border border-slate-100 bg-white p-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Объектив кўрик</span>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{order.objective}</p>
                  </div>}
                </div>

                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 block mb-1.5">Буюртма қилинган таҳлиллар</span>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-slate-50">
                        {activeItems.map((item, i) => (
                          <tr key={i} className="align-top hover:bg-white">
                            <td className="py-2 pr-3 font-medium text-slate-800">{item.name}</td>
                            <td className="py-2 pr-3 text-xs leading-5 text-slate-500">
                              {item.why && <span className="block">Асос: {item.why}</span>}
                              {item.prep && <span className="block">Тайёргарлик: {item.prep}</span>}
                              {!item.why && !item.prep && <span className="text-slate-300">—</span>}
                            </td>
                            <td className="py-2 text-right tabular-nums text-slate-600 text-xs whitespace-nowrap">{fmt(item.price)} сўм</td>
                          </tr>
                        ))}
                        <tr className="font-semibold">
                          <td className="pt-2 text-slate-700" colSpan={2}>Jami</td>
                          <td className="pt-2 text-right tabular-nums text-emerald-700">{fmt(order.total_price)} so'm</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {(order.preparation || order.initial_thought || order.note) && <div className="grid gap-3 sm:grid-cols-2">
                  {order.preparation && <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Тайёргарлик бўйича умумий кўрсатма</span>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{order.preparation}</p>
                  </div>}
                  {order.initial_thought && <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-sky-800">Таҳлил бўйича қисқа хулоса</span>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{order.initial_thought}</p>
                  </div>}
                  {order.note && <div className="rounded-xl border border-slate-200 bg-white p-3 sm:col-span-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Шифокор изоҳи</span>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{order.note}</p>
                  </div>}
                </div>}

                {order.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => changeStatus(order.id, 'done')}
                      disabled={updating === order.id}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                    >
                      <CheckCircle2 className="size-3.5" /> Bajarildi deb belgilash
                    </button>
                    <button
                      onClick={() => changeStatus(order.id, 'cancelled')}
                      disabled={updating === order.id}
                      className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors"
                    >
                      <XCircle className="size-3.5" /> Bekor qilish
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// в”Ђв”Ђв”Ђ Main Component в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

type Tab = 'narxnoma' | 'yangi' | 'tarix';

export default function LabOrderPanel({
  mode = 'all',
  patient,
  onOrderSaved,
}: {
  mode?: 'all' | 'catalog' | 'order';
  patient?: OrderPatient;
  onOrderSaved?: () => void;
}) {
  const [tab, setTab] = useState<Tab>('narxnoma');
  const historyKey = useRef(0);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'narxnoma', label: 'Нархнома' },
    { id: 'yangi', label: 'AI таҳлил таклифи' },
    { id: 'tarix', label: 'Буюртмалар тарихи' },
  ];

  if (mode === 'order') {
    return (
      <div className="gormonik-plus-theme space-y-3">
        <div>
          <h3 className="font-semibold text-slate-900">Таҳлил буюртмаси</h3>
          <p className="text-xs text-slate-500">Биринчи қабул: шикоят ва объектив кўрик асосида AI таҳлилларни таклиф қилади — қўшиш/ўзгартириш/ўчириш мумкин</p>
        </div>
        <NewOrderTab onSaved={() => { onOrderSaved?.(); }} patient={patient} showPatientFields={false} />
      </div>
    );
  }

  if (mode === 'catalog') {
    return (
      <div className="gormonik-plus-theme space-y-4">
        <PriceTab />
        <OrderHistoryTab key={historyKey.current} />
      </div>
    );
  }

  return (
    <div className="gormonik-plus-theme space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3.5">
        <FlaskConical className="size-5 text-emerald-600 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Лаборатория</p>
          <p className="text-sm text-emerald-800">
            Шикоят ва объектив кўрикка қараб AI керакли таҳлилларни (қон, сийдик, гемоглобин ва б.) таклиф қилади — танлаш, қўшиш, ўзгартириш, ўчириш мумкин
          </p>
        </div>
      </div>

      <div className="flex gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-1">
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'narxnoma' && <PriceTab />}
      {tab === 'yangi' && (
        <NewOrderTab
          key={historyKey.current}
          onSaved={() => { historyKey.current += 1; setTab('tarix'); }}
          patient={patient}
          showPatientFields
        />
      )}
      {tab === 'tarix' && <OrderHistoryTab key={historyKey.current} />}
    </div>
  );
}

