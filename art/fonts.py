#!/usr/bin/env python3
"""화면에 쓰는 글자만 골라 글꼴을 줄인다 → art/fonts.css (OFL 글꼴: Hahmlet, IBM Plex Sans KR). 글을 고치면 다시 돌린다"""
import base64, io, pathlib, re
from fontTools import subset, ttLib
R = pathlib.Path(__file__).resolve().parent.parent; T = set(map(chr, range(32, 127)))
for f in [*R.glob('web/*.js'), R/'web/page.html', R/'web/brain.js', R/'course/course.json']: T |= set(f.read_text())
D = {l: re.findall(r'^"(?:[^"\\]|\\.)*":"((?:[^"\\]|\\.)*)"', (R/f'i18n/{l}.js').read_text(), re.M) for l in ('en', 'ja', 'zh')}; T |= set(''.join(D['en']))
T = {c for c in T if not '\u3040' <= c <= '\u9fff'}      # 가나와 한자는 아래에서 따로
# 이름에 자주 쓰는 글자도 조금 더 넣는다
T |= set('가각간갈감갑강개건걸겸경계고곤공관광교구국군권귀규균근금기길김나난남노녹다단달담대덕도동두라란래량려련렬령로록루류리린림마만말매명모목무문미민바박반방배백범별병보복본봉부분비빈사산삼상새서석선설섭성세소손솔송수숙순숭슬승시신실심아안애양어언엄여연열영예오옥온완왕요용우욱운원월위유윤율은을의이익인일임자장재전정제조종주준중지진차찬창채천철청초춘충치태택표하학한해향허헌혁현형혜호홍화환황효후훈휘희')
def sub(name, w):
    out = []
    for part, rng in (('latin', 'U+0000-02FF,U+2000-206F,U+2190-2193,U+2212'), ('korean', 'U+2070-218F,U+2194-2211,U+2213-FFFF')):
        f = ttLib.TTFont(R/f'vendor/fonts/{name}-{part}-{w}-normal.woff2'); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga']; o.hinting = False; o.notdef_outline = True
        s = subset.Subsetter(o); s.populate(text=''.join(T)); s.subset(f); b = io.BytesIO(); f.flavor = 'woff2'; f.save(b); out.append((rng, b.getvalue()))
    return out
css = ''; tot = 0
for fam, name, ws in (('Hahmlet', 'hahmlet', (800,)), ('IBM Plex Sans KR', 'ibm-plex-sans-kr', (400, 600))):
    for w in ws:
        for rng, d in sub(name, w): tot += len(d); css += f'@font-face{{font-family:"{fam}";font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode(d).decode()}) format("woff2");unicode-range:{rng}}}\n'
# 일본어와 중국어 제목 글꼴: 제목, 단추에 쓰이는 짧은 글의 글자만 담는다. 원본은 크기가 커서 저장소에 넣지 않는다
#   npm i @expo-google-fonts/shippori-mincho-b1 @expo-google-fonts/noto-serif-sc 로 받아 vendor/fonts/ 에 아래 이름으로 둔다 (둘 다 OFL)
for l, fam, file in (('ja', 'Shippori Mincho B1', 'ShipporiMinchoB1-ExtraBold.ttf'), ('zh', 'Noto Serif SC', 'NotoSerifSC-Black.ttf')):
    f = ttLib.TTFont(R/'vendor/fonts'/file); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt']; o.hinting = False; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(text=''.join(sorted(set(''.join(v for v in D[l] if len(v) <= 30)) | set(map(chr, range(32, 127)))))); s.subset(f); b = io.BytesIO(); f.flavor = 'woff2'; f.save(b); d = b.getvalue(); tot += len(d); print(l, len(d)//1024, 'KB')
    css += f'@font-face{{font-family:"{fam}";font-weight:800;font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode(d).decode()}) format("woff2")}}\n'
(R/'art/fonts.css').write_text(css); print(len(T), '글자', tot//1024, 'KB')
