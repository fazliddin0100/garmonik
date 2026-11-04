import { NextResponse, type NextRequest } from 'next/server';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { addDiagnosisRecord } from '@/lib/gormonik-tashxis/repository';

export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const body = await readJson(request);
    const payload = body.payload;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return NextResponse.json({ error: 'Ташхис маълумоти нотўғри' }, { status: 400 });
    }
    const form = (payload as Record<string, unknown>).form;
    const patientName = form && typeof form === 'object' && !Array.isArray(form)
      ? String((form as Record<string, unknown>).name ?? '').trim()
      : '';
    if (!patientName) return NextResponse.json({ error: 'Бемор Ф.И.Ш. ни киритинг' }, { status: 400 });
    if (patientName.length > 300) return NextResponse.json({ error: 'Бемор Ф.И.Ш. жуда узун' }, { status: 400 });

    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) throw new Error('JWT_SECRET topilmadi');
    const key = createHash('sha256').update('gormonik-tashxis-records:v1:').update(secret).digest();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(payload), 'utf8'),
      cipher.final(),
    ]);
    const encryptedPayload = {
      v: 1,
      iv: iv.toString('base64url'),
      tag: cipher.getAuthTag().toString('base64url'),
      ct: ciphertext.toString('base64url'),
    };
    const record = await addDiagnosisRecord(ctx.clinicId, ctx.userId, encryptedPayload);
    return NextResponse.json({ record }, { status: 201 });
  });
}
