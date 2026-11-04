/**
 * «Ташхис ва даво» dasturi (legacy-app.ts) bilan React qatlami (bemor kartasi, qabullar,
 * avtomatik saqlash, reja muharriri, эпикриз) o‘rtasidagi ko‘prik.
 */

export type PlanDx = { t: string; icd?: string };
export type PlanDrug = {
  tur?: string; inn: string; savdo?: string; doza?: string; qanday?: string; muddat?: string; nima?: string; bad?: boolean;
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
    harakat?: string[]; uyqu?: string[]; maxsus?: string[];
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
};
export type LegacyBridge = {
  snapshot(): LegacySnapshot;
  /** `keep` — formada qoldiriladigan maydonlar (masalan, shifokor F.I.Sh.). */
  restore(s: Partial<LegacySnapshot> | null, keep?: string[]): void;
  setMode(m: { mode: 'first' | 'revisit'; history: string }): void;
  getR(): PlanResult | null;
  setR(r: PlanResult | null): void;
  processFiles(files: File[]): Promise<void>;
  collect(): string[];
  val(name: string): string;
  isBusy(): boolean;
  word(): void;
};

export type HubEvent =
  | { type: 'ready' }
  | { type: 'change'; why: string }
  | { type: 'approve' }
  | { type: 'files'; files: File[] }
  | { type: 'download'; filename: string; blob: Blob };

/** Statik (bir marta chiziladigan) dastur va React komponentlari o‘rtasida voqealar. */
export class TashxisHub {
  bridge: LegacyBridge | null = null;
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
