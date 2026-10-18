import fs from 'fs';
import path from 'path';

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log('Copying public folder to .next/standalone/public...');
copyDir('public', path.join('.next', 'standalone', 'public'));

console.log('Copying .next/static folder to .next/standalone/.next/static...');
copyDir(path.join('.next', 'static'), path.join('.next', 'standalone', '.next', 'static'));

// Next.js standalone mode bundle-qilishda node_modules/prisma (.wasm fayllari) va prisma/kassa/schema.prisma ni olmaydi.
// Yangi filial yaratilganda pushKassaSchema to'g'ri ishlashi uchun bular standalone papkaga ko'chirilishi shart.
if (fs.existsSync('node_modules/prisma')) {
  console.log('Copying node_modules/prisma to .next/standalone/node_modules/prisma...');
  copyDir('node_modules/prisma', path.join('.next', 'standalone', 'node_modules', 'prisma'));
}

if (fs.existsSync('prisma')) {
  console.log('Copying prisma folder to .next/standalone/prisma...');
  copyDir('prisma', path.join('.next', 'standalone', 'prisma'));
}

console.log('Standalone build assets copied successfully.');
