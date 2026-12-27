/**
 * Asl dastur <head> da yuklagan kutubxonalar (aynan o‘sha versiyalar):
 * pdf.js 3.11.174 · docx 9.5.1 · qrcode-generator 1.4.4 · SheetJS 0.20.3 · mammoth 1.6.0.
 * Hammasi o‘z serverimizda (public/gormonik-tashxis/{pdfjs,vendor}) — tashqi CDN yo‘q.
 * Ular brauzerda `window` global sifatida ishlatiladi, shuning uchun bir marta yuklanadi.
 */

const SCRIPTS: { global: string; src: string }[] = [
  { global: 'pdfjsLib', src: '/gormonik-tashxis/pdfjs/pdf.min.js' },
  { global: 'docx', src: '/gormonik-tashxis/vendor/docx.iife.js' },
  { global: 'qrcode', src: '/gormonik-tashxis/vendor/qrcode.min.js' },
  { global: 'XLSX', src: '/gormonik-tashxis/vendor/xlsx.full.min.js' },
  { global: 'mammoth', src: '/gormonik-tashxis/vendor/mammoth.browser.min.js' },
];

const pending = new Map<string, Promise<void>>();

function loadScript(global: string, src: string): Promise<void> {
  const w = window as unknown as Record<string, unknown>;
  if (w[global]) return Promise.resolve();
  let p = pending.get(src);
  if (!p) {
    p = new Promise<void>((resolve) => {
      const el = document.createElement('script');
      el.src = src;
      el.async = true;
      el.dataset.gormonikTashxis = global;
      el.onload = () => {
        if (!w[global]) pending.delete(src);
        resolve();
      };
      el.onerror = () => {
        pending.delete(src);
        resolve(); // asl dasturdagidek: kutubxona bo‘lmasa, tegishli tugma o‘chiq qoladi
      };
      document.head.appendChild(el);
    });
    pending.set(src, p);
  }
  return p;
}

export function loadTashxisLibs(): Promise<void> {
  return Promise.all(SCRIPTS.map((s) => loadScript(s.global, s.src))).then(() => undefined);
}

/** Blanka rasmlari — Word hujjatiga data URL ko‘rinishida kerak. */
export async function loadImageDataUrl(url: string): Promise<string> {
  try {
    const res = await fetch(url, { cache: 'force-cache' });
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  } catch {
    return 'data:image/jpeg;base64,';
  }
}
