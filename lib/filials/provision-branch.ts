import { adminRoleLabelToJwtRouteGroup } from '@/lib/admins/portal-routes';
import { createPortalAuthUser, deletePortalAuthUser } from '@/lib/auth/portal-session';
import { configuredSuperAdminLogins } from '@/lib/auth/superadmin';
import { defaultPayloadForKey } from '@/lib/clinic-data/defaults-registry';
import { CLINIC_RESOURCE_KEYS } from '@/lib/clinic-data/keys';
import { validateClinicResourcePayload } from '@/lib/clinic-data/validate-payload';
import { applyMigrations } from '@/lib/db/apply-migrations';
import { getSslConfigForDatabaseUrl } from '@/lib/db/connection';
import { assertDatabaseName, databaseUrlWithName } from '@/lib/db/database-url';
import { insertPortalProfile } from '@/lib/db/portal-profiles';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { query, queryOne } from '@/lib/db/query';
import { runWithDatabase } from '@/lib/db/request-context';
import { ensureKassaPaymentTypesAvailable } from '@/lib/kassa/ensure-payment-types';
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import { randomBytes } from 'crypto';
import {
  insertClinicBranch,
  loginTakenInAnyDatabase,
  type ClinicBranchRow,
} from './branches';

const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{1,39}$/;

function quoteIdent(name: string): string {
  const safe = assertDatabaseName(name);
  return `"${safe}"`;
}

function branchDatabaseName(filialName: string): string {
  const slug = filialName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
  const rand = randomBytes(4).toString('hex');
  return assertDatabaseName(`garmonik_f_${slug || 'filial'}_${rand}`.slice(0, 63));
}

async function connectMaintenance(): Promise<pg.Client> {
  const mainUrl = getMainDatabaseUrl();
  const candidates = ['postgres', 'template1'].map((name) =>
    databaseUrlWithName(mainUrl, name),
  );
  let lastError: unknown;
  for (const url of candidates) {
    const client = new pg.Client({
      connectionString: url,
      ssl: getSslConfigForDatabaseUrl(url),
    });
    try {
      await client.connect();
      return client;
    } catch (error) {
      lastError = error;
      try {
        await client.end();
      } catch {
        /* ignore */
      }
    }
  }
  const message = lastError instanceof Error ? lastError.message : 'ulanish xatosi';
  throw new Error(`Postgres xizmat bazasiga ulanib bo‘lmadi: ${message}`);
}

function createdbDeniedMessage(): string {
  let role = 'garmonik';
  try {
    const raw = getMainDatabaseUrl().replace(/^postgres(ql)?:/, 'http:');
    const user = decodeURIComponent(new URL(raw).username);
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(user)) role = user;
  } catch {
    /* standart rol nomi */
  }
  return `PostgreSQL foydalanuvchisi yangi baza yarata olmaydi. Serverda bajaring: sudo -u postgres psql -c "ALTER ROLE ${role} CREATEDB;"`;
}

async function createPhysicalDatabase(databaseName: string): Promise<void> {
  const client = await connectMaintenance();
  try {
    await client.query(`create database ${quoteIdent(databaseName)}`);
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    const message = error instanceof Error ? error.message : '';
    if (code === '42501' || /permission denied to create database/i.test(message)) {
      throw new Error(createdbDeniedMessage());
    }
    throw error;
  } finally {
    await client.end();
  }
}

async function dropPhysicalDatabase(databaseName: string): Promise<void> {
  const client = await connectMaintenance();
  try {
    await client.query(
      `select pg_terminate_backend(pid)
       from pg_stat_activity
       where datname = $1 and pid <> pg_backend_pid()`,
      [databaseName],
    );
    await client.query(`drop database if exists ${quoteIdent(databaseName)}`);
  } finally {
    await client.end();
  }
}

