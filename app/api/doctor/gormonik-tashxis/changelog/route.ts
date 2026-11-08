import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { addChangelog, CHANGELOG_CHECKS, ensureChangelogSchema, listChangelog } from '@/lib/gormonik-tashxis/changelog';

/** Ўзгаришлар журнали — барча шифокорлар ўқийди (охирги хабар баннер сифатида кўрсатилади). */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureChangelogSchema();
    return NextResponse.json({ docs: await listChangelog(ctx.clinicId), checks: CHANGELOG_CHECKS, canWrite: ctx.canEdit });
  });
}

/** Янги чиқаришни ёзиш — фақат муҳаррир (бош шифокор). */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureChangelogSchema();
    const doc = await addChangelog(ctx.clinicId, ctx.userId, ctx.name, await readJson(request));
    return NextResponse.json({ doc }, { status: 201 });
  }, { editorOnly: true });
}
