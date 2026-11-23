'use client';

import {
  type BranchId,
  type TabId,
  type BedRecord,
  type PatientRecord,
  type CalendarSlotRecord,
  type QueueRecord,
  type MedicalRecord,
  type PaymentRecord,
  type ExpenseRecord,
  type StockRecord,
  type StaffRecord,
  ROOMS,
  TLB,
  BRLB,
  FLNOTE,
  ROLES,
  TABS,
  TASHXIS,
  MANBA,
  CRMST,
  ETIROZ,
  FU,
  XARKAT,
  DOCS,
  DAYS,
} from '@/lib/gormonik-plus/types';
import {
  emptyGormonikPlusData,
  fetchDbGormonikPlusData,
  saveDbGormonikPlusData,
  loadActiveUser,
  saveActiveUser,
  resetGormonikPlusData,
  exportCsvFile,
  pad,
  iso,
  pISO,
  addD,
  td,
  dLeft,
  sd,
  num,
  uid,
} from '@/lib/gormonik-plus/storage';
import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Database,
  Download,
  FileBarChart2,
  FileText,
  Filter,
  Flame,
  HeartPulse,
  History,
  Layers,
  MapPin,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Stethoscope,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

// 30-min vaqt slotlari (09:00 - 17:30)
const SLOTS: string[] = [];
for (let h = 9; h < 18; h++) {
  SLOTS.push(`${pad(h)}:00`);
  SLOTS.push(`${pad(h)}:30`);
}

const SLOT_STATUS_LABELS: Record<string, string> = {
  sched: 'Yozilgan',
  keldi: 'Keldi',
  otyapti: "O'tyapti",
  yopildi: 'Yopildi',
  kelmadi: 'Kelmadi',
  otmen: 'Bekor',
};

