

const API = '/api/doctor/gormonik-tashxis';

type Data = Record<string, unknown>;
type DocSnap = { id: string; exists: boolean; data: () => Data };
type QuerySnap = { docs: DocSnap[]; empty: boolean };
type SampleOpts = { images?: Blob[]; signal?: AbortSignal; modelTier?: 'complex' | 'default'; cache?: boolean };

export type TashxisMe = { id: string; name: string; canEdit: boolean; ai: boolean; branch?: 'tash' | 'bux' };

export type TashxisSample = ((prompt: string, opts?: SampleOpts) => Promise<{ text: string }>) & {
  json: (prompt: string, opts?: SampleOpts) => Promise<unknown>;
  limits: () => Promise<{ images: { maxCount: number } }>;
};

export type TashxisClaude = {
  use: (name: 'sample' | 'db' | 'downloads' | 'user') => Promise<unknown>;
  dispose: () => void;
};

class ApiError extends Error {
  constructor(public code: string, message: string, public status = 0) {
    super(message);
  }
}

const STATUS_CODE: Record<number, string> = {
  401: 'not_granted', 403: 'not_granted', 404: 'not_found', 409: 'conflict', 413: 'prompt_too_large', 429: 'rate_limited',
};

async function request<T>(path: string, init: RequestInit & { signal?: AbortSignal } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, { credentials: 'include', cache: 'no-store', ...init });
  } catch (error) {
    if (init.signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
      throw new ApiError('cancelled', 'Тўхтатилди');
    }
    throw new ApiError('network', 'Серверга уланиб бўлмади');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!res.ok) {
    const code = body.code || STATUS_CODE[res.status] || `http_${res.status}`;
    throw new ApiError(code, body.error || 'Сервер хатоси', res.status);
  }
  return body as T;
}

const jsonInit = (method: string, data: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(data),
});

const snapOf = (docs: (Data & { id: string })[]): QuerySnap => ({
  docs: docs.map(({ id, ...rest }) => ({ id, exists: true, data: () => ({ ...rest }) })),
  empty: docs.length === 0,
});

const COLLECTIONS = new Set(['drugs', 'labs', 'blanks']);

export type TashxisHooks = {
  /** Dastur yaratgan har bir fayl (Word бланка, йўлланма, …) — bemor kartasiga nusxa saqlash uchun. */
  onDownload?: (filename: string, blob: Blob) => void;
};

