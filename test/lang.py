#!/usr/bin/env python3
"""말마다 모든 화면과 강의를 끝까지 넘기며 옮기지 않은 글, 넘치는 글자를 찾는다. python3 test/lang.py [말] [그림 폴더]"""
import sys, json, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; U = (R/'docs/index.html').as_uri(); bad = set(); seen = set(); only = sys.argv[1] if len(sys.argv) > 1 else ''; out = sys.argv[2] if len(sys.argv) > 2 else ''
LOOK = r"""()=>{const o=[...(window.__missed||[])].map(x=>'사전에 없음 '+x);const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const e=n.parentElement;if(/[가-힣]/.test(n.data)&&!e.closest('script,style,option'))o.push('한국어 '+n.data.trim().slice(0,60))}
for(const e of document.querySelectorAll('[aria-label],[title],[placeholder]'))for(const a of['aria-label','title','placeholder'])if(/[가-힣]/.test(e.getAttribute(a)||''))o.push('한국어 '+a+' '+e.getAttribute(a));
for(const e of document.querySelectorAll('button,summary,h1,h2,h3,.chk,.seg label,.pick,th,#seats div,.who b')){const r=e.getBoundingClientRect();if(!r.width||e.closest('#liblist')||e.closest('[hidden]')||e.closest('.who'))continue;const g=document.createRange();g.selectNodeContents(e);const t=g.getBoundingClientRect();if(t.right>r.right+1.5||t.left<r.left-1.5||t.bottom>r.bottom+3&&!/^H/.test(e.tagName))o.push(`넘침 ${innerWidth}: ${e.textContent.trim().slice(0,50)}`)}
if(document.documentElement.scrollWidth>innerWidth+1)o.push('가로로 넘침 '+innerWidth);return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # 기기 언어에 따른 첫 선택과 바꾼 뒤 기억하기
    if not only:
        for loc, want in (('ko-KR', 'ko'), ('en-AU', 'en'), ('ja-JP', 'ja'), ('zh-CN', 'zh'), ('zh-TW', 'zh'), ('de-DE', 'en'), ('pt-BR', 'en')):
            c = b.new_context(locale=loc); g = c.new_page(); g.goto(U); got = g.input_value('#foot [data-lang]'); print(loc, got); got == want or bad.add(f'{loc} → {got}')
            if loc == 'de-DE':
                g.select_option('#foot [data-lang]', 'ja'); g.wait_for_function("document.documentElement.lang=='ja-JP'"); g.reload(); assert g.inner_text('#card h1') == 'リバーシ'; g.click('[data-m="1"]'); g.locator('#set summary').click() if not g.locator('#opts [data-lang]').is_visible() else 0; g.select_option('#opts [data-lang]', 'ko'); g.wait_for_function("document.documentElement.lang=='ko-KR'"); print('바꾸고 기억하기 ok')
            c.close()
    for L in ([only] if only else ['en', 'ja', 'zh']):
        c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.on('pageerror', lambda e: bad.add('오류 '+str(e))); g.goto(U)
        lib = [dict(id='a', b='나', w='몽실이 (3단계)', res='흑 승 40:24', r=1, event='내 대국', date='', file='', hand=0, moves=[37, 43, 18], at=2), dict(id='b', b='흑', w='백', res='두는 중', r=0, event='친선', date='', file='붙여넣은 기보', hand=0, moves=[37, 43], at=1)]
        g.evaluate("([l,x])=>{const s=(k,v)=>localStorage.setItem('othello.'+k,JSON.stringify(v));s('lang',l);s('met',1);s('lib',x);s('rec',{1:[3,1,2],2:[1,0,0]});s('hist',{1:[0,0,0]});s('best',{run:3,big:12});s('opt',{sound:false})}", [L, lib]); g.reload(); n0 = len(bad)
        def look(w=''):
            for x in g.evaluate(LOOK):
                if (L, x) not in seen: seen.add((L, x)); bad.add(f'{L} {w} {x}')
        def sizes(w):
            for s in ((320, 568), (390, 844), (844, 390), (820, 1180), (1280, 800)):
                g.set_viewport_size({'width': s[0], 'height': s[1]}); g.wait_for_timeout(120); look(w)
                if out and s[0] in (390, 1280): g.screenshot(path=f'{out}/{L}_{w}_{s[0]}.png', full_page=s[0] == 390)
            g.set_viewport_size({'width': 390, 'height': 844})
        sizes('home'); g.click('#hstat'); sizes('stat'); g.click('#sclose'); g.click('#hinfo'); sizes('info'); g.click('#ix'); g.click('#hnew'); sizes('dlg'); g.locator('[data-k=hand] label').nth(2).click(); g.locator('[data-k=mode] label').nth(1).click(); look('dlg2'); g.click('#cancel')
        g.click('#open'); sizes('lib'); g.click('[data-o=a]'); g.wait_for_timeout(200); g.click('#nav [data-n=last]'); look('view'); g.click('#homeb'); g.click('#net'); sizes('net'); g.click('#nx')
        g.click('#learn'); sizes('course'); ids = g.evaluate("[...document.querySelectorAll('#parts [data-l]')].map(e=>e.dataset.l).filter((x,i,a)=>x&&a.indexOf(x)==i)")
        steps = 0
        for i in ids:
            g.locator(f'#parts [data-l={i}]').click()
            for _ in range(40):
                steps += 1; look('강의 '+i)
                a = lambda k: g.locator(f'#lbtn [data-a={k}]')
                if a('hint').count() and steps % 3 == 0: a('hint').click(); look('힌트 '+i); a('hint').click(); look('힌트2 '+i)
                if a('answer').count():
                    a('answer').click(); g.wait_for_timeout(60); look('정답 '+i)
                elif a('adv').count(): a('adv').click(); look('한 수 '+i)
                if not a('next').count(): break
                a('next').click()
            g.click('#lexit')
        for k in range(g.locator('#books button').count()): g.locator('#books button').nth(k).click(); g.locator('#lbtn [data-a=answer]').click(); g.wait_for_timeout(200); look('문제집'); g.click('#lexit')
        for k in range(0, 58, 3):
            g.locator('#ops button').nth(k).click()
            for _ in range(3): look('정석'); g.locator('#lbtn [data-a=next]').click()
            g.click('#lexit')
        print(L, f'강의 {len(ids)}개, {steps}단계 확인, 문제 {len(bad)-n0}'); c.close()
    b.close()
for x in sorted(bad): print(x)
sys.exit(bool(bad))
