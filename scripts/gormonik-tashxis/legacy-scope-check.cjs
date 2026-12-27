/**
 * legacy-app.ts да аниқланмаган номларни топади («stDb is not defined» каби хатолар).
 * Файлда @ts-nocheck бор — оддий `tsc` буларни кўрсатмайди, фақат тугма босилганда чиқади.
 * Ишга тушириш: node scripts/gormonik-tashxis/legacy-scope-check.cjs   (npm run tezkor:check ичида ҳам бор)
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const file = path.resolve(__dirname, '../../lib/gormonik-tashxis/legacy-app.ts').replace(/\\/g, '/');
/** load-libs.ts юклайдиган window глобаллари */
const GLOBALS = new Set(['mammoth', 'pdfjsLib', 'qrcode', 'XLSX', 'docx']);
const UNDEFINED_NAME = new Set([2304, 2552]);

const options = {
  noEmit: true, skipLibCheck: true, types: [],
  target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
};
const host = ts.createCompilerHost(options);
const original = host.getSourceFile;
host.getSourceFile = (name, version) => (name === file
  ? ts.createSourceFile(name, fs.readFileSync(file, 'utf8').replace('@ts-nocheck', ''), version, true)
  : original(name, version));

const program = ts.createProgram([file], options, host);
const source = program.getSourceFile(file);
const errors = program.getSemanticDiagnostics(source)
  .filter((d) => UNDEFINED_NAME.has(d.code) && !GLOBALS.has(source.text.substr(d.start, d.length)))
  .map((d) => `${source.getLineAndCharacterOfPosition(d.start).line + 1}-қатор: ${source.text.substr(d.start, d.length)}`);

if (errors.length) {
  console.log('legacy-app.ts: аниқланмаган номлар:');
  errors.forEach((e) => console.log(' ✗ ' + e));
  process.exit(1);
}
console.log('legacy-app.ts: аниқланмаган ном йўқ');
