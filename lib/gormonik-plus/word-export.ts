import { strToU8, zipSync } from 'fflate';

export type GormonikWordBlock =
  | { type: 'heading'; text: string; danger?: boolean }
  | { type: 'paragraph'; text: string; bold?: boolean }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'plate'; text: string }
  | { type: 'spacer' };

function xml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}

function run(text: string, options: { bold?: boolean; size?: number; color?: string } = {}): string {
  const rPr = `<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="${options.size ?? 21}"/>${options.bold ? '<w:b/>' : ''}${options.color ? `<w:color w:val="${options.color}"/>` : ''}</w:rPr>`;
  return text.split('\n').map((line, index) => `${index ? '<w:r><w:br/></w:r>' : ''}<w:r>${rPr}<w:t xml:space="preserve">${xml(line || ' ')}</w:t></w:r>`).join('');
}

function paragraph(text: string, options: { bold?: boolean; size?: number; color?: string; after?: number; keepNext?: boolean; align?: 'left' | 'center' } = {}): string {
  const pPr = `<w:pPr>${options.align === 'center' ? '<w:jc w:val="center"/>' : ''}<w:spacing w:after="${options.after ?? 90}" w:line="276" w:lineRule="auto"/>${options.keepNext ? '<w:keepNext/>' : ''}</w:pPr>`;
  return `<w:p>${pPr}${run(text, options)}</w:p>`;
}

function heading(text: string, danger = false): string {
  const color = danger ? 'B42318' : '315F48';
  const border = danger ? 'F04438' : '7AA58B';
  return `<w:p><w:pPr><w:keepNext/><w:spacing w:before="220" w:after="90"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="3" w:color="${border}"/></w:pBdr></w:pPr>${run(text, { bold: true, size: 22, color })}</w:p>`;
}

function table(headers: string[], rows: string[][]): string {
  const columns = Math.max(headers.length, ...rows.map(row => row.length), 1);
  const width = Math.floor(9360 / columns);
  const border = '<w:top w:val="single" w:sz="4" w:color="A8B9AD"/><w:left w:val="single" w:sz="4" w:color="A8B9AD"/><w:bottom w:val="single" w:sz="4" w:color="A8B9AD"/><w:right w:val="single" w:sz="4" w:color="A8B9AD"/><w:insideH w:val="single" w:sz="4" w:color="A8B9AD"/><w:insideV w:val="single" w:sz="4" w:color="A8B9AD"/>';
  const makeRow = (cells: string[], header = false) => `<w:tr>${header ? '<w:trPr><w:tblHeader w:val="true"/></w:trPr>' : ''}${Array.from({ length: columns }, (_, index) => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${header ? '<w:shd w:fill="EAF2EC"/>' : ''}<w:vAlign w:val="top"/></w:tcPr><w:p><w:pPr><w:spacing w:after="40" w:line="240" w:lineRule="auto"/></w:pPr>${run(cells[index] ?? '', { bold: header, size: 18, color: header ? '315F48' : undefined })}</w:p></w:tc>`).join('')}</w:tr>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${Array.from({ length: columns }, () => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${headers.length ? makeRow(headers, true) : ''}${rows.map(row => makeRow(row)).join('')}</w:tbl>`;
}

function logoParagraph(): string {
  const cx = 6309360;
  const cy = 1289000;
  return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="120"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Gormonik Plus letterhead"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="Gormonik Plus logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function plateTable(text: string): string {
  const cx = 1714500;
  const cy = 1714500;
  const imageCell = `<w:tc><w:tcPr><w:tcW w:w="2200" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="40"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="2" name="Likopcha"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Likopcha"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdPlate"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p></w:tc>`;
  const textCell = `<w:tc><w:tcPr><w:tcW w:w="7160" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:spacing w:after="40" w:line="276" w:lineRule="auto"/></w:pPr>${run(text, { size: 20 })}</w:p></w:tc>`;
  const border = '<w:top w:val="single" w:sz="4" w:color="A8B9AD"/><w:left w:val="single" w:sz="4" w:color="A8B9AD"/><w:bottom w:val="single" w:sz="4" w:color="A8B9AD"/><w:right w:val="single" w:sz="4" w:color="A8B9AD"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>';
  return `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="2200"/><w:gridCol w:w="7160"/></w:tblGrid><w:tr>${imageCell}${textCell}</w:tr></w:tbl>`;
}

function plateFallback(text: string): string {
  return table([], [['Ликопча усули', text]]);
}

export type GormonikDocxAssets = {
  logo?: Uint8Array;
  plate?: Uint8Array;
};

export function createGormonikDocx(blocks: GormonikWordBlock[], assets: GormonikDocxAssets | Uint8Array = {}): Uint8Array {
  const media = assets instanceof Uint8Array ? { logo: assets } : assets;
  const needsPlate = Boolean(media.plate && blocks.some(block => block.type === 'plate'));
  const body = blocks.map(block => {
    if (block.type === 'heading') return heading(block.text, block.danger);
    if (block.type === 'paragraph') return paragraph(block.text, { bold: block.bold });
    if (block.type === 'table') return table(block.headers, block.rows);
    if (block.type === 'plate') return needsPlate ? plateTable(block.text) : plateFallback(block.text);
    return '<w:p><w:pPr><w:spacing w:after="80"/></w:pPr></w:p>';
  }).join('');
  const image = media.logo ? logoParagraph() : '';
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${image}${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="560" w:right="900" w:bottom="560" w:left="900" w:header="280" w:footer="280" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const relationships: string[] = [];
  if (media.logo) relationships.push('<Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.jpg"/>');
  if (needsPlate) relationships.push('<Relationship Id="rIdPlate" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/plate.jpg"/>');
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${media.logo || needsPlate ? '<Default Extension="jpg" ContentType="image/jpeg"/>' : ''}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8(document),
  };
  if (relationships.length) {
    files['word/_rels/document.xml.rels'] = strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships.join('')}</Relationships>`);
  }
  if (media.logo) files['word/media/logo.jpg'] = media.logo;
  if (needsPlate && media.plate) files['word/media/plate.jpg'] = media.plate;
  return zipSync(files, { level: 6 });
}

async function loadPublicBytes(path: string): Promise<Uint8Array | undefined> {
  try {
    const response = await fetch(path);
    if (!response.ok) return undefined;
    return new Uint8Array(await response.arrayBuffer());
  } catch {
    return undefined;
  }
}

export async function loadGormonikLogo(): Promise<Uint8Array | undefined> {
  return loadPublicBytes('/gormonik-plus-word-header.jpg');
}

export async function loadGormonikPlate(): Promise<Uint8Array | undefined> {
  return loadPublicBytes('/gormonik-plus-word-plate.jpg');
}

export async function loadGormonikDocxAssets(): Promise<GormonikDocxAssets> {
  const [logo, plate] = await Promise.all([loadGormonikLogo(), loadGormonikPlate()]);
  return { logo, plate };
}

export function downloadGormonikDocx(blocks: GormonikWordBlock[], fileName: string, assets?: GormonikDocxAssets | Uint8Array): void {
  const bytes = createGormonikDocx(blocks, assets ?? {});
  const blobBuffer = new Uint8Array(bytes.byteLength);
  blobBuffer.set(bytes);
  const url = URL.createObjectURL(new Blob([blobBuffer.buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName.replace(/\.doc$/i, '.docx');
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
