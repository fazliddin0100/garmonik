# -*- coding: utf-8 -*-
# Fayllarni qayta yig'ish:  python3 yigish.py
import io, os
d = os.path.dirname(os.path.abspath(__file__))
head = io.open(os.path.join(d,'01-head-va-css.txt'), encoding='utf-8').read()
parts = ['02-js-asos.js','03-js-joylar.js','04-js-bemorlar.js','05-js-kalendar.js',
         '06-js-tibbiy-moliya.js','07-js-ombor-xodimlar.js','08-js-hisobot-navigatsiya.js']
js = ""
for p in parts:
    js += io.open(os.path.join(d,p), encoding='utf-8').read() + "\n"
full = head + "(function(){\n" + js + "\n})();\n</script>\n</body>\n</html>\n"
out = os.path.join(d, '..', 'index.html')
io.open(out,'w',encoding='utf-8').write(full)
print("Tayyor:", os.path.abspath(out), len(full), "belgi")
