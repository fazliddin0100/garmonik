"""Gormonik_Tashxis/src/tashxis_template.html ichidagi <script> ni Next.js moduliga aylantiradi."""
import re, sys
src, out = sys.argv[1], sys.argv[2]
html = open(src, encoding='utf-8').read()
m = list(re.finditer(r'<script>\n(.*?)</script>', html, re.S))
assert len(m) == 1, len(m)
code = m[0].group(1)

def rep(old, new, count=1):
    global code
    n = code.count(old)
    assert n == count, (old[:60], n)
    code = code.replace(old, new)

rep("const HDR='data:image/jpeg;base64,__HDR__';", "const HDR=env.HDR;")
rep("const PLATE='data:image/jpeg;base64,__PLATE__';", "const PLATE=env.PLATE;")
rep("if(window.claude){", "if(claude){")
rep("'Рўйхат юкланмади — claude.ai га кириб очинг.'", "'Рўйхат юкланмади — серверга уланиб бўлмади.'")
rep("'Claude уланмаган — саҳифани claude.ai да очинг.'", "'AI уланмаган — серверда ANTHROPIC_API_KEY созланг.'")
rep("not_granted:'Claude’га рухсат берилмади. Саҳифани қайта очиб рухсат беринг.'", "not_granted:'Рухсат йўқ — тизимга шифокор сифатида қайта киринг.'")
rep("cancelled:'Тўхтатилди.',", "cancelled:'Тўхтатилди.',not_configured:'AI уланмаган — серверда ANTHROPIC_API_KEY созланг.',network:'AI хизматига уланиб бўлмади. Интернетни текширинг.',bad_json:'AI жавоби ўқилмади. Қайта уриниб кўринг.',permission_denied:'Фақат муҳаррир (бош шифокор) учун.',")
rep("images_unavailable:'Бу кўринишда расм юбориб бўлмайди. Саҳифани claude.ai да очинг.'", "images_unavailable:'Бу кўринишда расм юбориб бўлмайди.'")
rep("ORDER=sel.map(({id,name,price,prep,why,zarur})=>({id,name,price,prep,why,zarur}));await savePending()}",
    "ORDER=sel.map(({id,name,price,prep,why,zarur})=>({id,name,price,prep,why,zarur}));await savePending();"
    "if(env.onLabOrder){env.onLabOrder({patient_name:val('name'),patient_byear:val('byear'),complaint:val('complaint'),objective:val('objective'),"
    "items:ORDER.map(t=>({item_id:String(t.id),name:t.name,price:Number(t.price)||0,why:t.why||'',zarur:!!t.zarur,prep:t.prep||''})),"
    "total_price:ORDER.reduce((s,t)=>s+(Number(t.price)||0),0),preparation:LABSEL.tayyorlov||'',initial_thought:LABSEL.yonalish||'',"
    "note:'Gormonik Plus — Ташхис ва даво ('+BRN[BR]+')'})"
    ".then(m=>{if(m)$('#labMsg').textContent=($('#labMsg').textContent+' '+m).trim()}).catch(()=>{})}}")
assert 'claude.ai' not in code, re.findall(r'.{40}claude\.ai.{40}', code)

header = '''// @ts-nocheck
/* eslint-disable */
/**
 * Gormonik Plus — «Ташхис ва даво» dastur mantiqi.
 *
 * Gormonik_Tashxis/src/tashxis_template.html dagi asl JavaScript — o‘zgartirilmagan holda
 * (faqat window.claude o‘rniga server API adapteri va claude.ai matnlari almashtirilgan).
 * Asl dastur bilan bir xil ishlashi uchun mantiq qayta yozilmagan.
 *
 * Qayta yig‘ish: python scripts/gormonik-tashxis/build-legacy.py Gormonik_Tashxis/src/tashxis_template.html lib/gormonik-tashxis/legacy-app.ts
 *
 * - `document` — faqat komponent ildizi (root) ichida qidiradi, sahifaning boshqa qismlariga tegmaydi;
 * - barcha addEventListener lar AbortSignal bilan — komponent yopilganda tozalanadi.
 */
import type { TashxisClaude } from './client-adapter';

export type LabOrderPayload = {
  patient_name: string; patient_byear: string; complaint: string; objective: string;
  items: { item_id: string; name: string; price: number; why: string; zarur: boolean; prep: string }[];
  total_price: number; preparation: string; initial_thought: string; note: string;
};
export type TashxisEnv = {
  claude: TashxisClaude; HDR: string; PLATE: string;
  /** Tanlangan tahlillarni klinikaning laboratoriya buyurtmalariga (/api/lab-orders) yozadi; foydalanuvchiga xabar qaytaradi. */
  onLabOrder?: (order: LabOrderPayload) => Promise<string | null>;
};

function scopedDocument(root: HTMLElement) {
  const real = window.document;
  return {
    querySelector: (s: string) => root.querySelector(s),
    querySelectorAll: (s: string) => root.querySelectorAll(s),
    getElementById: (id: string) => root.querySelector('#' + CSS.escape(id)),
    addEventListener: (...a) => real.addEventListener(...a),
    removeEventListener: (...a) => real.removeEventListener(...a),
    createElement: (t: string) => real.createElement(t),
    execCommand: (...a) => real.execCommand(...a),
    get body() { return real.body; },
  };
}

export function mountTashxis(root: HTMLElement, env: TashxisEnv): () => void {
  const ac = new AbortController();
  const signal = ac.signal;
  const document = scopedDocument(root);
  const claude = env.claude;
  const nativeAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    const opts = options && typeof options === 'object' ? { ...options, signal } : { capture: !!options, signal };
    return nativeAdd.call(this, type, listener, opts);
  };
  try {
/* ======================= asl kod boshlanishi ======================= */
'''
footer = '''
/* ======================= asl kod tugashi ======================= */
  } finally {
    EventTarget.prototype.addEventListener = nativeAdd;
  }
  return () => ac.abort();
}
'''
open(out, 'w', encoding='utf-8').write(header + code + footer)
print('ok', len(code))
