'use client';

/**
 * «Ташхис ва даво» → Бемор карточкаси:
 *  - бемор қидириш (Ф.И.Ш., телефон, ЖШШИР, карта рақами) ва «Тугалланмаган қабуллар»;
 *  - ҳар бир қабул алоҳида эпизод (1-, 2-, … қабул) — янгиси эскисини ўчирмайди;
 *  - ҳар бир ўзгариш автоматик базага сақланади («Сақлаш» тугмаси шарт эмас), браузерда ҳеч нарса сақланмайди;
 *  - «Тезкор» / «Ташхис…» босилганда бемор дарҳол сақланади; Word бланка юклаб олинганда қабул якунланади;
 *  - «Қайта кўрик», қабуллар тарихи, таҳлиллар динамикаси, ҳужжатлар, тўлиқ эпикриз, режа муҳаррири.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fv, type LegacySnapshot, type PlanResult, type TashxisHub } from '@/lib/gormonik-tashxis/bridge';
import { cardApi, CardApiError } from '@/lib/gormonik-tashxis/card-api';
import { fetchUserStore, saveUserStore } from '@/lib/user-store/client';
import {
  DOC_LABEL, KIND_LABEL, STATUS_LABEL,
  type DocumentKind, type EpisodePayload, type EpisodeStatus, type OpenEpisodeRow, type PatientIdentity,
  type TashxisDocument, type TashxisEpisode, type TashxisPatient,
} from '@/lib/gormonik-tashxis/episode-types';
import { buildHist, buildHistoryText, buildVisits, dateRu, episodePlan, summarizeEpisode, treatmentDates } from '@/lib/gormonik-tashxis/history-text';
import LabDynamics from './LabDynamics';
import { Archive, CircleAlert, CircleCheck, FolderClock, FolderOpen, RotateCw, ShieldPlus, Trash2, TriangleAlert, UserRoundPlus, X } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import MonitoringFormDialog, { type MonitoringFormDefaults } from '@/components/strict-monitoring/MonitoringFormDialog';
import MonitoringActionDialog from '@/components/strict-monitoring/MonitoringActionDialog';
import { RiskBadge, StatusBadge } from '@/components/strict-monitoring/badges';
import { refreshMonitoringNotifications } from '@/components/strict-monitoring/useMonitoringNotifications';
import {
  consumeOpenPatient, monitoringApi, OPEN_PATIENT_EVENT, type DoctorOption,
} from '@/lib/strict-monitoring/api-client';
import {
  dateUz, daysLeftText, presetFromText, tashkentDate, type MonitoringItem, type RiskLevel,
} from '@/lib/strict-monitoring/types';
import EpicrisisPanel from './EpicrisisPanel';
import PlanEditor from './PlanEditor';

type SaveState = 'idle' | 'draft' | 'need-identity' | 'match' | 'saving' | 'saved' | 'error' | 'locked' | 'view';
type Panel = 'history' | 'dynamics' | 'docs' | 'epicrisis' | null;

// Операциялар, ирсият ва оғир ҳолатлар умрбод ўзгармайди: Тезкор 5.x жарроҳлик менопаузаси каби ҳолатларни шу матндан топади.
const KEEP_ON_REVISIT = ['name', 'byear', 'address', 'sex', 'phone', 'jshshir', 'height', 'allergy', 'chronic', 'dmtype', 'preg', 'script', 'period', 'titr', 'goal', 'cpepu', 'an_surg', 'an_fam', 'an_events'];
const digits = (s: string) => s.replace(/\D/g, '');
/** «Архив» саҳифасидаги беморлар сони (сервердаги чегара билан бир хил). */
const ARCHIVE_PAGE = 50;
/** «Тугалланмаган қабуллар»: бир саҳифадаги қаторлар сони. */
const OPEN_ROWS = [10, 20] as const;

/** Саҳифа рақамлари: 1 … 4 5 6 … 200 (null — «…»). */
function pageNumbers(page: number, last: number): (number | null)[] {
  const near = [1, page - 1, page, page + 1, last];
  if (page <= 3) near.push(2, 3, 4);
  if (page >= last - 2) near.push(last - 1, last - 2, last - 3);
  const nums = [...new Set(near)].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  return nums.flatMap((n, i) => {
    const gap = i ? n - nums[i - 1] : 1;
    return gap === 2 ? [n - 1, n] : gap > 2 ? [null, n] : [n];
  });
}

/** Қайта кўрикда «Мавжуд касалликлар ва дорилар» га қўшиладиган аввалги қабул хулосаси белгиси. */
const PREV_MARK = 'Аввалги қабулда';

/**
 * Аввалги тасдиқланган қабулнинг ташхислари ва буюрилган дорилари — бир қатор матн.
 * Тезкор шу матндан ҳозир ичаётган дориларни (↻) ва аввал тасдиқланган ташхисларни танийди,
 * шунинг учун таҳлил меъёрга келса ҳам (масалан Эутирокс фонида ТТГ) ташхис ва дори йўқолмайди.
 */
function prevPlanLine(ep: TashxisEpisode | undefined): string {
  const r = ep?.payload?.snapshot?.R;
  if (!ep || !r) return '';
  const dx = [r.asosiy, ...(r.asorat ?? []), ...(r.yondosh ?? [])]
    .filter((x): x is { t: string; icd?: string } => !!x?.t)
    .map((x) => x.t.replace(/\s*\([^)]*\)/g, '').replace(/\s+([,.;])/g, '$1').replace(/\s+/g, ' ').trim());
  const rx = (r.dori ?? []).filter((d) => d?.inn).map((d) => [d.savdo || d.inn, d.doza].filter(Boolean).join(' '));
  if (!dx.length && !rx.length) return '';
  const at = new Date(ep.approvedAt ?? ep.updatedAt).toLocaleDateString('ru-RU');
  const clean = (s: string) => s.replace(/[[\]]/g, '');
  return `[${PREV_MARK} (${at}): ${dx.length ? `ташхис — ${clean(dx.join('; '))}` : ''}${dx.length && rx.length ? '. ' : ''}${rx.length ? `Ҳозир ичаётган дорилари: ${clean(rx.join(', '))}` : ''}]`;
}

/**
 * Қоралама: «Тезкор» ёки «Ташхис…» босилгунга қадар киритилган маълумот бемор карточкасига ёзилмайди,
 * лекин браузерда ҳам сақланмайди — серверда, шу шифокорнинг шахсий қораламаси сифатида туради
 * (умумий компьютерда бошқа ходим кўрмайди). Тугма босилганда ҳаммаси базага ёзилади ва қоралама ўчирилади.
 * 12 соатдан эски қоралама тикланмайди.
 */
const DRAFT_STORE = 'tashxis-card-draft' as const;
const DRAFT_TTL_MS = 12 * 60 * 60 * 1000;
/** Базага ёзишни талаб қиладиган воқеалар: режа тайёр бўлди / таҳрирланди, таҳлил буюртмаси берилди. */
const DB_WHYS = new Set(['plan', 'plan-edit', 'order']);
type VisitDraft = { v: 1; at: string; patientId: string | null; episodeId: string | null; snapshot: LegacySnapshot };

/* Серверга ёзишлар навбат билан кетади (эски ёзув янгисининг устидан тушмаслиги учун). */
let draftChain: Promise<void> = Promise.resolve();
let draftLastJson: string | null = null;
function putDraft(d: VisitDraft | null) {
  const json = d ? JSON.stringify(d.snapshot) + (d.patientId ?? '') + (d.episodeId ?? '') : null;
  if (json === draftLastJson) return;
  draftLastJson = json;
  draftChain = draftChain.then(() => saveUserStore(DRAFT_STORE, d)).catch(() => {});
}
async function readDraft(): Promise<VisitDraft | null> {
  try {
    const d = await fetchUserStore<VisitDraft>(DRAFT_STORE);
    if (!d) return null;
    if (d.v !== 1 || !d.snapshot?.form || Date.now() - Date.parse(d.at) > DRAFT_TTL_MS) {
      putDraft(null);
      return null;
    }
    return d;
  } catch {
    return null;
  }
}
const writeDraft = (d: VisitDraft) => putDraft(d);
const clearDraft = () => {
  if (draftLastJson === null) draftLastJson = 'unknown';
  putDraft(null);
};
/** Саҳифа ёпилаётганда — сўров браузер ёпилгандан кейин ҳам етиб бориши учун (keepalive). */
function flushDraftOnExit(d: VisitDraft) {
  const body = JSON.stringify(d);
  if (body.length > 60_000) return writeDraft(d);
  draftLastJson = JSON.stringify(d.snapshot) + (d.patientId ?? '') + (d.episodeId ?? '');
  try {
    void fetch(`/api/user-store/${DRAFT_STORE}`, {
      method: 'PUT', credentials: 'include', keepalive: true, headers: { 'Content-Type': 'application/json' }, body,
    }).catch(() => {});
  } catch { /* ignore */ }
}
/** Эски версия браузерда қолдирган нусха бўлса — ўчирилади. */
function dropBrowserCopy() {
  try { window.localStorage.removeItem('gt-visit-draft-v1'); } catch { /* ignore */ }
}
/** Шифокор Ф.И.Ш. майдони ўзи тўлдирилади — у «ўзгариш» ҳисобланмайди. */
function sameSnapshot(baseJson: string, snap: LegacySnapshot): boolean {
  if (!baseJson) return false;
  try {
    const base = JSON.parse(baseJson) as LegacySnapshot | null;
    if (!base?.form) return false;
    const strip = (s: LegacySnapshot) => JSON.stringify({ ...s, form: { ...s.form, doctor: '' } });
    return strip(base) === strip(snap);
  } catch {
    return false;
  }
}

