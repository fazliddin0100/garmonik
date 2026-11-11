import { NextResponse } from 'next/server';
import { clearChiefCookies } from '@/lib/chief/access';

/** Bosh shifokor rejimidan va tizimdan chiqish (ikkala cookie ham o'chiriladi). */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearChiefCookies(res);
  return res;
}
