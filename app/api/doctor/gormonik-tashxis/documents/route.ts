import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import { addDocument } from '@/lib/gormonik-tashxis/episodes-repository';

export const runtime = 'nodejs';

/** POST multipart: file, patientId, episodeId?, kind — hujjatni bemor kartasiga (shifrlangan) saqlaydi. */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: 'So‘rov formati noto‘g‘ri' }, { status: 400 });
    }
    const file = form.get('file');
    if (!file || typeof file === 'string') return NextResponse.json({ error: 'Файл йўқ' }, { status: 400 });
    const document = await addDocument(ctx.clinicId, { userId: ctx.userId, name: ctx.name }, {
      patientId: String(form.get('patientId') ?? ''),
      episodeId: String(form.get('episodeId') ?? '') || null,
      kind: String(form.get('kind') ?? 'other'),
      fileName: String(form.get('fileName') ?? '') || file.name,
      mime: file.type,
      data: Buffer.from(await file.arrayBuffer()),
    });
    return NextResponse.json({ document }, { status: 201 });
  });
}
