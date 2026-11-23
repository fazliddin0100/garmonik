import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import {
  assertKadrlarEmployeeExists,
  EmployeeNotFoundError,
  setEmployeeObjektivka,
} from '@/lib/kadrlar/employee-profiles';
import {
  kadrlarStorageRoot,
  objektivkaUrlForRelative,
} from '@/lib/kadrlar/objektivka-storage';
import type { KadrlarStaffKind } from '@/lib/kadrlar/staff-kind';
import { mkdir, writeFile } from 'fs/promises';
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';

function canAccess(
  session: NonNullable<Awaited<ReturnType<typeof getAdminSessionFromRequest>>>,
) {
  return (
    session.routeGroup === 'admin_only' ||
    session.routeGroup === 'hr' ||
    session.routeGroup === 'superadmin'
  );
}

export const runtime = 'nodejs';

const STAFF_KINDS = new Set<KadrlarStaffKind>([
  'doctor',
  'nurse',
  'laboratory',
  'reception',
  'pharmacist',
  'kitchen',
  'office',
]);

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_BYTES = 15 * 1024 * 1024;

function parseStaffKind(raw: FormDataEntryValue | null): KadrlarStaffKind | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim() as KadrlarStaffKind;
  return STAFF_KINDS.has(value) ? value : null;
}

function extForMime(mime: string): string {
  switch (mime) {
    case 'application/pdf':
      return '.pdf';
    case 'image/jpeg':
    case 'image/jpg':
      return '.jpg';
    case 'image/png':
      return '.png';
    case 'image/webp':
      return '.webp';
    default:
      return '';
  }
}

function safeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 80);
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session || !canAccess(session)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const employeeId =
      typeof formData.get('employeeId') === 'string' ?
        String(formData.get('employeeId')).trim()
      : '';
    const staffKind = parseStaffKind(formData.get('staffKind'));

    if (!(file instanceof File) || !employeeId || !staffKind) {
      return NextResponse.json(
        { error: 'file, employeeId va staffKind kerak' },
        { status: 400 },
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Faqat PDF yoki rasm (JPG, PNG, WEBP) yuklang' },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Fayl hajmi 15 MB dan oshmasligi kerak' },
        { status: 400 },
      );
    }

    const ext = extForMime(file.type);
    if (!ext) {
      return NextResponse.json({ error: 'Noto‘g‘ri fayl turi' }, { status: 400 });
    }

    // Faqat shu klinikada mavjud xodim uchun (begona/uydirma id — rad etiladi).
    await assertKadrlarEmployeeExists(employeeId, staffKind);

    // public/ dan tashqarida — fayl faqat himoyalangan API orqali beriladi.
    const employeeSegment = safeSegment(employeeId);
    const uploadDir = path.join(
      /*turbopackIgnore: true*/ kadrlarStorageRoot(),
      staffKind,
      employeeSegment,
    );

    const { randomBytes } = await import('crypto');
    const fileName = `${randomBytes(16).toString('hex')}${ext}`;
    const filePathFs = path.join(/*turbopackIgnore: true*/ uploadDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());

    const magicBytes = buffer.slice(0, 4);
    const isValidPdf = magicBytes[0] === 0x25 && magicBytes[1] === 0x50 && magicBytes[2] === 0x44 && magicBytes[3] === 0x46;
    const isValidJpeg = magicBytes[0] === 0xFF && magicBytes[1] === 0xD8;
    const isValidPng = magicBytes[0] === 0x89 && magicBytes[1] === 0x50 && magicBytes[2] === 0x4E && magicBytes[3] === 0x47;
    const isValidWebp = magicBytes[0] === 0x52 && magicBytes[1] === 0x49 && magicBytes[2] === 0x46 && magicBytes[3] === 0x46;

    const isValidFile = (ext === '.pdf' && isValidPdf) ||
      (ext === '.jpg' && isValidJpeg) ||
      (ext === '.png' && isValidPng) ||
      (ext === '.webp' && isValidWebp);

    if (!isValidFile) {
      return NextResponse.json({ error: 'Fayl turi mos kelmadi' }, { status: 400 });
    }

    await mkdir(uploadDir, { recursive: true, mode: 0o750 });
    await writeFile(filePathFs, buffer, { mode: 0o640 });

    const publicPath = objektivkaUrlForRelative(
      `${staffKind}/${employeeSegment}/${fileName}`,
    );
    const profile = await setEmployeeObjektivka(
      employeeId,
      staffKind,
      publicPath,
      file.name.trim() || fileName,
    );

    return NextResponse.json({
      message: 'Obyektivka yuklandi',
      profile,
      objektivkaPath: publicPath,
      objektivkaFileName: profile.objektivkaFileName,
    });
  } catch (error) {
    if (error instanceof EmployeeNotFoundError) {
      return NextResponse.json({ error: 'Xodim topilmadi' }, { status: 404 });
    }
    console.error('kadrlar/objektivka POST:', error);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
