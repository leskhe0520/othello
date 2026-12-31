#!/usr/bin/env python3
"""강의의 모든 풀기 단계에서 틀린 자리를 하나 눌러 설명을 보고, 다시 두기로 돌아와 정답을 맞힌다. python3 test/learn.py [그림 폴더]"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; O = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/learn'); O.mkdir(exist_ok=True); errs = []; CO = json.loads((R/'course/course.json').read_text()); co = lambda n: 'abcdefgh'[n % 8]+str(n//8+1)
RL = """([b,c])=>{const D=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],B=[...b].map(x=>x=='X'?0:x=='O'?1:null),o=[];for(let s=0;s<64;s++){if(B[s]!=null)continue;for(const[dx,dy]of D){let x=s%8+dx,y=(s>>3)+dy,k=0;while(x>=0&&y>=0&&x<8&&y<8&&B[y*8+x]===1-c){k++;x+=dx;y+=dy}if(k&&x>=0&&y>=0&&x<8&&y<8&&B[y*8+x]===c){o.push(s);break}}}return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); c = b.new_context(locale='ko-KR', viewport={'width': 1180, 'height': 800}, reduced_motion='reduce'); g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.goto((R/'docs/index.html').as_uri()); g.click('#learn', timeout=30000)
    def tap(n): q = g.locator('#board').bounding_box(); g.mouse.click(q['x']+q['width']*(72+107*(n % 8+.5))/1000, q['y']+q['height']*(72+107*(n//8+.5))/1030)
    N = 0
    for part in CO['parts']:
        for l in part['L']:
            g.click(f"[data-l={l['id']}]"); st = [x for s in l['s'] for x in (s.get('set') and [{'pz': z} for z in s['set']] or [s])]
            for k, s in enumerate(st):
                if s.get('k') == 'f':
                    L = g.evaluate(RL, [s['b'], s.get('c', 0)]); bad = [m for m in L if m not in s['a']]; dots = g.locator('#mk circle[r="13"]').count(); assert (dots == 0) == bool(s.get('h')), (l['id'], k, dots)
                    if bad: tap(bad[0]); m = g.inner_text('#lmsg'); assert '아쉽' in m, (l['id'], m); print(l['id'], k+1, 'X', m.replace('아쉽습니다. ', '')); g.click('[data-a=retry]')
                    tap(s['a'][0]); m = g.inner_text('#lmsg'); assert '정답' in m, (l['id'], k, m); N += 1
                for _ in s.get('p') or []: g.click('[data-a=adv]')
                if k in (1, 3) and l['id'] in ('stable', 'wall', 'wing', 'wedge', 'dirs', 'rose'): g.screenshot(path=O/f"{l['id']}{k}.png")
                g.click('[data-a=next]')
            g.click('[data-a=home]')
    print(g.inner_text('#cstat'), '풀기', N); g.screenshot(path=O/'course.png', full_page=True); b.close()
print('오류', errs)
