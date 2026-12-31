#!/usr/bin/env python3
"""보이는 것을 아무거나 누르며 오류, 멈춤, 빈 화면을 찾는다. python3 test/monkey.py [씨앗] [초] [폭] [높이]"""
import sys, time, random, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; seed, secs, W, H = [int(x) for x in ((sys.argv[1:5]+['1', '90', '1180', '820'][len(sys.argv)-1:]))]; rnd = random.Random(seed); errs = []; log = []
PICK = """()=>{const d=document.querySelector('dialog[open]'),r=d||document;return[...r.querySelectorAll('button,summary,input,select')].filter(e=>{const b=e.getBoundingClientRect();return b.width>2&&b.height>2&&!e.disabled&&!e.closest('[hidden]')&&!['file'].includes(e.type)&&!e.closest('.lang')}).length}"""
CLICK = """k=>{const d=document.querySelector('dialog[open]'),r=d||document,a=[...r.querySelectorAll('button,summary,input,select')].filter(e=>{const b=e.getBoundingClientRect();return b.width>2&&b.height>2&&!e.disabled&&!e.closest('[hidden]')&&!['file'].includes(e.type)&&!e.closest('.lang')}),e=a[k];if(!e)return'';if(e.tagName=='SELECT'){e.selectedIndex=k%e.options.length;e.dispatchEvent(new Event('change',{bubbles:true}))}else e.click();return(e.id||JSON.stringify(e.dataset)||'')+' '+(e.textContent||'').slice(0,14)}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_page(locale='ko-KR', viewport={'width': W, 'height': H})
    def err(e): errs.append((str(e)[:300], (e.stack or '')[-300:], log[-8:]))
    g.on('pageerror', err); g.on('dialog', lambda d: d.dismiss()); g.goto((R/'docs/index.html').as_uri()); L = sys.argv[5] if len(sys.argv) > 5 else ''
    if L: g.evaluate("l=>localStorage.setItem('othello.lang',JSON.stringify(l))", L); g.reload()
    g.wait_for_timeout(800); t = time.time(); n = 0
    while time.time()-t < secs and len(errs) < 3:
        n += 1; z = rnd.random()
        try:
            if z < .45 and g.locator('#board').is_visible() and not g.locator('dialog[open]').count():
                q = g.locator('#board').bounding_box(); d = g.evaluate("()=>[...document.querySelectorAll('#mk circle')].filter(e=>e.getAttribute('r')=='13').map(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')])")
                x, y = rnd.choice(d) if d and rnd.random() < .9 else (rnd.random()*1000, rnd.random()*1000); g.mouse.click(q['x']+q['width']*x/1000, q['y']+q['height']*y/1030); log.append(f'판 {x:.0f},{y:.0f}')
            elif z < .93: log.append(g.evaluate(CLICK, rnd.randrange(max(1, g.evaluate(PICK)))))
            elif z < .95: g.evaluate('history.state?.deep&&history.back()'); log.append('뒤로')
            elif z < .97: k = rnd.choice(['Escape', 'ArrowLeft', 'ArrowRight', 'Enter', 'Tab']); g.keyboard.press(k); log.append(k)
            elif z < .98: g.reload(); log.append('새로 고침'); g.wait_for_timeout(500)
            else: w = rnd.choice([(390, 844), (844, 390), (W, H), (820, 1180)]); g.set_viewport_size({'width': w[0], 'height': w[1]}); log.append(str(w))
        except Exception as e: errs.append(('시험이 멈춤 '+str(e)[:200], '', log[-8:])); break
        g.wait_for_timeout(rnd.choice([0, 10, 60, 300, 900]))
        if L and (x := g.evaluate("()=>{const o=[...__missed],w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())if(/[가-힣]/.test(n.data)&&!n.parentElement.closest('script,style,option'))o.push(n.data);return o}")) and L == g.evaluate("JSON.parse(localStorage.getItem('othello.lang'))"): errs.append(('한국어가 남음', str(x)[:300], log[-6:]))
        if not g.evaluate("['home','main','course','stat'].filter(i=>!document.getElementById(i).hidden).length==1"): errs.append(('화면이 하나가 아님', '', log[-8:]))
    # 끝난 뒤에도 새 판을 정상으로 둘 수 있어야 한다
    if not errs:
        if g.locator('dialog[open]').count(): g.keyboard.press('Escape')
        for i in ('#homeb', '#cclose', '#sclose'):
            if g.locator(i).is_visible(): g.click(i); break
        if g.locator('#lexit').is_visible(): g.click('#lexit'); g.click('#cclose')
        try: g.wait_for_selector('#home:not([hidden])', timeout=4000); g.locator('#ladder [data-v="1"]').click(); g.locator('#start').click(); g.wait_for_function("document.querySelector('.who.on')", timeout=8000)
        except Exception as e: errs.append(('마지막에 새 판을 못 엶 '+str(e)[:200], '', log[-8:]))
    print(f'씨앗 {seed} {W}x{H}: {n}번 누름, 오류 {len(errs)}'); [print('  ', *e) for e in errs]; b.close(); sys.exit(bool(errs))
