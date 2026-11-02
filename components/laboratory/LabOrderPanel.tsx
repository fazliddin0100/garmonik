'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ElementType } from 'react';
import { FlaskConical, Plus, Trash2, RefreshCw, CheckCircle2, Clock, XCircle, Search, ChevronDown } from 'lucide-react';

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

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lab-price', { credentials: 'include' });
      const data = await res.json() as { items?: PriceItem[] };
      setItems(data.items ?? []);
    } catch {
      setMsg('Narxnoma yuklanmadi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function addItem() {
    if (!newName.trim()) { setMsg('Tahlil nomini kiriting'); return; }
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
        setMsg(`Qo'shildi: ${data.item.name}`);
      } else {
        setMsg(data.error ?? 'Xatolik');
      }
    } catch {
      setMsg('Server xatosi');
    }
  }

  async function deleteItem(id: string) {
    try {
      await fetch(`/api/lab-price?id=${id}`, { method: 'DELETE', credentials: 'include' });
      setItems(prev => prev.filter(i => i.id !== id));
    } catch {
      setMsg("O'chirib bo'lmadi");
    }
  }

  const filtered = items.filter(i =>
    !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.group_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Yangi tahlil qo'shish */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <h3 className="font-semibold text-slate-800 text-sm">Yangi tahlil qo'shish</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <input
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none lg:col-span-1"
            placeholder="Tahlil nomi *"
            value={newName}
            onChange={e => setNewName(e.target.value)}
          />
          <input
            type="number"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            placeholder="Narxi (so'm)"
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
            placeholder="Tayyorgarlik (ixtiyoriy)"
            value={newPrep}
            onChange={e => setNewPrep(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={addItem}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            <Plus className="size-4" /> Qo'shish
          </button>
          <button onClick={load} className="text-slate-400 hover:text-slate-600 transition-colors">
            <RefreshCw className="size-4" />
          </button>
          {msg && <span className="text-xs text-emerald-700">{msg}</span>}
        </div>
      </div>

      {/* Ro'yxat */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <Search className="size-4 text-slate-400 shrink-0" />
          <input
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
            placeholder="QidirishвЂ¦"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <span className="text-xs text-slate-400">{filtered.length} ta</span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">YuklanmoqdaвЂ¦</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">Narxnoma bo'sh yoki topilmadi.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2.5 text-left">Tahlil nomi</th>
                  <th className="px-4 py-2.5 text-right">Narxi</th>
                  <th className="px-4 py-2.5 text-left">Guruh</th>
                  <th className="px-4 py-2.5 text-left hidden sm:table-cell">Tayyorgarlik</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 font-medium text-slate-800">{item.name}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{fmt(item.price)}</td>
                    <td className="px-4 py-2.5 text-slate-500 text-xs">{item.group_name}</td>
                    <td className="px-4 py-2.5 text-slate-400 text-xs hidden sm:table-cell">{item.prep || 'вЂ”'}</td>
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

function NewOrderTab({ onSaved }: { onSaved: () => void }) {
  const [priceItems, setPriceItems] = useState<PriceItem[]>([]);
  const [selected, setSelected] = useState<SelectedItem[]>([]);
  const [search, setSearch] = useState('');
  const [showCatalog, setShowCatalog] = useState(false);

  const [patientName, setPatientName] = useState('');
  const [patientByear, setPatientByear] = useState('');
  const [complaint, setComplaint] = useState('');
  const [objective, setObjective] = useState('');
  const [note, setNote] = useState('');

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/lab-price', { credentials: 'include' })
      .then(r => r.json() as Promise<{ items?: PriceItem[] }>)
      .then(d => setPriceItems(d.items ?? []))
      .catch(() => {});
  }, []);

  function toggleItem(item: PriceItem) {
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
          preparation: '',
          initial_thought: '',
        }),
      });
      const data = await res.json() as { order?: LabOrder; error?: string };
      if (data.order) {
        setMsg('Buyurtma saqlandi!');
        setPatientName(''); setPatientByear(''); setComplaint('');
        setObjective(''); setNote(''); setSelected([]);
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

  return (
    <div className="space-y-4">
      {/* Bemor ma'lumotlari */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <h3 className="font-semibold text-slate-800 text-sm">Bemor ma'lumotlari</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            placeholder="Bemor ismi *"
            value={patientName}
            onChange={e => setPatientName(e.target.value)}
          />
          <input
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            placeholder="Tug'ilgan yili"
            value={patientByear}
            onChange={e => setPatientByear(e.target.value)}
          />
        </div>
        <textarea
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none resize-none"
          rows={2}
          placeholder="Shikoyat"
          value={complaint}
          onChange={e => setComplaint(e.target.value)}
        />
        <textarea
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none resize-none"
          rows={2}
          placeholder="Ob'ektiv ko'rik"
          value={objective}
          onChange={e => setObjective(e.target.value)}
        />
      </div>

      {/* Tahlillarni tanlash */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <button
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          onClick={() => setShowCatalog(v => !v)}
        >
          <span className="flex items-center gap-2">
            <FlaskConical className="size-4 text-emerald-600" />
            Tahlillar katalogidan tanlash
            {selected.length > 0 && (
              <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                {selected.filter(s => s.on).length} ta
              </span>
            )}
          </span>
          <ChevronDown className={`size-4 text-slate-400 transition-transform ${showCatalog ? 'rotate-180' : ''}`} />
        </button>

        {showCatalog && (
          <div className="border-t border-slate-100">
            <div className="flex items-center gap-3 px-4 py-2 border-b border-slate-50">
              <Search className="size-4 text-slate-400 shrink-0" />
              <input
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                placeholder="QidirishвЂ¦"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="max-h-64 overflow-y-auto">
              {filteredPrice.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400">Narxnoma bo'sh</div>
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
                    <span className="shrink-0 tabular-nums text-slate-600 text-xs">{fmt(item.price)} so'm</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Tanlangan tahlillar */}
      {selected.length > 0 && (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 overflow-hidden">
          <div className="px-4 py-3 border-b border-emerald-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-emerald-800">Tanlangan tahlillar</span>
            <span className="text-sm font-bold text-emerald-700">Jami: {fmt(total)} so'm</span>
          </div>
          <div className="divide-y divide-emerald-50">
            {selected.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={s.on}
                  className="accent-emerald-600"
                  onChange={e => setSelected(prev => prev.map((x, xi) => xi === i ? { ...x, on: e.target.checked } : x))}
                />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-slate-800">{s.name}</span>
                  {s.prep && <span className="block text-xs text-slate-400">{s.prep}</span>}
                </span>
                <span className="shrink-0 tabular-nums text-xs text-slate-600">{fmt(s.price)}</span>
                <button
                  onClick={() => setSelected(prev => prev.filter((_, xi) => xi !== i))}
                  className="text-slate-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Izoh va saqlash */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <textarea
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none resize-none"
          rows={2}
          placeholder="Izoh (ixtiyoriy)"
          value={note}
          onChange={e => setNote(e.target.value)}
        />
        <div className="flex items-center gap-3">
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
          >
            {saving ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
            Buyurtmani saqlash
          </button>
          {msg && (
            <span className={`text-xs font-medium ${msg.includes('saqlandi') ? 'text-emerald-700' : 'text-red-600'}`}>
              {msg}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// в”Ђв”Ђв”Ђ Sub-component: Buyurtmalar tarixi в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

const STATUS_LABELS: Record<string, { label: string; icon: ElementType; color: string }> = {
  pending: { label: 'Kutilmoqda', icon: Clock, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  done: { label: 'Bajarildi', icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  cancelled: { label: 'Bekor', icon: XCircle, color: 'text-slate-500 bg-slate-50 border-slate-200' },
};

function OrderHistoryTab() {
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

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

  if (loading) return <div className="p-10 text-center text-sm text-slate-400">YuklanmoqdaвЂ¦</div>;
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
              onClick={() => setExpanded(isOpen ? null : order.id)}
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
              </div>
              <ChevronDown className={`mt-0.5 size-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 px-4 py-4 space-y-3">
                {order.complaint && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Shikoyat</span>
                    <p className="mt-0.5 text-sm text-slate-700">{order.complaint}</p>
                  </div>
                )}

                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 block mb-1.5">Buyurilgan tahlillar</span>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-slate-50">
                        {activeItems.map((item, i) => (
                          <tr key={i} className="hover:bg-slate-50/60">
                            <td className="py-1.5 pr-3 font-medium text-slate-800">{item.name}</td>
                            <td className="py-1.5 pr-3 text-xs text-slate-400">{item.why}</td>
                            <td className="py-1.5 text-right tabular-nums text-slate-600 text-xs">{fmt(item.price)}</td>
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

export default function LabOrderPanel() {
  const [tab, setTab] = useState<Tab>('yangi');
  const historyKey = useRef(0);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'yangi', label: 'Yangi buyurtma' },
    { id: 'tarix', label: 'Buyurtmalar tarixi' },
    { id: 'narxnoma', label: 'Narxnoma' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3.5">
        <FlaskConical className="size-5 text-emerald-600 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Laboratoriya moduli</p>
          <p className="text-sm text-emerald-800">Tahlil buyurtmasi вЂ” narxnoma, tanlash va arxiv</p>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="flex gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-1">
        {tabs.map(t => (
          <button
            key={t.id}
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

      {/* Tab content */}
      {tab === 'narxnoma' && <PriceTab />}
      {tab === 'yangi' && (
        <NewOrderTab
          key={historyKey.current}
          onSaved={() => { historyKey.current += 1; setTab('tarix'); }}
        />
      )}
      {tab === 'tarix' && <OrderHistoryTab key={historyKey.current} />}
    </div>
  );
}

