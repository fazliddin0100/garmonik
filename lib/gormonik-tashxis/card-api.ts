import type {
  EpisodeKind, EpisodePayload, EpisodeStatus, OpenEpisodeRow, PatientIdentity, PaymentStatus,
  DocumentKind, TashxisDocument, TashxisEpisode, TashxisPatient,
} from './episode-types';

const API = '/api/doctor/gormonik-tashxis';

export class CardApiError extends Error {
  constructor(message: string, public status = 0, public code = '') {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, { credentials: 'include', cache: 'no-store', ...init });
  } catch {
    throw new CardApiError('Серверга уланиб бўлмади — интернетни текширинг');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!res.ok) {
    const fallback =
      res.status === 401 || res.status === 403 ? 'Сессия тугаган ёки рухсат йўқ — саҳифани янгиланг ва қайта киринг'
      : res.status === 413 ? 'Маълумот ҳажми жуда катта'
      : res.status === 502 || res.status === 503 || res.status === 504 ? 'Сервер вақтинча жавоб бермаяпти'
      : 'Сервер хатоси';
    throw new CardApiError(body.error || `${fallback} (HTTP ${res.status})`, res.status, body.code || '');
  }
  return body as T;
}
const json = (method: string, data: unknown): RequestInit => ({
  method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
});

export const cardApi = {
  search: (q: string) => call<{ patients: TashxisPatient[] }>(`/patients?q=${encodeURIComponent(q)}`),
  recent: (offset = 0) => call<{ patients: TashxisPatient[]; total: number }>(`/patients?recent=1&offset=${offset}`),
  open: (limit: number, offset = 0) =>
    call<{ open: OpenEpisodeRow[]; total: number }>(`/patients?open=1&limit=${limit}&offset=${offset}`),
  match: (p: PatientIdentity) =>
    call<{ patients: TashxisPatient[] }>(`/patients?match=1&${new URLSearchParams(p as unknown as Record<string, string>)}`),
  card: (id: string) =>
    call<{ patient: TashxisPatient; episodes: TashxisEpisode[]; documents: TashxisDocument[] }>(`/patients/${id}`),
  createPatient: (identity: PatientIdentity, payload: EpisodePayload) =>
    call<{ patient: TashxisPatient; episode: TashxisEpisode }>('/patients', json('POST', { identity, payload })),
  updatePatient: (id: string, identity: PatientIdentity) => call<{ ok: true }>(`/patients/${id}`, json('PATCH', { identity })),
  createEpisode: (patientId: string, kind: EpisodeKind, payload: EpisodePayload) =>
    call<{ episode: TashxisEpisode }>('/episodes', json('POST', { patientId, kind, payload })),
  saveEpisode: (id: string, patch: { payload?: EpisodePayload; status?: EpisodeStatus; paymentStatus?: PaymentStatus }) =>
    call<{
      episode: TashxisEpisode;
      /** Қайта кўрик тасдиқланганда автоматик якунланган «Қатъий назорат» вазифаси. */
      monitoringCompleted?: { id: string; diagnosis: string; riskLevel: 'high' | 'medium' | 'planned'; reason: string; responsibleDoctorId: string } | null;
    }>(`/episodes/${id}`, json('PATCH', patch)),
  /** «Тугалланмаган қабуллар» дан кераксиз (тасдиқланмаган) қабулни ўчириш. */
  deleteEpisode: (id: string) => call<{ ok: true; patientDeleted: boolean }>(`/episodes/${id}`, { method: 'DELETE' }),
  uploadDocument: (input: { patientId: string; episodeId: string | null; kind: DocumentKind; file: Blob; fileName: string }) => {
    const form = new FormData();
    form.set('patientId', input.patientId);
    if (input.episodeId) form.set('episodeId', input.episodeId);
    form.set('kind', input.kind);
    form.set('fileName', input.fileName);
    form.set('file', input.file, input.fileName);
    return call<{ document: TashxisDocument }>('/documents', { method: 'POST', body: form });
  },
  documentUrl: (id: string, inline = false) => `${API}/documents/${id}${inline ? '?inline=1' : ''}`,
};