const APPROVED_EDIT_MS = 24 * 60 * 60 * 1000;
/** Якунланганига 24 соат бўлмаган қабул. */
const withinCorrectionWindow = (ep: TashxisEpisode | null): boolean =>
  !!ep && ep.status === 'approved' && !!ep.approvedAt && Date.now() - Date.parse(ep.approvedAt) < APPROVED_EDIT_MS;
/**
 * Тузатиш рухсати берилган якунланган қабул: шу сеансда якунланган (Word / тасдиқлаш) ёки шифокор
 * «Тузатиш киритиш» ни ўзи босган. Қидирувдан очилган якунланган қабул эса фақат кўриш учун —
 * янги ташриф маълумоти эски қабул устига тасодифан ёзилиб кетмаслиги учун.
 */
let correctionEpisodeId: string | null = null;
const canEditApproved = (ep: TashxisEpisode | null): boolean =>
  withinCorrectionWindow(ep) && ep!.id === correctionEpisodeId;

function identityOf(s: LegacySnapshot): PatientIdentity {
  return {
    fullName: fv(s, 'name').replace(/\s+/g, ' '),
    byear: fv(s, 'byear'),
    sex: fv(s, 'sex'),
    phone: fv(s, 'phone'),
    jshshir: digits(fv(s, 'jshshir')),
    address: fv(s, 'address'),
  };
}

function autoStatus(s: LegacySnapshot): EpisodeStatus {
  if (s.R?.asosiy?.t) return 'plan_ready';
  if ((s.ORDER?.length ?? 0) > 0) return 'awaiting_labs';
  return 'draft';
}

function docKindFor(filename: string): DocumentKind {
  if (/^tahlil_/i.test(filename)) return 'lab_referral';
  if (/^muolaja_/i.test(filename)) return 'treatment_sheet';
  if (/^(xulosa|InBody|chekap)_/i.test(filename)) return 'exam';
  if (/^epikriz_/i.test(filename)) return 'epicrisis';
  return 'plan';
}

const timeRu = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—';

const STATUS_TONE: Record<EpisodeStatus, string> = {
  draft: 'bg-gt-amber-soft text-gt-amber',
  awaiting_labs: 'bg-gt-chip text-gt-ink',
  plan_ready: 'bg-gt-brand-soft text-gt-brand',
  approved: 'bg-gt-brand text-gt-brand-ink',
};

