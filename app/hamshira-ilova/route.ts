import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import { bootState, ensureHamshiraSchema, getHamshiraContext } from '@/lib/gormonik-tashxis/hamshira';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* =====================================================================
 *  «Ҳамшира — анамнез» дастури (Tezkor 5.12: hamshira/hamshira_anamnez.html 4.1)
 *
 *  Асл файл ўзгармайди: public/gormonik-tashxis/hamshira/hamshira_anamnez.html (янгиланишда фақат шу файл
 *  алмаштирилади). Бу ерда унга уч нарса уланади:
 *   1) window.__HM_BOOT + garmonik-bridge.js — localStorage ўрнига база (қоралама, бемор базаси),
 *      window.HAMSHIRA_YUBOR — шифокорга юбориш (/api/hamshira);
 *   2) Word кутубхонаси CDN эмас — ўз серверимиздан (/gormonik-tashxis/vendor/docx.iife.js);
 *   3) garmonik-shadcn.css — кўриниш сайтнинг shadcn токенларида.
 *  Саҳифа фақат шу сайт ичида (ҳамшира кабинетида) iframe да очилади — next.config да шу йўл учун SAMEORIGIN.
 * ===================================================================== */

const DIR = path.join(process.cwd(), 'public', 'gormonik-tashxis', 'hamshira');
const CDN_DOCX = /<script\s+src="https:\/\/cdn\.jsdelivr\.net\/npm\/docx@[^"]+"\s*><\/script>/i;

let cached: string | null = null;
async function vendorHtml(): Promise<string> {
  if (cached && process.env.NODE_ENV === 'production') return cached;
  cached = await readFile(path.join(DIR, 'hamshira_anamnez.html'), 'utf8');
  return cached;
}

/** Инлайн <script> ичига хавфсиз JSON: «</script>» ва қатор ажратгичлари экранланади. */
const LS = new RegExp(String.fromCharCode(0x2028), 'g');
const PS = new RegExp(String.fromCharCode(0x2029), 'g');
const inlineJson = (v: unknown) =>
  JSON.stringify(v ?? null).replace(/</g, '\\u003c').replace(LS, '\\u2028').replace(PS, '\\u2029');

export async function GET(request: NextRequest) {
  const ctx = await getHamshiraContext(request);
  if (!ctx) {
    const login = new URL('/auth/login', request.url);
    login.searchParams.set('next', '/hamshiralar');
    return NextResponse.redirect(login);
  }
  await ensureHamshiraSchema();
  const [html, boot] = await Promise.all([vendorHtml(), bootState(ctx)]);

  const v = Date.now().toString(36);
  const head =
    `<script>window.__HM_BOOT=${inlineJson({ store: boot, user: { name: ctx.name } })};</script>` +
    `<script src="/gormonik-tashxis/hamshira/garmonik-bridge.js?v=${v}"></script>`;
  let out = html.replace(CDN_DOCX, '<script src="/gormonik-tashxis/vendor/docx.iife.js"></script>');
  out = out.replace(/<head>/i, `<head>${head}`);
  out = out.replace(/<\/head>/i, `<link rel="stylesheet" href="/gormonik-tashxis/hamshira/garmonik-shadcn.css?v=${v}"></head>`);

  return new NextResponse(out, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
    },
  });
}