export default function GormonikPlusWorkspace({
  defaultRole,
  defaultTab,
}: {
  defaultRole?: string;
  defaultTab?: TabId;
} = {}) {
  const [data, setData] = useState(() => emptyGormonikPlusData());
  const [branch, setBranch] = useState<BranchId>('tsh');
  const [activeTab, setActiveTab] = useState<TabId>(() => defaultTab ?? (defaultRole === 'call' ? 'bem' : 'joy'));
  const [activeRole, setActiveRole] = useState(() => defaultRole ?? 'asoschi');
  const [userName, setUserName] = useState('');

  // Filtrlash va qidiruv holatlari
  const [bedFilter, setBedFilter] = useState<'all' | 'free' | 'standart' | 'lyuks' | 'vip'>('all');
  const [crmFilter, setCrmFilter] = useState<string>('all');
  const [crmSearch, setCrmSearch] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(DOCS[0]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [financePeriod, setFinancePeriod] = useState<'0' | '7' | '30' | '365' | 'all'>('30');
  const [financeTab, setFinanceTab] = useState<'pay' | 'exp' | 'cat'>('pay');

  // Modallar
  const [selectedBed, setSelectedBed] = useState<{ roomNo: string; bedIndex: number } | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [selectedSlotKey, setSelectedSlotKey] = useState<{ key: string; date: string; time: string } | null>(null);
  const [isQueueModalOpen, setIsQueueModalOpen] = useState(false);
  const [selectedMedBedId, setSelectedMedBedId] = useState<string | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
  const [selectedStockId, setSelectedStockId] = useState<string | null>(null);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockMovementType, setStockMovementType] = useState<'kirim' | 'chiqim' | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [selectedShiftDate, setSelectedShiftDate] = useState<string | null>(null);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState<'loading' | 'connected' | 'offline'>('loading');

  /** Bazadan muvaffaqiyatli yuklanganmi — yuklanmagan bo'sh holat bazaga hech qachon yozilmaydi. */
  const loadedRef = useRef(false);

  // Initial yuklash: faqat PostgreSQL bazasidan (brauzer xotirasi ishlatilmaydi)
  const loadFromDb = useCallback(async () => {
    setDbStatus('loading');
    const dbData = await fetchDbGormonikPlusData();
    if (dbData) {
      loadedRef.current = true;
      setData(dbData);
      setDbStatus('connected');
      return true;
    }
    setDbStatus('offline');
    return false;
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const u = await loadActiveUser();
      if (!active) return;
      setUserName(u.name);
      if (!defaultRole) setActiveRole(u.role);
    })();
    void loadFromDb();
    return () => {
      active = false;
    };
  }, [defaultRole, loadFromDb]);

  // Save helper: har bir o'zgarish darhol PostgreSQL bazasiga yoziladi
  const updateData = useCallback((updater: (prev: typeof data) => typeof data) => {
    if (!loadedRef.current) {
      toast.error("Baza bilan aloqa yo'q — o'zgarish saqlanmaydi. Sahifani yangilang.");
      return;
    }
    setData((prev) => {
      const next = updater(prev);
      void saveDbGormonikPlusData(next).then((ok) => {
        setDbStatus(ok ? 'connected' : 'offline');
        if (!ok) toast.error("Bazaga saqlanmadi! Internet/serverni tekshirib, amalni qaytaring.");
      });
      return next;
    });
  }, []);

  const currentRoleObj = useMemo(() => {
    return ROLES.find((r) => r.id === activeRole) || ROLES[0];
  }, [activeRole]);

  const visibleTabs = useMemo(() => {
    return TABS.filter((t) => currentRoleObj.tabs.includes(t.id));
  }, [currentRoleObj]);

  // Agar joriy tab rolga to'g'ri kelmasa, birinchisiga o'tadi
  useEffect(() => {
    if (!currentRoleObj.tabs.includes(activeTab)) {
      setActiveTab(currentRoleObj.tabs[0]);
    }
  }, [activeTab, currentRoleObj]);

  const roomsList = useMemo(() => ROOMS[branch], [branch]);

  // Bugungi sana
  const todayStr = useMemo(() => td(), []);

  // ==========================================
  // 1. JOYLAR (STATSIONAR) MODULI STATISTIKASI
  // ==========================================
  const bedStats = useMemo(() => {
    let free = 0;
    let bron = 0;
    let busy = 0;
    let soon = 0;
    const soonList: { roomNo: string; bed: number; name: string; endDate: string }[] = [];

    roomsList.forEach((rm) => {
      for (let k = 1; k <= rm.bd; k++) {
        const id = `${branch}-${rm.no}-${k}`;
        const st = data.beds[id] || { status: 'free' };
        if (st.status === 'free') free++;
        else if (st.status === 'bron') bron++;
        else {
          busy++;
          if (st.endDate) {
            const left = dLeft(st.endDate);
            if (left !== null && left <= 2) {
              soon++;
              soonList.push({
                roomNo: rm.no,
                bed: k,
                name: st.name || '',
                endDate: st.endDate,
              });
            }
          }
        }
      }
    });

    return { free, bron, busy, soon, soonList };
  }, [roomsList, branch, data.beds]);

  // Hafta kunlari (Kalendar)
  const calendarDays = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + weekOffset * 7);
    d.setHours(0, 0, 0, 0);
    const arr: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(d);
      cur.setDate(d.getDate() + i);
      arr.push(cur);
    }
    return arr;
  }, [weekOffset]);

  // Kalendar yaqinlashib kelayotgan slotlar
  const upcomingSlots = useMemo(() => {
    const list: { time: string; name: string; minutes: number; arrived: boolean }[] = [];
    const nowTime = new Date();
    SLOTS.forEach((slotTime) => {
      const cleanDoc = selectedDoctor.replace(/ /g, '_');
      const key = `${cleanDoc}__${todayStr}_${slotTime}`;
      const rec = data.cal[key];
      if (rec && (rec.status === 'sched' || rec.status === 'keldi')) {
        const [h, m] = slotTime.split(':').map(Number);
        const slotDate = new Date();
        slotDate.setHours(h, m, 0, 0);
        const diffMinutes = Math.round((slotDate.getTime() - nowTime.getTime()) / 60000);
        if (diffMinutes >= -30 && diffMinutes <= 120) {
          list.push({
            time: slotTime,
            name: rec.name,
            minutes: diffMinutes,
            arrived: rec.status === 'keldi',
          });
        }
      }
    });
    list.sort((a, b) => a.minutes - b.minutes);
    return list;
  }, [data.cal, selectedDoctor, todayStr]);

  // Jonli navbatdagi bemorlar
  const liveQueueList = useMemo(() => {
    return Object.entries(data.queue)
      .filter(([, q]) => q.status === 'kutmoqda')
      .map(([id, q]) => ({ id, ...q }))
      .sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
  }, [data.queue]);

  // Moliya hisoblari
  const financeFiltered = useMemo(() => {
    const cut =
      financePeriod === '0' ?
        todayStr
      : financePeriod === 'all' ?
        null
      : addD(todayStr, -Number.parseInt(financePeriod, 10));

    const inRange = (dateStr: string) => {
      if (!cut) return true;
      return financePeriod === '0' ? dateStr === cut : dateStr >= cut;
    };

    let totalInc = 0;
    const paymentsList: PaymentRecord[] = [];
    Object.entries(data.pay).forEach(([id, p]) => {
      if (p.br === branch && inRange(p.date)) {
        totalInc += p.sum || 0;
        paymentsList.push({ id, ...p });
      }
    });

    let totalExp = 0;
    const expensesList: ExpenseRecord[] = [];
    const categoryMap: Record<string, number> = {};
    Object.entries(data.exp).forEach(([id, e]) => {
      if (e.br === branch && inRange(e.date)) {
        totalExp += e.sum || 0;
        expensesList.push({ id, ...e });
        categoryMap[e.cat] = (categoryMap[e.cat] || 0) + (e.sum || 0);
      }
    });

    paymentsList.sort((a, b) => (b.at || 0) - (a.at || 0));
    expensesList.sort((a, b) => (b.at || 0) - (a.at || 0));

    return {
      inc: totalInc,
      exp: totalExp,
      profit: totalInc - totalExp,
      payments: paymentsList,
      expenses: expensesList,
      categories: Object.entries(categoryMap).sort((a, b) => b[1] - a[1]),
    };
  }, [data.pay, data.exp, branch, financePeriod, todayStr]);

  return (
    <div className="min-w-0 space-y-6">
      {/* ==================================================== */}
      {/* YUQORI BOSHQARUV PANELI (Top Bar)                     */}
      {/* ==================================================== */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm backdrop-blur-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-linear-to-r from-violet-600 to-indigo-600 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
                <Building2 className="size-3.5" /> Gormonik Plus
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {BRLB[branch]} filiali
              </span>
              {dbStatus === 'connected' && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  <Database className="size-3" /> PostgreSQL Baza (Ulangan)
                </span>
              )}
              {dbStatus === 'loading' && (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                  <RefreshCw className="size-3 animate-spin" /> Bazaga ulanmoqda...
                </span>
              )}
              {dbStatus === 'offline' && (
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  <Database className="size-3" /> Bazaga ulanmadi
                </span>
              )}
            </div>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-800 sm:text-2xl">
              Klinika Boshqaruv Markazi
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Statsionar o&apos;rinlar, CRM bemorlar, kalendar va moliyaviy hisobotlar
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filial almashtirish tugmasi */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setBranch('tsh')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  branch === 'tsh' ?
                    'bg-white text-violet-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                }`}>
                <MapPin className="size-3.5" />
                Toshkent (42 joy)
              </button>
              <button
                type="button"
                onClick={() => setBranch('bux')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  branch === 'bux' ?
                    'bg-white text-violet-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                }`}>
                <MapPin className="size-3.5" />
                Buxoro (28 joy)
              </button>
            </div>

            {/* Foydalanuvchi roli tugmasi */}
            <button
              type="button"
              onClick={() => setIsRoleModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:bg-slate-50">
              <UserCheck className="size-3.5 text-violet-600" />
              <span>
                {userName ? `${userName.split(' ')[0]} · ` : ''}
                {currentRoleObj.nm}
              </span>
              <Settings2 className="size-3.5 text-slate-400" />
            </button>

            {/* Demo ma'lumotlarni qayta tiklash */}
            <button
              type="button"
              title="Namuna ma'lumotlarni qayta tiklash"
              onClick={() => {
                if (confirm("Gormonik Plus ma'lumotlarini namuna holatiga qaytarishni xohlaysizmi?")) {
                  updateData(() => resetGormonikPlusData());
                  toast.success("Namuna ma'lumotlar bazaga yozildi");
                }
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-2 text-slate-500 shadow-xs hover:bg-slate-50 hover:text-slate-700">
              <RefreshCw className="size-4" />
            </button>
          </div>
        </div>

        {/* ==================================================== */}
        {/* MODUL TABLARI (Joylar, CRM, Kalendar...)              */}
        {/* ==================================================== */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {visibleTabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  active ?
                    'bg-violet-600 text-white shadow-md shadow-violet-500/20'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}>
                {t.id === 'joy' && <BedDouble className="size-3.5" />}
                {t.id === 'bem' && <Users className="size-3.5" />}
                {t.id === 'kal' && <Calendar className="size-3.5" />}
                {t.id === 'tib' && <HeartPulse className="size-3.5" />}
                {t.id === 'mol' && <Wallet className="size-3.5" />}
                {t.id === 'omb' && <Package className="size-3.5" />}
                {t.id === 'xod' && <UserCheck className="size-3.5" />}
                {t.id === 'his' && <FileBarChart2 className="size-3.5" />}
                <span>{t.nm}</span>
                {t.id === 'joy' && bedStats.soon > 0 && (
                  <span className="flex size-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-amber-950">
                    {bedStats.soon}
                  </span>
                )}
                {t.id === 'kal' && liveQueueList.length > 0 && (
                  <span className="flex size-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white">
                    {liveQueueList.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================================================== */}
      {/* 1. JOYLAR (STATSIONAR PALATALAR)                     */}
      {/* ==================================================== */}
      {activeTab === 'joy' && (
        <div className="space-y-6">
          {/* Ogohlantirishlar */}
          {bedStats.soonList.length > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-900">
              <Flame className="size-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  2 kun ichida chiqadigan bemorlar ({bedStats.soonList.length} ta joy)
                </p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs">
                  {bedStats.soonList.map((s, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2 py-1 font-semibold shadow-xs">
                      {s.roomNo}-xona, {s.bed}-joy: <b>{s.name}</b> (chiqish: {sd(s.endDate)})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Statistik kartalar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-2xl border border-emerald-100 bg-linear-to-br from-emerald-50 to-teal-50/50 p-4 shadow-xs">
              <p className="text-xs font-semibold text-emerald-800">Bo&apos;sh joylar</p>
              <p className="mt-1 text-2xl font-black text-emerald-700 sm:text-3xl">{bedStats.free}</p>
              <p className="mt-0.5 text-[11px] text-emerald-600 font-medium">Bemor qabuliga tayyor</p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-linear-to-br from-amber-50 to-orange-50/50 p-4 shadow-xs">
              <p className="text-xs font-semibold text-amber-800">Bron qilingan</p>
              <p className="mt-1 text-2xl font-black text-amber-700 sm:text-3xl">{bedStats.bron}</p>
              <p className="mt-0.5 text-[11px] text-amber-600 font-medium">Kelishi kutilmoqda</p>
            </div>
            <div className="rounded-2xl border border-rose-100 bg-linear-to-br from-rose-50 to-pink-50/50 p-4 shadow-xs">
              <p className="text-xs font-semibold text-rose-800">Davolanmoqda</p>
              <p className="mt-1 text-2xl font-black text-rose-700 sm:text-3xl">{bedStats.busy}</p>
              <p className="mt-0.5 text-[11px] text-rose-600 font-medium">Statsionar bemorlar</p>
            </div>
            <div className="rounded-2xl border border-violet-100 bg-linear-to-br from-violet-50 to-indigo-50/50 p-4 shadow-xs">
              <p className="text-xs font-semibold text-violet-800">Yaqinda chiqadi</p>
              <p className="mt-1 text-2xl font-black text-violet-700 sm:text-3xl">{bedStats.soon}</p>
              <p className="mt-0.5 text-[11px] text-violet-600 font-medium">Keyingi bemor yozish mumkin</p>
            </div>
          </div>

          {/* Filtrlar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="size-3.5" /> Filtr:
              </span>
              {(['all', 'free', 'standart', 'lyuks', 'vip'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setBedFilter(f)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    bedFilter === f ?
                      'bg-slate-800 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}>
                  {f === 'all' && 'Barchasi'}
                  {f === 'free' && "Faqat bo'sh"}
                  {f === 'standart' && 'Standart'}
                  {f === 'lyuks' && 'Lyuks'}
                  {f === 'vip' && 'VIP'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-500" /> Bo&apos;sh
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-amber-500" /> Bron
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-rose-500" /> Davolanmoqda
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border-2 border-dashed border-amber-600" /> 2 kunda chiqadi
              </span>
            </div>
          </div>

          {/* Qavatlar bo'yicha xonalar */}
          {(() => {
            const floors = Array.from(new Set(roomsList.map((r) => r.fl))).sort((a, b) => a - b);
            return floors.map((fl) => {
              const floorRooms = roomsList.filter((r) => r.fl === fl);
              const floorTitle = branch === 'tsh' ? `${fl}-qavat palatalari` : 'Buxoro filiali palatalari';

              return (
                <div key={fl} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                    <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                      <Layers className="size-4 text-violet-600" /> {floorTitle}
                    </h2>
                    {branch === 'tsh' && FLNOTE[fl] && (
                      <span className="text-xs text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg font-medium border border-violet-100">
                        {FLNOTE[fl]}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {floorRooms.map((rm) => {
                      if (bedFilter !== 'all' && bedFilter !== 'free' && bedFilter !== rm.tp) {
                        return null;
                      }

                      const bedItems = [];
                      let hasFree = false;

                      for (let k = 1; k <= rm.bd; k++) {
                        const id = `${branch}-${rm.no}-${k}`;
                        const st = data.beds[id] || { status: 'free' };
                        const s = st.status || 'free';
                        if (s === 'free') hasFree = true;

                        const left = s === 'busy' && st.endDate ? dLeft(st.endDate) : null;
                        const isSoon = left !== null && left <= 2;

                        bedItems.push({
                          k,
                          status: s,
                          record: st,
                          isSoon,
                          left,
                        });
                      }

                      if (bedFilter === 'free' && !hasFree) return null;

                      return (
                        <div
                          key={rm.no}
                          className={`flex flex-col justify-between rounded-2xl border p-4 shadow-xs transition-all hover:shadow-md ${
                            rm.tp === 'vip' ?
                              'border-violet-300 bg-linear-to-b from-violet-50/40 to-white'
                            : 'border-slate-200 bg-white'
                          }`}>
                          <div>
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="text-lg font-black text-slate-800">
                                  {rm.no}-xona
                                </span>
                                <span className="ml-2 inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 uppercase">
                                  {TLB[rm.tp]} · {rm.bd} joy
                                </span>
                              </div>
                              <span className="text-xs font-bold text-violet-700">
                                {num(rm.pr)} so&apos;m
                              </span>
                            </div>

                            {rm.fm && (
                              <p className="mt-1 text-[11px] font-semibold text-slate-500">
                                Oila (2 kishi): <b className="text-slate-700">{num(rm.fm)} so&apos;m</b>
                              </p>
                            )}
                            {rm.nt && (
                              <p className="mt-1 text-[11px] text-slate-400 italic line-clamp-1">
                                {rm.nt}
                              </p>
                            )}
                          </div>

                          {/* Joylar (karavotlar) */}
                          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {bedItems.map(({ k, status, record, isSoon, left }) => {
                              let bg = 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100';
                              if (status === 'bron') {
                                bg = 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100';
                              } else if (status === 'busy') {
                                bg = 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100';
                              }
                              if (isSoon) {
                                bg += ' ring-2 ring-amber-400 ring-offset-1 border-dashed';
                              }

                              return (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => setSelectedBed({ roomNo: rm.no, bedIndex: k })}
                                  className={`flex flex-col items-center justify-center rounded-xl border p-2 text-center transition-all ${bg}`}>
                                  <div className="flex items-center gap-1 font-bold text-xs">
                                    <BedDouble className="size-3.5" />
                                    <span>{k}-joy</span>
                                  </div>
                                  <span className="mt-1 truncate max-w-full text-[10px] font-medium leading-tight">
                                    {status === 'free' && "Bo'sh"}
                                    {status === 'bron' && (record.name || 'Bron')}
                                    {status === 'busy' && (record.name || 'Band')}
                                  </span>
                                  {status === 'busy' && record.endDate && (
                                    <span className="text-[9px] font-bold text-rose-600">
                                      {sd(record.endDate)} {isSoon ? `(! ${left}k)` : ''}
                                    </span>
                                  )}
                                  {status === 'bron' && record.bronDate && (
                                    <span className="text-[9px] text-amber-700">
                                      {sd(record.bronDate)}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()}
        </div>
      )}

      {/* ==================================================== */}
      {/* 2. BEMORLAR (CRM)                                    */}
      {/* ==================================================== */}
      {activeTab === 'bem' && (
        <div className="space-y-5">
          {/* Summary tiles */}
          {(() => {
            const allPatients = Object.values(data.pat);
            const totalLeads = allPatients.length;
            const cameCount = allPatients.filter((p) => p.status === 'keldi').length;
            const conversion = totalLeads ? Math.round((cameCount * 100) / totalLeads) : 0;

            const dueToday = allPatients.filter((p) => {
              const done = p.fu || [];
              for (let i = 0; i < FU.length; i++) {
                if (!done[i]) {
                  const dueDate = addD(p.date || todayStr, FU[i][0]);
                  return dueDate <= todayStr && p.status !== 'keldi' && p.status !== 'rad etdi';
                }
              }
              return false;
            });

            return (
              <>
                {dueToday.length > 0 && (
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                    <Phone className="size-5 shrink-0 text-amber-600" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                        Bugun qayta aloqa qilish kerak: {dueToday.length} ta bemor
                      </p>
                      <p className="mt-0.5 text-xs text-amber-700">
                        7 bosqichli eslatma tizimi bo&apos;yicha bugungi qo&apos;ng&apos;iroqlarni amalga oshiring.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  <div className="rounded-2xl border border-indigo-100 bg-linear-to-br from-indigo-50 to-blue-50 p-4">
                    <p className="text-xs font-semibold text-indigo-700">Jami murojaatlar (Lead)</p>
                    <p className="mt-1 text-2xl font-black text-indigo-900">{totalLeads}</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-100 bg-linear-to-br from-emerald-50 to-teal-50 p-4">
                    <p className="text-xs font-semibold text-emerald-700">Klinikaga keldi</p>
                    <p className="mt-1 text-2xl font-black text-emerald-900">{cameCount}</p>
                  </div>
                  <div className="rounded-2xl border border-violet-100 bg-linear-to-br from-violet-50 to-purple-50 p-4">
                    <p className="text-xs font-semibold text-violet-700">Konversiya darajasi</p>
                    <p className="mt-1 text-2xl font-black text-violet-900">{conversion}%</p>
                  </div>
                </div>

                {/* Filter and Add */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPatientId(null);
                        setIsPatientModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-violet-700">
                      <UserPlus className="size-4" /> + Yangi bemor (Lead)
                    </button>

                    <div className="relative">
                      <Search className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Qidirish — ism, telefon, shikoyat..."
                        value={crmSearch}
                        onChange={(e) => setCrmSearch(e.target.value)}
                        className="h-8 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {(['all', 'due', "o'ylayapti", 'bron qildi', 'keldi'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setCrmFilter(st)}
                        className={`rounded-xl px-2.5 py-1 text-xs font-bold transition-all ${
                          crmFilter === st ?
                            'bg-violet-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}>
                        {st === 'all' && 'Barchasi'}
                        {st === 'due' && `Bugun aloqa (${dueToday.length})`}
                        {st === "o'ylayapti" && "O'ylayapti"}
                        {st === 'bron qildi' && 'Bron qildi'}
                        {st === 'keldi' && 'Keldi'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bemorlar ro'yxati */}
                <div className="space-y-2">
                  {Object.entries(data.pat)
                    .filter(([, p]) => {
                      if (crmFilter === 'due') {
                        const done = p.fu || [];
                        let isDue = false;
                        for (let i = 0; i < FU.length; i++) {
                          if (!done[i]) {
                            const dueDate = addD(p.date || todayStr, FU[i][0]);
                            if (dueDate <= todayStr && p.status !== 'keldi' && p.status !== 'rad etdi') {
                              isDue = true;
                              break;
                            }
                          }
                        }
                        if (!isDue) return false;
                      } else if (crmFilter !== 'all' && p.status !== crmFilter) {
                        return false;
                      }

                      if (crmSearch) {
                        const q = crmSearch.toLowerCase();
                        const hay = `${p.name} ${p.phone || ''} ${p.complaint || ''} ${p.tashxis || ''}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                      }
                      return true;
                    })
                    .map(([id, p]) => {
                      const done = p.fu || [];
                      let nextTouchInfo: { index: number; label: string; due: string } | null = null;
                      for (let i = 0; i < FU.length; i++) {
                        if (!done[i]) {
                          nextTouchInfo = {
                            index: i,
                            label: FU[i][1],
                            due: addD(p.date || todayStr, FU[i][0]),
                          };
                          break;
                        }
                      }
                      const isTouchDue = nextTouchInfo && nextTouchInfo.due <= todayStr;

                      return (
                        <div
                          key={id}
                          onClick={() => {
                            setSelectedPatientId(id);
                            setIsPatientModalOpen(true);
                          }}
                          className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition-all hover:border-violet-300 hover:shadow-sm">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-800">{p.name}</span>
                              {p.tashxis && (
                                <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                                  {p.tashxis}
                                </span>
                              )}
                              {p.manba && (
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                  {p.manba}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                              {p.phone && <span>📞 {p.phone}</span>}
                              {p.shifokor && <span>🩺 {p.shifokor}</span>}
                              {nextTouchInfo ?
                                isTouchDue ?
                                  <span className="font-bold text-rose-600">
                                    ⚠️ {nextTouchInfo.label} — bugun qo&apos;ng&apos;iroq kerak
                                  </span>
                                : <span>Qayta aloqa: {nextTouchInfo.label} ({sd(nextTouchInfo.due)})</span>
                              : <span className="text-emerald-600">Barcha 7 teginish yakunlangan</span>}
                            </div>
                          </div>

                          <div className="shrink-0 pl-3">
                            <span
                              className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize ${
                                p.status === 'keldi' ?
                                  'bg-emerald-100 text-emerald-800'
                                : p.status === 'bron qildi' ?
                                  'bg-amber-100 text-amber-800'
                                : p.status === 'rad etdi' || p.status === 'kelmadi' ?
                                  'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                              }`}>
                              {p.status}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ==================================================== */}
      {/* 3. KALENDAR (SHIFOKORLAR QABULI & NAVBAT)             */}
      {/* ==================================================== */}
      {activeTab === 'kal' && (
        <div className="space-y-5">
          {/* Yaqinlashib kelayotgan konsultatsiyalar ogohlantirishi */}
          {upcomingSlots.length > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-indigo-900">
              <Clock className="size-5 shrink-0 text-indigo-600" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Yaqinlashib kelayotgan qabullar ({selectedDoctor})
                </p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs">
                  {upcomingSlots.map((s, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 font-semibold text-slate-800 shadow-xs">
                      {s.time} — <b>{s.name}</b>: {s.minutes <= 0 ? "Boshlanish vaqti o'tdi" : `${s.minutes} daqiqa qoldi`}
                      {s.arrived && <span className="ml-1 text-[10px] text-emerald-600 font-bold">(Keldi)</span>}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Jonli Navbat bo'limi */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Users className="size-4 text-violet-600" /> Jonli navbat ({liveQueueList.length} kishi kutmoqda)
                </h3>
                <p className="text-xs text-slate-500">
                  Klinikaga kelgan navbatsiz bemorlarni bo&apos;sh vaqt slotiga biriktirish
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsQueueModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-violet-700">
                <Plus className="size-3.5" /> Navbatga qo&apos;shish
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {liveQueueList.length === 0 ?
                <p className="text-xs text-slate-400 italic">Hozirda jonli navbatda bemor yo&apos;q</p>
              : liveQueueList.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs shadow-2xs">
                    <span className="font-bold text-violet-700">{idx + 1}.</span>
                    <div>
                      <p className="font-bold text-slate-800">{q.name}</p>
                      {q.phone && <p className="text-[10px] text-slate-500">{q.phone}</p>}
                    </div>
                    <button
                      type="button"
                      title="Ketdi deb belgilash"
                      onClick={() => {
                        updateData((prev) => ({
                          ...prev,
                          queue: { ...prev.queue, [q.id]: { ...q, status: 'ketdi' } },
                        }));
                        toast.info(`${q.name} navbatdan olib tashlandi`);
                      }}
                      className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))
              }
            </div>
          </div>

          {/* Shifokor tanlash va Hafta navigatsiyasi */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {DOCS.map((doc) => (
                <button
                  key={doc}
                  type="button"
                  onClick={() => setSelectedDoctor(doc)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    selectedDoctor === doc ?
                      'bg-violet-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}>
                  🩺 {doc}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w - 1)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50">
                <ChevronLeft className="size-4" />
              </button>
              <span className="text-xs font-bold text-slate-700">
                {sd(iso(calendarDays[0]))} — {sd(iso(calendarDays[6]))}
              </span>
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w + 1)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50">
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                Bugun
              </button>
            </div>
          </div>

          {/* Kalendar Slotlar jadvali */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="w-16 p-2.5 font-bold text-slate-500">Vaqt</th>
                  {calendarDays.map((d, i) => {
                    const isToday = iso(d) === todayStr;
                    return (
                      <th
                        key={i}
                        className={`p-2.5 font-bold ${
                          isToday ? 'bg-violet-50 text-violet-700' : 'text-slate-700'
                        }`}>
                        <div>{DAYS[i]}</div>
                        <div className="text-[11px] font-medium text-slate-400">{sd(iso(d))}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SLOTS.map((timeSlot) => (
                  <tr key={timeSlot} className="hover:bg-slate-50/50">
                    <td className="p-2 font-mono text-[11px] font-bold text-slate-400">{timeSlot}</td>
                    {calendarDays.map((d, dayIdx) => {
                      if (dayIdx === 6) {
                        return (
                          <td key={dayIdx} className="bg-slate-50/60 p-1 text-center text-slate-300">
                            Dam olish
                          </td>
                        );
                      }
                      const dateStr = iso(d);
                      const cleanDoc = selectedDoctor.replace(/ /g, '_');
                      const key = `${cleanDoc}__${dateStr}_${timeSlot}`;
                      const rec = data.cal[key];
                      const status = rec?.status || '';

                      let cellColor = 'bg-slate-50/20 hover:bg-violet-50 text-slate-400';
                      if (status === 'sched') cellColor = 'bg-blue-50 border border-blue-200 text-blue-900 font-bold';
                      else if (status === 'keldi') cellColor = 'bg-amber-50 border border-amber-200 text-amber-900 font-bold';
                      else if (status === 'otyapti') cellColor = 'bg-emerald-100 border border-emerald-300 text-emerald-900 font-black animate-pulse';
                      else if (status === 'yopildi') cellColor = 'bg-slate-100 text-slate-500 line-through';
                      else if (status === 'kelmadi' || status === 'otmen') cellColor = 'bg-rose-50 text-rose-500';

                      return (
                        <td key={dayIdx} className="p-1">
                          <button
                            type="button"
                            onClick={() => setSelectedSlotKey({ key, date: dateStr, time: timeSlot })}
                            className={`flex h-11 w-full flex-col justify-center rounded-lg p-1.5 text-left text-[11px] transition-all ${cellColor}`}>
                            {rec?.name ?
                              <>
                                <span className="truncate leading-tight">{rec.name}</span>
                                {status && (
                                  <span className="text-[9px] opacity-80">
                                    {SLOT_STATUS_LABELS[status] || status}
                                  </span>
                                )}
                              </>
                            : <span className="text-[10px] opacity-40">+ Bo&apos;sh</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* 4. TIBBIY MODUL                                      */}
      {/* ==================================================== */}
      {activeTab === 'tib' && (
        <div className="space-y-5">
          {(() => {
            const inpatList: { id: string; room: string; bed: number; st: BedRecord }[] = [];
            roomsList.forEach((rm) => {
              for (let k = 1; k <= rm.bd; k++) {
                const id = `${branch}-${rm.no}-${k}`;
                const st = data.beds[id];
                if (st && st.status === 'busy') {
                  inpatList.push({ id, room: rm.no, bed: k, st });
                }
              }
            });

            const medAlerts: string[] = [];
            inpatList.forEach((item) => {
              const m = data.med[item.id] || {};
              const dayN =
                item.st.startDate ?
                  Math.round(
                    (pISO(todayStr)!.getTime() - pISO(item.st.startDate)!.getTime()) / 86400000,
                  ) + 1
                : 0;

              if (dayN >= 3 && !m.labs) {
                medAlerts.push(`${item.room}-xona (${item.st.name}): 3-kun o'tdi, tahlil natijasi kiritilmagan`);
              }
              if (dayN >= 4 && !m.noChange && !m.consilium) {
                medAlerts.push(`${item.room}-xona (${item.st.name}): 4-kun o'tdi, bemor holati baholanmagan`);
              }
            });

            return (
              <>
                {medAlerts.length > 0 && (
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                    <AlertCircle className="size-5 shrink-0 text-amber-600" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                        Shifokor nazorati talab etiladi ({medAlerts.length} ta ogohlantirish)
                      </p>
                      <ul className="mt-1 list-disc pl-4 text-xs space-y-0.5 text-amber-700">
                        {medAlerts.map((al, idx) => (
                          <li key={idx}>{al}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-violet-100 bg-violet-50 p-4">
                    <p className="text-xs font-semibold text-violet-700">Davolanayotgan bemorlar</p>
                    <p className="mt-1 text-2xl font-black text-violet-900">{inpatList.length}</p>
                  </div>
                  <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
                    <p className="text-xs font-semibold text-amber-700">E&apos;tibor kerak bo&apos;lganlar</p>
                    <p className="mt-1 text-2xl font-black text-amber-900">{medAlerts.length}</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold text-emerald-700">Tibbiy kartalar arxivi</p>
                    <p className="mt-1 text-2xl font-black text-emerald-900">
                      {Object.values(data.med).filter((m) => m.discharge).length}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-800">Davolanayotgan bemorlar tibbiy kartasi</h3>
                  {inpatList.length === 0 ?
                    <p className="text-xs text-slate-400 italic">Hozirda statsionar davolanayotgan bemor yo&apos;q</p>
                  : inpatList.map((item) => {
                      const m = data.med[item.id] || {};
                      const dayN =
                        item.st.startDate ?
                          Math.round(
                            (pISO(todayStr)!.getTime() - pISO(item.st.startDate)!.getTime()) / 86400000,
                          ) + 1
                        : 0;

                      const progressScore = (m.entry ? 1 : 0) + (m.labs ? 1 : 0) + (m.obosnov ? 1 : 0);

                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedMedBedId(item.id)}
                          className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-violet-300 hover:shadow-sm">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-800">{item.st.name}</span>
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                {item.room}-xona · {item.bed}-joy
                              </span>
                              <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                                {dayN}-kun
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              Shifokor: <b>{m.shifokor || 'Biriktirilmagan'}</b>
                              {m.mkb && <span> · MKB: {m.mkb}</span>}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {m.consilium ?
                              <span className="rounded-lg bg-rose-100 px-2 py-1 text-xs font-bold text-rose-700">
                                Konsilium kerak
                              </span>
                            : <span className="rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                                To&apos;ldirildi: {progressScore}/3
                              </span>
                            }
                            <ArrowRight className="size-4 text-slate-400" />
                          </div>
                        </div>
                      );
                    })
                  }
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ==================================================== */}
      {/* 5. MOLIYA MODULI                                     */}
      {/* ==================================================== */}
      {activeTab === 'mol' && (
        <div className="space-y-5">
          {/* Davr filtri */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1">Davr:</span>
              {(['0', '7', '30', '365', 'all'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFinancePeriod(p)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    financePeriod === p ?
                      'bg-violet-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}>
                  {p === '0' && 'Bugun'}
                  {p === '7' && '7 kun'}
                  {p === '30' && '30 kun'}
                  {p === '365' && '1 yil'}
                  {p === 'all' && 'Barchasi'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const rows: (string | number)[][] = [
                  ['Turi', 'Sana', 'Nomi / Bemor', 'Kategoriya', 'Summa', 'Kim kiritdi', 'Filial'],
                ];
                financeFiltered.payments.forEach((p) => {
                  rows.push(['Tushum', p.date, p.name, p.tur, p.sum, p.by || '', BRLB[branch]]);
                });
                financeFiltered.expenses.forEach((e) => {
                  rows.push(['Xarajat', e.date, e.nm, e.cat, e.sum, e.by || '', BRLB[branch]]);
                });
                exportCsvFile(`moliya_${BRLB[branch]}_${todayStr}.csv`, rows);
                toast.success('Moliya hisoboti CSV formatida yuklab olindi!');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50">
              <Download className="size-3.5" /> CSV Eksport
            </button>
          </div>

          {/* Summalar */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <div className="rounded-2xl border border-emerald-100 bg-linear-to-br from-emerald-50 to-teal-50 p-4">
              <p className="text-xs font-semibold text-emerald-800">Jami tushum</p>
              <p className="mt-1 text-2xl font-black text-emerald-700 sm:text-3xl">
                +{num(financeFiltered.inc)} so&apos;m
              </p>
            </div>
            <div className="rounded-2xl border border-rose-100 bg-linear-to-br from-rose-50 to-pink-50 p-4">
              <p className="text-xs font-semibold text-rose-800">Jami xarajat</p>
              <p className="mt-1 text-2xl font-black text-rose-700 sm:text-3xl">
                -{num(financeFiltered.exp)} so&apos;m
              </p>
            </div>
            <div className="rounded-2xl border border-violet-100 bg-linear-to-br from-violet-50 to-indigo-50 p-4">
              <p className="text-xs font-semibold text-violet-800">Sof foyda</p>
              <p className="mt-1 text-2xl font-black text-violet-700 sm:text-3xl">
                {num(financeFiltered.profit)} so&apos;m
              </p>
            </div>
          </div>

          {/* Sub-tabs: To'lovlar, Xarajatlar, Kategoriya */}
          <div className="flex gap-2 border-b border-slate-100 pb-2">
            <button
              type="button"
              onClick={() => setFinanceTab('pay')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                financeTab === 'pay' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
              To&apos;lovlar ({financeFiltered.payments.length})
            </button>
            <button
              type="button"
              onClick={() => setFinanceTab('exp')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                financeTab === 'exp' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
              Xarajatlar ({financeFiltered.expenses.length})
            </button>
            <button
              type="button"
              onClick={() => setFinanceTab('cat')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                financeTab === 'cat' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
              Kategoriyalar tahlili
            </button>
          </div>

          {financeTab === 'pay' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedPaymentId(null);
                  setIsPaymentModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700">
                <Plus className="size-4" /> + To&apos;lov qo&apos;shish
              </button>

              <div className="space-y-2">
                {financeFiltered.payments.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedPaymentId(p.id!);
                      setIsPaymentModalOpen(true);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-violet-300">
                    <div>
                      <p className="text-sm font-bold text-slate-800">{p.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {sd(p.date)} · <span className="capitalize">{p.tur}</span>
                        {p.by && <span> · {p.by}</span>}
                        {p.note && <span> · &quot;{p.note}&quot;</span>}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-emerald-600">+{num(p.sum)} so&apos;m</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {financeTab === 'exp' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedExpenseId(null);
                  setIsExpenseModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700">
                <Plus className="size-4" /> + Xarajat qo&apos;shish
              </button>

              <div className="space-y-2">
                {financeFiltered.expenses.map((e) => (
                  <div
                    key={e.id}
                    onClick={() => {
                      setSelectedExpenseId(e.id!);
                      setIsExpenseModalOpen(true);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-violet-300">
                    <div>
                      <p className="text-sm font-bold text-slate-800">{e.nm}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {sd(e.date)} · <span className="font-semibold">{e.cat}</span>
                        {e.by && <span> · {e.by}</span>}
                        {e.note && <span> · &quot;{e.note}&quot;</span>}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-rose-600">-{num(e.sum)} so&apos;m</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {financeTab === 'cat' && (
            <div className="space-y-2">
              {financeFiltered.categories.map(([catName, sumVal]) => (
                <div
                  key={catName}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <span className="text-sm font-bold text-slate-800">{catName}</span>
                  <span className="text-sm font-bold text-slate-900">{num(sumVal)} so&apos;m</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* 6. OMBOR (DORI-DARMONLAR)                            */}
      {/* ==================================================== */}
      {activeTab === 'omb' && (
        <div className="space-y-5">
          {(() => {
            const stockItems = Object.entries(data.stock)
              .filter(([, s]) => s.br === branch)
              .map(([id, s]) => ({ id, ...s }));

            const lowStock = stockItems.filter((s) => s.qty <= s.min);
            const expSoon = stockItems.filter((s) => {
              if (!s.exp) return false;
              const left = dLeft(s.exp);
              return left !== null && left <= 30;
            });

            return (
              <>
                {lowStock.length > 0 && (
                  <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
                    <ShieldAlert className="size-5 shrink-0 text-rose-600" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-rose-800">
                        Qoldiq kamaygan dorilar ({lowStock.length} ta)
                      </p>
                      <div className="mt-1 flex flex-wrap gap-2 text-xs">
                        {lowStock.map((s) => (
                          <span key={s.id} className="rounded-md bg-white px-2 py-0.5 font-semibold text-rose-700 shadow-2xs">
                            {s.nm}: qoldiq {s.qty} {s.unit} (min {s.min})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="grid grid-cols-3 gap-3 flex-1 mr-4">
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-3">
                      <p className="text-xs font-semibold text-indigo-700">Jami dorilar</p>
                      <p className="text-xl font-bold text-indigo-900">{stockItems.length}</p>
                    </div>
                    <div className="rounded-2xl border border-rose-100 bg-rose-50 p-3">
                      <p className="text-xs font-semibold text-rose-700">Qoldiq kam</p>
                      <p className="text-xl font-bold text-rose-900">{lowStock.length}</p>
                    </div>
                    <div className="rounded-2xl border border-amber-100 bg-amber-50 p-3">
                      <p className="text-xs font-semibold text-amber-700">Muddati yaqin</p>
                      <p className="text-xl font-bold text-amber-900">{expSoon.length}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStockId(null);
                      setIsStockModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-violet-700">
                    <Plus className="size-4" /> + Yangi dori qo&apos;shish
                  </button>
                </div>

                <div className="space-y-2">
                  {stockItems.map((s) => {
                    const isLow = s.qty <= s.min;
                    const left = s.exp ? dLeft(s.exp) : null;
                    const isExp = left !== null && left <= 30;

                    return (
                      <div
                        key={s.id}
                        onClick={() => {
                          setSelectedStockId(s.id);
                          setIsStockModalOpen(true);
                        }}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-violet-300">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-800">{s.nm}</span>
                            {s.strong && (
                              <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                Kuchli ta&apos;sirli
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Min: {s.min} {s.unit}
                            {s.exp && (
                              <span className={isExp ? 'ml-2 font-bold text-amber-600' : 'ml-2'}>
                                · Yaroqlilik: {sd(s.exp)} {isExp ? `(${left} kun qoldi)` : ''}
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                              isLow ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                            {s.qty} {s.unit}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ==================================================== */}
      {/* 7. XODIMLAR (SMENA & NAVBATCHILIK)                   */}
      {/* ==================================================== */}
      {activeTab === 'xod' && (
        <div className="space-y-5">
          {(() => {
            const staffList = Object.entries(data.staff)
              .filter(([, s]) => s.br === branch)
              .map(([id, s]) => ({ id, ...s }));

            const workingToday = staffList.filter((s) => {
              const sh = data.shift[`${s.id}_${todayStr}`];
              return sh && sh.tur && sh.tur !== 'dam';
            });

            return (
              <>
                <div className="flex items-center justify-between">
                  <div className="grid grid-cols-3 gap-3 flex-1 mr-4">
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-3">
                      <p className="text-xs font-semibold text-indigo-700">Jami xodimlar</p>
                      <p className="text-xl font-bold text-indigo-900">{staffList.length}</p>
                    </div>
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3">
                      <p className="text-xs font-semibold text-emerald-700">Bugun ishda</p>
                      <p className="text-xl font-bold text-emerald-900">{workingToday.length}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                      <p className="text-xs font-semibold text-slate-700">Dam olishda</p>
                      <p className="text-xl font-bold text-slate-900">
                        {staffList.length - workingToday.length}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStaffId(null);
                      setIsStaffModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-violet-700">
                    <Plus className="size-4" /> + Xodim qo&apos;shish
                  </button>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-800">
                    Xodimlar va navbatchilik (Bugun: {sd(todayStr)})
                  </h3>
                  {staffList.map((s) => {
                    const sh = data.shift[`${s.id}_${todayStr}`] || { tur: '' };
                    return (
                      <div
                        key={s.id}
                        onClick={() => {
                          setSelectedStaffId(s.id);
                          setIsStaffModalOpen(true);
                        }}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-violet-300">
                        <div>
                          <p className="text-sm font-bold text-slate-800">{s.nm}</p>
                          <p className="text-xs text-slate-500">
                            {s.lav || 'Xodim'} {s.tel && `· 📞 ${s.tel}`}
                          </p>
                        </div>
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            sh.tur === 'kunduzgi' ?
                              'bg-emerald-100 text-emerald-800'
                            : sh.tur === 'navbatchi' ?
                              'bg-amber-100 text-amber-800'
                            : sh.tur === 'dam' ?
                              'bg-slate-100 text-slate-500'
                            : 'bg-slate-50 text-slate-400'
                          }`}>
                          {sh.tur || 'Belgilanmagan'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ==================================================== */}
      {/* 8. HISOBOT MODULI                                    */}
      {/* ==================================================== */}
      {activeTab === 'his' && (
        <div className="space-y-5">
          {(() => {
            const cut =
              financePeriod === '0' ?
                todayStr
              : financePeriod === 'all' ?
                null
              : addD(todayStr, -Number.parseInt(financePeriod, 10));

            const inRange = (d?: string) => {
              if (!cut || !d) return !cut;
              return financePeriod === '0' ? d === cut : d >= cut;
            };

            // Call markaz
            const operatorStats: Record<string, { bron: number; came: number }> = {};
            let totalBron = 0;
            let totalCame = 0;
            Object.values(data.log).forEach((l) => {
              if (!l.by || !inRange(l.date)) return;
              if (l.type !== 'bron' && l.type !== 'keldi') return;
              if (!operatorStats[l.by]) operatorStats[l.by] = { bron: 0, came: 0 };
              if (l.type === 'bron') {
                operatorStats[l.by].bron++;
                totalBron++;
              } else {
                operatorStats[l.by].came++;
                totalCame++;
              }
            });
            const conv = totalBron ? Math.round((totalCame * 100) / totalBron) : 0;

            // Marketing
            const channelStats: Record<string, { total: number; came: number }> = {};
            Object.values(data.pat).forEach((p) => {
              if (!inRange(p.date)) return;
              const m = p.manba || "Noma'lum";
              if (!channelStats[m]) channelStats[m] = { total: 0, came: 0 };
              channelStats[m].total++;
              if (p.status === 'keldi') channelStats[m].came++;
            });

            // Shifokorlar
            const docStats: Record<string, number> = {};
            Object.values(data.med).forEach((m) => {
              if (m.shifokor) docStats[m.shifokor] = (docStats[m.shifokor] || 0) + 1;
            });

            // To'lganlik
            let totBeds = 0;
            let busyBeds = 0;
            roomsList.forEach((rm) => {
              for (let i = 1; i <= rm.bd; i++) {
                totBeds++;
                const st = data.beds[`${branch}-${rm.no}-${i}`];
                if (st && st.status === 'busy') busyBeds++;
              }
            });
            const fillRate = totBeds ? Math.round((busyBeds * 100) / totBeds) : 0;

            // Tushum va o'rtacha chek
            let totalRevenue = 0;
            let payCount = 0;
            Object.values(data.pay).forEach((p) => {
              if (p.br === branch && inRange(p.date)) {
                totalRevenue += p.sum || 0;
                payCount++;
              }
            });
            const avgCheck = payCount ? Math.round(totalRevenue / payCount) : 0;

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-500 mr-1">Davr:</span>
                    {(['0', '7', '30', '365', 'all'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setFinancePeriod(p)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                          financePeriod === p ?
                            'bg-violet-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}>
                        {p === '0' && 'Bugun'}
                        {p === '7' && '7 kun'}
                        {p === '30' && '30 kun'}
                        {p === '365' && '1 yil'}
                        {p === 'all' && 'Barchasi'}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const rows: (string | number)[][] = [['Bo\'lim', 'Nom', 'Bron / Lead', 'Keldi', 'Konversiya %']];
                      Object.entries(operatorStats).forEach(([opName, st]) => {
                        rows.push([
                          'Call-markaz',
                          opName,
                          st.bron,
                          st.came,
                          st.bron ? `${Math.round((st.came * 100) / st.bron)}%` : '0%',
                        ]);
                      });
                      Object.entries(channelStats).forEach(([chanName, st]) => {
                        rows.push([
                          'Marketing kanali',
                          chanName,
                          st.total,
                          st.came,
                          st.total ? `${Math.round((st.came * 100) / st.total)}%` : '0%',
                        ]);
                      });
                      Object.entries(docStats).forEach(([docName, count]) => {
                        rows.push(['Shifokor', docName, count, '', '']);
                      });
                      rows.push(['Palatalar', "To'lganlik foizi", `${fillRate}%`, '', '']);
                      rows.push(['Moliya', 'Jami tushum', totalRevenue, '', '']);
                      exportCsvFile(`toliq_hisobot_${BRLB[branch]}_${todayStr}.csv`, rows);
                      toast.success('Batafsil tahliliy hisobot yuklab olindi!');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50">
                    <Download className="size-4" /> To&apos;liq hisobotni CSV yuklash
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
                    <p className="text-xs font-semibold text-indigo-700">Bronlar soni</p>
                    <p className="mt-1 text-2xl font-black text-indigo-900">{totalBron}</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold text-emerald-700">Klinikaga keldi</p>
                    <p className="mt-1 text-2xl font-black text-emerald-900">{totalCame}</p>
                  </div>
                  <div className="rounded-2xl border border-violet-100 bg-violet-50 p-4">
                    <p className="text-xs font-semibold text-violet-700">Konversiya</p>
                    <p className="mt-1 text-2xl font-black text-violet-900">{conv}%</p>
                  </div>
                  <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
                    <p className="text-xs font-semibold text-amber-700">Palatalar to&apos;lganligi</p>
                    <p className="mt-1 text-2xl font-black text-amber-900">{fillRate}%</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h3 className="font-bold text-slate-800 text-sm mb-3">
                      Call-markaz operatorlari samaradorligi
                    </h3>
                    <div className="space-y-2">
                      {Object.keys(operatorStats).length === 0 ?
                        <p className="text-xs text-slate-400">Ma&apos;lumot yo&apos;q</p>
                      : Object.entries(operatorStats).map(([opName, st]) => {
                          const opConv = st.bron ? Math.round((st.came * 100) / st.bron) : 0;
                          return (
                            <div key={opName} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5">
                              <span className="font-semibold text-slate-700">{opName}</span>
                              <div className="flex items-center gap-3">
                                <span className="text-indigo-600 font-bold">{st.bron} bron</span>
                                <span className="text-emerald-600 font-bold">{st.came} keldi</span>
                                <span className="font-black text-slate-800">{opConv}%</span>
                              </div>
                            </div>
                          );
                        })
                      }
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h3 className="font-bold text-slate-800 text-sm mb-3">
                      Marketing kanallari konversiyasi
                    </h3>
                    <div className="space-y-2">
                      {Object.entries(channelStats).map(([chName, st]) => {
                        const chConv = st.total ? Math.round((st.came * 100) / st.total) : 0;
                        return (
                          <div key={chName} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5">
                            <span className="font-semibold text-slate-700">{chName}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-indigo-600 font-bold">{st.total} lead</span>
                              <span className="text-emerald-600 font-bold">{st.came} keldi</span>
                              <span className="font-black text-slate-800">{chConv}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ==================================================== */}
      {/* MODALLAR VA FORMALAR                                 */}
      {/* ==================================================== */}

      {/* 1. PALATA JOYLARI MODALI */}
      {selectedBed && (
        <BedModalDialog
          branch={branch}
          roomNo={selectedBed.roomNo}
          bedIndex={selectedBed.bedIndex}
          currentRecord={data.beds[`${branch}-${selectedBed.roomNo}-${selectedBed.bedIndex}`]}
          currentUserName={userName}
          onClose={() => setSelectedBed(null)}
          onSave={(updatedRecord, logAction) => {
            const bedId = `${branch}-${selectedBed.roomNo}-${selectedBed.bedIndex}`;
            updateData((prev) => {
              const nextBeds = { ...prev.beds, [bedId]: updatedRecord };
              const nextLogs = { ...prev.log };
              if (logAction) {
                const logId = uid('l');
                nextLogs[logId] = {
                  id: logId,
                  type: logAction.type,
                  by: userName || currentRoleObj.nm,
                  date: td(),
                  at: Date.now(),
                  br: branch,
                  patient: updatedRecord.name,
                  room: selectedBed.roomNo,
                  bed: selectedBed.bedIndex,
                };
              }
              return { ...prev, beds: nextBeds, log: nextLogs };
            });
            setSelectedBed(null);
            toast.success("Joy holati muvaffaqiyatli saqlandi!");
          }}
        />
      )}

      {/* 2. BEMOR CRM MODALI */}
      {isPatientModalOpen && (
        <PatientCrmModalDialog
          patient={selectedPatientId ? data.pat[selectedPatientId] : null}
          currentUserName={userName}
          onClose={() => setIsPatientModalOpen(false)}
          onDelete={(id) => {
            updateData((prev) => {
              const nextPat = { ...prev.pat };
              delete nextPat[id];
              return { ...prev, pat: nextPat };
            });
            setIsPatientModalOpen(false);
            toast.info("Bemor o'chirildi");
          }}
          onSave={(savedPat) => {
            const patId = selectedPatientId || uid('p');
            updateData((prev) => {
              const nextPat = { ...prev.pat, [patId]: { ...savedPat, id: patId } };
              return { ...prev, pat: nextPat };
            });
            setIsPatientModalOpen(false);
            toast.success("Bemor ma'lumotlari saqlandi!");
          }}
        />
      )}

      {/* 3. KALENDAR SLOT MODALI */}
      {selectedSlotKey && (
        <CalendarSlotModalDialog
          doctor={selectedDoctor}
          date={selectedSlotKey.date}
          time={selectedSlotKey.time}
          slotRecord={data.cal[selectedSlotKey.key]}
          currentUserName={userName}
          onClose={() => setSelectedSlotKey(null)}
          onSave={(slotRecord) => {
            updateData((prev) => ({
              ...prev,
              cal: { ...prev.cal, [selectedSlotKey.key]: slotRecord },
            }));
            setSelectedSlotKey(null);
            toast.success("Vaqt sloti yangilandi!");
          }}
          onDelete={() => {
            updateData((prev) => {
              const nextCal = { ...prev.cal };
              delete nextCal[selectedSlotKey.key];
              return { ...prev, cal: nextCal };
            });
            setSelectedSlotKey(null);
            toast.info("Qabul bekor qilindi");
          }}
        />
      )}

      {/* 4. JONLI NAVBATGA QO'SHISH MODALI */}
      {isQueueModalOpen && (
        <QueueModalDialog
          onClose={() => setIsQueueModalOpen(false)}
          onAdd={(name, phone) => {
            const qId = uid('q');
            updateData((prev) => ({
              ...prev,
              queue: {
                ...prev.queue,
                [qId]: {
                  id: qId,
                  name,
                  phone,
                  status: 'kutmoqda',
                  addedAt: Date.now(),
                },
              },
            }));
            setIsQueueModalOpen(false);
            toast.success(`${name} jonli navbatga qo'shildi!`);
          }}
        />
      )}

      {/* 5. TIBBIY KO'RIK VA OBXOD MODALI */}
      {selectedMedBedId && (
        <MedicalModalDialog
          bedId={selectedMedBedId}
          bedRecord={data.beds[selectedMedBedId]}
          medRecord={data.med[selectedMedBedId]}
          onClose={() => setSelectedMedBedId(null)}
          onSave={(medRec) => {
            updateData((prev) => ({
              ...prev,
              med: { ...prev.med, [selectedMedBedId]: medRec },
            }));
            setSelectedMedBedId(null);
            toast.success("Tibbiy yozuvlar saqlandi!");
          }}
        />
      )}

      {/* 6. TO'LOV MODALI */}
      {isPaymentModalOpen && (
        <PaymentModalDialog
          branch={branch}
          currentUserName={userName}
          payment={selectedPaymentId ? data.pay[selectedPaymentId] : null}
          onClose={() => setIsPaymentModalOpen(false)}
          onDelete={(id) => {
            updateData((prev) => {
              const nextPay = { ...prev.pay };
              delete nextPay[id];
              return { ...prev, pay: nextPay };
            });
            setIsPaymentModalOpen(false);
            toast.info("To'lov o'chirildi");
          }}
          onSave={(payRec) => {
            const payId = selectedPaymentId || uid('pay');
            updateData((prev) => ({
              ...prev,
              pay: { ...prev.pay, [payId]: { ...payRec, id: payId } },
            }));
            setIsPaymentModalOpen(false);
            toast.success("To'lov kiritildi!");
          }}
        />
      )}

      {/* 7. XARAJAT MODALI */}
      {isExpenseModalOpen && (
        <ExpenseModalDialog
          branch={branch}
          currentUserName={userName}
          expense={selectedExpenseId ? data.exp[selectedExpenseId] : null}
          onClose={() => setIsExpenseModalOpen(false)}
          onDelete={(id) => {
            updateData((prev) => {
              const nextExp = { ...prev.exp };
              delete nextExp[id];
              return { ...prev, exp: nextExp };
            });
            setIsExpenseModalOpen(false);
            toast.info("Xarajat o'chirildi");
          }}
          onSave={(expRec) => {
            const expId = selectedExpenseId || uid('exp');
            updateData((prev) => ({
              ...prev,
              exp: { ...prev.exp, [expId]: { ...expRec, id: expId } },
            }));
            setIsExpenseModalOpen(false);
            toast.success("Xarajat saqlandi!");
          }}
        />
      )}

      {/* 8. OMBOR MODALI */}
      {isStockModalOpen && (
        <StockModalDialog
          branch={branch}
          currentUserName={userName}
          stock={selectedStockId ? data.stock[selectedStockId] : null}
          movements={
            selectedStockId ?
              Object.values(data.mov).filter((m) => m.sid === selectedStockId)
            : []
          }
          onClose={() => setIsStockModalOpen(false)}
          onSave={(stkRec) => {
            const stkId = selectedStockId || uid('stk');
            updateData((prev) => ({
              ...prev,
              stock: { ...prev.stock, [stkId]: { ...stkRec, id: stkId } },
            }));
            setIsStockModalOpen(false);
            toast.success("Dori ma'lumotlari saqlandi!");
          }}
          onMovement={(sid, tur, qty, note) => {
            const currentStock = data.stock[sid];
            if (!currentStock) return;
            const newQty = currentStock.qty + (tur === 'kirim' ? qty : -qty);
            const movId = uid('mov');

            updateData((prev) => ({
              ...prev,
              stock: {
                ...prev.stock,
                [sid]: { ...currentStock, qty: newQty },
              },
              mov: {
                ...prev.mov,
                [movId]: {
                  id: movId,
                  sid,
                  tur,
                  qty,
                  date: td(),
                  by: userName || 'Omborchi',
                  note,
                  at: Date.now(),
                },
              },
            }));
            toast.success(`${tur === 'kirim' ? 'Kirim' : 'Chiqim'} amalga oshirildi!`);
          }}
        />
      )}

      {/* 9. XODIM VA SMENA MODALI */}
      {isStaffModalOpen && (
        <StaffModalDialog
          branch={branch}
          staff={selectedStaffId ? data.staff[selectedStaffId] : null}
          shifts={
            selectedStaffId ?
              Array.from({ length: 7 }).map((_, i) => {
                const shiftDate = addD(todayStr, i);
                const shiftKey = `${selectedStaffId}_${shiftDate}`;
                return {
                  date: shiftDate,
                  tur: data.shift[shiftKey]?.tur || '',
                };
              })
            : []
          }
          onClose={() => setIsStaffModalOpen(false)}
          onDelete={(id) => {
            updateData((prev) => {
              const nextStaff = { ...prev.staff };
              delete nextStaff[id];
              return { ...prev, staff: nextStaff };
            });
            setIsStaffModalOpen(false);
            toast.info("Xodim o'chirildi");
          }}
          onSave={(stfRec) => {
            const stfId = selectedStaffId || uid('stf');
            updateData((prev) => ({
              ...prev,
              staff: { ...prev.staff, [stfId]: { ...stfRec, id: stfId } },
            }));
            setIsStaffModalOpen(false);
            toast.success("Xodim ma'lumotlari saqlandi!");
          }}
          onUpdateShift={(sid, date, tur) => {
            const shiftKey = `${sid}_${date}`;
            updateData((prev) => ({
              ...prev,
              shift: {
                ...prev.shift,
                [shiftKey]: { sid, date, tur },
              },
            }));
            toast.success("Navbatchilik smenasi yangilandi!");
          }}
        />
      )}

      {/* 10. ROL VA FOYDALANUVCHI TANLASH MODALI */}
      {isRoleModalOpen && (
        <RoleSelectionModalDialog
          currentName={userName}
          currentRole={activeRole}
          onClose={() => setIsRoleModalOpen(false)}
          onSave={(name, role) => {
            setUserName(name);
            setActiveRole(role);
            void saveActiveUser(name, role).then((ok) => {
              if (!ok) toast.error('Rol bazaga saqlanmadi');
            });
            setIsRoleModalOpen(false);
            toast.success(`Rol ${ROLES.find((r) => r.id === role)?.nm}ga o'zgartirildi`);
          }}
        />
      )}
    </div>
  );
}

// ====================================================
// SUB-DIALOG KOMPONENTLARI (MODALLAR)
// ====================================================

function BedModalDialog({
  branch,
  roomNo,
  bedIndex,
  currentRecord,
  currentUserName,
  onClose,
  onSave,
}: {
  branch: BranchId;
  roomNo: string;
  bedIndex: number;
  currentRecord?: BedRecord;
  currentUserName: string;
  onClose: () => void;
  onSave: (record: BedRecord, logAction?: { type: string }) => void;
}) {
  const rm = ROOMS[branch].find((r) => r.no === roomNo);
  const status = currentRecord?.status || 'free';

  const [name, setName] = useState(currentRecord?.name || '');
  const [name2, setName2] = useState(currentRecord?.name2 || '');
  const [phone, setPhone] = useState(currentRecord?.phone || '');
  const [bronDate, setBronDate] = useState(currentRecord?.bronDate || td());
  const [startDate, setStartDate] = useState(currentRecord?.startDate || td());
  const [endDate, setEndDate] = useState(currentRecord?.endDate || addD(td(), 7));
  const [bronBy, setBronBy] = useState(currentRecord?.bronBy || currentUserName || '');
  const [nextName, setNextName] = useState(currentRecord?.nextName || '');
  const [nextPhone, setNextPhone] = useState(currentRecord?.nextPhone || '');
  const [nextDate, setNextDate] = useState(currentRecord?.nextDate || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-slate-800">
                {roomNo}-xona · {bedIndex}-joy
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  status === 'free' ?
                    'bg-emerald-100 text-emerald-800'
                  : status === 'bron' ?
                    'bg-amber-100 text-amber-800'
                  : 'bg-rose-100 text-rose-800'
                }`}>
                {status === 'free' ? "Bo'sh" : status === 'bron' ? 'Bron qilingan' : 'Davolanmoqda'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {rm ? `${TLB[rm.tp]} · 7 kunlik narxi: ${num(rm.pr)} so'm` : ''}
              {rm?.fm ? ` (Oila: ${num(rm.fm)} so'm)` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        {/* Holatga qarab formalar */}
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Bemor ismi familiyasi *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-violet-500 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Rustam Karimov"
            />
          </div>

          {rm?.fm && (
            <div>
              <label className="font-bold text-slate-700">2-bemor (Oila paketi uchun)</label>
              <input
                type="text"
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-violet-500 focus:outline-none"
                value={name2}
                onChange={(e) => setName2(e.target.value)}
                placeholder="Turmush o'rtog'i yoki hamrohi"
              />
            </div>
          )}

          <div>
            <label className="font-bold text-slate-700">Telefon raqami</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-violet-500 focus:outline-none"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998 90 123 45 67"
            />
          </div>

          {status === 'free' && (
            <>
              <div>
                <label className="font-bold text-slate-700">Kelish sanasi</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-violet-500 focus:outline-none"
                  value={bronDate}
                  onChange={(e) => setBronDate(e.target.value)}
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Kim bron qildi</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-violet-500 focus:outline-none"
                  value={bronBy}
                  onChange={(e) => setBronBy(e.target.value)}
                  placeholder="Operator / Shifokor ismi"
                />
              </div>
            </>
          )}

          {status === 'bron' && (
            <div>
              <label className="font-bold text-slate-700">Bron qilingan sana</label>
              <input
                type="date"
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-violet-500 focus:outline-none"
                value={bronDate}
                onChange={(e) => setBronDate(e.target.value)}
              />
            </div>
          )}

          {status === 'busy' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700">Boshlangan sana</label>
                  <input
                    type="date"
                    disabled
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs"
                    value={startDate}
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Chiqish sanasi (10:00)</label>
                  <input
                    type="date"
                    className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              {/* Keyingi bemor navbati */}
              <div className="rounded-xl border border-violet-100 bg-violet-50/50 p-3 space-y-2">
                <p className="text-xs font-bold text-violet-900">Keyingi bemorni oldindan yozish</p>
                <input
                  type="text"
                  placeholder="Keyingi bemor ismi"
                  value={nextName}
                  onChange={(e) => setNextName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Telefoni"
                    value={nextPhone}
                    onChange={(e) => setNextPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                  />
                  <input
                    type="date"
                    value={nextDate || addD(endDate, 1)}
                    onChange={(e) => setNextDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Tugmalar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
            Bekor qilish
          </button>

          {status === 'free' && (
            <button
              type="button"
              onClick={() => {
                if (!name.trim()) return toast.error("Iltimos, bemor ismini kiriting");
                onSave(
                  {
                    status: 'bron',
                    name,
                    name2,
                    phone,
                    bronDate,
                    bronBy,
                  },
                  { type: 'bron' },
                );
              }}
              className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-600">
              Bron qilish
            </button>
          )}

          {status === 'bron' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSave({
                    status: 'free',
                    name: '',
                    phone: '',
                    bronDate: '',
                    bronBy: '',
                  });
                }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">
                Bronni bekor qilish
              </button>
              <button
                type="button"
                onClick={() => {
                  const s = td();
                  onSave(
                    {
                      status: 'busy',
                      name,
                      name2,
                      phone,
                      startDate: s,
                      endDate: addD(s, 7),
                      extended: 0,
                      bronBy,
                    },
                    { type: 'keldi' },
                  );
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700">
                Keldi — Boshlash (+7 kun)
              </button>
            </div>
          )}

          {status === 'busy' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const newEnd = addD(endDate, 3);
                  setEndDate(newEnd);
                  onSave({
                    status: 'busy',
                    name,
                    name2,
                    phone,
                    startDate,
                    endDate: newEnd,
                    extended: (currentRecord?.extended || 0) + 3,
                    bronBy,
                    nextName,
                    nextPhone,
                    nextDate,
                  });
                }}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100">
                +3 kun qo&apos;shish
              </button>
              <button
                type="button"
                onClick={() => {
                  if (nextName) {
                    onSave({
                      status: 'bron',
                      name: nextName,
                      phone: nextPhone,
                      bronDate: nextDate || td(),
                      bronBy,
                    });
                  } else {
                    onSave({
                      status: 'free',
                      name: '',
                      phone: '',
                      startDate: '',
                      endDate: '',
                      extended: 0,
                    });
                  }
                }}
                className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700">
                Chiqdi — bo&apos;shatish
              </button>
              <button
                type="button"
                onClick={() => {
                  onSave({
                    status: 'busy',
                    name,
                    name2,
                    phone,
                    startDate,
                    endDate,
                    extended: currentRecord?.extended || 0,
                    bronBy,
                    nextName,
                    nextPhone,
                    nextDate,
                  });
                }}
                className="rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-900">
                Saqlash
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PatientCrmModalDialog({
  patient,
  currentUserName,
  onClose,
  onSave,
  onDelete,
}: {
  patient: PatientRecord | null;
  currentUserName: string;
  onClose: () => void;
  onSave: (p: PatientRecord) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState(patient?.name || '');
  const [phone, setPhone] = useState(patient?.phone || '');
  const [age, setAge] = useState<string | number>(patient?.age || '');
  const [gender, setGender] = useState<'erkak' | 'ayol' | ''>(patient?.gender || '');
  const [addr, setAddr] = useState(patient?.addr || '');
  const [manba, setManba] = useState(patient?.manba || '');
  const [complaint, setComplaint] = useState(patient?.complaint || '');
  const [duration, setDuration] = useState(patient?.duration || '');
  const [tashxis, setTashxis] = useState(patient?.tashxis || '');
  const [meds, setMeds] = useState(patient?.meds || '');
  const [prev, setPrev] = useState(patient?.prev || '');
  const [shifokor, setShifokor] = useState(patient?.shifokor || '');
  const [paket, setPaket] = useState(patient?.paket || '');
  const [status, setStatus] = useState<PatientRecord['status']>(patient?.status || 'yangi');
  const [etiroz, setEtiroz] = useState(patient?.etiroz || '');
  const [note, setNote] = useState(patient?.note || '');
  const [fu, setFu] = useState<string[]>(patient?.fu || []);

  const toggleTouch = (index: number) => {
    const next = [...fu];
    if (next[index]) {
      next[index] = '';
    } else {
      next[index] = `${td()} · ${currentUserName || 'Operator'}`;
    }
    setFu(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b pb-3">
          <h2 className="text-base font-bold text-slate-800">
            {patient ? `Bemor kartochkasi: ${patient.name}` : 'Yangi bemor (Lead)'}
          </h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        {/* 7 bosqichli qayta aloqa (follow-up) */}
        {patient && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
            <p className="text-xs font-bold text-slate-700">7 bosqichli qayta aloqa (Follow-up)</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FU.map(([_, label], idx) => {
                const done = Boolean(fu[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleTouch(idx)}
                    className={`flex items-center justify-between rounded-lg border p-2 text-left text-xs transition-all ${
                      done ?
                        'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}>
                    <span>{label}</span>
                    {done ?
                      <CheckCircle2 className="size-3.5 text-emerald-600" />
                    : <span className="size-3 rounded-full border border-slate-300" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div>
            <label className="font-bold text-slate-700">F.I.Sh. *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Telefon *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Yoshi</label>
            <input
              type="number"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Jinsi</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as any)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              <option value="">Tanlang</option>
              <option value="erkak">Erkak</option>
              <option value="ayol">Ayol</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">Qayerdan eshitdi (Manba)</label>
            <select
              value={manba}
              onChange={(e) => setManba(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              <option value="">Tanlang</option>
              {MANBA.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">Tashxis guruhi</label>
            <select
              value={tashxis}
              onChange={(e) => setTashxis(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              <option value="">Tanlang</option>
              {TASHXIS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">Shifokor</label>
            <select
              value={shifokor}
              onChange={(e) => setShifokor(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              <option value="">Tanlang</option>
              {DOCS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">Holat (CRM status)</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none font-bold">
              {CRMST.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">E&apos;tiroz turi</label>
            <select
              value={etiroz}
              onChange={(e) => setEtiroz(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              <option value="">Yo&apos;q</option>
              {ETIROZ.map((et) => (
                <option key={et} value={et}>{et}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">Taklif etilgan paket</label>
            <input
              type="text"
              placeholder="Standart / Lyuks / VIP"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={paket}
              onChange={(e) => setPaket(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div>
            <label className="font-bold text-slate-700">Shikoyat (Bemor so&apos;zi bilan)</label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={complaint}
              onChange={(e) => setComplaint(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Menejer / Operator izohi</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          {patient ?
            <button
              type="button"
              onClick={() => {
                if (confirm("Ushbu bemorni o'chirishni xohlaysizmi?")) {
                  onDelete(patient.id || '');
                }
              }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">
              O&apos;chirish
            </button>
          : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => {
                if (!name.trim()) return toast.error("Iltimos, bemor ismini kiriting");
                onSave({
                  name,
                  phone,
                  age,
                  gender,
                  addr,
                  manba,
                  complaint,
                  duration,
                  tashxis,
                  meds,
                  prev,
                  shifokor,
                  paket,
                  status,
                  etiroz,
                  note,
                  fu,
                  by: currentUserName || 'Operator',
                  date: patient?.date || td(),
                  at: patient?.at || Date.now(),
                });
              }}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700">
              Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CalendarSlotModalDialog({
  doctor,
  date,
  time,
  slotRecord,
  currentUserName,
  onClose,
  onSave,
  onDelete,
}: {
  doctor: string;
  date: string;
  time: string;
  slotRecord?: CalendarSlotRecord;
  currentUserName: string;
  onClose: () => void;
  onSave: (rec: CalendarSlotRecord) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(slotRecord?.name || '');
  const [phone, setPhone] = useState(slotRecord?.phone || '');
  const [status, setStatus] = useState<CalendarSlotRecord['status']>(slotRecord?.status || 'sched');
  const [note, setNote] = useState(slotRecord?.note || '');
  const [reason, setReason] = useState(slotRecord?.reason || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">Qabul vaqti: {time}</h3>
            <p className="text-xs text-slate-500">
              {doctor} · Sana: {sd(date)} ({date})
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Bemor ismi *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="F.I.Sh."
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Telefon</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Holat</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none font-bold">
              <option value="sched">Yozilgan (kutilmoqda)</option>
              <option value="keldi">Keldi (kutish zalida)</option>
              <option value="otyapti">O&apos;tyapti (shifokor xonasida)</option>
              <option value="yopildi">Yopildi (qabul tugadi)</option>
              <option value="kelmadi">Kelmadi</option>
              <option value="otmen">Bekor qilindi</option>
            </select>
          </div>

          {(status === 'kelmadi' || status === 'otmen') && (
            <div>
              <label className="font-bold text-rose-700">Sababi (majburiy)</label>
              <input
                type="text"
                placeholder="Nega kelmadi yoki bekor qilindi"
                className="mt-1 w-full rounded-xl border border-rose-300 bg-rose-50/50 p-2 text-xs"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="font-bold text-slate-700">Izoh</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          {slotRecord?.name ?
            <button
              type="button"
              onClick={onDelete}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">
              O&apos;chirish
            </button>
          : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => {
                if (!name.trim()) return toast.error("Iltimos, bemor ismini kiriting");
                onSave({
                  name,
                  phone,
                  status,
                  reason,
                  note,
                  by: currentUserName || 'Operator',
                  at: Date.now(),
                });
              }}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700">
              Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function QueueModalDialog({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (name: string, phone: string) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-bold text-slate-800">Jonli navbatga qo&apos;shish</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Bemor ismi *</label>
            <input
              type="text"
              placeholder="F.I.Sh."
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Telefon</label>
            <input
              type="text"
              placeholder="+998"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
            Bekor qilish
          </button>
          <button
            type="button"
            onClick={() => {
              if (!name.trim()) return toast.error("Iltimos, bemor ismini kiriting");
              onAdd(name, phone);
            }}
            className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700">
            Navbatga yozish
          </button>
        </div>
      </div>
    </div>
  );
}

function MedicalModalDialog({
  bedId,
  bedRecord,
  medRecord,
  onClose,
  onSave,
}: {
  bedId: string;
  bedRecord?: BedRecord;
  medRecord?: MedicalRecord;
  onClose: () => void;
  onSave: (m: MedicalRecord) => void;
}) {
  const [shifokor, setShifokor] = useState(medRecord?.shifokor || '');
  const [entry, setEntry] = useState(medRecord?.entry || '');
  const [labs, setLabs] = useState(medRecord?.labs || '');
  const [obhod, setObhod] = useState(medRecord?.obhod || '');
  const [muolaja, setMuolaja] = useState(medRecord?.muolaja || '');
  const [obosnov, setObosnov] = useState(medRecord?.obosnov || '');
  const [noChange, setNoChange] = useState(medRecord?.noChange || '');
  const [mkb, setMkb] = useState(medRecord?.mkb || '');
  const [discharge, setDischarge] = useState(medRecord?.discharge || '');
  const [rec, setRec] = useState(medRecord?.rec || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              Tibbiy yozuvlar: {bedRecord?.name || 'Bemor'}
            </h3>
            <p className="text-xs text-slate-500">
              Palata: {bedId} · Boshlandi: {sd(bedRecord?.startDate)} · Chiqish: {sd(bedRecord?.endDate)}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Davolovchi shifokor</label>
            <select
              value={shifokor}
              onChange={(e) => setShifokor(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              <option value="">Tanlang</option>
              {DOCS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold text-slate-700">Kirish ko&apos;rigi (Anamnez)</label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Tahlil natijalari (Laboratoriya)</label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={labs}
                onChange={(e) => setLabs(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Kunlik obxod yozuvlari</label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={obhod}
                onChange={(e) => setObhod(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Muolaja varaqasi</label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={muolaja}
                onChange={(e) => setMuolaja(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <label className="font-bold text-slate-700">3-kun tashxis asoslanmasi</label>
            <textarea
              rows={2}
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
              value={obosnov}
              onChange={(e) => setObosnov(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-600">4-kun holat baholanishi</label>
                <select
                  value={noChange}
                  onChange={(e) => setNoChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-1.5 text-xs">
                  <option value="">Baholanmagan</option>
                  <option value="yaxshilanish bor">Yaxshilanish bor</option>
                  <option value="o'zgarish yo'q — konsilium kerak">O&apos;zgarish yo&apos;q — konsilium kerak</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600">MKB-10 kodi</label>
                <input
                  type="text"
                  placeholder="masalan: E11.6"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-1.5 text-xs"
                  value={mkb}
                  onChange={(e) => setMkb(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold text-slate-700">Chiqish xulosasi (Epikriz)</label>
              <textarea
                rows={2}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={discharge}
                onChange={(e) => setDischarge(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Uy uchun tavsiyalar</label>
              <textarea
                rows={2}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={rec}
                onChange={(e) => setRec(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
            Bekor qilish
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                shifokor,
                entry,
                labs,
                obhod,
                muolaja,
                obosnov,
                noChange,
                consilium: noChange === "o'zgarish yo'q — konsilium kerak",
                mkb,
                discharge,
                rec,
                patient: bedRecord?.name || '',
                room: bedId,
                upd: Date.now(),
              });
            }}
            className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700">
            Saqlash
          </button>
        </div>
      </div>
    </div>
  );
}

function PaymentModalDialog({
  branch,
  currentUserName,
  payment,
  onClose,
  onSave,
  onDelete,
}: {
  branch: BranchId;
  currentUserName: string;
  payment: PaymentRecord | null;
  onClose: () => void;
  onSave: (p: PaymentRecord) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState(payment?.name || '');
  const [sum, setSum] = useState<number | string>(payment?.sum || '');
  const [tur, setTur] = useState<PaymentRecord['tur']>(payment?.tur || 'paket');
  const [date, setDate] = useState(payment?.date || td());
  const [note, setNote] = useState(payment?.note || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-bold text-slate-800">
            {payment ? "To'lovni tahrirlash" : "Yangi to'lov qabul qilish"}
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Bemor ismi *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="F.I.Sh."
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">To&apos;lov summasi (so&apos;m) *</label>
            <input
              type="number"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none font-bold"
              value={sum}
              onChange={(e) => setSum(e.target.value)}
              placeholder="masalan: 8000000"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">To&apos;lov turi</label>
            <select
              value={tur}
              onChange={(e) => setTur(e.target.value as any)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              <option value="paket">Paket to&apos;lovi (kurs)</option>
              <option value="qo'shimcha xizmat">Qo&apos;shimcha xizmat</option>
              <option value="avans">Avans (oldindan)</option>
              <option value="qarz to'lovi">Qarz to&apos;lovi</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">Sana</label>
            <input
              type="date"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Izoh</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          {payment ?
            <button
              type="button"
              onClick={() => {
                if (confirm("To'lovni o'chirishni tasdiqlaysizmi?")) {
                  onDelete(payment.id || '');
                }
              }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">
              O&apos;chirish
            </button>
          : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => {
                const s = Number(sum);
                if (!name.trim() || !s) return toast.error("Bemor ismi va summani kiriting");
                onSave({
                  name,
                  sum: s,
                  tur,
                  date,
                  note,
                  br: branch,
                  by: currentUserName || 'Kassir',
                  at: payment?.at || Date.now(),
                });
              }}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700">
              Tasdiqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExpenseModalDialog({
  branch,
  currentUserName,
  expense,
  onClose,
  onSave,
  onDelete,
}: {
  branch: BranchId;
  currentUserName: string;
  expense: ExpenseRecord | null;
  onClose: () => void;
  onSave: (e: ExpenseRecord) => void;
  onDelete: (id: string) => void;
}) {
  const [nm, setNm] = useState(expense?.nm || '');
  const [sum, setSum] = useState<number | string>(expense?.sum || '');
  const [cat, setCat] = useState(expense?.cat || XARKAT[0]);
  const [date, setDate] = useState(expense?.date || td());
  const [note, setNote] = useState(expense?.note || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-bold text-slate-800">
            {expense ? 'Xarajatni tahrirlash' : 'Yangi xarajat kiritish'}
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Xarajat nomi *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={nm}
              onChange={(e) => setNm(e.target.value)}
              placeholder="Nima uchun xarajat"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Summasi (so&apos;m) *</label>
            <input
              type="number"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none font-bold"
              value={sum}
              onChange={(e) => setSum(e.target.value)}
              placeholder="masalan: 1200000"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Kategoriya</label>
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
              {XARKAT.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700">Sana</label>
            <input
              type="date"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Izoh</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          {expense ?
            <button
              type="button"
              onClick={() => {
                if (confirm("Xarajatni o'chirishni tasdiqlaysizmi?")) {
                  onDelete(expense.id || '');
                }
              }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">
              O&apos;chirish
            </button>
          : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => {
                const s = Number(sum);
                if (!nm.trim() || !s) return toast.error("Xarajat nomi va summasini kiriting");
                onSave({
                  nm,
                  sum: s,
                  cat,
                  date,
                  note,
                  br: branch,
                  by: currentUserName || 'Buxgalter',
                  at: expense?.at || Date.now(),
                });
              }}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700">
              Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StockModalDialog({
  branch,
  currentUserName,
  stock,
  movements,
  onClose,
  onSave,
  onMovement,
}: {
  branch: BranchId;
  currentUserName: string;
  stock: StockRecord | null;
  movements: any[];
  onClose: () => void;
  onSave: (s: StockRecord) => void;
  onMovement: (sid: string, tur: 'kirim' | 'chiqim', qty: number, note: string) => void;
}) {
  const [nm, setNm] = useState(stock?.nm || '');
  const [unit, setUnit] = useState(stock?.unit || 'dona');
  const [qty, setQty] = useState(stock?.qty ?? 0);
  const [min, setMin] = useState(stock?.min ?? 10);
  const [exp, setExp] = useState(stock?.exp || '');
  const [strong, setStrong] = useState(stock?.strong || false);

  const [movQty, setMovQty] = useState<number | string>('');
  const [movNote, setMovNote] = useState('');
  const [activeMovMode, setActiveMovMode] = useState<'kirim' | 'chiqim' | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              {stock ? stock.nm : "Yangi dori / buyum qo'shish"}
            </h3>
            {stock && (
              <p className="text-xs text-slate-500">
                Hozirgi qoldiq: <b>{stock.qty} {stock.unit}</b>
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        {/* Kirim / Chiqim formasi */}
        {stock && activeMovMode && (
          <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3 space-y-2 text-xs">
            <p className="font-bold text-violet-900">
              {activeMovMode === 'kirim' ? 'Omborga kirim qilish' : 'Ombordan chiqim qilish'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Miqdori"
                className="rounded-lg border border-slate-200 bg-white p-2 text-xs font-bold"
                value={movQty}
                onChange={(e) => setMovQty(e.target.value)}
              />
              <input
                type="text"
                placeholder="Izoh (masalan: 201-xona)"
                className="rounded-lg border border-slate-200 bg-white p-2 text-xs"
                value={movNote}
                onChange={(e) => setMovNote(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveMovMode(null)}
                className="rounded-lg px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100">
                Bekor
              </button>
              <button
                type="button"
                onClick={() => {
                  const q = Number(movQty);
                  if (!q) return toast.error("Miqdorni kiriting");
                  onMovement(stock.id!, activeMovMode, q, movNote);
                  setActiveMovMode(null);
                  setMovQty('');
                  setMovNote('');
                }}
                className={`rounded-lg px-3 py-1 text-xs font-bold text-white ${
                  activeMovMode === 'kirim' ? 'bg-emerald-600' : 'bg-amber-600'
                }`}>
                Tasdiqlash
              </button>
            </div>
          </div>
        )}

        {/* Asosiy ma'lumotlar */}
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Dori / Buyum nomi *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={nm}
              onChange={(e) => setNm(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-slate-700">O&apos;lchov birligi</label>
              <input
                type="text"
                placeholder="dona / quti / ampula"
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Minimal xavfsiz qoldiq</label>
              <input
                type="number"
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={min}
                onChange={(e) => setMin(Number(e.target.value))}
              />
            </div>
          </div>

          {!stock && (
            <div>
              <label className="font-bold text-slate-700">Dastlabki qoldiq</label>
              <input
                type="number"
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none font-bold"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-slate-700">Yaroqlilik muddati</label>
              <input
                type="date"
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
                value={exp}
                onChange={(e) => setExp(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Kuchli ta&apos;sirli</label>
              <select
                value={strong ? 'ha' : 'yoq'}
                onChange={(e) => setStrong(e.target.value === 'ha')}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none">
                <option value="yoq">Yo&apos;q</option>
                <option value="ha">Ha (Alohida nazorat)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Harakatlar tarixi */}
        {movements.length > 0 && (
          <div className="space-y-1.5 border-t pt-2">
            <p className="text-[11px] font-bold text-slate-600">Oxirgi harakatlar</p>
            <div className="max-h-28 overflow-y-auto space-y-1 text-xs">
              {movements.slice(0, 5).map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-1.5">
                  <div>
                    <span
                      className={`font-bold mr-1 ${
                        m.tur === 'kirim' ? 'text-emerald-700' : 'text-amber-700'
                      }`}>
                      {m.tur === 'kirim' ? '+ Kirim' : '- Chiqim'} {m.qty}
                    </span>
                    <span className="text-[10px] text-slate-400">{sd(m.date)}</span>
                  </div>
                  <span className="text-[10px] text-slate-500">{m.note || m.by}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t pt-3">
          {stock ?
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveMovMode('kirim')}
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
                + Kirim
              </button>
              <button
                type="button"
                onClick={() => setActiveMovMode('chiqim')}
                className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100">
                - Chiqim
              </button>
            </div>
          : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => {
                if (!nm.trim()) return toast.error("Dori nomini kiriting");
                onSave({
                  nm,
                  unit,
                  qty,
                  min,
                  exp,
                  strong,
                  br: branch,
                });
              }}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700">
              Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StaffModalDialog({
  branch,
  staff,
  shifts,
  onClose,
  onSave,
  onDelete,
  onUpdateShift,
}: {
  branch: BranchId;
  staff: StaffRecord | null;
  shifts: { date: string; tur: string }[];
  onClose: () => void;
  onSave: (s: StaffRecord) => void;
  onDelete: (id: string) => void;
  onUpdateShift: (sid: string, date: string, tur: 'kunduzgi' | 'navbatchi' | 'dam' | '') => void;
}) {
  const [nm, setNm] = useState(staff?.nm || '');
  const [lav, setLav] = useState(staff?.lav || '');
  const [tel, setTel] = useState(staff?.tel || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-bold text-slate-800">
            {staff ? staff.nm : "Yangi xodim qo'shish"}
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">F.I.Sh. *</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={nm}
              onChange={(e) => setNm(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Lavozimi</label>
            <input
              type="text"
              placeholder="Shifokor / Hamshira / Sanitar"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={lav}
              onChange={(e) => setLav(e.target.value)}
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Telefon</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={tel}
              onChange={(e) => setTel(e.target.value)}
            />
          </div>
        </div>

        {/* 7 kunlik smena jadvali */}
        {staff && (
          <div className="space-y-2 border-t pt-3">
            <p className="text-xs font-bold text-slate-700">Yaqin 7 kunlik navbatchilik smenasi</p>
            <div className="space-y-1.5">
              {shifts.map((sh) => (
                <div
                  key={sh.date}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    {DAYS[(pISO(sh.date)!.getDay() + 6) % 7]} ({sd(sh.date)})
                  </span>
                  <select
                    value={sh.tur}
                    onChange={(e) => onUpdateShift(staff.id!, sh.date, e.target.value as any)}
                    className="rounded-lg border border-slate-200 bg-white p-1 text-xs font-medium">
                    <option value="">Belgilanmagan</option>
                    <option value="kunduzgi">Kunduzgi smena</option>
                    <option value="navbatchi">Navbatchi (tungi)</option>
                    <option value="dam">Dam olish</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t pt-3">
          {staff ?
            <button
              type="button"
              onClick={() => {
                if (confirm("Xodimni o'chirishni xohlaysizmi?")) {
                  onDelete(staff.id || '');
                }
              }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">
              O&apos;chirish
            </button>
          : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => {
                if (!nm.trim()) return toast.error("Xodim ismini kiriting");
                onSave({
                  nm,
                  lav,
                  tel,
                  br: branch,
                });
              }}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700">
              Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RoleSelectionModalDialog({
  currentName,
  currentRole,
  onClose,
  onSave,
}: {
  currentName: string;
  currentRole: string;
  onClose: () => void;
  onSave: (name: string, role: string) => void;
}) {
  const [name, setName] = useState(currentName);
  const [role, setRole] = useState(currentRole);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-bold text-slate-800">Foydalanuvchi va Rol</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Rol tanlansa — faqat tegishli bo&apos;limlar ko&apos;rinadi. Ismingiz bronlar va hisobotlarda qayd etiladi.
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700">Ism familiyangiz</label>
            <input
              type="text"
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Nodira Qosimova"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700">Tizimdagi rol</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs focus:border-violet-500 focus:outline-none font-bold">
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.nm}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
            Bekor qilish
          </button>
          <button
            type="button"
            onClick={() => onSave(name, role)}
            className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700">
            Saqlash
          </button>
        </div>
      </div>
    </div>
  );
}
