#!/usr/bin/env python3
"""설명 카드, 훈수, 복기가 화면에 쓴 숫자를 엔진으로 처음부터 다시 계산해 맞춰 본다. python3 test/words.py [판 수]"""
import json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; N = int(sys.argv[1]) if len(sys.argv) > 1 else 8; errs = []; bad = []; done = [0, 0, 0]
JS = r"""const fs=require('fs'),D=process.argv[1]+'/';const X=new Function(fs.readFileSync(D+'web/rules.js','utf8')+fs.readFileSync(D+'web/brain.js','utf8')+';return{loadEngine,START,legals,applyMove,turnAfter,toBits,flipBits,outcome}')();
X.loadEngine(fs.readFileSync(D+'engine/engine.wasm')).then(e=>{const rl=require('readline').createInterface({input:process.stdin});rl.on('line',l=>{const q=JSON.parse(l);let b=X.START(),c=0;
 if(q.make){const m=[];while(c!=null&&b.filter(x=>x==null).length>q.make){const L=X.legals(b,c),n=Math.random()<.4?L[Math.random()*L.length|0]:e.run({...X.toBits(b,c),fl:X.flipBits(b,c),lv:5}).best;m.push(n);b=X.applyMove(b,n,c).b;c=X.turnAfter(b,c)}return console.log(JSON.stringify({m,c}))}
 for(const n of q.m){const a=X.applyMove(b,n,c);if(!a)return console.log('{"err":1}');b=a.b;c=X.turnAfter(b,c)}
 if(c==null)return console.log(JSON.stringify({black:X.outcome(b)}));e.clear();const r=e.go({...X.toBits(b,c),all:0,depth:12,end:60});console.log(JSON.stringify({black:r.top[0].v*(c?-1:1),c}))})})"""
eng = subprocess.Popen(['node', '-e', JS, str(R)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
def ask(o): eng.stdin.write(json.dumps(o)+'\n'); eng.stdin.flush(); return json.loads(eng.stdout.readline())
sq = lambda t: 'abcdefgh'.index(t[0])+8*(int(t[1])-1)
def said(t):  # '3돌 이깁니다' → 3
    m = re.search(r'(\d+)돌 (이김|이깁|짐|집니다|지지만)', t)
    return None if not m and not re.search('비김|비깁', t) else 0 if not m else int(m[1])*(1 if m[2].startswith('이') else -1)
def check(kind, k, got, moves, me, text):
    done[k] += 1; v = ask({'m': moves})['black']*(-1 if me else 1)
    if got != v: bad.append((kind, got, v, text[:120]))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for k in range(N):
        while True:
            d = ask({'make': [12, 16, 19, 21][k % 4]})
            if d['c'] is not None: break
        g = b.new_context(locale='ko-KR', viewport={'width': 1300, 'height': 900}).new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.goto((R/'docs/index.html').as_uri())
        g.evaluate("s=>{localStorage.setItem('othello.met','1');localStorage.setItem('othello.opt','{\"arrows\":true}');localStorage.setItem('othello.game',JSON.stringify(s))}", dict(v=1, mode='ai', level=3, me=d['c'], hand=0, moves=d['m'], ev=[], top=[])); g.reload(); g.click('#hplay')
        g.wait_for_function("/끝까지 읽어 확인/.test(document.getElementById('recs').textContent)", timeout=30000) if d['m'].__len__() > 40 else g.wait_for_timeout(9000)
        for i in range(min(3, g.locator('#recs button').count())):
            g.locator('#recs button').nth(i).click(); g.wait_for_function("!/읽고 있습니다/.test(document.getElementById('tip').textContent)", timeout=15000); m = sq(g.inner_text('#tip h2').split()[-1]); pc = g.inner_text('#tip .pc')
            if '끝까지 읽었습니다' in pc: check('카드', 0, said(pc), d['m']+[m], d['c'], pc)
            for t in g.locator('#tip .var').all_inner_texts():
                r = re.findall(r'([a-h][1-8])에 둡니다', t)
                if '끝까지 두면' in t: check('응수', 1, said(t.split('끝까지 두면')[-1]), d['m']+[m, sq(r[0])], d['c'], t)
            g.click('#tip [data-x]')
        if len(d['m']) > 44:
            # 끝까지 아무렇게나 둔 뒤 복기의 확정 값을 맞춰 본다
            g.evaluate("()=>{const s=JSON.parse(localStorage.getItem('othello.game'));s.mode='duo';localStorage.setItem('othello.game',JSON.stringify(s))}"); g.reload(); g.click('#hplay'); g.wait_for_timeout(300)
            while '차례' in g.inner_text('#say'):
                n = g.locator('#log button').count(); q = g.locator('#board').bounding_box(); L = g.evaluate("()=>{const a=document.getElementById('mk').querySelectorAll('circle');return[...a].filter(e=>+e.getAttribute('r')>=13).map(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')])}")
                if not L: g.wait_for_timeout(200); continue
                x, y = L[n*7 % len(L)]; g.mouse.click(q['x']+q['width']*x/1000, q['y']+q['height']*y/1030); g.wait_for_timeout(120)
            g.wait_for_selector('#end:not([hidden])', timeout=15000); g.click('#endReview'); g.wait_for_selector('#sum:not([hidden])', timeout=120000); G = json.loads(g.evaluate("localStorage.getItem('othello.game')")); col = [0]
            for i, r in enumerate(G['rv']):
                if r and r['x'] and i > len(G['moves'])-16:
                    done[2] += 2; pre = ask({'m': G['moves'][:i-1]}); s = -1 if pre['c'] else 1; post = ask({'m': G['moves'][:i]})['black']*s
                    if abs(pre['black']*s-r['v']) > .01: bad.append(('복기 최선', r['v'], pre['black']*s, i))
                    if abs(post-(r['v']-r['loss'])) > .01: bad.append(('복기 둔 수', r['v']-r['loss'], post, i))
                    if abs(ask({'m': G['moves'][:i-1]+[r['best']]})['black']*s-r['v']) > .01: bad.append(('복기 추천', i))
        g.context.close(); print(k+1, '빈칸', 60-len(d['m']), done, bad, flush=True)
    b.close()
print('카드 %d, 응수 %d, 복기 %d개 확인, 틀린 것 %d' % (*done, len(bad)), '오류', errs); sys.exit(bool(bad or errs))
