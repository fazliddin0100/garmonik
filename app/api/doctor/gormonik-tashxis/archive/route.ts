import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { addArchive, listArchive } from '@/lib/gormonik-tashxis/repository';

/** Shifrlangan arxiv: server faqat iv/ct (AES-GCM) va HMAC kalitlarni ko‘radi. */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => NextResponse.json({ docs: await listArchive(ctx.clinicId) }));
}

export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const doc = await addArchive(ctx.clinicId, ctx.userId, await readJson(request));
    return NextResponse.json({ doc }, { status: 201 });
  });
}