export function createTashxisClaude(me: TashxisMe | null, hooks: TashxisHooks = {}): TashxisClaude {
  const life = new AbortController();
  const listeners = new Map<string, Set<(s: QuerySnap) => void>>();
  const refreshTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const pollers: ReturnType<typeof setInterval>[] = [];
  const alive = () => !life.signal.aborted;

  async function list(collection: string): Promise<QuerySnap> {
    const r = await request<{ docs: (Data & { id: string })[] }>(`/${collection}`, { signal: life.signal });
    return snapOf(r.docs ?? []);
  }

  /** Yozuvdan keyin obunachilarni yangilaydi (ko‘p yozuvda bitta so‘rov). */
  function scheduleRefresh(collection: string) {
    if (!listeners.get(collection)?.size || !alive()) return;
    clearTimeout(refreshTimers.get(collection));
    refreshTimers.set(collection, setTimeout(async () => {
      try {
        const snap = await list(collection);
        if (alive()) listeners.get(collection)?.forEach((cb) => cb(snap));
      } catch {
        /* keyingi so‘rovda */
      }
    }, 350));
  }

  function docRef(collection: string, id: string) {
    const base = `/${collection}/${encodeURIComponent(id)}`;
    return {
      id,
      async get(): Promise<DocSnap> {
        const all = await list(collection);
        return all.docs.find((d) => d.id === id) ?? { id, exists: false, data: () => ({}) };
      },
      async set(data: Data) {
        await request(base, { ...jsonInit('PUT', data), signal: life.signal });
        scheduleRefresh(collection);
      },
      async update(data: Data) {
        await request(base, { ...jsonInit('PATCH', data), signal: life.signal });
        scheduleRefresh(collection);
      },
      async delete() {
        await request(base, { method: 'DELETE', signal: life.signal });
        scheduleRefresh(collection);
      },
    };
  }

  /** settings/<kalit>, blanks/<foydalanuvchi> va tpl/me (matn shablonlari) hujjatlari. */
  function singleDoc(path: string) {
    const [collection, id] = path.split('/');
    const url = collection === 'blanks' ? '/blanks/me' : collection === 'tpl' ? '/text-templates' : collection === 'settings' ? `/settings/${encodeURIComponent(id)}` : null;
    if (!url) throw new ApiError('bad_path', `Номаълум ҳужжат: ${path}`);
    return {
      id,
      async get(): Promise<DocSnap> {
        const r = await request<{ exists: boolean; data: Data | null }>(url, { signal: life.signal });
        const data = r.data ?? {};
        return { id, exists: Boolean(r.exists && r.data), data: () => data };
      },
      async set(data: Data) {
        await request(url, { ...jsonInit('PUT', data), signal: life.signal });
      },
    };
  }

  const db = {
    collection(name: string) {
      if (!COLLECTIONS.has(name)) throw new ApiError('bad_path', `Номаълум тўплам: ${name}`);
      return {
        get: () => list(name),
        async add(data: Data) {
          const r = await request<{ doc: { id: string } }>(`/${name}`, { ...jsonInit('POST', data), signal: life.signal });
          scheduleRefresh(name);
          return { id: r.doc.id };
        },
        doc: (id: string) => docRef(name, id),
        onSnapshot(cb: (s: QuerySnap) => void, onError?: (e: unknown) => void) {
          let set = listeners.get(name);
          if (!set) listeners.set(name, (set = new Set()));
          set.add(cb);
          list(name).then((s) => alive() && cb(s), (e) => alive() && onError?.(e));
          // boshqa shifokorlar o‘zgarishlarini ko‘rish uchun (asl db jonli edi)
          const t = setInterval(() => scheduleRefresh(name), 30_000);
          pollers.push(t);
          return () => {
            set!.delete(cb);
            clearInterval(t);
          };
        },
      };
    },
    doc: (path: string) => singleDoc(path),
    /** Ўзгаришлар журнали: /api/doctor/gormonik-tashxis/changelog */
    changelog: {
      async list() {
        const r = await request<{ docs: Data[]; checks: Record<string, string>; canWrite?: boolean }>('/changelog', { signal: life.signal });
        return { docs: r.docs ?? [], checks: r.checks ?? {}, canWrite: Boolean(r.canWrite) };
      },
      async add(data: Data) {
        return (await request<{ doc: Data }>('/changelog', { ...jsonInit('POST', data), signal: life.signal })).doc;
      },
      async remove(id: string) {
        await request(`/changelog/${encodeURIComponent(id)}`, { method: 'DELETE', signal: life.signal });
      },
    },
    /** «Стационар дорилари» базаси (ТЗ 2А): /api/doctor/gormonik-tashxis/stationary-drugs */
    stDrugs: {
      async list() {
        const r = await request<{ docs: Data[]; canWrite?: boolean }>('/stationary-drugs', { signal: life.signal });
        return { docs: r.docs ?? [], canWrite: Boolean(r.canWrite) };
      },
      async add(data: Data) {
        return (await request<{ doc: Data }>('/stationary-drugs', { ...jsonInit('POST', data), signal: life.signal })).doc;
      },
      async update(id: string, data: Data) {
        return (await request<{ doc: Data }>(`/stationary-drugs/${encodeURIComponent(id)}`, { ...jsonInit('PATCH', data), signal: life.signal })).doc;
      },
      async remove(id: string) {
        await request(`/stationary-drugs/${encodeURIComponent(id)}`, { method: 'DELETE', signal: life.signal });
      },
      async importMany(items: Data[], replace: boolean) {
        return await request<{ added: number; updated: number; docs: Data[] }>('/stationary-drugs/import', { ...jsonInit('POST', { items, replace }), signal: life.signal });
      },
    },
    /** «Стационар» варақалари: /api/doctor/gormonik-tashxis/stationary */
    stationary: {
      async list(q: { patientId?: string | null; kind?: string; limit?: number } = {}) {
        const sp = new URLSearchParams();
        if (q.patientId) sp.set('patientId', q.patientId);
        if (q.kind) sp.set('kind', q.kind);
        if (q.limit) sp.set('limit', String(q.limit));
        const r = await request<{ docs: Data[] }>(`/stationary${sp.size ? `?${sp}` : ''}`, { signal: life.signal });
        return r.docs ?? [];
      },
      /** Стационарга ётқизишни кутаётган беморлар («Қабул листи» шулардан бошланади) */
      async navbat() {
        return (await request<{ docs: Data[] }>('/stationary/navbat', { signal: life.signal })).docs ?? [];
      },
      async get(id: string) {
        return (await request<{ doc: Data }>(`/stationary/${encodeURIComponent(id)}`, { signal: life.signal })).doc;
      },
      async create(data: Data) {
        return (await request<{ doc: Data }>('/stationary', { ...jsonInit('POST', data), signal: life.signal })).doc;
      },
      async update(id: string, data: Data) {
        return (await request<{ doc: Data }>(`/stationary/${encodeURIComponent(id)}`, { ...jsonInit('PUT', data), signal: life.signal })).doc;
      },
      async remove(id: string) {
        await request(`/stationary/${encodeURIComponent(id)}`, { method: 'DELETE', signal: life.signal });
      },
    },
  };

  async function callAi(prompt: string, opts: SampleOpts = {}, mode: 'json' | 'text') {
    const form = new FormData();
    form.set('prompt', prompt);
    form.set('mode', mode);
    form.set('tier', opts.modelTier === 'default' ? 'default' : 'complex');
    (opts.images ?? []).forEach((img, i) => form.append('images', img, `image-${i + 1}.${img.type === 'image/png' ? 'png' : 'jpg'}`));
    const signal = opts.signal ? AbortSignal.any([opts.signal, life.signal]) : life.signal;
    return request<{ text: string; json?: unknown }>('/ai', { method: 'POST', body: form, signal });
  }

  const sample = Object.assign(
    async (prompt: string, opts?: SampleOpts) => ({ text: (await callAi(prompt, opts, 'text')).text }),
    {
      json: async (prompt: string, opts?: SampleOpts) => (await callAi(prompt, opts, 'json')).json ?? null,
      limits: async () => ({ images: { maxCount: 5 } }),
    },
  ) as TashxisSample;

  const downloads = {
    async save({ filename, data }: { filename: string; data: Blob | string }) {
      const blob = typeof data === 'string' ? new Blob([data], { type: 'application/json;charset=utf-8' }) : data;
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = filename;
      window.document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      try {
        hooks.onDownload?.(filename, blob);
      } catch {
        /* karta nusxasi — asosiy yuklab olishga ta’sir qilmaydi */
      }
    },
  };

  const user = me && {
    id: async () => me.id,
    canEdit: () => me.canEdit,
    name: () => me.name,
  };

  return {
    async use(name) {
      if (!alive()) return null;
      if (name === 'sample') return me?.ai ? sample : null;
      if (name === 'db') return me ? db : null;
      if (name === 'downloads') return downloads;
      if (name === 'user') return user;
      return null;
    },
    dispose() {
      life.abort();
      pollers.forEach(clearInterval);
      refreshTimers.forEach(clearTimeout);
      listeners.clear();
    },
  };
}

export async function fetchTashxisMe(): Promise<TashxisMe | null> {
  try {
    return await request<TashxisMe>('/me');
  } catch {
    return null;
  }
}
