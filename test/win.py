#!/usr/bin/env python3
"""이기는 판을 마무리해 승리 연출, 배지, 기록을 확인한다. python3 test/win.py <거의 끝난 판.json> [그림 폴더]"""
import pathlib, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; O = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/win'); O.mkdir(exist_ok=True); errs = []; U = (R/'docs/index.html').as_uri()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_context(locale='ko-KR', viewport={'width': 1180, 'height': 820}).new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.goto(U); g.wait_for_selector('#home:not([hidden])', timeout=30000)
    g.evaluate("([a,o])=>{localStorage['othello.game']=a;localStorage['othello.opt']=JSON.stringify({skin:'wood'});localStorage['othello.hist']='{\"7\":[0,0]}'}", [open(sys.argv[1]).read(), 0]); g.reload(); g.click('#hplay', timeout=30000); g.wait_for_timeout(700); g.screenshot(path=O/'wood.png')
    for _ in range(12):
        if '차례' not in g.inner_text('#say') or g.locator('#end').is_visible(): break
        d = g.evaluate("()=>{const e=[...document.querySelectorAll('#mk circle')].find(e=>e.getAttribute('r')=='13');return e&&[+e.getAttribute('cx'),+e.getAttribute('cy')]}")
        if d: q = g.locator('#board').bounding_box(); g.mouse.click(q['x']+q['width']*d[0]/1000, q['y']+q['height']*d[1]/1030)
        g.wait_for_timeout(1500)
        if g.locator('#coach').is_visible(): g.click('#cGo')
    g.wait_for_selector('#end:not([hidden])', timeout=9000); g.wait_for_timeout(500); g.screenshot(path=O/'win.png'); print(g.inner_text('#end').replace('\n', ' '), '|', g.inner_text('#medal').replace('\n', ' ')); g.click('#endReview'); g.wait_for_selector('#sum:not([hidden])', timeout=90000); print(g.inner_text('#sum').replace('\n', ' ')); g.select_option('#o-skin', 'night'); g.wait_for_timeout(500); g.screenshot(path=O/'night.png')
    g.click('#homeb'); g.wait_for_timeout(800); g.screenshot(path=O/'home.png'); g.click('#hstat'); print(g.inner_text('#bcount')); g.screenshot(path=O/'stat.png', full_page=True); b.close()
print('오류', errs)
