import { getDoctorToolsSession, doctorUserId } from '@/lib/gormonik-plus/doctor-access';
import { ensureDoctorGormonikSchema } from '@/lib/gormonik-plus/ensure-doctor-schema';
import { readDoctorSettings, writeDoctorSetting } from '@/lib/gormonik-plus/doctor-repository';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    await ensureDoctorGormonikSchema();
    return NextResponse.json({ settings: await readDoctorSettings(session.clinicId) });
  } catch (error) {
    console.error('doctor gormonik settings GET:', error);
    return NextResponse.json({ error: 'Sozlamalarni yuklab bo‘lmadi' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    await ensureDoctorGormonikSchema();
    const body = await request.json() as { protocols?: unknown; videos?: unknown; field_templates?: unknown };
    for (const [key, value] of Object.entries({ protocols: body.protocols, videos: body.videos })) {
      if (value === undefined) continue;
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return NextResponse.json({ error: 'Sozlama formati noto‘g‘ri' }, { status: 400 });
      }
      await writeDoctorSetting(session.clinicId, doctorUserId(session), key, value as Record<string, unknown>);
    }
    if (body.field_templates !== undefined) {
      if (!body.field_templates || typeof body.field_templates !== 'object' || Array.isArray(body.field_templates)) {
        return NextResponse.json({ error: 'Шаблонлар формати нотўғри' }, { status: 400 });
      }
      const allowed = new Set(['allergy', 'complaint', 'objective']);
      const templates: Record<string, { id: string; title: string; content: string }[]> = {};
      for (const [field, values] of Object.entries(body.field_templates as Record<string, unknown>)) {
        if (!allowed.has(field) || !Array.isArray(values)) return NextResponse.json({ error: 'Шаблон майдони нотўғри' }, { status: 400 });
        const normalized = values.slice(0, 30).flatMap((value, index) => {
          if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
          const item = value as { id?: unknown; title?: unknown; content?: unknown };
          if (typeof item.title !== 'string' || typeof item.content !== 'string') return [];
          const title = item.title.trim().slice(0, 120);
          const content = item.content.trim().slice(0, 2000);
          if (!title || !content) return [];
          return [{ id: typeof item.id === 'string' ? item.id.slice(0, 100) : `${field}-${index}`, title, content }];
        });
        templates[field] = [...new Map(normalized.map(item => [item.id, item])).values()];
      }
      await writeDoctorSetting(session.clinicId, doctorUserId(session), 'field_templates', templates);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('doctor gormonik settings PUT:', error);
    const message = error instanceof Error ? error.message : '';
    const missingTable = /doctor_gormonik_settings|does not exist|relation/i.test(message);
    return NextResponse.json({
      error: missingTable
        ? 'Шаблон жадвали топилмади. Серверда миграция қўлланг ёки саҳифани янгилаб қайта урининг.'
        : 'Sozlamalarni saqlab bo‘lmadi',
    }, { status: 500 });
  }
}
