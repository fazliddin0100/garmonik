import { query, queryOne } from '@/lib/db/query';
import gormonikLabPrices from '@/lib/laboratory/gormonik-lab-prices.json';

// в”Ђв”Ђв”Ђ Types в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

export type LabPriceItem = {
  id: string;
  clinic_id: string;
  name: string;
  price: number;
  group_name: string;
  prep: string;
  created_at: string;
  updated_at: string;
};

export type LabOrderItem = {
  item_id: string;
  name: string;
  price: number;
  why: string;
  zarur: boolean;
  prep: string;
};

export type LabOrder = {
  id: string;
  clinic_id: string;
  patient_id: string | null;
  doctor_user_id: string | null;
  patient_name: string;
  patient_byear: string;
  complaint: string;
  objective: string;
  items: LabOrderItem[];
  total_price: number;
  preparation: string;
  initial_thought: string;
  note: string;
  status: 'pending' | 'done' | 'cancelled';
  created_at: string;
  updated_at: string;
};

// в”Ђв”Ђв”Ђ Lab Price Items в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

export async function listLabPriceItems(clinicId: string): Promise<LabPriceItem[]> {
  const res = await query<LabPriceItem>(
    `select id, clinic_id, name, price::float as price, group_name, prep, created_at, updated_at
     from public.lab_price_items
     where clinic_id = $1
     order by group_name asc, name asc`,
    [clinicId],
  );
  return res.rows;
}

export async function insertLabPriceItem(
  clinicId: string,
  data: { name: string; price: number; group_name: string; prep: string },
): Promise<LabPriceItem> {
  const row = await queryOne<LabPriceItem>(
    `insert into public.lab_price_items (clinic_id, name, price, group_name, prep)
     values ($1, $2, $3, $4, $5)
     returning id, clinic_id, name, price::float as price, group_name, prep, created_at, updated_at`,
    [clinicId, data.name.trim(), data.price, data.group_name.trim() || 'Boshqa', data.prep.trim()],
  );
  if (!row) throw new Error("Qo'shilmadi");
  return row;
}

export async function updateLabPriceItem(
  id: string,
  clinicId: string,
  data: Partial<{ name: string; price: number; group_name: string; prep: string }>,
): Promise<LabPriceItem | null> {
  const setClauses: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (data.name !== undefined) { setClauses.push(`name = $${idx++}`); params.push(data.name.trim()); }
  if (data.price !== undefined) { setClauses.push(`price = $${idx++}`); params.push(data.price); }
  if (data.group_name !== undefined) { setClauses.push(`group_name = $${idx++}`); params.push(data.group_name.trim() || 'Boshqa'); }
  if (data.prep !== undefined) { setClauses.push(`prep = $${idx++}`); params.push(data.prep.trim()); }

  if (setClauses.length === 0) return null;
  setClauses.push(`updated_at = now()`);
  params.push(id, clinicId);

  return queryOne<LabPriceItem>(
    `update public.lab_price_items
     set ${setClauses.join(', ')}
     where id = $${idx} and clinic_id = $${idx + 1}
     returning id, clinic_id, name, price::float as price, group_name, prep, created_at, updated_at`,
    params,
  );
}

export async function deleteLabPriceItem(id: string, clinicId: string): Promise<boolean> {
  const res = await query(
    `delete from public.lab_price_items where id = $1 and clinic_id = $2`,
    [id, clinicId],
  );
  return (res.rowCount ?? 0) > 0;
}

type SeedPriceRow = { name: string; price: number; group_name: string; prep?: string };

/** Gormonik PDF narxnomasini klinikaga yuklaydi. */
export async function seedGormonikLabPrices(
  clinicId: string,
  opts?: { replace?: boolean },
): Promise<{ inserted: number; total: number }> {
  const catalog = (gormonikLabPrices as SeedPriceRow[]).filter(
    (row) => typeof row.name === 'string' && row.name.trim() && Number.isFinite(Number(row.price)),
  );
  if (opts?.replace) {
    await query(`delete from public.lab_price_items where clinic_id = $1`, [clinicId]);
  }
  let inserted = 0;
  for (const row of catalog) {
    if (!opts?.replace) {
      const existing = await queryOne<{ id: string }>(
        `select id from public.lab_price_items
         where clinic_id = $1 and lower(name) = lower($2)
         limit 1`,
        [clinicId, row.name.trim()],
      );
      if (existing) continue;
    }
    await insertLabPriceItem(clinicId, {
      name: row.name,
      price: Number(row.price) || 0,
      group_name: row.group_name || 'Boshqa',
      prep: row.prep || '',
    });
    inserted += 1;
  }
  return { inserted, total: catalog.length };
}

