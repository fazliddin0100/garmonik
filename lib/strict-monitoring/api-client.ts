import type {
  ContactResult, MonitoringCounts, MonitoringEvent, MonitoringItem, MonitoringNotification, MonitoringScope,
  RemindBeforeDays, RiskLevel,
} from './types';

const API = '/api/strict-monitoring';

export class MonitoringApiError extends Error {
  constructor(message: string, public status = 0) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, { credentials: 'include', cache: 'no-store', ...init });
  } catch {
    throw new MonitoringApiError('Серверга уланиб бўлмади — интернетни текширинг');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new MonitoringApiError(body.error || 'Сервер хатоси', res.status);
  return body as T;
}
const json = (method: string, data: unknown): RequestInit => ({
  method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
});

export type DoctorOption = { id: string; name: string; branchId?: string };
export type ListResponse = {
  items: MonitoringItem[];
  counts: MonitoringCounts;
  doctors: DoctorOption[];
  me: { id: string; name: string; scope: MonitoringScope; branchId: string };
};
export type CreateBody = {
  patientId: string; sourceVisitId?: string | null; reason: string; diagnosis: string; riskLevel: RiskLevel;
  responsibleDoctorId?: string; branchId: string; assistantTask?: string; callDate?: string | null; preset?: string; followUpDate: string; remindBeforeDays: RemindBeforeDays; note?: string;
};
export type ActionBody =
  | { action: 'contact'; result: ContactResult; note?: string }
  | { action: 'reschedule'; followUpDate: string; note: string; remindBeforeDays?: RemindBeforeDays }
  | { action: 'complete'; visitId?: string; result?: string }
  | { action: 'cancel'; note: string }
  | ({ action: 'update' } & Partial<Pick<CreateBody, 'reason' | 'diagnosis' | 'note' | 'riskLevel' | 'responsibleDoctorId' | 'branchId' | 'assistantTask' | 'callDate' | 'remindBeforeDays'>>);

export const monitoringApi = {
  list: (filter: Record<string, string | undefined> = {}) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(filter)) if (v) q.set(k, v);
    return call<ListResponse>(`?${q}`);
  },
  forPatient: (patientId: string) =>
    call<ListResponse>(`?status=active&doctors=1&patientId=${encodeURIComponent(patientId)}`),
  get: (id: string) => call<{ item: MonitoringItem; events: MonitoringEvent[] }>(`/${id}`),
  create: (body: CreateBody) => call<{ item: MonitoringItem }>('', json('POST', body)),
  act: (id: string, body: ActionBody) => call<{ item: MonitoringItem }>(`/${id}`, json('PATCH', body)),
  notifications: (all = false) => call<{ items: MonitoringNotification[]; unread: number }>(`/notifications${all ? '?all=1' : ''}`),
  markRead: (ids: string[] | 'all') => call<{ ok: true }>('/notifications', json('POST', ids === 'all' ? { all: true } : { ids })),
};

/** Бошқа бўлимдан «Бемор карточкасини очиш»: Ташхис ва даво саҳифаси шу калитни ўқийди. */
export const OPEN_PATIENT_KEY = 'gt-open-patient';
export const OPEN_PATIENT_EVENT = 'gt-open-patient';
export function requestOpenPatient(patientId: string, opts: { revisit?: boolean } = {}) {
  try {
    sessionStorage.setItem(OPEN_PATIENT_KEY, JSON.stringify({ patientId, revisit: !!opts.revisit }));
  } catch {
    /* */
  }
  window.dispatchEvent(new CustomEvent(OPEN_PATIENT_EVENT));
}
export function consumeOpenPatient(): { patientId: string; revisit: boolean } | null {
  try {
    const raw = sessionStorage.getItem(OPEN_PATIENT_KEY);
    sessionStorage.removeItem(OPEN_PATIENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
