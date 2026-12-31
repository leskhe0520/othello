#!/usr/bin/env python3
"""실제 브라우저로 대국, 무르기, 추천, 복기, 기보함, 강의, 문제, 함께 두기를 확인한다. python3 test/ui.py [그림 폴더]
   함께 두기: NODE_PATH=<aedes ws 설치한 곳> node test/fake_broker.js 를 먼저 켠다"""
import pathlib, sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; O = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ot'+'ui'); O.mkdir(exist_ok=True); errs = []
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1', 8123), functools.partial(H, directory=str(R/'docs'))).serve_forever, daemon=True).start(); U = 'http://127.0.0.1:8123/'
def at(pg, c): b = pg.locator('#board').bounding_box(); return b['x']+b['width']*(72+107*('abcdefgh'.index(c[0])+.5))/1000, b['y']+b['height']*(72+107*(int(c[1])-.5))/1030
def tap(pg, c): pg.mouse.click(*at(pg, c))
moves = lambda pg: pg.locator('#log button').count()
say = lambda pg: pg.inner_text('#say')
def enter(pg):
    pg.wait_for_function("!document.getElementById('home').hidden", timeout=30000)
    pg.evaluate("localStorage.getItem('othello.met')||localStorage.setItem('othello.met','1')"); pg.reload(); pg.wait_for_function("!document.getElementById('home').hidden", timeout=30000); pg.click('#hplay')
def home(pg):
    if pg.locator('#homeb').is_visible(): pg.click('#homeb')
def mine(pg): pg.wait_for_function("/내 차례|이겼|졌|비겼/.test(document.getElementById('say').textContent)", timeout=30000)
def new(pg, **k):
    pg.click('#new')
    for a, v in k.items():
        if a == 'level': pg.locator('#level').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}', v)
        else: pg.locator(f'input[name={a}][value="{v}"]').check(force=True)
    pg.wait_for_timeout(100); pg.screenshot(path=O/'dlg.png'); pg.click('#start')
