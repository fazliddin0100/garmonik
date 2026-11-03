import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { addLab, listLabs } from '@/lib/gormonik-tashxis/repository';

export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => NextResponse.json({ docs: await listLabs(ctx.clinicId) }));
}

export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const doc = await addLab(ctx.clinicId, await readJson(request));
    return NextResponse.json({ doc }, { status: 201 });
  });
}
