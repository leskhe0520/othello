#!/usr/bin/env python3
"""함께 두기를 끝까지: 새로 고침, 구경, 기권과 착수 엇갈림, 한 판 더. 먼저 fake_broker.js를 켠다. python3 test/net.py <포트>"""
import sys, pathlib, http.server, threading, functools, random
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; PORT = sys.argv[1]; errs = []; rnd = random.Random(5)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1', 8133), functools.partial(H, directory=str(R/'docs'))).serve_forever, daemon=True).start(); U = 'http://127.0.0.1:8133/#t-testab%d' % rnd.randrange(999)
DOTS = "()=>[...document.querySelectorAll('#mk circle')].filter(e=>e.getAttribute('r')=='13').map(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')])"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def join():
        c = b.new_context(locale='ko-KR', viewport={'width': 1000, 'height': 760}); c.add_init_script("window.__relays=[];window.__ice=[];window.__brokers=['ws://127.0.0.1:%s']" % PORT); g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.goto(U); return g
    n = lambda g: g.locator('#log button').count(); say = lambda g: g.inner_text('#say')
    def seq(g): return [x.strip() for x in g.locator('#log button').all_inner_texts()]
    def click(g, x, y): q = g.locator('#board').bounding_box(); g.mouse.click(q['x']+q['width']*x/1000, q['y']+q['height']*y/1030)
    A, B = join(), join(); A.wait_for_selector('#tgo:not([disabled])', timeout=20000); A.click('#tgo'); B.wait_for_function("/차례/.test(document.getElementById('say').textContent)", timeout=9000)
    def turn():
        for _ in range(150):
            for g in (A, B):
                if '내 차례' in say(g) and g.evaluate(DOTS): return g
            if '이겼' in say(A)+say(B) or '졌' in say(A) or '비겼' in say(A) or '세어' in say(A)+say(B): return None
            A.wait_for_timeout(60)
        raise AssertionError('차례가 안 옴: '+say(A)+' / '+say(B))
    C = None; k = 0
    while (g := turn()):
        click(g, *rnd.choice(g.evaluate(DOTS))); k += 1; o = B if g is A else A; o.wait_for_function("k=>document.querySelectorAll('#log button').length>=k", arg=n(g), timeout=9000)
        if k == 8: B.reload(); B.wait_for_function("document.querySelectorAll('#log button').length==8", timeout=20000); print('새로 고친 뒤 이어짐')
        if k == 14: C = join(); C.wait_for_function("document.querySelectorAll('#log button').length>=14", timeout=20000); print('구경:', C.inner_text('#tstat'))
    A.wait_for_selector('#end:not([hidden])', timeout=20000); B.wait_for_selector('#end:not([hidden])', timeout=20000); C.wait_for_timeout(1500)
    assert seq(A) == seq(B) == seq(C), '기보가 다름'; print(k, '수, 셋의 기보가 같음.', say(A), '/', say(B), '/', say(C))
    A.click('#endNew'); B.wait_for_function("document.querySelectorAll('#log button').length==0", timeout=9000); print('한 판 더 ok')
    for _ in range(5): g = turn(); m = n(g); click(g, *rnd.choice(g.evaluate(DOTS))); o = B if g is A else A; o.wait_for_function("k=>document.querySelectorAll('#log button').length>k", arg=m, timeout=9000)
    g = turn(); o = B if g is A else A; o.click('#resign'); d = rnd.choice(g.evaluate(DOTS)); q = g.locator('#board').bounding_box()
    o.evaluate("document.getElementById('resign').click()"); click(g, *d)      # 기권과 착수가 거의 동시에
    o.wait_for_timeout(5000); print('엇갈린 기권:', say(g), '/', say(o)); assert '이겼' in say(g) and '졌' in say(o)
    print('오류', errs); b.close(); sys.exit(bool(errs))
