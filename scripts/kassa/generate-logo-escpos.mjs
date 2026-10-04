import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "..");
const logoPath = path.join(root, "public", "garmonik-logo.png");

const GS = 0x1d;

function packRasterBitmap(mono, width, height) {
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

async function generateLogo(targetWidthPx, outFilename) {
  const outPath = path.join(root, "public", outFilename);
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

  const raster = packRasterBitmap(mono, info.width, info.height);
  fs.writeFileSync(outPath, raster);
  console.log(`Saved ${outFilename} (${raster.length} bytes, ${info.width}x${info.height})`);
}

// 80mm printer: 360 dots width
await generateLogo(360, "garmonik-logo-escpos.bin");
await generateLogo(360, "garmonik-logo-escpos-48.bin");

// 58mm printer: 260 dots width
await generateLogo(260, "garmonik-logo-escpos-32.bin");
