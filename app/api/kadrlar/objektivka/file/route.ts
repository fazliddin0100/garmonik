import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import { listEmployeeProfiles } from '@/lib/kadrlar/employee-profiles';
import {
  objektivkaRelativePath,
  resolveObjektivkaFile,
} from '@/lib/kadrlar/objektivka-storage';
import { readFile } from 'fs/promises';
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function canAccess(
  session: NonNullable<Awaited<ReturnType<typeof getAdminSessionFromRequest>>>,
) {
  return (
    session.routeGroup === 'admin_only' ||
    session.routeGroup === 'hr' ||
    session.routeGroup === 'superadmin'
  );
}

/** Brauzerda xavfsiz ochiladigan turlar — qolganlari faqat yuklab olinadi. */
const INLINE_SAFE_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/**
 * Obyektivka faylini beradi: `GET /api/kadrlar/objektivka/file?path=<kind>/<employeeId>/<file>`.
 * Faqat kadrlar huquqi bor admin sessiyasi bilan va faqat joriy klinika profilida
 * qayd etilgan fayl (boshqa filial fayli nomini taxmin qilib olib bo‘lmaydi).
 */
export async function GET(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Avtorizatsiya talab qilinadi' }, { status: 401 });
  }
  if (!canAccess(session)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  const rel = request.nextUrl.searchParams.get('path')?.trim() ?? '';
  const fullPath = rel ? resolveObjektivkaFile(rel) : null;
  if (!fullPath) {
    return NextResponse.json({ error: 'Noto‘g‘ri yo‘l' }, { status: 400 });
  }

  try {
    const profiles = await listEmployeeProfiles();
    const profile = profiles.find(
      (p) => objektivkaRelativePath(p.objektivkaPath) === rel,
    );
    if (!profile) {
      return NextResponse.json({ error: 'Fayl topilmadi' }, { status: 404 });
    }

    let data: Buffer;
    try {
      data = await readFile(/*turbopackIgnore: true*/ fullPath);
    } catch {
      return NextResponse.json({ error: 'Fayl topilmadi' }, { status: 404 });
    }

    const ext = path.extname(fullPath).toLowerCase();
    const mime = INLINE_SAFE_TYPES[ext];
    const inline = Boolean(mime);
    const downloadName = profile.objektivkaFileName || path.basename(fullPath);
    const name = encodeURIComponent(downloadName);

    return new Response(new Uint8Array(data), {
      headers: {
        'content-type': mime ?? 'application/octet-stream',
        'content-length': String(data.length),
        'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${name}`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
        ...(mime === 'application/pdf' ?
          {}
        : {
            'content-security-policy':
              "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'",
          }),
      },
    });
  } catch (error) {
    console.error('kadrlar/objektivka/file GET:', error);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
