#!/usr/bin/env python3
"""web/ + engine/ + art/ + course/ -> docs/index.html (엔진까지 한 파일에 담는다)"""
import base64, gzip, pathlib
R = pathlib.Path(__file__).parent; rd = lambda p: (R/p).read_text()
wasm = base64.b64encode(gzip.compress((R/'engine/engine.wasm').read_bytes(), 9, mtime=0)).decode()
app = rd('web/app.js')
for k, f in (('I18N', 'i18n'), ('CHARS', 'chars'), ('HOME', 'home'), ('RULES', 'rules'), ('BRAIN', 'brain'), ('LIB', 'gibo'), ('LEARN', 'learn'), ('TABLE', 'table'), ('PWA', 'pwa'), ('NET', 'net')): app = app.replace(f'/*{k}*/', rd(f'web/{f}.js'))
dic = '{' + ',\n'.join(f'{l}:{rd(f"i18n/{l}.js")}' for l in ('en', 'ja', 'zh')) + '}'; app = app.replace('/*DIC*/', dic)
secp = rd('vendor/secp256k1.js'); secp = secp[:secp.index('\nexport ')]
app = app.replace('/*SECP*/', 'const SECP=(()=>{'+secp+'\nreturn {schnorr}})();').replace('/*QR*/', rd('vendor/qrcode.js').split('// UTF-8 text')[0])
assert '</script' not in app
page = rd('web/page.html').replace('/*FONTS*/', rd('art/fonts.css')).replace('<!--DATA-->', f'<script id="wasm" type="text/plain">{wasm}</script>\n<script id="art" type="application/json">{rd("art/art.json")}</script>\n<script id="course-data" type="application/json">{rd("course/course.json")}</script>').replace('/*APP*/', app)
(R/'docs').mkdir(exist_ok=True)
for f in ('sw.js', 'manifest.json', 'manifest.en.json', 'manifest.ja.json', 'manifest.zh.json'): (R/'docs'/f).write_text(rd('web/'+f))
(R/'docs/index.html').write_text(page); (R/'docs/.nojekyll').touch(); print(len(page)//1024, 'KB')
