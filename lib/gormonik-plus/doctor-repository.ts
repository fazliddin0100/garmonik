import { query, queryOne } from '@/lib/db/query';

export type DoctorDrug = {
  id: string;
  clinic_id: string;
  inn: string;
  trade: string;
  dose: string;
  group_name: string;
  note: string;
  pharmacy: boolean;
  max_months: number | null;
  max_daily_dose: number | null;
  created_at: string;
  updated_at: string;
};

export type DoctorVisit = {
  id: string;
  clinic_id: string;
  doctor_user_id: string;
  doctor_name: string;
  patient_name: string;
  patient_key: string;
  patient_byear: string;
  category: string;
  pending: boolean;
  clinical_data: Record<string, unknown>;
  diagnosis_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type DoctorReview = {
  id: string;
  clinic_id: string;
  visit_id: string | null;
  doctor_user_id: string;
  doctor_name: string;
  patient_name: string;
  reviewed: boolean;
  note: string;
  created_at: string;
  updated_at: string;
};

export async function listDoctorDrugs(clinicId: string): Promise<DoctorDrug[]> {
  const result = await query<DoctorDrug>(
    `select id, clinic_id, inn, trade, dose, group_name, note, pharmacy,
            max_months::float as max_months,
            max_daily_dose::float as max_daily_dose, created_at, updated_at
     from public.doctor_gormonik_drugs
     where clinic_id = $1
     order by group_name, inn`,
    [clinicId],
  );
  return result.rows;
}

export async function upsertDoctorDrug(
  clinicId: string,
  item: Partial<DoctorDrug> & { inn: string },
): Promise<DoctorDrug> {
  const row = await queryOne<DoctorDrug>(
    `insert into public.doctor_gormonik_drugs
       (clinic_id, inn, trade, dose, group_name, note, pharmacy, max_months, max_daily_dose)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict (clinic_id, (lower(inn))) do update set
       trade = excluded.trade, dose = excluded.dose, group_name = excluded.group_name,
       note = excluded.note, pharmacy = excluded.pharmacy,
       max_months = excluded.max_months, max_daily_dose = excluded.max_daily_dose,
       updated_at = now()
     returning id, clinic_id, inn, trade, dose, group_name, note, pharmacy,
       max_months::float as max_months, max_daily_dose::float as max_daily_dose,
       created_at, updated_at`,
    [
      clinicId,
      item.inn.trim(),
      item.trade?.trim() ?? '',
      item.dose?.trim() ?? '',
      item.group_name?.trim() ?? '',
      item.note?.trim() ?? '',
      item.pharmacy === true,
      item.max_months ?? null,
      item.max_daily_dose ?? null,
    ],
  );
  if (!row) throw new Error('Dori saqlanmadi');
  return row;
}

export async function updateDoctorDrug(
  id: string,
  clinicId: string,
  patch: Partial<DoctorDrug>,
): Promise<DoctorDrug | null> {
  const allowed = [
    'inn', 'trade', 'dose', 'group_name', 'note', 'pharmacy', 'max_months', 'max_daily_dose',
  ] as const;
  const updates: string[] = [];
  const params: unknown[] = [];
  for (const key of allowed) {
    if (patch[key] === undefined) continue;
    params.push(patch[key]);
    updates.push(`${key} = $${params.length}`);
  }
  if (!updates.length) return null;
  updates.push('updated_at = now()');
  params.push(id, clinicId);
  return queryOne<DoctorDrug>(
    `update public.doctor_gormonik_drugs set ${updates.join(', ')}
     where id = $${params.length - 1} and clinic_id = $${params.length}
     returning id, clinic_id, inn, trade, dose, group_name, note, pharmacy,
       max_months::float as max_months, max_daily_dose::float as max_daily_dose,
       created_at, updated_at`,
    params,
  );
}

export async function deleteDoctorDrug(id: string, clinicId: string): Promise<boolean> {
  const result = await query(
    `delete from public.doctor_gormonik_drugs where id = $1 and clinic_id = $2`,
    [id, clinicId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function listDoctorVisits(clinicId: string, limit = 200): Promise<DoctorVisit[]> {
  const result = await query<DoctorVisit>(
    `select id, clinic_id, doctor_user_id, doctor_name, patient_name, patient_key,
            patient_byear, category, pending, clinical_data, diagnosis_data,
            created_at, updated_at
     from public.doctor_gormonik_visits
     where clinic_id = $1
     order by created_at desc limit $2`,
    [clinicId, Math.min(Math.max(limit, 1), 500)],
  );
  return result.rows;
}

export async function createDoctorVisit(input: {
  clinicId: string;
  doctorUserId: string;
  doctorName: string;
  patientName: string;
  patientKey: string;
  patientByear: string;
  category: string;
  pending: boolean;
  clinicalData: Record<string, unknown>;
  diagnosisData: Record<string, unknown>;
}): Promise<DoctorVisit> {
  const row = await queryOne<DoctorVisit>(
    `insert into public.doctor_gormonik_visits
       (clinic_id, doctor_user_id, doctor_name, patient_name, patient_key,
        patient_byear, category, pending, clinical_data, diagnosis_data)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb)
     returning id, clinic_id, doctor_user_id, doctor_name, patient_name, patient_key,
       patient_byear, category, pending, clinical_data, diagnosis_data, created_at, updated_at`,
    [
      input.clinicId, input.doctorUserId, input.doctorName, input.patientName.trim(),
      input.patientKey, input.patientByear.trim(), input.category.trim() || 'Ташриф',
      input.pending, JSON.stringify(input.clinicalData), JSON.stringify(input.diagnosisData),
    ],
  );
  if (!row) throw new Error('Ташриф сақланмади');
  return row;
}

export async function deleteDoctorVisit(
  id: string,
  clinicId: string,
  ownerUserId?: string,
): Promise<boolean> {
  const result = ownerUserId ?
      await query(
        `delete from public.doctor_gormonik_visits where id = $1 and clinic_id = $2 and doctor_user_id = $3`,
        [id, clinicId, ownerUserId],
      )
    : await query(`delete from public.doctor_gormonik_visits where id = $1 and clinic_id = $2`, [
        id,
        clinicId,
      ]);
  return (result.rowCount ?? 0) > 0;
}

export async function readDoctorSettings(clinicId: string): Promise<Record<string, unknown>> {
  const result = await query<{ setting_key: string; payload: Record<string, unknown> }>(
    `select setting_key, payload from public.doctor_gormonik_settings where clinic_id = $1`,
    [clinicId],
  );
  return Object.fromEntries(result.rows.map((row) => [row.setting_key, row.payload]));
}

export async function writeDoctorSetting(
  clinicId: string,
  userId: string,
  settingKey: string,
  payload: Record<string, unknown>,
): Promise<void> {
  await query(
    `insert into public.doctor_gormonik_settings (clinic_id, setting_key, payload, updated_by)
     values ($1, $2, $3::jsonb, $4)
     on conflict (clinic_id, setting_key) do update set
       payload = excluded.payload, updated_by = excluded.updated_by, updated_at = now()`,
    [clinicId, settingKey, JSON.stringify(payload), userId],
  );
}

export async function listDoctorReviews(clinicId: string): Promise<DoctorReview[]> {
  const result = await query<DoctorReview>(
    `select id, clinic_id, visit_id, doctor_user_id, doctor_name, patient_name,
            reviewed, note, created_at, updated_at
     from public.doctor_gormonik_blank_reviews
     where clinic_id = $1
     order by created_at desc limit 300`,
    [clinicId],
  );
  return result.rows;
}

export async function createDoctorReview(input: {
  clinicId: string; visitId: string | null; doctorUserId: string;
  doctorName: string; patientName: string;
}): Promise<DoctorReview> {
  const row = await queryOne<DoctorReview>(
    `insert into public.doctor_gormonik_blank_reviews
       (clinic_id, visit_id, doctor_user_id, doctor_name, patient_name)
     values ($1,$2,$3,$4,$5)
     returning id, clinic_id, visit_id, doctor_user_id, doctor_name,
       patient_name, reviewed, note, created_at, updated_at`,
    [input.clinicId, input.visitId, input.doctorUserId, input.doctorName, input.patientName],
  );
  if (!row) throw new Error('Бланка назоратга қўшилмади');
  return row;
}

export async function updateDoctorReview(
  id: string,
  clinicId: string,
  reviewed: boolean,
  note: string,
): Promise<DoctorReview | null> {
  return queryOne<DoctorReview>(
    `update public.doctor_gormonik_blank_reviews
     set reviewed = $1, note = $2, updated_at = now()
     where id = $3 and clinic_id = $4
     returning id, clinic_id, visit_id, doctor_user_id, doctor_name,
       patient_name, reviewed, note, created_at, updated_at`,
    [reviewed, note, id, clinicId],
  );
}
