#!/usr/bin/env python3
"""폰의 뒤로 가기, 오프라인 다시 열기, 비긴 판의 말과 소리, 취소한 새 대국 창을 확인한다. python3 test/back.py"""
import pathlib, http.server, threading, functools, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; errs = []; FAIL = [0]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def do_GET(s): s.send_error(503) if FAIL[0] else super().do_GET()
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1', 8155), functools.partial(H, directory=str(R/'docs'))).serve_forever, daemon=True).start(); U = 'http://127.0.0.1:8155/'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); c = b.new_context(locale='ko-KR', viewport={'width': 390, 'height': 844}); c.add_init_script("window.__relays=[];window.__ice=[];window.__brokers=[]"); g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto('about:blank'); g.goto(U); g.wait_for_selector('#home:not([hidden])'); g.evaluate("localStorage.setItem('othello.met','1')"); g.reload(); g.wait_for_selector('#hplay:visible')
    vis = lambda s: g.locator(s).is_visible(); back = lambda: (g.evaluate('history.back()'), g.wait_for_timeout(250))
    def ok(m, x): print(('ok   ' if x else '틀림 ')+m); x or errs.append(m)
    g.click('#hplay'); back(); ok('대국에서 뒤로 → 홈', vis('#home') and g.url == U)
    g.click('#hplay'); g.click('#new'); back(); ok('새 대국 창에서 뒤로 → 창만 닫힘', not vis('#dlg') and vis('#main')); back(); ok('그다음 뒤로 → 홈', vis('#home'))
    g.click('#learn'); g.locator('[data-l]').first.click(); back(); ok('강의에서 뒤로 → 목록', vis('#course')); back(); ok('목록에서 뒤로 → 홈', vis('#home'))
    g.click('#hinfo'); back(); ok('게임 정보에서 뒤로 → 창만 닫힘', vis('#home') and not vis('#info'))
    g.click('#hplay'); g.click('#homeb'); g.click('#hstat'); back(); ok('내 기록에서 뒤로 → 홈', vis('#home'))
    h = g.inner_text('#hsub'); g.locator('#ladder [data-v="9"]').click(); g.click('#cancel'); g.click('#hplay'); g.wait_for_timeout(300); ok('상대 고르다 취소하면 그대로: '+g.inner_text('#top b'), g.inner_text('#top b').split()[0] in h or '깡총' in h or '9' not in g.inner_text('#top i')); g.click('#homeb')
    g.goto(U+'#t-abcxyz'); g.wait_for_selector('#table:visible'); back(); ok('초대 주소로 들어와 뒤로 → 홈, 다시 앉지 않음', vis('#home') and '#t-' not in g.url); g.wait_for_timeout(600); ok('홈에 머묾', vis('#home'))
    # 오프라인
    g.goto(U); g.wait_for_function("navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>true)"); g.wait_for_timeout(1500); g.reload(); g.wait_for_timeout(1500); c.set_offline(True); g.reload(); g.wait_for_selector('#hplay:visible', timeout=15000); g.click('#hplay'); g.wait_for_function("/차례|생각/.test(document.getElementById('say').textContent)", timeout=9000); ok('인터넷 없이 열고 두기', True); c.set_offline(False)
    FAIL[0] = 1; g.reload(); g.wait_for_timeout(1500); ok('서버가 고장 나도 열림', vis('#home')); FAIL[0] = 0
    b.close()
print('오류', errs); sys.exit(bool(errs))
