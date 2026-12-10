import { config } from "dotenv";
import { execFileSync } from "child_process";
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
process.chdir(root);
config({ path: ".env.local" });
config({ path: ".env" });

/**
 * Faqat loyihaning o'zida o'rnatilgan Prisma CLI ishlatiladi.
 * `npx prisma` paket topilmasa internetdan eng yangisini (Prisma 8, unda `generate` yo'q)
 * yuklab olardi — build shu sababli buzilgan edi.
 */
const require = createRequire(path.join(root, "package.json"));
const EXPECTED_MAJOR = 6;

let pkgPath;
try {
  pkgPath = require.resolve("prisma/package.json");
} catch {
  console.error(
    "[prisma-generate-kassa] Loyihada `prisma` paketi o'rnatilmagan.\n" +
      "  Serverda ishga tushiring:  npm ci   (yoki npm install)"
  );
  process.exit(1);
}

const { version, bin } = require(pkgPath);
const major = Number(String(version).split(".")[0]);
if (major !== EXPECTED_MAJOR) {
  console.error(
    `[prisma-generate-kassa] Loyihada Prisma ${version} o'rnatilgan, kerakli versiya ${EXPECTED_MAJOR}.x.\n` +
      "  package.json va package-lock.json ni git'dagi holatiga qaytarib, qayta o'rnating:\n" +
      "    git checkout -- package.json package-lock.json && npm ci"
  );
  process.exit(1);
}

const cli = path.join(path.dirname(pkgPath), typeof bin === "string" ? bin : bin.prisma);
execFileSync(process.execPath, [cli, "generate", "--schema=prisma/kassa/schema.prisma"], {
  stdio: "inherit",
  env: process.env,
});
