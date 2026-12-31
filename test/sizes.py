#!/usr/bin/env python3
"""여러 화면 크기와 방향에서 넘침, 판 크기, 첫 화면에 들어오는 단추를 확인한다. python3 test/sizes.py [그림 폴더]"""
import pathlib, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; O = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/sizes'); O.mkdir(exist_ok=True); bad = []
SZ = {'phone-s': (360, 640), 'phone': (390, 844), 'phone-s-land': (640, 360), 'phone-land': (844, 390), 'phone-xl-land': (932, 430), 'fold': (884, 1104), 'tab': (820, 1180), 'tab-land': (1180, 820), 'mini-land': (1024, 768), 'square': (700, 650), 'laptop': (1366, 680), 'desk': (1280, 860), 'wide': (1920, 1000), 'thin': (320, 600)}
J = """()=>{const v=innerWidth,h=innerHeight,q=s=>document.querySelector(s).getBoundingClientRect(),b=q('#board'),o=[];for(const e of document.querySelectorAll('main button,main b,main strong,main p,main h1,main h2,main label')){const r=e.getBoundingClientRect();if(r.width&&(r.right>v+1||r.left<-1))o.push(e.id||e.textContent.slice(0,12))}
 const hd=document.querySelector('#main>header').getBoundingClientRect();return{over:document.documentElement.scrollWidth-v,out:o,board:[Math.round(b.width),Math.round(b.height)],ratio:+(b.width/b.height).toFixed(3),boardIn:b.bottom<=h+1&&b.top>=-1,acts:q('#acts').bottom<=h+1,say:q('#say').bottom<=h+1,head:Math.round(hd.height)}}"""
HOME = "()=>[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#home button,#home b,#home span,#home h1')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.textContent.slice(0,10))]"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for n, (w, h) in SZ.items():
        c = b.new_context(locale='ko-KR', viewport={'width': w, 'height': h}, has_touch=w < 1200, device_scale_factor=1); g = c.new_page(); g.on('pageerror', lambda e: bad.append(str(e))); g.goto((R/'docs/index.html').as_uri())
        g.wait_for_function("!document.getElementById('home').hidden"); g.wait_for_timeout(300); g.screenshot(path=O/f'{n}-home.png'); v = g.evaluate(HOME); print(n, '홈', v)
        if v[0] > 0 or v[1]: bad.append((n, 'home', v))
        g.click('[data-m="4"]'); g.wait_for_function("/내 차례/.test(document.getElementById('say').textContent)"); x = g.locator('#board').bounding_box(); g.mouse.click(x['x']+x['width']*(72+107*5.5)/1000, x['y']+x['height']*(72+107*4.5)/1030)
        g.wait_for_function("document.querySelectorAll('#log button').length==2&&/내 차례/.test(document.getElementById('say').textContent)"); g.wait_for_timeout(900); r = g.evaluate(J); print(n, w, h, r); g.screenshot(path=O/f'{n}.png')
        if r['over'] > 0 or r['out'] or not r['boardIn'] or not r['acts'] or abs(r['ratio']-1000/1030) > .01: bad.append((n, r))
        g.locator('#set').evaluate('e=>e.open=true'); g.locator('#o-arrows').check(); g.wait_for_selector('#recs button', timeout=15000); g.click('#recs button'); g.wait_for_selector('#tip .var', timeout=15000); g.wait_for_timeout(200); g.screenshot(path=O/f'{n}-tip.png'); t = g.locator('#tip').bounding_box()
        if t['x'] < 0 or t['x']+t['width'] > w+1 or g.evaluate('document.documentElement.scrollWidth-innerWidth') > 0: bad.append((n, 'tip', t))
        g.click('#tip [data-x]'); g.click('#homeb'); g.click('#learn'); g.click('[data-l=xsq]'); g.click('[data-a=next]'); g.wait_for_timeout(250); g.screenshot(path=O/f'{n}-learn.png'); q = g.evaluate("()=>[document.documentElement.scrollWidth-innerWidth,Math.round(document.querySelector('#board').getBoundingClientRect().width),Math.round(document.querySelector('#lbtn').getBoundingClientRect().bottom-innerHeight)]"); print('   강의', q)
        if q[0] > 0: bad.append((n, 'learn', q))
        c.close()
    c = b.new_context(locale='ko-KR', viewport={'width': 390, 'height': 844}, has_touch=True); g = c.new_page(); g.goto((R/'docs/index.html').as_uri()); g.click('[data-m="4"]'); g.wait_for_function("/내 차례/.test(document.getElementById('say').textContent)")
    for w, h in ((844, 390), (390, 844), (820, 1180)): g.set_viewport_size({'width': w, 'height': h}); g.wait_for_timeout(300); print('돌리기', w, h, g.evaluate("()=>{const c=document.getElementById('cv'),b=document.getElementById('board').getBoundingClientRect();return[c.width,Math.round(b.width)]}"))
    b.close()
print('문제', bad)