// в”Ђв”Ђв”Ђ Lab Orders в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ

type RawLabOrderRow = Omit<LabOrder, 'items' | 'total_price'> & {
  items: string | LabOrderItem[];
  total_price: string | number;
};

function parseLabOrder(row: RawLabOrderRow): LabOrder {
  return {
    ...row,
    total_price: typeof row.total_price === 'string' ? parseFloat(row.total_price) : row.total_price,
    items: typeof row.items === 'string' ? (JSON.parse(row.items) as LabOrderItem[]) : row.items,
  };
}

export async function listLabOrders(
  clinicId: string,
  opts?: { doctorUserId?: string; status?: string; limit?: number },
): Promise<LabOrder[]> {
  const conditions = ['clinic_id = $1'];
  const params: unknown[] = [clinicId];
  let i = 2;

  if (opts?.doctorUserId) {
    conditions.push(`doctor_user_id = $${i++}`);
    params.push(opts.doctorUserId);
  }
  if (opts?.status) {
    conditions.push(`status = $${i++}`);
    params.push(opts.status);
  }

  const limit = opts?.limit ?? 100;
  params.push(limit);

  const res = await query<RawLabOrderRow>(
    `select id, clinic_id, patient_id, doctor_user_id,
            patient_name, patient_byear, complaint, objective,
            items, total_price::float as total_price, preparation,
            initial_thought, note, status, created_at, updated_at
     from public.lab_orders
     where ${conditions.join(' and ')}
     order by created_at desc
     limit $${i}`,
    params,
  );
  return res.rows.map(parseLabOrder);
}

export async function insertLabOrder(
  clinicId: string,
  doctorUserId: string,
  data: {
    patient_id?: string | null;
    patient_name: string;
    patient_byear: string;
    complaint: string;
    objective: string;
    items: LabOrderItem[];
    total_price: number;
    preparation: string;
    initial_thought: string;
    note: string;
  },
): Promise<LabOrder> {
  const row = await queryOne<RawLabOrderRow>(
    `insert into public.lab_orders
       (clinic_id, doctor_user_id, patient_id,
        patient_name, patient_byear, complaint, objective,
        items, total_price, preparation, initial_thought, note)
     values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12)
     returning id, clinic_id, patient_id, doctor_user_id,
               patient_name, patient_byear, complaint, objective,
               items, total_price::float as total_price, preparation,
               initial_thought, note, status, created_at, updated_at`,
    [
      clinicId,
      doctorUserId,
      data.patient_id ?? null,
      data.patient_name.trim(),
      data.patient_byear.trim(),
      data.complaint.trim(),
      data.objective.trim(),
      JSON.stringify(data.items),
      data.total_price,
      data.preparation.trim(),
      data.initial_thought.trim(),
      data.note.trim(),
    ],
  );
  if (!row) throw new Error('Saqlanmadi');
  return parseLabOrder(row);
}

export async function updateLabOrderStatus(
  id: string,
  clinicId: string,
  status: 'pending' | 'done' | 'cancelled',
): Promise<LabOrder | null> {
  const row = await queryOne<RawLabOrderRow>(
    `update public.lab_orders
     set status = $1, updated_at = now()
     where id = $2 and clinic_id = $3
     returning id, clinic_id, patient_id, doctor_user_id,
               patient_name, patient_byear, complaint, objective,
               items, total_price::float as total_price, preparation,
               initial_thought, note, status, created_at, updated_at`,
    [status, id, clinicId],
  );
  return row ? parseLabOrder(row) : null;
}

export async function deleteLabOrder(
  id: string,
  clinicId: string,
  doctorUserId?: string,
): Promise<boolean> {
  const res = doctorUserId ?
      await query(
        `delete from public.lab_orders where id = $1 and clinic_id = $2 and doctor_user_id = $3`,
        [id, clinicId, doctorUserId],
      )
    : await query(`delete from public.lab_orders where id = $1 and clinic_id = $2`, [id, clinicId]);
  return (res.rowCount ?? 0) > 0;
}

