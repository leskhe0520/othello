#!/usr/bin/env python3
"""코치, 돌 세기, 단계 추천, 성적표, 내 실수 문제, 오늘의 문제를 확인한다. python3 test/grow.py [그림 폴더]"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; O = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/grow'); O.mkdir(exist_ok=True); errs = []; CO = json.loads((R/'course/course.json').read_text())
DOTS = "()=>[...document.querySelectorAll('#mk circle')].filter(e=>e.getAttribute('r')=='13').map(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')])"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); c = b.new_context(locale='ko-KR', viewport={'width': 1180, 'height': 820}); g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); U = (R/'docs/index.html').as_uri(); g.goto(U); g.click('[data-m="1"]', timeout=30000); g.click('#homeb'); g.click('[data-v="3"]'); g.click('#start')
    ready = lambda: g.wait_for_function("/내 차례/.test(document.getElementById('say').textContent)||!document.getElementById('coach').hidden||/이겼|졌|비겼/.test(document.getElementById('say').textContent)", timeout=20000)
    def click(x, y): q = g.locator('#board').bounding_box(); g.mouse.click(q['x']+q['width']*x/1000, q['y']+q['height']*y/1030)
    sq = lambda n: (72+107*(n % 8+.5), 72+107*(n//8+.5))
    ready(); g.evaluate("localStorage.setItem('othello.hist','{\"3\":[2,2]}')"); co = 0; undone = 0
    for n in range(80):
        ready(); g.wait_for_timeout(80)
        if g.locator('#coach').is_visible():
            co += 1
            if co == 1: g.wait_for_timeout(300); g.screenshot(path=O/'coach.png'); print('코치:', g.inner_text('#coachText').replace('\n', ' ')); k = g.locator('#log button').count(); g.click('#cRe'); ready(); assert g.locator('#log button').count() == k-1; continue
            g.click('#cGo'); g.wait_for_timeout(200); continue
        if '차례' not in g.inner_text('#say'): break
        d = g.evaluate(DOTS)
        if not d: g.wait_for_timeout(200); continue
        # 귀 가까이를 좋아하는 나쁜 버릇
        d.sort(key=lambda a: min(abs(a[0]-72-107*(i+.5))+abs(a[1]-72-107*(j+.5)) for i in (1, 6) for j in (1, 6))); click(*d[0 if co != 1 or undone else -1]); undone = co >= 1; g.wait_for_timeout(250)
    print('코치 횟수', co, g.inner_text('#say')); g.wait_for_timeout(1900); g.screenshot(path=O/'count.png'); g.wait_for_selector('#end:not([hidden])', timeout=9000); g.screenshot(path=O/'end.png'); assert g.locator('#homeb').is_visible(); print('끝:', g.inner_text('#end').replace('\n', ' ')); assert g.locator('#endLv').is_visible()
    g.click('#endReview'); g.wait_for_selector('#sum:not([hidden])', timeout=90000); g.wait_for_timeout(600); print(g.inner_text('#sum').replace('\n', ' ')); g.locator('#sum').scroll_into_view_if_needed(); g.screenshot(path=O/'sum.png', full_page=True)
    my = g.evaluate("JSON.parse(localStorage.getItem('othello.learn')||'{}').my||[]"); print('내 실수', len(my)); assert my
    g.locator('#sum [data-k=my]').click(); g.wait_for_timeout(300); assert '내 실수' in g.inner_text('#ltitle'); m = my[0]; click(*sq(m['a'])); g.wait_for_timeout(3500); print(m['k'], g.inner_text('#lmsg')); g.screenshot(path=O/'my.png'); assert not g.locator('#lmsg.no').count(); g.click('#lexit'); g.wait_for_timeout(200); assert g.locator('[data-b=my]').count(); g.click('#cclose'); g.click('#hplay')
    # 오늘의 문제: 답을 눌러 셋 다 푼다
    g.click('#day'); g.wait_for_timeout(200)
    for k in range(3):
        for _ in range(12):
            g.wait_for_timeout(300)
            if g.locator('#lmsg.ok').count(): break
            if g.locator('[data-a=hint]').count(): 
                before = g.inner_text('#lmsg') if g.locator('#lmsg').is_visible() else ''
                g.click('[data-a=hint]'); g.wait_for_timeout(500)
                if g.locator('[data-a=hint]').count(): g.click('[data-a=hint]'); g.wait_for_timeout(500)
                t = g.evaluate("()=>{const c=[...document.querySelectorAll('#mk circle')].find(e=>e.getAttribute('fill')=='#0e4fb8');return c&&[+c.getAttribute('cx'),+c.getAttribute('cy')]}"); assert t, g.inner_text('#lesson'); click(*t); g.wait_for_timeout(1500)
        assert g.locator('#lmsg.ok').count(), g.inner_text('#lesson'); g.click('[data-a=next]')
    print(g.inner_text('#ltext')); g.click('[data-a=play]'); g.wait_for_timeout(300); print(g.inner_text('#hday')); assert '1일째' in g.inner_text('#hday'); g.reload(); g.wait_for_timeout(1500); assert '1일째' in g.inner_text('#hday')
    g.click('#hnew'); g.wait_for_timeout(200); g.screenshot(path=O/'dlg.png'); g.click('#lvs [data-v="1"]'); g.click('#start'); g.wait_for_timeout(500); assert '삐약이' in g.inner_text('#top')
    # 시간 제한: 시계가 가고, 다 되면 진다. 기록 내보내기와 불러오기
    g.click('#homeb'); g.click('#hnew'); g.locator('input[name=clock][value="3"]').check(force=True); g.click('#start'); g.wait_for_timeout(2300); t = g.inner_text('#bot time'); print('시계', t, g.inner_text('#top time')); assert t in ('2:58', '2:57')
    g.click('#homeb'); g.wait_for_timeout(1500); g.evaluate("(()=>{const k='othello.game',x=JSON.parse(localStorage[k]);x.clk[0]=1200;localStorage[k]=JSON.stringify(x)})()"); g.reload(); g.click('#hplay', timeout=30000); g.wait_for_selector('#end:not([hidden])', timeout=9000); print(g.inner_text('#end').replace('\n', ' ')); assert '시간이 다' in g.inner_text('#end')
    g.click('#endClose'); g.click('#homeb'); g.click('#hstat'); g.wait_for_timeout(200); g.screenshot(path=O/'stat.png', full_page=True); print('배지', g.inner_text('#bcount'), g.inner_text('#nums').replace('\n', ' '))
    with g.expect_download() as d: g.click('#bkOut')
    f = O/'back.json'; d.value.save_as(f); n = b.new_context(locale='ko-KR', ).new_page(); n.goto(U); n.wait_for_selector('#home:not([hidden])'); n.click('[data-m="1"]'); n.click('#homeb'); n.click('#hstat'); n.set_input_files('#bkIn', f); n.wait_for_timeout(2500); assert '1일째' in n.inner_text('#hday'), n.inner_text('#hday'); print('기록 옮기기 ok')
    m = b.new_context(locale='ko-KR', viewport={'width': 390, 'height': 844}).new_page(); m.goto(U); m.wait_for_timeout(1500); m.click('[data-m="4"]'); m.wait_for_timeout(600); m.screenshot(path=O/'m.png', full_page=True); b.close()
print('오류', errs)
