#!/usr/bin/env python3
"""훈수대로만 끝까지 두고 복기해, 훈수와 복기와 코치가 서로 다른 말을 하지 않는지 본다. python3 test/trust.py [단계] [그림]"""
import sys, time, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; LV = sys.argv[1] if len(sys.argv) > 1 else '6'; errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_page(locale='ko-KR', viewport={'width': 390, 'height': 844}); g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto((R/'docs/index.html').as_uri()); g.evaluate("lv=>{localStorage.setItem('othello.met','1');localStorage.setItem('othello.cfg',JSON.stringify({level:+lv}))}", LV); g.reload(); g.click('#hplay')
    n = 0; ts = []; stop = time.time()+400
    while time.time() < stop:
        g.wait_for_function("/^(내 차례|.*쉽니다. 내 차례|이겼|졌|비겼)/.test(document.getElementById('say').textContent)||!document.getElementById('coach').hidden", timeout=60000)
        assert g.locator('#coach').is_hidden(), '코치가 훈수를 탓함'
        if g.locator('#hint').is_disabled(): break
        k = g.locator('#log button').count(); t = time.time(); g.click('#hint'); g.wait_for_function("/^훈수/.test(document.getElementById('say').textContent)", timeout=30000); ts.append(time.time()-t); n += 1
        r = g.evaluate("(()=>{const c=[...document.querySelectorAll('#mk path')].pop().previousElementSibling;return[+c.getAttribute('cx'),+c.getAttribute('cy')]})()"); q = g.locator('#board').bounding_box()
        g.mouse.click(q['x']+q['width']*r[0]/1000, q['y']+q['height']*r[1]/1030); g.wait_for_function("k=>document.querySelectorAll('#log button').length>k", arg=k); g.wait_for_timeout(300)
    print(f'훈수 {n}번, 평균 {sum(ts)/n:.1f}초, 가장 오래 {max(ts):.1f}초.', g.inner_text('#say')); g.wait_for_selector('#end:not([hidden])', timeout=15000)
    t = time.time(); g.click('#endReview'); g.wait_for_selector('#sum:not([hidden])', timeout=200000); print('복기 %.0f초' % (time.time()-t)); print(g.inner_text('#sum'))
    m = g.evaluate("[...document.querySelectorAll('#log button:not(.w) em')].map(e=>e.parentNode.textContent)"); print('훈수로 둔 수 가운데 복기가 나무란 것', m, '오류', errs)
    if len(sys.argv) > 2: g.screenshot(path=sys.argv[2], full_page=True)
    b.close(); sys.exit(bool(errs) or any('✕' in x for x in m))
