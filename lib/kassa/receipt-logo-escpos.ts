import fs from "fs";
import path from "path";

const LF = 0x0a;
const GS = 0x1d;

const cachedLogoRasters = new Map<number, Buffer | null>();

function packRasterBitmap(mono: Buffer, width: number, height: number): Buffer {
  const bytesPerRow = Math.ceil(width / 8);
  const raster = Buffer.alloc(bytesPerRow * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mono[y * width + x] < 128) {
        const byteIndex = y * bytesPerRow + Math.floor(x / 8);
        raster[byteIndex] |= 1 << (7 - (x % 8));
      }
    }
  }

  const xL = bytesPerRow & 0xff;
  const xH = (bytesPerRow >> 8) & 0xff;
  const yL = height & 0xff;
  const yH = (height >> 8) & 0xff;

  return Buffer.concat([
    Buffer.from([GS, 0x76, 0x30, 0x00, xL, xH, yL, yH]),
    raster,
  ]);
}

async function generateLogoRasterDynamic(targetWidthPx: number): Promise<Buffer | null> {
  try {
    const sharpModule = await import("sharp");
    const sharp = sharpModule.default || sharpModule;

    const logoPath = path.join(process.cwd(), "public", "garmonik-logo.png");
    if (!fs.existsSync(logoPath)) return null;

    const { data, info } = await sharp(logoPath)
      .trim()
      .resize({
        width: targetWidthPx,
        withoutEnlargement: true,
      })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const mono = Buffer.alloc(info.width * info.height);
    for (let i = 0; i < info.width * info.height; i++) {
      const offset = i * 4;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const a = data[offset + 3];

      if (a < 40) {
        mono[i] = 255;
        continue;
      }

      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      mono[i] = luminance < 220 ? 0 : 255;
    }

    return packRasterBitmap(mono, info.width, info.height);
  } catch (err) {
    console.error("Dynamic logo raster generation failed:", err);
    return null;
  }
}

function resolvePrebuiltLogoPath(charWidth: number): string {
  const isNarrow = charWidth <= 36;
  const specificFile = isNarrow
    ? "garmonik-logo-escpos-32.bin"
    : "garmonik-logo-escpos-48.bin";
  const p = path.join(process.cwd(), "public", specificFile);
  if (fs.existsSync(p)) return p;

  return path.join(process.cwd(), "public", "garmonik-logo-escpos.bin");
}

export async function getReceiptLogoEscPos(charWidth = 48): Promise<Buffer | null> {
  const normWidth = charWidth <= 36 ? 32 : 48;
  if (cachedLogoRasters.has(normWidth)) {
    return cachedLogoRasters.get(normWidth) ?? null;
  }

  const prebuiltPath = resolvePrebuiltLogoPath(normWidth);
  if (fs.existsSync(prebuiltPath)) {
    try {
      const buffer = fs.readFileSync(prebuiltPath);
      cachedLogoRasters.set(normWidth, buffer);
      return buffer;
    } catch {
      // fallback to dynamic
    }
  }

  const targetPx = normWidth === 32 ? 260 : 360;
  const generated = await generateLogoRasterDynamic(targetPx);
  cachedLogoRasters.set(normWidth, generated);
  return generated;
}

export function appendLogoToEscPos(chunks: Buffer[], logoRaster: Buffer | null) {
  if (!logoRaster) return;
  chunks.push(Buffer.from([0x1b, 0x61, 0x01]));
  chunks.push(logoRaster);
  chunks.push(Buffer.from([LF, LF]));
}