def watch(pg): pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text and 'WebSocket' not in m.text else None)
GAME = 'f5 d6 c3 d3 c4 f4 f6 f3 e6 e7 d7 c5 b6 d8 c6 c7 d2 b5 a5 a6 a7 g5 e3 b4 c8 g6 g4 c2 e8 d1 f7 e2 g3 h4 f1 e1 f2 g1 b1 f8 g8 b3 h6 a4 h5 a3 b7 a8 h7 g7 h8 h3 c1 h2 h1 g2 a2 b2 a1 b8'.split()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(locale='ko-KR', viewport={'width': 1280, 'height': 860}); watch(pg); pg.goto(U); enter(pg); mine(pg); pg.wait_for_timeout(600); pg.screenshot(path=O/'a.png')
    tap(pg, 'f5'); pg.wait_for_timeout(280); pg.screenshot(path=O/'flip.png'); pg.wait_for_function("document.querySelectorAll('#log button').length==2"); mine(pg); pg.click('#undo'); assert moves(pg) == 0; print('무르기 ok')
    tap(pg, 'a1'); print(say(pg)); assert moves(pg) == 0
    pg.click('#hint'); pg.wait_for_function("/훈수/.test(document.getElementById('say').textContent)"); print(say(pg))
    pg.locator('#o-arrows').check(); tap(pg, 'f5'); pg.wait_for_function("document.querySelectorAll('#log button').length==2"); pg.wait_for_selector('#recs button', timeout=15000); pg.wait_for_timeout(500); pg.click('#recs button'); pg.wait_for_selector('#tip .var', timeout=15000); pg.screenshot(path=O/'tip.png'); print(pg.inner_text('#tip')); pg.locator('#tip [data-x]').click(); pg.locator('#o-arrows').uncheck()
    # 정해진 기보를 붙여 넣고 끝까지 복기
    home(pg); pg.click('#open'); pg.locator('#lib summary').click(); pg.fill('#paste', ''.join(GAME)); pg.click('#pasteGo'); pg.wait_for_timeout(400); print('기보', moves(pg)); pg.click('[data-n=last]'); pg.wait_for_timeout(900); print(say(pg)); pg.screenshot(path=O/'last.png')
    import time; t = time.time(); pg.click('#review'); pg.wait_for_selector('#graph:not([hidden])', timeout=120000); print('복기 %.1f초' % (time.time()-t)); pg.wait_for_timeout(900); pg.screenshot(path=O/'review.png')
    for i in range(6):
        print('-', say(pg), pg.inner_text('#whyText').replace('\n', ' '))
        if pg.locator('#nextBad').is_disabled(): break
        pg.click('#nextBad'); pg.wait_for_timeout(200)
    if pg.locator('#seeGood').is_visible(): pg.click('#seeGood'); pg.wait_for_timeout(3200); pg.screenshot(path=O/'line.png'); pg.click('#lineBack')
    pg.click('#back'); mine(pg)
    # 둘이서 끝까지
    new(pg, mode='duo', hand='0'); n = 0
    while n < 80:
        r = pg.evaluate("(()=>{const c=[...document.querySelectorAll('#ov circle')].filter(e=>e.getAttribute('r')=='13');return c.length?[+c[0].getAttribute('cx'),+c[0].getAttribute('cy')]:null})()")
        if not r: break
        q = pg.locator('#board').bounding_box(); pg.mouse.click(q['x']+q['width']*r[0]/1000, q['y']+q['height']*r[1]/1030); pg.wait_for_timeout(25); n += 1
    print('둘이서', n, say(pg)); pg.wait_for_selector('#end:not([hidden])', timeout=8000); pg.wait_for_timeout(700); pg.screenshot(path=O/'end.png'); pg.click('#endClose')
    pg.select_option('#o-skin', 'jade'); new(pg, mode='ai', hand='2', level=2); mine(pg); pg.wait_for_timeout(500); pg.screenshot(path=O/'jade.png'); pg.reload(); pg.click('#hplay'); mine(pg); assert '2' in pg.inner_text('#top'); pg.select_option('#o-skin', 'felt')
    # 강의 전부: 정답을 눌러 끝까지
    CO = pg.evaluate("JSON.parse(document.getElementById('course-data').textContent)"); co = lambda n: 'abcdefgh'[n % 8]+str(n//8+1)
    home(pg); pg.click('#learn'); pg.screenshot(path=O/'course.png', full_page=True); wrong = 0
    for part in CO['parts']:
        for l in part['L']:
            pg.click(f"[data-l={l['id']}]"); st = [x for s in l['s'] for x in (s.get('set') and [{'pz': z} for z in s['set']] or [s])]
            for k, s in enumerate(st):
                assert pg.inner_text('#lcount') == f'{k+1}/{len(st)}', (l['id'], k, pg.inner_text('#lcount'))
                if s.get('k') == 'f': tap(pg, co(s['a'][0])); pg.wait_for_timeout(120); assert '정답' in pg.inner_text('#lmsg'), (l['id'], pg.inner_text('#lmsg'))
                if s.get('k') == 'f' and l['id'] in ('xsq', 'stable', 'wall', 'wedge', 'parity', 'flip'): pg.wait_for_timeout(900); pg.screenshot(path=O/f"l-{l['id']}.png")
                if s.get('p'): 
                    for _ in s['p']: pg.click('[data-a=adv]')
                if s.get('pz') and k == 0:
                    z = CO['P'][s['pz'][0]][s['pz'][1]]; bad = next(m for m in range(64) if m != z['a'] and pg.evaluate(f"[...document.querySelectorAll('#ov circle')].some(e=>e.getAttribute('r')=='13'&&Math.abs(e.getAttribute('cx')-{72+107*(m%8+.5)})<1&&Math.abs(e.getAttribute('cy')-{72+107*(m//8+.5)})<1)"))
                    tap(pg, co(bad)); pg.wait_for_selector('#lmsg.no', timeout=15000); print(l['id'], '틀리면:', pg.inner_text('#lmsg')); pg.click('[data-a=retry]'); tap(pg, co(z['a'])); pg.wait_for_timeout(2500); print('  맞으면:', pg.inner_text('#lmsg')); 
                pg.click('[data-a=next]')
            pg.click('[data-a=home]')
    print(pg.inner_text('#cstat')); pg.click('[data-b=e8]'); pg.wait_for_timeout(300); pg.click('[data-a=answer]'); pg.wait_for_timeout(4000); pg.screenshot(path=O/'pz.png'); print(pg.inner_text('#lmsg')); pg.click('#lexit'); pg.click('[data-o="50"]'); pg.click('[data-a=auto]'); pg.wait_for_timeout(4000); pg.screenshot(path=O/'op.png'); pg.click('#lexit'); pg.click('#cclose'); pg.click('#hplay'); mine(pg); print('강의 ok')
    # 휴대폰
    m = b.new_context(locale='ko-KR', viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2).new_page(); watch(m); m.goto(U); enter(m); mine(m); m.wait_for_timeout(500); m.touchscreen.tap(*at(m, 'f5')); m.wait_for_function("document.querySelectorAll('#log button').length==2"); mine(m); m.wait_for_timeout(500); m.screenshot(path=O/'m.png'); print('가로 넘침', m.evaluate('document.documentElement.scrollWidth-innerWidth')); m.locator('#set').evaluate('e=>e.open=true'); home(m); m.click('#learn'); m.click('[data-l=xsq]'); m.click('[data-a=next]'); m.wait_for_timeout(300); m.screenshot(path=O/'m-l.png')
    # 함께 두기
    if len(sys.argv) > 2:
        C = []
        for i in range(3):
            c = b.new_context(locale='ko-KR', viewport={'width': 1100, 'height': 800}); c.add_init_script("window.__relays=[];window.__ice=[];window.__brokers=['ws://127.0.0.1:%s']" % sys.argv[2]); g = c.new_page(); watch(g); C.append(g)
        A, B, V = C
        for i, g in enumerate(C[:2]): g.goto(U+'#t-abcdef'); g.wait_for_selector('#table:not([hidden])')
        A.wait_for_function("!document.getElementById('tgo').disabled", timeout=20000); A.screenshot(path=O/'net0.png'); A.click('#tgo'); B.wait_for_function("/차례/.test(document.getElementById('say').textContent)&&/두는 중/.test(document.getElementById('tstat').textContent)", timeout=10000)
        V.goto(U+'#t-abcdef'); seq = ['f5', 'd6', 'c3', 'd3', 'c4', 'f4']
        for i, mv in enumerate(seq):
            g = next(x for x in (A, B) if '내 차례' in say(x)); tap(g, mv)
            for x in (A, B): x.wait_for_function(f"document.querySelectorAll('#log button').length=={i+1}", timeout=8000)
            A.wait_for_timeout(900)
        V.wait_for_function("document.querySelectorAll('#log button').length==6", timeout=12000); print('구경', V.inner_text('#tstat'), say(V)); B.reload(); B.wait_for_function("document.querySelectorAll('#log button').length==6", timeout=15000); print('새로 고침 뒤 이어짐'); A.click('#emo button'); B.wait_for_function("/잘 부탁/.test(document.getElementById('say').textContent)", timeout=8000); B.screenshot(path=O/'net.png')
        g = next(x for x in (A, B) if '내 차례' in say(x) or x.locator('#bot.on').count()); g.click('#resign'); g.click('#resign'); (B if g is A else A).wait_for_function("/이겼/.test(document.getElementById('say').textContent)", timeout=8000); A.wait_for_timeout(1500); A.screenshot(path=O/'net-end.png'); A.click('#endNew'); B.wait_for_function("document.querySelectorAll('#log button').length==0", timeout=8000); print('한 판 더 ok'); A.click('#tout'); A.wait_for_selector('#home:not([hidden])'); print('함께 두기 ok')
    b.close()
print('오류', errs)
