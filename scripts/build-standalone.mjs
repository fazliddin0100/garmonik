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

console.log('Standalone build assets copied successfully.');
