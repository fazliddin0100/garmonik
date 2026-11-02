from docx import Document
from zipfile import ZipFile
from pathlib import Path
import sys

src = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
doc = Document(str(src))
print('SECTIONS')
for i, s in enumerate(doc.sections):
    print(i, 'page_in', round(s.page_width/914400,2), round(s.page_height/914400,2), 'margins_in', round(s.left_margin/914400,2), round(s.right_margin/914400,2), round(s.top_margin/914400,2), round(s.bottom_margin/914400,2))
print('BODY PARAGRAPHS')
for i, p in enumerate(doc.paragraphs):
    if p.text.strip():
        print(f'P{i} style={(p.style.name if p.style else None)!r} align={p.alignment} text={p.text!r}')
print('TABLES', len(doc.tables))
for ti, table in enumerate(doc.tables):
    print('TABLE', ti, len(table.rows), 'x', len(table.columns))
    for ri, row in enumerate(table.rows):
        print(' ROW', ri, [c.text for c in row.cells])
for si, s in enumerate(doc.sections):
    for part_name, part in [('header',s.header),('footer',s.footer)]:
        for i,p in enumerate(part.paragraphs):
            if p.text.strip(): print(f'{part_name}{si} P{i}: {p.text!r}')
        for ti,t in enumerate(part.tables):
            print(f'{part_name}{si} TABLE{ti}:', [[c.text for c in r.cells] for r in t.rows])
with ZipFile(src) as z:
    for n in z.namelist():
        if n.startswith('word/media/'):
            target=out/Path(n).name
            target.write_bytes(z.read(n))
            print('MEDIA',target.name,target.stat().st_size)
