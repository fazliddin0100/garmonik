/**
 * Asl dastur <head> da yuklagan kutubxonalar (aynan o‘sha versiyalar):
 * pdf.js 3.11.174 · docx 9.5.1 · qrcode-generator 1.4.4 · SheetJS 0.18.5 · mammoth 1.6.0.
 * Ular brauzerda `window` global sifatida ishlatiladi, shuning uchun bir marta yuklanadi.
 */

const SCRIPTS: { global: string; src: string }[] = [
  { global: 'pdfjsLib', src: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js' },
  { global: 'docx', src: 'https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js' },
  { global: 'qrcode', src: 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js' },
  { global: 'XLSX', src: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js' },
  { global: 'mammoth', src: 'https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js' },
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
      el.onload = () => resolve();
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
