import { defaultPayloadForKey } from '@/lib/clinic-data/defaults-registry';
import type { ClinicResourceKey } from '@/lib/clinic-data/keys';
import { validateClinicResourcePayload } from '@/lib/clinic-data/validate-payload';
import {
  readClinicResourcePayload,
  upsertClinicResourcePayload,
} from '@/lib/db/clinic-json-resources';
import { ensureImportedPharmacyCatalog } from '@/lib/pharmacy/ensure-imported-catalog';
import {
  readClinicQueueRows,
  syncQueueAfterInpatientAdmissionsWrite,
  writeClinicQueueRows,
} from '@/lib/queue/clinic-queue-store';
import { normalizeQueueRow, type QueueRow } from '@/lib/queue/types';
import { getDefaultClinicId } from './default-clinic';


/**
 * Xodim/administrator ro'yxatlarida ochiq parol saqlanmasin: parollar faqat `app_users`
 * jadvalida bcrypt xesh ko'rinishida turadi. Eski yozuvlardagi parollar o'qishda ham yashiriladi.
 */
const PASSWORD_FIELDS = ['password', 'plainPassword', 'parol'] as const;

function stripPasswords(key: ClinicResourceKey, payload: unknown): unknown {
  if (key !== 'admins' || !Array.isArray(payload)) return payload;
  return payload.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
    const out = { ...(row as Record<string, unknown>) };
    for (const f of PASSWORD_FIELDS) if (f in out) out[f] = '';
    return out;
  });
}

function hasPasswords(payload: unknown): boolean {
  return (
    Array.isArray(payload) &&
    payload.some(
      (row) =>
        row &&
        typeof row === 'object' &&
        PASSWORD_FIELDS.some((f) => typeof (row as Record<string, unknown>)[f] === 'string' && (row as Record<string, string>)[f] !== ''),
    )
  );
}

export async function readClinicResource(key: ClinicResourceKey): Promise<unknown> {
  const clinicId = await getDefaultClinicId();

  if (key === 'queue') {
    return readClinicQueueRows(clinicId);
  }

  if (key === 'pharmacy-products') {
    await ensureImportedPharmacyCatalog(clinicId);
  }

  const payload = await readClinicResourcePayload(clinicId, key);

  if (payload !== undefined && payload !== null) {
    if (key === 'admins' && hasPasswords(payload)) {
      const clean = stripPasswords(key, payload);
      // Bazadagi eski ochiq parollarni bir marta tozalab qo'yamiz.
      await upsertClinicResourcePayload(clinicId, key, clean).catch(() => undefined);
      return clean;
    }
    return payload;
  }
  return defaultPayloadForKey(key);
}

export async function writeClinicResource(
  key: ClinicResourceKey,
  payload: unknown,
): Promise<void> {
  validateClinicResourcePayload(key, payload);
  payload = stripPasswords(key, payload);
  const clinicId = await getDefaultClinicId();

  if (key === 'queue') {
    const rows = Array.isArray(payload) ?
      (payload as QueueRow[]).map((row) => normalizeQueueRow(row))
    : [];
    await writeClinicQueueRows(clinicId, rows);
    return;
  }

  await upsertClinicResourcePayload(clinicId, key, payload);

  if (key === 'inpatient-admissions') {
    await syncQueueAfterInpatientAdmissionsWrite(clinicId, payload);
  }
}
