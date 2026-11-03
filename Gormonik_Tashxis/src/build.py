# Шаблондан index.html ни йиғиш:  python src/build.py
import base64, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'src/tashxis_template.html').read_text(encoding='utf-8')
b64 = lambda p: base64.b64encode((root / p).read_bytes()).decode()
s = s.replace('__HDR__', b64('assets/letterhead.jpg')).replace('__PLATE__', b64('assets/plate.jpg'))
(root / 'index.html').write_text(s, encoding='utf-8')
print('index.html тайёр')