function StatusChip({ status }: { status: EpisodeStatus }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export default function PatientCard({ hub }: { hub: TashxisHub }) {
  const [patient, setPatient] = useState<TashxisPatient | null>(null);
  const [episodes, setEpisodes] = useState<TashxisEpisode[]>([]);
  const [documents, setDocuments] = useState<TashxisDocument[]>([]);
  const [current, setCurrent] = useState<TashxisEpisode | null>(null);
  const [save, setSave] = useState<SaveState>('idle');
  const [saveMsg, setSaveMsg] = useState('');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [matches, setMatches] = useState<TashxisPatient[]>([]);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<TashxisPatient[] | null>(null);
  const [open, setOpen] = useState<OpenEpisodeRow[] | null>(null);
  const [openTotal, setOpenTotal] = useState(0);
  /** Экрандаги саҳифа ва ундаги қаторлар сони. */
  const [openView, setOpenView] = useState<{ page: number; size: number }>({ page: 1, size: OPEN_ROWS[0] });
  const [openState, setOpenState] = useState<'idle' | 'loading' | 'error'>('idle');
  /** Сўралган саҳифа; seq — эскирган жавоб янги саҳифани бузмаслиги учун. */
  const openPageRef = useRef<{ seq: number; page: number; size: number }>({ seq: 0, page: 1, size: OPEN_ROWS[0] });
  const [showOpen, setShowOpen] = useState(false);
  /** «Архив»: барча беморлар рўйхати (саҳифалаб). */
  const [showArchive, setShowArchive] = useState(false);
  const [archive, setArchive] = useState<{ patients: TashxisPatient[]; total: number } | null>(null);
  const [archiveOffset, setArchiveOffset] = useState(0);
  const loadArchive = useCallback(async (offset: number) => {
    setArchiveOffset(offset);
    try {
      setArchive(await cardApi.recent(offset));
    } catch (error) {
      setArchive({ patients: [], total: 0 });
      setSaveAlert({ kind: 'error', title: 'Архив юкланмади', text: error instanceof Error ? error.message : 'Сервер хатоси' });
    }
  }, []);
  /** «Тугалланмаган қабуллар» дан ўчириладиган қабул (тасдиқлаш ойнаси учун). */
  const [delTarget, setDelTarget] = useState<OpenEpisodeRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [editor, setEditor] = useState<{ approve: boolean } | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  /** Сақлаш натижаси (shadcn Alert): муваффақият, огоҳлантириш ёки хато. */
  const [saveAlert, setSaveAlert] = useState<{ kind: 'success' | 'warn' | 'error'; title: string; text?: string } | null>(null);
  const retryRef = useRef(0);
  /** «Тузатиш киритиш» босилганда ҳолат ёзуви янгиланиши учун. */
  const [corrTick, setCorrTick] = useState(0);
  /* «Қатъий назорат»: беморнинг фаол назорати, шифокорлар рўйхати ва ойналар */
  const [monitoring, setMonitoring] = useState<MonitoringItem | null>(null);
  const [monMeta, setMonMeta] = useState<{ doctors: DoctorOption[]; me: { id: string; name: string; branchId?: string } } | null>(null);
  const [monForm, setMonForm] = useState<{ defaults?: MonitoringFormDefaults; item?: MonitoringItem; diagnoses?: string[] } | null>(null);
  const [monReschedule, setMonReschedule] = useState(false);

  const patientRef = useRef<TashxisPatient | null>(null);
  const currentRef = useRef<TashxisEpisode | null>(null);
  const identityRef = useRef('');
  const forceNewRef = useRef(false);
  const savingRef = useRef<Promise<void> | null>(null);
  const againRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeRef = useRef<SaveState>('idle');
  /** «Тезкор», «Ташхис…» ёки Word босилган — бемор Ф.И.Ш. нинг ўзи билан ҳам сақланади. */
  const eagerRef = useRef(false);
  /** Охирги сақланган (ёки юкланган) ҳолат — ўзгариш бўлмаса базага қайта ёзилмайди. */
  const lastSnapRef = useRef('');

  useEffect(() => {
    patientRef.current = patient;
    hub.patient = patient ? { id: patient.id, name: patient.fullName } : null;
    hub.emit({ type: 'patient' });
  }, [patient, hub]);
  useEffect(() => {
    currentRef.current = current;
    hub.episodeId = current?.id ?? null;
  }, [current, hub]);
  const setMode = (m: SaveState) => { modeRef.current = m; setSave(m); };

  /** Кўрсатилган саҳифани юклаш; аргументсиз — ҳозирги саҳифани янгилаш. */
  const refreshOpen = useCallback(async (next: { page?: number; size?: number } = {}) => {
    const req = openPageRef.current;
    const seq = ++req.seq;
    Object.assign(req, next);
    const { size } = req;
    setOpenState('loading');
    try {
      let r = await cardApi.open(size, (req.page - 1) * size);
      const last = Math.max(1, Math.ceil(r.total / size));
      // Охирги саҳифадаги қабуллар тугаган бўлса — бор саҳифага қайтилади
      if (seq === req.seq && req.page > last) {
        req.page = last;
        r = await cardApi.open(size, (last - 1) * size);
      }
      if (seq !== req.seq) return;
      setOpen(r.open);
      setOpenTotal(r.total);
      setOpenView({ page: req.page, size });
      setOpenState('idle');
    } catch {
      if (seq === req.seq) setOpenState('error');
    }
  }, []);
  const openLast = Math.max(1, Math.ceil(openTotal / openView.size));

  const reloadCard = useCallback(async (patientId: string) => {
    const card = await cardApi.card(patientId);
    setPatient(card.patient);
    setEpisodes(card.episodes);
    setDocuments(card.documents);
    return card;
  }, []);

  /* ---------------------------- автоматик сақлаш ---------------------------- */
  const doSave = useCallback(async (): Promise<void> => {
    const b = hub.bridge;
    if (!b) return;
    const mode = modeRef.current;
    if (mode === 'view' || mode === 'match') return;
    if (mode === 'locked' && !canEditApproved(currentRef.current)) return;
    const snap = b.snapshot();
    const snapJson = JSON.stringify(snap);
    const at = new Date().toISOString();
    const ep = currentRef.current;
    const identity = identityOf(snap);

    if (!ep) {
      const enough = identity.fullName.length >= 3 && (eagerRef.current || identity.byear.length === 4 || digits(identity.phone).length >= 7 || identity.jshshir.length === 14);
      if (!enough) {
        setMode('need-identity');
        return;
      }
      setMode('saving');
      if (!forceNewRef.current) {
        const m = await cardApi.match(identity);
        if (m.patients.length) {
          setMatches(m.patients);
          setMode('match');
          return;
        }
      }
      const out = await cardApi.createPatient(identity, { snapshot: snap, savedAt: at });
      identityRef.current = JSON.stringify(identity);
      lastSnapRef.current = snapJson;
      setPatient(out.patient);
      patientRef.current = out.patient;
      let episode = out.episode;
      const st = autoStatus(snap);
      if (st !== episode.status) episode = (await cardApi.saveEpisode(episode.id, { status: st })).episode;
      setCurrent(episode);
      currentRef.current = episode;
      setEpisodes([episode]);
      setDocuments([]);
      setSavedAt(episode.updatedAt);
      setMode('saved');
      void refreshOpen();
      return;
    }

    if (snapJson === lastSnapRef.current) {
      setMode(ep.status === 'approved' ? 'locked' : 'saved');
      return;
    }
    setMode('saving');
    const p = patientRef.current;
    const idJson = JSON.stringify(identity);
    if (p && identity.fullName && idJson !== identityRef.current) {
      await cardApi.updatePatient(p.id, identity);
      identityRef.current = idJson;
      setPatient({ ...p, ...identity });
    }
    // Якунланган қабул (24 соат ичида): ҳолати ўзгармайди, тузатиш ва янгиланган режа сақланади
    const approved = ep.status === 'approved';
    const st: EpisodeStatus = approved ? 'approved' : autoStatus(snap);
    const payload: EpisodePayload = {
      ...ep.payload, snapshot: snap, savedAt: at, ...(approved && snap.R?.asosiy?.t ? { approvedPlan: snap.R } : {}),
    };
    const { episode } = await cardApi.saveEpisode(ep.id, { payload, status: approved || st !== ep.status ? st : undefined });
    lastSnapRef.current = snapJson;
    setCurrent(episode);
    currentRef.current = episode;
    setEpisodes((list) => list.map((x) => (x.id === episode.id ? episode : x)));
    setSavedAt(episode.updatedAt);
    setMode(approved ? 'locked' : 'saved');
  }, [hub, refreshOpen]);

  /* ---------------------------- шифокор қораламаси (серверда) ---------------------------- */
  /** Ҳозирги ҳолатни шифокорнинг серверлаги қораламасига ёзади (бемор карточкасига эмас). Ўзгариш бўлмаса — қораламани ўчиради. */
  const stashNow = useCallback((exit = false) => {
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    const b = hub.bridge;
    if (!b) return;
    const m = modeRef.current;
    const ep = currentRef.current;
    if (m === 'view' || (m === 'locked' && !canEditApproved(ep))) return;
    let snap: LegacySnapshot;
    try {
      snap = b.snapshot();
    } catch {
      return;
    }
    if (sameSnapshot(lastSnapRef.current, snap)) {
      clearDraft();
      if (m === 'draft') setMode(ep ? (ep.status === 'approved' ? 'locked' : 'saved') : 'idle');
      return;
    }
    const d: VisitDraft = { v: 1, at: new Date().toISOString(), patientId: patientRef.current?.id ?? null, episodeId: ep?.id ?? null, snapshot: snap };
    if (exit) flushDraftOnExit(d);
    else writeDraft(d);
    if (m === 'idle' || m === 'saved' || m === 'locked' || m === 'need-identity') setMode('draft');
  }, [hub]);
  const stashNowRef = useRef(stashNow);
  useEffect(() => { stashNowRef.current = stashNow; }, [stashNow]);

  const stash = useCallback((delay = 300) => {
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => stashNow(), delay);
  }, [stashNow]);

  const flush = useCallback(async (): Promise<void> => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (savingRef.current) {
      againRef.current = true;
      await savingRef.current;
      return;
    }
    const run = (async () => {
      do {
        againRef.current = false;
        try {
          await doSave();
          setSaveMsg('');
          if (retryRef.current > 0) {
            // аввалги хатодан кейин сақланди — хато ойнаси ёпилади
            retryRef.current = 0;
            setSaveAlert((a) => (a?.kind === 'error' ? null : a));
          }
          // Базага ёзилди — қоралама ўчирилади; ёзилмаган бўлса (Ф.И.Ш. етарли эмас ва ҳ.к.) қоралама сифатида қолади
          if (modeRef.current === 'saved' || modeRef.current === 'locked') {
            clearDraft();
            // базага ёзилди — масалан, УЗИ картаси олдинги кўриклар рўйхатини янгилайди
            if (modeRef.current === 'saved') hub.emit({ type: 'saved' });
          } else stashNow();
        } catch (error) {
          const msg = error instanceof CardApiError ? error.message : 'Сақланмади';
          setMode('error');
          setSaveMsg(msg);
          if (error instanceof CardApiError && (error.code === 'approved' || error.code === 'permission_denied')) {
            // қайта уриниш фойдасиз: қабул ёпиқ ёки бошқа шифокорники — кўриш режимига ўтилади
            correctionEpisodeId = null;
            setMode('locked');
            setSaveAlert({ kind: 'warn', title: 'Бу қабулга ўзгартириш сақланмайди', text: msg });
          } else {
            retryRef.current += 1;
            setSaveAlert({
              kind: 'error',
              title: 'Маълумот базага сақланмади',
              text: `${msg}. Киритилган маълумот йўқолмайди — қоралама сифатида турибди${retryRef.current <= 3 ? ', дастур ўзи қайта уринади' : ''}.`,
            });
          }
          stashNow();
          break;
        }
      } while (againRef.current);
    })();
    savingRef.current = run;
    try {
      await run;
    } finally {
      savingRef.current = null;
    }
  }, [doSave, stashNow]);

  /* ---------------------------- дастур воқеалари ---------------------------- */
  const uploadQueue = useRef<{ blob: Blob; fileName: string; kind: DocumentKind }[]>([]);
  const uploadDoc = useCallback(async (blob: Blob, fileName: string, kind: DocumentKind, episodeId?: string | null) => {
    await flush();
    const p = patientRef.current;
    if (!p) {
      uploadQueue.current.push({ blob, fileName, kind });
      setNotice('Ҳужжат карточкага бемор сақлангандан кейин қўшилади.');
      return;
    }
    try {
      const { document } = await cardApi.uploadDocument({
        patientId: p.id, episodeId: episodeId === undefined ? currentRef.current?.id ?? null : episodeId, kind, file: blob, fileName,
      });
      setDocuments((d) => [document, ...d]);
      setNotice((prev) => (prev.startsWith('Word бланка юклаб олинди') ? prev : `${DOC_LABEL[kind]} карточкага сақланди.`));
    } catch (error) {
      setNotice(`Ҳужжат сақланмади: ${error instanceof Error ? error.message : ''}`);
    }
  }, [flush]);

  useEffect(() => {
    if (save === 'saved' && patient && uploadQueue.current.length) {
      const q2 = uploadQueue.current.splice(0);
      q2.forEach((d) => void uploadDoc(d.blob, d.fileName, d.kind));
    }
  }, [save, patient, uploadDoc]);

  useEffect(() => hub.on((e) => {
    if (e.type === 'change') {
      const lockedNow = modeRef.current === 'locked' && !canEditApproved(currentRef.current);
      if (lockedNow || modeRef.current === 'view') {
        // тугма босилган, лекин маълумот ўзгармаган бўлса — огоҳлантириш шарт эмас
        if (JSON.stringify(hub.bridge?.snapshot() ?? null) === lastSnapRef.current) return;
        setNotice(lockedNow
          ? 'Бу қабул тасдиқланган — ўзгартириш сақланмайди. «Қабулни қайта очиш» ни босинг ёки «Қайта кўрик» бошланг.'
          : 'Карточка кўриш режимида — ўзгартиришни сақлаш учун «Қайта кўрик» ни бошланг.');
        return;
      }
      if (modeRef.current === 'match') return;
      if (e.why === 'word') {
        void finishOnWordRef.current();
        return;
      }
      if (e.why === 'tez' || e.why === 'go') {
        // «Тезкор» / «Ташхис…»: қораламадаги барча маълумот бемор карточкасига ёзилади, қоралама ўчирилади
        eagerRef.current = true;
        void flush();
        return;
      }
      if (e.why === 'save') {
        // «Сақлаш» тугмаси: формадаги барча маълумот (1–4-бўлимлар ва бошқалар) дарҳол базага ёзилади
        eagerRef.current = true;
        retryRef.current = 0;
        void flush().then(() => {
          const m = modeRef.current;
          const p = patientRef.current;
          if (m === 'saved' || (m === 'locked' && canEditApproved(currentRef.current))) {
            setSaveAlert({
              kind: 'success',
              title: 'Маълумотлар сақланди',
              text: `${p?.fullName ? `${p.fullName} — ` : ''}барча киритилган маълумотлар базага ёзилди (${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}).`,
            });
          } else if (m === 'need-identity') {
            setSaveAlert({ kind: 'warn', title: 'Сақланмади', text: 'Бемор Ф.И.Ш. ни киритинг (камида 3 ҳарф), кейин яна «Сақлаш» ни босинг.' });
            (document.querySelector('.gt-root input[name="name"]') as HTMLInputElement | null)?.focus();
          } else if (m === 'match') {
            setSaveAlert({ kind: 'warn', title: 'Мос бемор топилди', text: 'Юқоридаги рўйхатдан беморни танланг ёки «Бу бошқа бемор — янги карточка очиш» ни босинг, кейин яна «Сақлаш» ни босинг.' });
          }
        });
        return;
      }
      if (DB_WHYS.has(e.why)) {
        void flush();
        return;
      }
      // қолган ҳар қандай ўзгариш (ёзиш, танлов, тугма) — фақат шифокорнинг серверлаги қораламасига
      stash(e.why === 'form' ? 1500 : 300);
    } else if (e.type === 'approve') {
      if (hub.bridge?.getR()?.asosiy?.t) setEditor({ approve: true });
      else setNotice('Аввал «Ташхис ва даволаш режасини тузиш» ни босинг.');
    } else if (e.type === 'download') {
      void uploadDoc(e.blob, e.filename, docKindFor(e.filename));
    } else if (e.type === 'files') {
      e.files.filter((f) => !f.name.startsWith('laboratoriya-natijalari')).forEach((f) => void uploadDoc(f, f.name, 'lab_result'));
    }
  }), [hub, stash, flush, uploadDoc]);

  useEffect(() => {
    void refreshOpen();
    dropBrowserCopy();
    return () => {
      // саҳифадан чиқилганда кутиб турган ўзгариш йўқолмасин — дарҳол қораламага ёзилади
      stashNowRef.current(true);
    };
  }, [refreshOpen]);

  useEffect(() => {
    const onUnload = (ev: BeforeUnloadEvent) => {
      stashNowRef.current(true);
      if (savingRef.current) ev.preventDefault();
    };
    const onHide = () => stashNowRef.current(true);
    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);

  /* ---------------------------- қатъий назорат ---------------------------- */
  const loadMonitoring = useCallback(async (patientId: string | null) => {
    if (!patientId) {
      setMonitoring(null);
      return;
    }
    try {
      const r = await monitoringApi.forPatient(patientId);
      if (patientRef.current?.id !== patientId) return;
      setMonitoring(r.items[0] ?? null);
      setMonMeta({ doctors: r.doctors, me: { id: r.me.id, name: r.me.name, branchId: r.me.branchId } });
    } catch {
      setMonitoring(null);
    }
  }, []);

  useEffect(() => { void loadMonitoring(patient?.id ?? null); }, [patient?.id, loadMonitoring]);

  /** Назорат ойнаси учун беморнинг барча ташхислари (асосий — биринчи). */
  const monitoringPlan = useCallback(() => {
    const ep = currentRef.current ?? [...episodes].reverse().find((e) => e.status === 'approved') ?? episodes[episodes.length - 1] ?? null;
    const r = hub.bridge?.getR() ?? ep?.payload?.approvedPlan ?? ep?.payload?.snapshot?.R ?? null;
    const diagnoses = [r?.asosiy, ...(r?.asorat ?? []), ...(r?.yondosh ?? [])]
      .filter((d): d is NonNullable<typeof d> => !!d?.t)
      .map((d) => `${d.t}${d.icd ? ` (${d.icd})` : ''}`);
    return { ep, r, diagnoses };
  }, [episodes, hub]);

  /** Назоратга олиш ойнаси: ташхис, муддат ва филиал режадан олинади. */
  const monitoringDefaults = useCallback((extra?: { reason?: string; riskLevel?: RiskLevel }): MonitoringFormDefaults | null => {
    const p = patientRef.current;
    if (!p) return null;
    const { ep, r, diagnoses } = monitoringPlan();
    return {
      patientId: p.id,
      patientName: p.fullName,
      phone: p.phone,
      sourceVisitId: ep?.id ?? null,
      diagnosis: diagnoses[0] ?? '',
      diagnoses,
      reason: extra?.reason ?? '',
      riskLevel: extra?.riskLevel,
      preset: presetFromText(r?.korik),
      baseDate: ep?.approvedAt ? tashkentDate(ep.approvedAt) : null,
      branchId: hub.bridge?.snapshot().branch || ep?.payload?.snapshot?.branch || '',
    };
  }, [monitoringPlan, hub]);

  const openMonitoringForm = useCallback((extra?: { reason?: string; riskLevel?: RiskLevel }) => {
    const d = monitoringDefaults(extra);
    if (!d) {
      setNotice('Аввал бемор карточкасини очинг ёки сақланг (Ф.И.Ш. ва туғилган йил).');
      return;
    }
    if (!monMeta) {
      setNotice('«Қатъий назорат» хизматига уланиб бўлмади — саҳифани янгиланг.');
      void loadMonitoring(d.patientId);
      return;
    }
    setMonForm({ defaults: d });
  }, [monitoringDefaults, monMeta, loadMonitoring]);

  /* ---------------------------- амаллар ---------------------------- */
  const loadEpisodeIntoForm = useCallback((ep: TashxisEpisode, all: TashxisEpisode[]) => {
    const b = hub.bridge;
    if (!b) return;
    b.restore(ep.payload?.snapshot ?? null, ['doctor']);
    const prev = all.filter((x) => x.seq < ep.seq);
    const sex = fv(ep.payload?.snapshot, 'sex');
    b.setMode({ mode: ep.kind, history: ep.kind === 'revisit' ? buildHistoryText(prev, sex) : '', visits: buildVisits(prev), hist: buildHist(prev) });
    setCurrent(ep);
    currentRef.current = ep;
    identityRef.current = JSON.stringify(identityOf(b.snapshot()));
    lastSnapRef.current = JSON.stringify(b.snapshot());
    setSavedAt(ep.updatedAt);
    setMode(ep.status === 'approved' ? 'locked' : 'saved');
  }, [hub]);

  const openPatient = useCallback(async (patientId: string, episodeId?: string) => {
    await flush();
    clearDraft();
    correctionEpisodeId = null;
    setNotice('');
    setResults(null);
    setShowOpen(false);
    setMatches([]);
    forceNewRef.current = false;
    try {
      const card = await reloadCard(patientId);
      patientRef.current = card.patient;
      const target = card.episodes.find((e) => e.id === (episodeId ?? card.patient.openEpisodeId));
      if (target) {
        loadEpisodeIntoForm(target, card.episodes);
      } else if (card.episodes.length) {
        // Очиқ қабул йўқ — охирги (якунланган) қабул тўлиқ очилади: базадаги барча маълумот формада кўринади
        const last = card.episodes[card.episodes.length - 1];
        loadEpisodeIntoForm(last, card.episodes);
        setNotice(`${last.seq}-қабул (якунланган) кўриш учун очилди — ўзгартиришлар сақланмайди. Янги ташриф учун «Қайта кўрик» ни, шу қабулни тузатиш учун «Тузатиш киритиш» ни босинг.`);
      } else {
        const last = card.episodes[card.episodes.length - 1];
        const b = hub.bridge;
        if (b) {
          const form: Record<string, string | boolean> = {};
          for (const k of KEEP_ON_REVISIT) if (last?.payload?.snapshot?.form?.[k] !== undefined) form[k] = last.payload.snapshot.form[k];
          b.restore({ form }, ['doctor']);
          b.setMode({ mode: 'first', history: '' });
        }
        setCurrent(null);
        currentRef.current = null;
        identityRef.current = JSON.stringify({ fullName: card.patient.fullName, byear: card.patient.byear, sex: card.patient.sex, phone: card.patient.phone, jshshir: card.patient.jshshir, address: card.patient.address });
        lastSnapRef.current = JSON.stringify(hub.bridge?.snapshot() ?? null);
        setMode('view');
        setPanel('history');
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Карточка очилмади');
    }
  }, [flush, reloadCard, loadEpisodeIntoForm, hub]);

  const startRevisit = useCallback(async () => {
    const p = patientRef.current;
    const b = hub.bridge;
    if (!p || !b) return;
    await flush();
    const card = await reloadCard(p.id);
    const openEp = card.episodes.find((e) => e.status !== 'approved');
    if (openEp && !confirm(`${openEp.seq}-қабул ҳали тасдиқланмаган (${STATUS_LABEL[openEp.status]}). Барибир янги қайта кўрик очилсинми?`)) {
      loadEpisodeIntoForm(openEp, card.episodes);
      return;
    }
    const last = card.episodes[card.episodes.length - 1];
    const lastSnap = last?.payload?.snapshot ?? null;
    const form: Record<string, string | boolean> = {};
    for (const k of KEEP_ON_REVISIT) if (lastSnap?.form?.[k] !== undefined) form[k] = lastSnap.form[k];
    if (!form.name) form.name = p.fullName;
    if (!form.byear) form.byear = p.byear;
    // Аввалги тасдиқланган қабулнинг ташхис ва дорилари анамнезга ёзилади (шифокор таҳрирлай олади)
    const lastApproved = [...card.episodes].reverse().find((e) => e.status === 'approved' && e.payload?.snapshot?.R);
    const prevLine = prevPlanLine(lastApproved);
    if (prevLine) {
      // аввалги автоматик «[Аввалги қабулда …]» қатори янгиси билан алмаштирилади;
      // қаторлар сақланади — Tezkor «Тасдиқланган ташхис: …» ни алоҳида қатордан ўқийди
      const old = String(form.chronic || '')
        .replace(new RegExp(`\\[${PREV_MARK}[^\\]]*\\]`, 'g'), '')
        .split('\n')
        .map((l) => l.replace(/[ \t]+/g, ' ').trim())
        .filter(Boolean)
        .join('\n');
      form.chronic = old ? `${prevLine}\n${old}` : prevLine;
    }
    b.restore({ form, branch: lastSnap?.branch }, ['doctor']);
    const sex = String(form.sex || p.sex || '');
    b.setMode({ mode: 'revisit', history: buildHistoryText(card.episodes, sex), visits: buildVisits(card.episodes), hist: buildHist(card.episodes) });
    try {
      const { episode } = await cardApi.createEpisode(p.id, 'revisit', { snapshot: b.snapshot(), savedAt: new Date().toISOString() });
      const list = [...card.episodes, episode];
      setEpisodes(list);
      setCurrent(episode);
      currentRef.current = episode;
      identityRef.current = JSON.stringify(identityOf(b.snapshot()));
      lastSnapRef.current = JSON.stringify(b.snapshot());
      setSavedAt(episode.updatedAt);
      setMode('saved');
      setPanel(null);
      setNotice(`${episode.seq}-қабул (қайта кўрик) очилди. Аввалги маълумотлар «Қабуллар тарихи» да. Беморнинг аҳволидаги ўзгаришларни «Қайта кўрикдаги ўзгаришлар» га ёзинг.`);
      void refreshOpen();
      void loadMonitoring(p.id);
      document.getElementById('revisitBox')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Қайта кўрик очилмади');
    }
  }, [hub, flush, reloadCard, loadEpisodeIntoForm, refreshOpen, loadMonitoring]);

  const newPatient = useCallback(async (opts?: { skipFlush?: boolean }) => {
    if (opts?.skipFlush) {
      // ўчирилган қабул қайта сақланмаслиги учун кутиб турган сақлашлар бекор қилинади
      if (timerRef.current) clearTimeout(timerRef.current);
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
      timerRef.current = null;
      draftTimerRef.current = null;
    } else {
      await flush();
    }
    clearDraft();
    hub.bridge?.restore(null, ['doctor']);
    hub.bridge?.setMode({ mode: 'first', history: '' });
    setPatient(null);
    patientRef.current = null;
    setCurrent(null);
    currentRef.current = null;
    setEpisodes([]);
    setDocuments([]);
    setMatches([]);
    setPanel(null);
    setNotice('');
    setSavedAt(null);
    forceNewRef.current = false;
    eagerRef.current = false;
    identityRef.current = '';
    lastSnapRef.current = JSON.stringify(hub.bridge?.snapshot() ?? null);
    setMode('idle');
    void refreshOpen();
    (document.querySelector('.gt-root input[name="name"]') as HTMLInputElement | null)?.focus();
  }, [flush, hub, refreshOpen]);

  /** «Тугалланмаган қабуллар»: танланган қабулни базадан ўчириш (тасдиқлаш ойнасидан кейин). */
  const confirmDelete = useCallback(async () => {
    const t = delTarget;
    if (!t) return;
    setDeleting(true);
    try {
      const out = await cardApi.deleteEpisode(t.episodeId);
      const wasCurrent = currentRef.current?.id === t.episodeId;
      const samePatient = patientRef.current?.id === t.patientId;
      if (wasCurrent || (samePatient && out.patientDeleted)) {
        await newPatient({ skipFlush: true });
      } else if (samePatient) {
        await reloadCard(t.patientId).catch(() => null);
      }
      setOpen((list) => (list ?? []).filter((x) => x.episodeId !== t.episodeId));
      void refreshOpen();
      setSaveAlert({
        kind: 'success',
        title: 'Қабул ўчирилди',
        text: `${t.fullName} — ${t.seq}-қабул «Тугалланмаган қабуллар» дан ва базадан ўчирилди${out.patientDeleted ? ' (бўш карточка ҳам)' : ''}.`,
      });
      setDelTarget(null);
    } catch (error) {
      setSaveAlert({ kind: 'warn', title: 'Қабул ўчирилмади', text: error instanceof Error ? error.message : 'Сервер хатоси' });
      setDelTarget(null);
    } finally {
      setDeleting(false);
    }
  }, [delTarget, newPatient, reloadCard, refreshOpen]);

  const reopenApproved = useCallback(async () => {
    const ep = currentRef.current;
    if (!ep) return;
    try {
      const { episode } = await cardApi.saveEpisode(ep.id, { status: 'plan_ready' });
      setCurrent(episode);
      currentRef.current = episode;
      setEpisodes((l) => l.map((x) => (x.id === episode.id ? episode : x)));
      setMode('saved');
      setNotice('Қабул қайта очилди — ўзгартиришлардан кейин режани яна тасдиқланг.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Қайта очилмади');
    }
  }, []);

  const setPayment = useCallback(async (paid: boolean) => {
    const ep = currentRef.current;
    if (!ep) return;
    try {
      const { episode } = await cardApi.saveEpisode(ep.id, { paymentStatus: paid ? 'paid' : 'unpaid' });
      setCurrent(episode);
      currentRef.current = episode;
      setEpisodes((l) => l.map((x) => (x.id === episode.id ? episode : x)));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Тўлов ҳолати сақланмади');
    }
  }, []);

  /** Режа муҳарриридан: таҳрирлаш, тасдиқлаш, Word. */
  const onEditorSave = useCallback(async (r: PlanResult, opts: { approve: boolean; word: boolean }) => {
    const b = hub.bridge;
    if (!b) return;
    if (modeRef.current === 'locked' && currentRef.current) await reopenApproved();
    b.setR(r);
    await flush();
    const ep = currentRef.current;
    if (opts.approve) {
      if (!ep) {
        setNotice('Режа тасдиқланмади: аввал бемор Ф.И.Ш. ва туғилган йили (ёки телефон) ни киритинг.');
        return;
      }
      try {
        const { episode, monitoringCompleted } = await cardApi.saveEpisode(ep.id, {
          status: 'approved',
          payload: { ...ep.payload, snapshot: b.snapshot(), approvedPlan: r, savedAt: new Date().toISOString() },
        });
        setCurrent(episode);
        currentRef.current = episode;
        setEpisodes((l) => l.map((x) => (x.id === episode.id ? episode : x)));
        lastSnapRef.current = JSON.stringify(b.snapshot());
        clearDraft();
        correctionEpisodeId = episode.id;
        setMode('locked');
        setNotice(`Режа тасдиқланди (${timeRu(episode.approvedAt)}). ${opts.word ? 'Word бланка тайёрланмоқда ва карточкага сақланади.' : ''}${monitoringCompleted ? ' «Қатъий назорат» вазифаси якунланди — кейинги назорат муддатини белгиланг.' : ''}`);
        void refreshOpen();
        void loadMonitoring(episode.patientId);
        void refreshMonitoringNotifications();
        if (monitoringCompleted) {
          // кейинги назорат муддатини белгилаш таклиф қилинади (аввалги сабаб ва хавф билан)
          setTimeout(() => openMonitoringForm({ reason: monitoringCompleted.reason, riskLevel: monitoringCompleted.riskLevel }), 300);
        }
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'Тасдиқланмади');
        return;
      }
    }
    setEditor(null);
    if (opts.word) setTimeout(() => b.word(), 50);
  }, [hub, flush, reopenApproved, refreshOpen, loadMonitoring, openMonitoringForm]);

  /** Word бланка юклаб олинди → қабул якунланади (тасдиқланади) ва «Тугалланмаган қабуллар» дан чиқади. */
  const finishOnWord = useCallback(async () => {
    const b = hub.bridge;
    if (!b) return;
    eagerRef.current = true;
    await flush();
    const ep = currentRef.current;
    if (!ep || ep.status === 'approved' || modeRef.current === 'view') return;
    const r = b.getR();
    try {
      const { episode, monitoringCompleted } = await cardApi.saveEpisode(ep.id, {
        status: 'approved',
        payload: { ...ep.payload, snapshot: b.snapshot(), ...(r ? { approvedPlan: r } : {}), savedAt: new Date().toISOString() },
      });
      setCurrent(episode);
      currentRef.current = episode;
      setEpisodes((l) => l.map((x) => (x.id === episode.id ? episode : x)));
      setSavedAt(episode.updatedAt);
      lastSnapRef.current = JSON.stringify(b.snapshot());
      clearDraft();
      correctionEpisodeId = episode.id;
      setMode('locked');
      setNotice(`Word бланка юклаб олинди — ${episode.seq}-қабул якунланди ва базада сақланди.${monitoringCompleted ? ' «Қатъий назорат» вазифаси якунланди — кейинги назорат муддатини белгиланг.' : ''}`);
      void refreshOpen();
      void loadMonitoring(episode.patientId);
      void refreshMonitoringNotifications();
      if (monitoringCompleted) {
        setTimeout(() => openMonitoringForm({ reason: monitoringCompleted.reason, riskLevel: monitoringCompleted.riskLevel }), 300);
      }
    } catch (error) {
      setNotice(`Қабул якунланмади: ${error instanceof Error ? error.message : ''}`);
    }
  }, [hub, flush, refreshOpen, loadMonitoring, openMonitoringForm]);
  const finishOnWordRef = useRef(finishOnWord);
  useEffect(() => { finishOnWordRef.current = finishOnWord; }, [finishOnWord]);

  const runSearch = useCallback(async (text: string) => {
    if (text.trim().length < 2) {
      setResults(null);
      return;
    }
    try {
      setResults((await cardApi.search(text)).patients);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Қидириб бўлмади');
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void runSearch(q), 350);
    return () => clearTimeout(t);
  }, [q, runSearch]);

  const uploadEdited = useCallback(async (file: File) => {
    const target = currentRef.current ?? [...episodes].reverse().find((e) => e.status === 'approved') ?? null;
    await uploadDoc(file, file.name, 'plan_edited', target?.id ?? null);
  }, [episodes, uploadDoc]);

  /* «Қатъий назорат» бўлимидан «Бемор карточкасини очиш» / «Қайта кўрикни бошлаш» */
  const openReqRef = useRef<{ openPatient: typeof openPatient; startRevisit: typeof startRevisit }>({ openPatient, startRevisit });
  useEffect(() => { openReqRef.current = { openPatient, startRevisit }; }, [openPatient, startRevisit]);
  useEffect(() => {
    let alive = true;
    /** Саҳифа очилганда: базага ёзилмай қолган қоралама бўлса — формага қайтарилади. */
    const restoreDraft = async () => {
      for (let i = 0; i < 75 && alive && !hub.bridge; i++) await new Promise((r) => setTimeout(r, 200));
      const b = hub.bridge;
      if (!alive || !b) return;
      if (!lastSnapRef.current) lastSnapRef.current = JSON.stringify(b.snapshot());
      const d = await readDraft();
      if (!d || patientRef.current || currentRef.current) return;
      try {
        if (d.patientId) {
          await openReqRef.current.openPatient(d.patientId, d.episodeId ?? undefined);
          const ep = currentRef.current as TashxisEpisode | null;
          if (!alive || !ep || ep.id !== d.episodeId) return;
          if (ep.status === 'approved') {
            if (!withinCorrectionWindow(ep)) return;
            correctionEpisodeId = ep.id;
          }
        }
        b.restore(d.snapshot, ['doctor']);
        stashNowRef.current();
        setNotice('Карточкага ёзилмай қолган қоралама тикланди. Базага ёзиш учун «Тезкор» ёки «Ташхис ва даволаш режасини тузиш» ни босинг.');
      } catch {
        /* қоралама тикланмади — форма бўш қолади */
      }
    };
    const handle = async (first = false) => {
      const req = consumeOpenPatient();
      if (!req) {
        if (first) await restoreDraft();
        return;
      }
      for (let i = 0; i < 75 && alive && !hub.bridge; i++) await new Promise((r) => setTimeout(r, 200));
      if (!alive || !hub.bridge) return;
      await openReqRef.current.openPatient(req.patientId);
      if (req.revisit && alive) await openReqRef.current.startRevisit();
    };
    void handle(true);
    const onEvent = () => void handle();
    window.addEventListener(OPEN_PATIENT_EVENT, onEvent);
    return () => {
      alive = false;
      window.removeEventListener(OPEN_PATIENT_EVENT, onEvent);
    };
  }, [hub]);

  /* ---------------------------- кўриниш ---------------------------- */
  const saveText = useMemo(() => {
    switch (save) {
      case 'saving': return 'Базага ёзилмоқда…';
      case 'draft': return '✎ Қоралама сақланди — «Тезкор» ёки «Ташхис…» босилганда бемор карточкасига ёзилади';
      case 'saved': return `✓ Базага ёзилди ${savedAt ? new Date(savedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : ''}`;
      case 'need-identity': return 'Базага ёзиш учун бемор Ф.И.Ш. ни киритинг';
      case 'match': return 'Мос бемор топилди — танланг';
      case 'error': return 'Сақланмади — қоралама сифатида турибди';
      case 'locked': return canEditApproved(current)
        ? `✓ Якунланган қабул — тузатишлар сақланади${savedAt ? ` (${new Date(savedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })})` : ''}`
        : '🔒 Тасдиқланган қабул (ўзгартирилмайди)';
      case 'view': return 'Кўриш режими';
      default: return '';
    }
  }, [save, savedAt, saveMsg, current, corrTick]);

  // Хатодан кейин 3 марта ўзи қайта уринади (8, 20, 40 сония); кейин — «Қайта уриниш» тугмаси орқали.
  useEffect(() => {
    if (save !== 'error' || retryRef.current > 3) return;
    const t = setTimeout(() => void flush(), [8000, 20000, 40000][retryRef.current - 1] ?? 40000);
    return () => clearTimeout(t);
  }, [save, flush, saveMsg]);

  // Муваффақият хабари 5 сониядан кейин ўзи ёпилади.
  useEffect(() => {
    if (saveAlert?.kind !== 'success') return;
    const t = setTimeout(() => setSaveAlert(null), 5000);
    return () => clearTimeout(t);
  }, [saveAlert]);

  const history = [...episodes].sort((a, b) => b.seq - a.seq);
  const docsByEpisode = (id: string) => documents.filter((d) => d.episodeId === id);

  return (
    <div className="gt-card col-span-full" data-gt-card="">
      <div className="flex flex-wrap items-start gap-3">
        <div className="relative min-w-[260px] flex-[1_1_360px]">
          <label>
            Беморни топиш — Ф.И.Ш., телефон, ЖШШИР ёки карта рақами (ГП-…)
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="масалан: Каримов Алишер / 90 123 45 67 / ГП-000012"
              aria-label="Беморни топиш"
            />
          </label>
          {results && (
            <div className="gt-pop">
              {results.length === 0 ?
                <div className="hint p-3">Топилмади. Янги бемор бўлса — пастдаги «Бемор» қисмига маълумотини киритинг.</div>
              : results.map((p) => (
                  <button type="button" key={p.id} className="gt-pop-row" onClick={() => { setQ(''); void openPatient(p.id); }}>
                    <b>{p.fullName}</b>
                    <span className="hint">{p.cardNo} · {p.byear || '—'} · {p.episodeCount} та қабул{p.lastVisitAt ? ` · охирги: ${dateRu(p.lastVisitAt)}` : ''}</span>
                    {p.openEpisodeStatus && <StatusChip status={p.openEpisodeStatus} />}
                  </button>
                ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-2 self-end">
          <button type="button" className="gt-ico-btn gt-new-patient" onClick={() => void newPatient()}><UserRoundPlus aria-hidden />Янги бемор</button>
          <button type="button" className="gt-ico-btn" onClick={() => { setShowOpen((v) => !v); setShowArchive(false); void refreshOpen({ page: 1 }); }} aria-expanded={showOpen}>
            <FolderClock aria-hidden />
            Тугалланмаган қабуллар{openTotal ? ` (${openTotal})` : ''}
          </button>
          <button
            type="button"
            className="gt-ico-btn"
            onClick={() => { const v = !showArchive; setShowArchive(v); setShowOpen(false); if (v) void loadArchive(0); }}
            aria-expanded={showArchive}>
            <Archive aria-hidden />
            Архив{archive ? ` (${archive.total})` : ''}
          </button>
        </div>
      </div>

      {showArchive && (
        <div className="mt-3 tw">
          <table className="t">
            <thead><tr><th>Карта</th><th>Бемор</th><th>Туғилган йили</th><th>Қабуллар</th><th>Охирги ташриф</th><th>Ҳолати</th><th /></tr></thead>
            <tbody>
              {!archive ?
                <tr><td colSpan={7} className="hint">Юкланмоқда…</td></tr>
              : archive.patients.length === 0 ?
                <tr><td colSpan={7} className="hint">Ҳали бемор йўқ. Биринчи бемор «Сақлаш», «Тезкор» ёки «Ташхис…» босилганда архивга тушади.</td></tr>
              : archive.patients.map((p) => (
                  <tr key={p.id}>
                    <td className="g">{p.cardNo}</td>
                    <td>
                      <button
                        type="button"
                        className="cursor-pointer border-0 bg-transparent p-0 text-left text-inherit underline-offset-2 hover:underline"
                        style={{ font: 'inherit', fontWeight: 600 }}
                        onClick={() => { setShowArchive(false); void openPatient(p.id); }}>
                        {p.fullName}
                      </button>
                      {p.phone ? <span className="hint"> · {p.phone}</span> : null}
                    </td>
                    <td>{p.byear || '—'}</td>
                    <td>{p.episodeCount}</td>
                    <td className="g">{p.lastVisitAt ? dateRu(p.lastVisitAt) : '—'}</td>
                    <td>{p.openEpisodeStatus ? <StatusChip status={p.openEpisodeStatus} /> : <span className="hint">якунланган</span>}</td>
                    <td>
                      <button type="button" className="gt-ico-btn" onClick={() => { setShowArchive(false); void openPatient(p.id); }}>
                        <FolderOpen aria-hidden />Очиш
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {archive && archive.total > ARCHIVE_PAGE && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className="gt-ico-btn" disabled={archiveOffset === 0} onClick={() => void loadArchive(Math.max(0, archiveOffset - ARCHIVE_PAGE))}>
                ← Олдинги
              </button>
              <span className="hint">
                {archiveOffset + 1}–{Math.min(archiveOffset + ARCHIVE_PAGE, archive.total)} / {archive.total}
              </span>
              <button type="button" className="gt-ico-btn" disabled={archiveOffset + ARCHIVE_PAGE >= archive.total} onClick={() => void loadArchive(archiveOffset + ARCHIVE_PAGE)}>
                Кейинги →
              </button>
            </div>
          )}
        </div>
      )}

      {showOpen && (
        <div className="mt-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="hint">Саҳифада:</span>
            {OPEN_ROWS.map((n) => (
              <button key={n} type="button" className="gt-rows-btn" aria-pressed={openView.size === n} onClick={() => void refreshOpen({ page: 1, size: n })}>{n}</button>
            ))}
            <span className="hint" role="status">
              {openTotal > 0 && `${(openView.page - 1) * openView.size + 1}–${Math.min(openView.page * openView.size, openTotal)} / `}Жами: {openTotal} та
              {openState === 'loading' && ' · юкланмоқда…'}
            </span>
          </div>
          {openState === 'error' && (
            <div className="al amber mb-2" role="alert">
              Рўйхат юкланмади. <button type="button" onClick={() => void refreshOpen()}>Қайта уриниш</button>
            </div>
          )}
          <div key={`${openView.page}-${openView.size}`} className="tw gt-rows-scroll" role="region" aria-label="Тугалланмаган қабуллар рўйхати" tabIndex={0}>
          <table className="t">
            <thead><tr><th>Бемор</th><th>Қабул</th><th>Ҳолати</th><th>Тўлов</th><th>Шифокор</th><th>Охирги ўзгариш</th><th /></tr></thead>
            <tbody>
              {(open ?? []).length === 0 ?
                <tr><td colSpan={7} className="hint">{open ? 'Тугалланмаган қабул йўқ.' : openState === 'error' ? '—' : 'Юкланмоқда…'}</td></tr>
              : open!.map((o) => (
                  <tr key={o.episodeId}>
                    <td><b>{o.fullName}</b> <span className="hint">{o.cardNo}{o.byear ? ` · ${o.byear}` : ''}</span></td>
                    <td>{o.seq}-қабул · {KIND_LABEL[o.kind]}</td>
                    <td><StatusChip status={o.status} /></td>
                    <td>{o.paymentStatus === 'paid' ? 'тўланди' : 'тўланмаган'}</td>
                    <td className="g">{o.doctorName || '—'}</td>
                    <td className="g">{timeRu(o.updatedAt)}</td>
                    <td>
                      <div className="gt-open-actions">
                        <button type="button" className="gt-ico-btn gt-del-btn" onClick={() => setDelTarget(o)} aria-label={`${o.fullName} — ${o.seq}-қабулни ўчириш`}>
                          <Trash2 aria-hidden />Ўчириш
                        </button>
                        <button type="button" className="gt-ico-btn" onClick={() => void openPatient(o.patientId, o.episodeId)}>
                          <FolderOpen aria-hidden />Очиш
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          </div>
          {openLast > 1 && (
            <nav className="gt-pages" aria-label="Саҳифалар">
              <button type="button" className="gt-rows-btn" disabled={openView.page === 1} onClick={() => void refreshOpen({ page: openView.page - 1 })}>← Олдинги</button>
              {pageNumbers(openView.page, openLast).map((n, i) =>
                n === null ?
                  <span key={`gap-${i}`} className="hint" aria-hidden>…</span>
                : <button key={n} type="button" className="gt-rows-btn" aria-label={`${n}-саҳифа`} aria-current={n === openView.page ? 'page' : undefined} onClick={() => void refreshOpen({ page: n })}>{n}</button>)}
              <button type="button" className="gt-rows-btn" disabled={openView.page === openLast} onClick={() => void refreshOpen({ page: openView.page + 1 })}>Кейинги →</button>
            </nav>
          )}
        </div>
      )}

      {save === 'match' && matches.length > 0 && (
        <div className="al amber mt-3 flex-col items-start">
          <b>Бу маълумотларга мос бемор аввал рўйхатга олинган:</b>
          {matches.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center gap-2">
              <span>{m.fullName} · {m.cardNo} · {m.byear || '—'} · {m.episodeCount} та қабул</span>
              <button type="button" onClick={() => void openPatient(m.id)}>Карточкани очиш</button>
            </div>
          ))}
          <button type="button" onClick={() => { forceNewRef.current = true; setMatches([]); setMode('idle'); void flush(); }}>
            Бу бошқа бемор — янги карточка очиш
          </button>
        </div>
      )}

      {patient && (
        <div className="mt-3 rounded-xl border border-gt-line bg-gt-field p-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="min-w-[220px] flex-1">
              <div className="text-[17px] font-bold">{patient.fullName}</div>
              <div className="hint">
                {patient.cardNo} · туғилган йили {patient.byear || '—'}{patient.sex ? ` · ${patient.sex}` : ''}
                {patient.phone ? ` · ☎ ${patient.phone}` : ''}{patient.jshshir ? ` · ЖШШИР ${patient.jshshir}` : ''}
              </div>
            </div>
            {current && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{current.seq}-қабул · {KIND_LABEL[current.kind]}</span>
                <StatusChip status={current.status} />
                <label className="flex-row items-center gap-1.5 text-gt-ink">
                  <input type="checkbox" className="w-auto" checked={current.paymentStatus === 'paid'} onChange={(e) => void setPayment(e.target.checked)} />
                  Тўлов қилинди
                </label>
              </div>
            )}
          </div>
          <div className="actions mt-2.5">
            <button type="button" className="primary" onClick={() => void startRevisit()}>Қайта кўрик</button>
            {save === 'locked' && withinCorrectionWindow(current) && !canEditApproved(current) && (
              <button
                type="button"
                onClick={() => {
                  correctionEpisodeId = current!.id;
                  setCorrTick((t) => t + 1);
                  setMode('locked');
                  setNotice(`${current!.seq}-қабулга тузатиш киритиш мумкин (якунланганидан кейин 24 соат) — ўзгаришлар шу қабулга сақланади.`);
                }}>
                Тузатиш киритиш
              </button>
            )}
            {save === 'locked' && <button type="button" onClick={() => void reopenApproved()}>Қабулни қайта очиш</button>}
            <button type="button" aria-pressed={panel === 'history'} onClick={() => setPanel(panel === 'history' ? null : 'history')}>Қабуллар тарихи ({episodes.length})</button>
            <button type="button" aria-pressed={panel === 'dynamics'} onClick={() => setPanel(panel === 'dynamics' ? null : 'dynamics')}>Таҳлиллар динамикаси</button>
            <button type="button" aria-pressed={panel === 'docs'} onClick={() => setPanel(panel === 'docs' ? null : 'docs')}>Ҳужжатлар ({documents.length})</button>
            <button type="button" aria-pressed={panel === 'epicrisis'} onClick={() => setPanel(panel === 'epicrisis' ? null : 'epicrisis')}>Тўлиқ эпикриз тайёрлаш</button>
            {!monitoring && (
              <button type="button" className="gt-strict-btn gt-ico-btn" onClick={() => openMonitoringForm()}><ShieldPlus aria-hidden />Қатъий назоратга олиш</button>
            )}
          </div>
          {monitoring && (
            <div className={`mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 ${monitoring.status === 'overdue' || monitoring.riskLevel === 'high' ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50'}`}>
              <b className="text-[14px]">🛡 Қатъий назоратда</b>
              <RiskBadge risk={monitoring.riskLevel} />
              <StatusBadge status={monitoring.status} risk={monitoring.riskLevel} />
              <span className="text-[13.5px]">
                Қайта кўрик: <b>{dateUz(monitoring.followUpAt)}</b> ({daysLeftText(monitoring.followUpAt).text}) · {monitoring.responsibleDoctorName}
              </span>
              <span className="hint w-full">Сабаб: {monitoring.reason}{monitoring.startedVisitId ? ' · қайта кўрик қабули очилган — режа тасдиқланганда назорат ўзи якунланади' : ''}</span>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setMonForm({ item: monitoring, diagnoses: monitoringPlan().diagnoses })}>Назоратни ўзгартириш</button>
                <button type="button" onClick={() => setMonReschedule(true)}>Санани ўзгартириш</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-3">
        {saveText && <span className={`hint ${save === 'error' ? 'text-gt-warn' : ''}`} role="status">{saveText}</span>}
        {notice && <span className="hint text-gt-ink">{notice}</span>}
      </div>

      <AlertDialog open={!!delTarget} onOpenChange={(v) => { if (!v && !deleting) setDelTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Қабулни ўчирасизми?</AlertDialogTitle>
            <AlertDialogDescription>
              {delTarget && (
                <>
                  <b>{delTarget.fullName}</b> — {delTarget.seq}-қабул ({KIND_LABEL[delTarget.kind]}, {timeRu(delTarget.updatedAt)}) базадан бутунлай ўчирилади.
                  Қабулга юкланган ҳужжатлар бемор карточкасида қолади. Беморда бошқа қабул ва ҳужжат бўлмаса, бўш карточка ҳам ўчирилади.
                  Бу амални қайтариб бўлмайди.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Бекор қилиш</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(e) => { e.preventDefault(); void confirmDelete(); }}>
              {deleting ? 'Ўчирилмоқда…' : 'Ўчириш'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {saveAlert && (
        <div className="gt-save-alert" aria-live="polite">
          <Alert variant={saveAlert.kind === 'error' ? 'destructive' : 'default'} data-kind={saveAlert.kind} className="pr-9 shadow-lg">
            {saveAlert.kind === 'success' ? <CircleCheck /> : saveAlert.kind === 'warn' ? <TriangleAlert /> : <CircleAlert />}
            <AlertTitle>{saveAlert.title}</AlertTitle>
            {saveAlert.text && <AlertDescription>{saveAlert.text}</AlertDescription>}
            {saveAlert.kind === 'error' && (
              <div className="col-start-2 mt-2">
                <button
                  type="button"
                  className="gt-ico-btn"
                  onClick={() => { retryRef.current = 0; setSaveAlert(null); eagerRef.current = true; void flush(); }}>
                  <RotateCw aria-hidden />Қайта уриниш
                </button>
              </div>
            )}
            <button type="button" className="gt-save-alert-x" aria-label="Ёпиш" onClick={() => setSaveAlert(null)}>
              <X aria-hidden />
            </button>
          </Alert>
        </div>
      )}

      {patient && panel === 'history' && (
        <div className="mt-3 space-y-2">
          {history.length === 0 && <div className="hint">Ҳали қабул йўқ.</div>}
          {history.map((e) => {
            const s = summarizeEpisode(e);
            const t = treatmentDates(e);
            const isOpen = expanded === e.id;
            const docs = docsByEpisode(e.id);
            return (
              <div key={e.id} className={`rounded-xl border p-3 ${current?.id === e.id ? 'border-gt-brand' : 'border-gt-line'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <b>{e.seq}-қабул</b>
                  <span>{KIND_LABEL[e.kind]}</span>
                  <span className="hint">{timeRu(e.createdAt)} · {e.doctorName || '—'}</span>
                  <StatusChip status={e.status} />
                  {current?.id === e.id && <span className="hint">(ҳозир очиқ)</span>}
                  <span className="flex-1" />
                  <button type="button" onClick={() => setExpanded(isOpen ? null : e.id)}>{isOpen ? 'Йиғиш' : 'Батафсил'}</button>
                  {e.status !== 'approved' && current?.id !== e.id && (
                    <button type="button" onClick={() => void openPatient(e.patientId, e.id)}>Давом эттириш</button>
                  )}
                </div>
                {s.dx && <div className="mt-1"><b>Ташхис:</b> {s.dx}</div>}
                {isOpen && (
                  <div className="gt-ep-detail">
                    {s.complaints && <p><b>Шикоятлар:</b> {s.complaints}</p>}
                    {s.changes && <p><b>Қайта кўрикдаги ўзгаришлар:</b> {s.changes}</p>}
                    {s.objective && <p><b>Объектив кўрик:</b> {s.objective}</p>}
                    {s.labs && <p><b>Таҳлиллар:</b> {s.labs}</p>}
                    {s.drugs.length > 0 && <div><b>Тайинланган дорилар:</b><ul>{s.drugs.map((d, i) => <li key={i}>{d}</li>)}</ul></div>}
                    {s.diet && <p><b>Овқатланиш режаси:</b> {s.diet}</p>}
                    {s.activity && <p><b>Жисмоний фаоллик:</b> {s.activity}</p>}
                    {s.sleep && <p><b>Уйқу ва кун тартиби:</b> {s.sleep}</p>}
                    {s.control && <p><b>Назорат:</b> {s.control}</p>}
                    <p><b>Даволаш бошланган:</b> {t.start} · <b>режа тугаши:</b> {t.end}{s.revisit && <> · <b>Қайта кўрик:</b> {s.revisit}</>}</p>
                    {docs.length > 0 && (
                      <p><b>Ҳужжатлар:</b>{' '}{docs.map((d) => (
                        <a key={d.id} className="mr-3 underline" href={cardApi.documentUrl(d.id)}>{DOC_LABEL[d.kind]}</a>
                      ))}</p>
                    )}
                    {!episodePlan(e) && <p className="hint">Режа ҳали тузилмаган.</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {patient && panel === 'dynamics' && (
        <LabDynamics episodes={episodes} sex={patient.sex} />
      )}

      {patient && panel === 'docs' && (
        <div className="mt-3">
          <div className="actions mt-0">
            <label className="flex-row items-center gap-2 text-gt-ink">
              <span className="font-semibold">Таҳрирланган Word нусхасини юклаш:</span>
              <input type="file" accept=".docx,.doc,.pdf" className="w-auto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void uploadEdited(f); }} />
            </label>
            <span className="hint">Word да ўзгартириб чоп этилган охирги нусха ҳам карточкада сақланади.</span>
          </div>
          <div className="tw mt-2">
            <table className="t">
              <thead><tr><th>Сана</th><th>Ҳужжат</th><th>Қабул</th><th>Файл</th><th /></tr></thead>
              <tbody>
                {documents.length === 0 ?
                  <tr><td colSpan={5} className="hint">Ҳужжат йўқ. Word бланка, йўлланма ва эпикриз юклаб олинганда шу ерга ўзи сақланади.</td></tr>
                : documents.map((d) => {
                    const ep = episodes.find((x) => x.id === d.episodeId);
                    return (
                      <tr key={d.id}>
                        <td className="g">{timeRu(d.createdAt)}</td>
                        <td>{DOC_LABEL[d.kind]}</td>
                        <td>{ep ? `${ep.seq}-қабул` : '—'}</td>
                        <td className="g">{d.fileName} · {Math.max(1, Math.round(d.size / 1024))} КБ</td>
                        <td className="whitespace-nowrap">
                          <a className="underline" href={cardApi.documentUrl(d.id)}>Юклаб олиш</a>
                          {/pdf|image/.test(d.mime) && <> · <a className="underline" href={cardApi.documentUrl(d.id, true)} target="_blank" rel="noreferrer">Кўриш</a></>}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {patient && panel === 'epicrisis' && (
        <EpicrisisPanel
          hub={hub}
          patient={patient}
          episodes={episodes}
          onSaved={(blob, fileName) => void uploadDoc(blob, fileName, 'epicrisis', null)}
        />
      )}

      {editor && hub.bridge && (
        <PlanEditor
          initial={hub.bridge.getR() ?? {}}
          approveMode={editor.approve}
          onClose={() => setEditor(null)}
          onSave={(r, opts) => void onEditorSave(r, opts)}
        />
      )}
      <PlanEditorTrigger hub={hub} onOpen={() => setEditor({ approve: false })} />
      {monForm && monMeta && (
        <MonitoringFormDialog
          open
          onOpenChange={(v) => { if (!v) setMonForm(null); }}
          defaults={monForm.defaults ?? null}
          item={monForm.item ?? null}
          diagnoses={monForm.diagnoses}
          doctors={monMeta.doctors}
          me={monMeta.me}
          onSaved={(item) => {
            setMonitoring(item.status === 'completed' || item.status === 'cancelled' ? null : item);
            setNotice(monForm.item ? 'Назорат маълумотлари ўзгартирилди.' : `Бемор «Қатъий назорат» га олинди: қайта кўрик ${dateUz(item.followUpAt)}, эслатма ${dateUz(item.reminderAt)}.`);
            void refreshMonitoringNotifications();
          }}
        />
      )}
      <MonitoringActionDialog
        item={monReschedule ? monitoring : null}
        mode={monReschedule ? 'reschedule' : null}
        onClose={() => setMonReschedule(false)}
        onDone={(item) => { setMonitoring(item); void refreshMonitoringNotifications(); }}
      />
    </div>
  );
}

/** «Бланка кўриниши» тагидаги «Режани таҳрирлаш» тугмаси — PatientCard ичидан бошқарилади. */
function PlanEditorTrigger({ hub, onOpen }: { hub: TashxisHub; onOpen: () => void }) {
  useEffect(() => {
    const btn = document.getElementById('gtEditPlan') as HTMLButtonElement | null;
    if (!btn) return;
    const sync = () => { btn.disabled = !hub.bridge?.getR()?.asosiy?.t; };
    sync();
    btn.onclick = onOpen;
    const off = hub.on((e) => { if (e.type === 'change' || e.type === 'ready') sync(); });
    return () => { off(); btn.onclick = null; };
  }, [hub, onOpen]);
  return null;
}