export function pushKassaSchema(url: string): void {
  const possibleRoots = [
    process.cwd(),
    path.resolve(process.cwd(), '../..'),
    path.resolve(process.cwd(), '..'),
  ];

  let cli = path.join(process.cwd(), 'node_modules/prisma/build/index.js');
  let schema = path.join(process.cwd(), 'prisma/kassa/schema.prisma');

  for (const root of possibleRoots) {
    const candidateCli = path.join(root, 'node_modules/prisma/build/index.js');
    const candidateWasm = path.join(root, 'node_modules/prisma/build/prisma_schema_build_bg.wasm');
    const candidateSchema = path.join(root, 'prisma/kassa/schema.prisma');
    if (fs.existsSync(candidateCli) && fs.existsSync(candidateWasm) && fs.existsSync(candidateSchema)) {
      cli = candidateCli;
      schema = candidateSchema;
      break;
    }
  }

  const result = spawnSync(
    process.execPath,
    [cli, 'db', 'push', '--schema', schema, '--skip-generate', '--accept-data-loss'],
    {
      cwd: path.dirname(path.dirname(schema)),
      env: { ...process.env, DATABASE_URL: url },
      encoding: 'utf8',
    },
  );
  if (result.status !== 0) {
    const raw = `${result.stderr || ''}\n${result.stdout || ''}`;
    const message = raw.replace(/postgres(?:ql)?:\/\/\S+/gi, '[database]').trim();
    throw new Error(message.slice(0, 500) || 'Kassa jadvallari yaratilmadi');
  }
}

async function seedFilialDatabase(input: {
  url: string;
  filialName: string;
  adminLogin: string;
  adminPassword: string;
}): Promise<void> {
  await runWithDatabase(input.url, async () => {
    const clinic = await queryOne<{ id: string }>(
      `insert into public.clinics (name) values ($1) returning id`,
      [input.filialName],
    );
    if (!clinic?.id) throw new Error('Filial klinikasi yaratilmadi');

    const email = `${input.adminLogin}@garmonik.admin.local`;
    const roleLabel = 'Klinika direktori';
    const user = await createPortalAuthUser({
      email,
      password: input.adminPassword,
    });
    try {
      await insertPortalProfile({
        user_id: user.id,
        clinic_id: clinic.id,
        account_kind: 'admin',
        auth_email: email,
        admin_route_group: adminRoleLabelToJwtRouteGroup(roleLabel, input.adminLogin),
        display_name: input.filialName,
        role_label: roleLabel,
        staff_login: input.adminLogin,
        first_name: input.filialName,
        last_name: 'Admin',
        is_active: true,
      });
    } catch (error) {
      await deletePortalAuthUser(user.id);
      throw error;
    }

    for (const key of CLINIC_RESOURCE_KEYS) {
      const payload = defaultPayloadForKey(key);
      validateClinicResourcePayload(key, payload);
      await query(
        `insert into public.clinic_json_resources (clinic_id, key, payload)
         values ($1, $2, $3::jsonb)`,
        [clinic.id, key, JSON.stringify(payload)],
      );
    }

    await ensureKassaPaymentTypesAvailable();
  });
}

export async function provisionClinicBranch(input: {
  name: string;
  adminLogin: string;
  adminPassword: string;
}): Promise<ClinicBranchRow> {
  const name = input.name.trim();
  const adminLogin = input.adminLogin.trim().toLowerCase();
  const adminPassword = input.adminPassword.trim();

  if (name.length < 2 || name.length > 80) {
    throw new Error('Filial nomi 2–80 belgi bo‘lishi kerak');
  }
  if (!LOGIN_RE.test(adminLogin)) {
    throw new Error('Login 2–40 belgi: harf, raqam, nuqta, tire');
  }
  if (configuredSuperAdminLogins().includes(adminLogin)) {
    throw new Error('Bu login super admin uchun band');
  }
  if (adminPassword.length < 8 || adminPassword.length > 200) {
    throw new Error('Parol kamida 8 belgidan iborat bo‘lsin');
  }
  if (await loginTakenInAnyDatabase(adminLogin)) {
    throw new Error('Bu login allaqachon band');
  }

  const databaseName = branchDatabaseName(name);
  const url = databaseUrlWithName(getMainDatabaseUrl(), databaseName);

  await createPhysicalDatabase(databaseName);
  try {
    await applyMigrations(url);
    pushKassaSchema(url);
    await seedFilialDatabase({
      url,
      filialName: name,
      adminLogin,
      adminPassword,
    });
    return await insertClinicBranch({
      name,
      databaseName,
      adminLogin,
    });
  } catch (error) {
    try {
      await dropPhysicalDatabase(databaseName);
    } catch (dropError) {
      console.error('filial database drop:', dropError);
    }
    throw error;
  }
}
