/**
 * «Ташхис ва даво» dasturi (legacy-app.ts) bilan React qatlami (bemor kartasi, qabullar,
 * avtomatik saqlash, reja muharriri, эпикриз) o‘rtasidagi ko‘prik.
 */

export type PlanDx = { t: string; icd?: string };
export type PlanDrug = {
  tur?: string; inn: string; savdo?: string; doza?: string; qanday?: string; muddat?: string; nima?: string; bad?: boolean;
};
export type MemoWeek = { hafta?: string; reja?: string };
/** Eslatma elementini matnga aylantiradi (eski qatorlar va yangi obyektlar uchun). */
export const memoText = (x: unknown): string => {
  if (typeof x === 'string') return x;
  if (!x || typeof x !== 'object') return '';
  const o = x as Record<string, string | undefined>;
  if (o.oldin != null || o.orniga != null) return `${o.oldin ?? ''} → ${o.orniga ?? ''}`;
  return [o.hafta ? `${o.hafta}-ҳафта` : o.vaqt, o.reja ?? o.ish ?? o.dorilar].filter(Boolean).join(' — ');
};
export type PlanResult = {
  rejim?: string;
  asosiy?: PlanDx;
  asorat?: PlanDx[];
  yondosh?: PlanDx[];
  bosqich?: string;
  xavf_omil?: string[];
  maqsad?: { k: string; hozir?: string; target?: string; foyda?: string }[];
  dori?: PlanDrug[];
  ogoh?: string[];
  taklif?: string[];
  nazorat?: string;
  korik?: string;
  xavf?: string[];
  eslatma?: {
    qand?: string[]; mumkin_emas?: string; haftada?: string; harkun?: string; minmax?: string;
    /** Eski rejalarda — qatorlar, yangisida — haftalar bo‘yicha [{hafta, reja}]. */
    harakat?: (string | MemoWeek)[]; uyqu?: string[]; maxsus?: string[];
    motiv?: string;
    dori_jadval?: { vaqt?: string; dorilar?: string }[];
    odatlar?: (string | { vaqt?: string; ish?: string })[];
    almashtir?: { oldin?: string; orniga?: string }[];
    menyu?: { nonushta?: string; tushlik?: string; kechki?: string; oraliq?: string };
    kuzatuv?: string[];
  };
  dinamika?: { k: string; oldin?: string; hozir?: string; baho?: string }[];
  natija?: { holat?: string; izoh?: string; mutaxassis?: string };
  kerak?: string[];
  izoh?: string;
  [key: string]: unknown;
};
export type OrderItem = { id: string; name: string; price: number; prep?: string; why?: string; zarur?: boolean; on?: boolean };
export type LegacySnapshot = {
  form: Record<string, string | boolean>;
  R: PlanResult | null;
  ORDER: OrderItem[];
  LABSEL: { items: OrderItem[]; tayyorlov: string; yonalish: string };
  EXAMS: unknown[];
  branch: string;
  /** Forma maydonlaridan tashqaridagi holat: qalqonsimon bez UZI va «Тезкор» oynasidagi tanlovlar. */
  X?: { usi?: unknown; /** Siydik qatorlari (PDF/laboratoriya) va panelda qo‘lda kiritilganlari — qabul bilan bazada. */ siydik?: unknown; /** 5.14: TiroidUSI натижаси (хулоса, тавсия, ҳажм, TI-RADS) — tiroid-uzi жадвалига. */ usiR?: unknown; tz?: unknown; memoGuard?: { sec: string; t: string; s: string }[] | null; tasdiq?: string[] | null } | null;
};
/** lab_pdf.js / siydik.js qator shakli (window.SIYDIK_PDF.rows). */
export type UrineRow = { nm: string; raw: string; norm: string; unit: string; nech: boolean };

export type LegacyBridge = {
  snapshot(): LegacySnapshot;
  /** `keep` — formada qoldiriladigan maydonlar (masalan, shifokor F.I.Sh.). */
  restore(s: Partial<LegacySnapshot> | null, keep?: string[]): void;
  /** `visits` — oldingi qabullardagi dorilar (eskidan yangiga): dori kursi muddati nazorati uchun. */
  setMode(m: { mode: 'first' | 'revisit'; history: string; visits?: VisitDrugs[]; hist?: VisitSnapshot[] }): void;
  getR(): PlanResult | null;
  setR(r: PlanResult | null): void;
  processFiles(files: File[]): Promise<void>;
  /** Siydik tahlili qatorlari («-» va «manfiy» ham) — «Сийдик ва буйрак» moduliga to‘g‘ridan-to‘g‘ri. */
  setUrine(rows: UrineRow[]): void;
  collect(): string[];
  val(name: string): string;
  isBusy(): boolean;
  word(): void;
};

export type VisitDrugs = { at: string; dori: { inn: string }[] };
export type VisitSnapshot = { at: string; f: Record<string, string | boolean>; r: PlanResult | null };

export type HubEvent =
  | { type: 'ready' }
  | { type: 'change'; why: string }
  | { type: 'approve' }
  | { type: 'files'; files: File[] }
  /** Бемор картасидаги бемор ўзгарди (hub.patient) — масалан, ҳамшира анамнезини кўрсатиш учун. */
  | { type: 'patient' }
  /** Бемор картаси қабулни базага ёзди (автоматик ёки «Сақлаш»). */
  | { type: 'saved' }
  | { type: 'download'; filename: string; blob: Blob };

/** Statik (bir marta chiziladigan) dastur va React komponentlari o‘rtasida voqealar. */
export class TashxisHub {
  bridge: LegacyBridge | null = null;
  /** Bemor kartasida ochiq bemor — «Стационар» varaqalarini unga bog‘lash uchun. */
  patient: { id: string; name: string } | null = null;
  /** Бемор картасида очиқ қабул (масалан, УЗИ тарихида жорий қабулни «олдинги» деб кўрсатмаслик учун). */
  episodeId: string | null = null;
  /** Blanka shapkasi (data URL) — эпикриз Word uchun. */
  HDR = '';
  /** AI (server orqali) — эпикриз uchun; dastur yuklangach o‘rnatiladi. */
  sample: { json: (prompt: string, opts?: { modelTier?: 'complex' | 'default'; cache?: boolean }) => Promise<unknown> } | null = null;
  private listeners = new Set<(e: HubEvent) => void>();

  on(fn: (e: HubEvent) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  emit(e: HubEvent) {
    this.listeners.forEach((fn) => {
      try {
        fn(e);
      } catch (error) {
        console.error('tashxis hub:', error);
      }
    });
  }
}

export const fv = (s: LegacySnapshot | null | undefined, k: string): string => {
  const v = s?.form?.[k];
  return typeof v === 'string' ? v.trim() : '';
};
