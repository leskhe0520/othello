#!/usr/bin/env python3
"""앱 아이콘: 초록 융 위에서 뒤집히는 돌"""
import base64, io, json, pathlib
from PIL import Image, ImageFilter
R = pathlib.Path(__file__).parent; a = json.loads((R/'art.json').read_text())['felt']; dec = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
b, s = dec(a['board']), dec(a['disc']); K = 1.6; x = int((72+107*3)*K); z = int(214*K); im = b.crop((x, x, x+z, x+z)).resize((512, 512), Image.LANCZOS)
for r, c, X, Y in ((0, 1, 128, 128), (0, 0, 384, 128), (0, 0, 128, 384), (3, 3, 384, 384)):
    p = s.crop((c*184, r*184, c*184+184, r*184+184)).resize((290, 290), Image.LANCZOS); sh = Image.new('RGBA', p.size, (0, 20, 8, 0)); sh.putalpha(p.getchannel('A').point(lambda v: v*.55)); sh = sh.filter(ImageFilter.GaussianBlur(9))
    im.alpha_composite(sh, (X-145+10, Y-145+14)) if X < 300 and Y < 300 else im.paste(sh, (X-145+10, Y-145+14), sh); im.paste(p, (X-145, Y-145), p)
for n in (192, 512): im.convert('RGB').resize((n, n), Image.LANCZOS).save(R.parent/f'docs/icon-{n}.png')
