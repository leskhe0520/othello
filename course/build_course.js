// node course/build_course.js [모은 장면.jsonl …] : 문제를 고르고, 강의 장면을 조건으로 찾아 글을 붙인다 → course.json
// 강의에 나오는 숫자와 주장은 모두 규칙과 엔진으로 계산해 넣거나 확인한다. 파일을 주지 않으면 problems.json을 그대로 쓴다.
const fs=require('fs'),D=__dirname+'/../',rd=p=>fs.readFileSync(D+p,'utf8');const app=rd('web/app.js'),cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
const X=new Function(rd('web/rules.js')+rd('web/brain.js')+`const CORN=[0,7,56,63];`+cut('const cornersOf=','function reasons(')+';return{loadEngine,START,legals,applyMove,turnAfter,toBits,flipBits,flipsOf,outcome,count,co,sq,choose,cornersOf,gives,stable,region,inner,RAYS}')();
const {co,legals,applyMove,flipsOf}=X,parse=t=>[...t].map(x=>x=='X'?0:x=='O'?1:null),str=b=>b.map(x=>x===0?'X':x===1?'O':'-').join(''),cn=c=>c?'백':'흑',CORN=[0,7,56,63],XS=[9,14,49,54],CS=[1,8,6,15,48,57,55,62];
const L=(...a)=>a.map(co).join(', '),bat=n=>[17,8,0,16,0,0,1,8,8,0][n%10],을=s=>co(s)+(bat(+co(s)[1])?'을':'를');
X.loadEngine(fs.readFileSync(D+'engine/engine.wasm')).then(e=>{
  const go=(b,c,o)=>e.go({...X.toBits(b,c),all:1,...o}),left=b=>b.filter(x=>x==null).length;
  let P;const files=process.argv.slice(2);
  if(files.length){P={};const C={e6:[],e8:[],e10:[],e12:[],e14:[],quiet:[],mid:[],nocorner:[],sacr:[],pass:[]},seen=new Set;
    for(const p of files.flatMap(f=>fs.readFileSync(f,'utf8').split('\n').filter(l=>/\}$/.test(l)).map(l=>JSON.parse(l)))){if(seen.has(p.b))continue;seen.add(p.b);const g=t=>p.tag.includes(t),k=p.ex?(g('pass')?'pass':p.k):g('sacr')?'sacr':g('nocorner')?'nocorner':g('corner')||p.f>6?null:p.f<=2&&p.om<=7?'quiet':'mid';if(k)C[k].push(p)}
    for(const k in C){const out=[],a=C[k].sort((x,y)=>x.ex?x.E-y.E||y.v.length-x.v.length:y.gap-x.gap),step=Math.max(1,a.length/60);for(let i=0;i<a.length&&out.length<(a[0].ex?20:26);i+=step){const p=a[i|0],b=parse(p.b);
        if(p.ex){const r=go(b,p.c,{depth:8,end:16});if(!(r.exact&&r.top[0].v>0&&r.top[1].v<0))throw Error('끝내기 '+p.b);out.push({b:p.b,c:p.c,k:'w',a:r.top[0].m,v:r.top[0].v})}
        else{const r=go(b,p.c,{depth:16,end:0,ms:6000});if(r.top[0].m!=p.m||r.top[0].v-r.top[1].v<3.5)continue;out.push({b:p.b,c:p.c,k:'m',a:p.m,v:Math.round((r.top[0].v-r.top[1].v)*10)/10})}}
      P[k]=out;console.log(k,a.length,'→',out.length)}
    fs.writeFileSync(D+'course/problems.json',JSON.stringify(P))}
  else P=JSON.parse(rd('course/problems.json'));
  // 예전에 고른 문제도 지금 엔진으로 답을 다시 확인하고, 어긋나면 뺀다. 확인이 끝난 문제는 ver로 표시해 다시 하지 않는다
  const VER=3;for(const k in P){const n=P[k].length;P[k]=P[k].filter(p=>{if(p.ver==VER)return true;const b=parse(p.b);p.ver=VER;if(p.k=='w'){const t=go(b,p.c,{depth:8,end:16});return t.exact&&t.top[0].m==p.a&&t.top[0].v>0&&(!t.top[1]||t.top[1].v<=0)}
    const t=go(b,p.c,{depth:16,end:0,ms:8000}).top,g=t[0].v-t[1].v;p.v=Math.round(g*10)/10;return t[0].m==p.a&&g>=2.5});if(P[k].length<n)console.log('뺀 문제',k,n-P[k].length)}
  fs.writeFileSync(D+'course/problems.json',JSON.stringify(P));
  if(process.env.ONLY)return;
  // 강의 장면을 찾을 판들: 씨앗이 정해진 엔진끼리의 대국. 한 대국에서는 한 장면만 쓴다
  let s=4;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/2**32},POOL=[],used=new Set;for(let g=0;g<(+process.env.GAMES||1500);g++){let b=X.START(),c=0;while(c!=null){if(!c)POOL.push([b,left(b),g]);const m=left(b)>54?legals(b,c)[rnd()*legals(b,c).length|0]:X.choose({...X.toBits(b,c),fl:X.flipBits(b,c)},{depth:2,end:4,shake:2.2,greedy:0},e.go,rnd).best;b=applyMove(b,m,c).b;c=X.turnAfter(b,c)}}
  const c=0,o=1;let miss=[];
  const pick=(name,n,lo,hi,f)=>{const out=[];for(const[b,E,g]of POOL){if(E<lo||E>hi||used.has(g))continue;const x=f(b,E);if(x){used.add(g);out.push({b,c,E,...x});if(out.length==n)break}}if(out.length<n)miss.push(`${name} ${out.length}/${n}`);return out};
  const after=(b,m)=>applyMove(b,m,c).b,om=(b,m)=>legals(after(b,m),o).length,nf=(b,m)=>flipsOf(b,m,c).length,st=b=>X.stable(b,c).size,front=b=>b.reduce((a,x,n)=>a+(x===c&&!X.inner(b,n)?1:0),0),gv=(b,m)=>X.gives({b,c},m),oc=b=>X.cornersOf(b,o);
  const only=(a,f)=>{const v=a.map(f),m=Math.max(...v);return v.filter(x=>x==m).length==1?a[v.indexOf(m)]:null},deep=(b,d=10)=>go(b,c,{depth:d,end:0}).top,exact=b=>go(b,c,{depth:4,end:14}).top;
  const best=(b,m,gap=2.5)=>{const t=deep(b);return t[0].m==m&&(t.length<2||t[0].v-t[1].v>=gap)&&t};
  const at=(p,x={})=>({b:str(p.b),c,...x}),set=(k,i,n)=>({set:Array.from({length:Math.max(0,Math.min(n,P[k].length-i))},(_,j)=>[k,i+j])}),F=(p,x)=>at(p,{k:'f',...x}),T0=str(X.START()),seq=t=>t.match(/../g).map(X.sq);
  const J=(n,a,b)=>n+(bat(n)?a:b);
  // ── 1부 ──
  const chain=pick('연쇄 없음',1,40,52,b=>{for(const m of legals(b,c)){const a=applyMove(b,m,c),k=[];a.b.forEach((x,n)=>{if(x!==o)return;for(const d of[0,1,2,3]){const e1=RAY(a.b,n,d),e2=RAY(a.b,n,d+4);if(e1!=null&&e2!=null&&(a.f.includes(e1)||a.f.includes(e2))&&e1!=m&&e2!=m){k.push(n);break}}});if(k.length==1)return{m,k}}});
  function RAY(b,n,d){for(const x of X.RAYS[n][d]){if(b[x]==null)return null;if(b[x]===c)return x}return null}
  const lone=pick('자리 찾기',3,14,40,b=>{const l=legals(b,c);return l.length==1&&{a:l}});
  const big=pick('여러 방향',3,30,46,b=>{const l=legals(b,c),m=only(l,x=>nf(b,x));if(m==null||l.length<6)return;const d=new Set(flipsOf(b,m,c).map(x=>[Math.sign(x%8-m%8),Math.sign((x>>3)-(m>>3))]+'')).size;return d>=3&&nf(b,m)>=5&&{m,n:nf(b,m),d}}).sort((x,y)=>x.d-y.d);
  const ps=pick('쉼',2,8,30,b=>{const l=legals(b,c),a=l.filter(m=>{const x=after(b,m);return!legals(x,o).length&&legals(x,c).length});return a.length==1&&l.length>3&&{a}});
  const two=pick('마지막 두 칸',3,2,2,b=>{if(legals(b,c).length!=2)return;const t=exact(b);return t[0].v>0&&t[1].v<0&&{m:t[0].m,v:t[0].v,w:t[1].v,g:nf(b,t[0].m)<nf(b,t[1].m)}});
  // ── 2부 ──
  const cor=pick('귀',2,18,36,b=>{const a=X.cornersOf(b,c);return a.length==1&&legals(b,c).length>4&&best(b,a[0],6)&&{a,k:st(after(b,a[0]))}});
  const trap=S=>b=>{const l=legals(b,c),g=l.filter(m=>gv(b,m).length);if(g.length!=1||!S.includes(g[0])||l.length<6)return;const t=deep(b),m=g[0],z=t.find(x=>x.m==m),d=Math.round(t[0].v-z.v);return d>=10&&{g,m,k:gv(b,m)[0],best:t[0].m,d}};
  const xs=pick('X자리',3,20,42,trap(XS)),cs=pick('C자리',3,18,40,trap(CS));
  const xok=pick('안전한 X자리',2,12,34,b=>{const l=legals(b,c).filter(m=>XS.includes(m)&&!gv(b,m).length&&b[CORN[XS.indexOf(m)]]==null);if(l.length!=1)return;const t=best(b,l[0],2);return t&&{m:l[0],k:CORN[XS.indexOf(l[0])],d:Math.round(t[0].v-t[1].v)}});
  const sv=pick('귀 막기',3,14,42,b=>{const k=oc(b);if(k.length!=1||X.cornersOf(b,c).length)return;const a=legals(b,c).filter(m=>!oc(after(b,m)).length);return a.length==1&&legals(b,c).length>4&&best(b,a[0],2)&&{a,k:k[0]}});
  const std=pick('확정돌',3,14,34,b=>{const n0=st(b);if(n0<1||n0>5)return;const l=legals(b,c),gain=m=>st(after(b,m))-n0,m=only(l,gain);return m!=null&&gain(m)>=3&&!CORN.includes(m)&&best(b,m,.5)&&{m,n0,g:gain(m)}});
  const edge=n=>{const x=n%8,y=n>>3;return y==0||y==7?x>0&&x<7?[n-1,n+1]:null:x==0||x==7?y>0&&y<7?[n-8,n+8]:null:null};
  const wd=pick('쐐기',3,14,40,b=>{const a=legals(b,c).filter(m=>{const e=edge(m);return e&&e.every(x=>b[x]===o)});return a.length==1&&legals(b,c).length>4&&best(b,a[0],3)&&{a}});
  const EDG=[[0,1],[56,1],[0,8],[7,8]].map(([a,d])=>Array.from({length:8},(_,i)=>a+i*d)).flatMap(e=>[e,[...e].reverse()]);
  const wing=pick('날개 공격',2,12,40,b=>{for(const g of EDG){if([0,6,7].some(i=>b[g[i]]!=null)||[1,2,3,4,5].some(i=>b[g[i]]!==o))continue; // 귀, C, 가운데 넷, 빈 C, 빈 귀
      const x=XS[CORN.indexOf(g[7])];if(!legals(b,c).includes(x))continue;const t=deep(b,11);if(t[0].m!=x)continue;const r=go(after(b,x),o,{depth:10,end:0,pv:10}).top.find(y=>y.m==g[7]);if(!r)continue;let B=after(b,x),C=o;const L=[g[7]];if(!legals(B,o).includes(g[7]))continue;const A=applyMove(B,g[7],o).b;if(!legals(A,c).includes(g[6]))continue;const D=applyMove(A,g[6],c).b;if(!legals(D,c).includes(g[0]))continue;return{x,g,near:g[7],w:g[6],far:g[0]}}});
  // ── 3부 ──
  const gr=pick('욕심',3,32,48,b=>{const l=legals(b,c),m=only(l,x=>nf(b,x));if(m==null||nf(b,m)<5)return;const t=deep(b),z=t.find(x=>x.m==m),k=t[0].m;return nf(b,k)<=2&&t[0].v-z.v>10&&t[0].v-t[1].v>2&&om(b,m)-om(b,k)>=3&&{m,n:nf(b,m),t:k,tn:nf(b,k),d:Math.round(t[0].v-z.v),o1:om(b,m),o2:om(b,k)}});{const a=after(gr[0].b,gr[0].m);if(X.turnAfter(a,0)!=1)throw Error('욕심');gr[0].rep=go(a,1,{depth:12,end:0}).top[0].m}
  const mo=pick('둘 곳',4,24,44,b=>{const l=legals(b,c);if(l.length<6)return;const m=only(l,x=>-om(b,x));return m!=null&&!CORN.includes(m)&&om(b,m)>0&&om(b,m)<=4&&best(b,m)&&{m,n:om(b,m),x:Math.max(...l.map(x=>om(b,x)))}}).sort((x,y)=>x.n-y.n);
  const mine1=pick('나만 두는 곳',3,16,40,b=>{const w=legals(b,o),l=legals(b,c),a=l.filter(m=>!w.includes(m));return a.length==1&&l.length>=5&&l.length<=9&&!gv(b,a[0]).length&&{a}});
  const wall=pick('벽',1,26,40,b=>{const l=legals(b,c),n=X.count(b,c),w=X.count(b,o);if(!(l.length<=2&&n>=w+7&&!st(b)))return;const v=deep(b)[0].v;return v<-8&&{n,w,l,v}})[0];
  const nn=pick('안쪽',3,34,48,b=>{const l=legals(b,c),a=l.filter(m=>{const y=applyMove(b,m,c);return y.f.every(x=>X.inner(y.b,x))});return a.length==1&&l.length>5&&best(b,a[0],1)&&{a,n:nf(b,a[0])}});
  const fr=pick('바깥돌',3,30,46,b=>{const l=legals(b,c),f=x=>front(after(b,x)),m=only(l,x=>-f(x));return m!=null&&l.length>5&&best(b,m,1.5)&&{m,n:f(m),x:Math.max(...l.map(f))}});
  const sq0=pick('몰아넣기',3,14,38,b=>{if(oc(b).length||X.cornersOf(b,c).length)return;const a=legals(b,c).filter(m=>{const y=after(b,m),r=legals(y,o);return r.length&&r.length<=3&&!oc(y).length&&r.every(z=>X.gives({b:y,c:o},z).length)});return a.length==1&&best(b,a[0],3)&&{a,n:om(b,a[0])}});
  // ── 5부 ──
  const parOf=big=>(b,E)=>{const l=legals(b,c),z=l.map(m=>X.region(b,m));if(new Set(z).size<2||!z.some(x=>x%2==0))return;const t=exact(b),n=X.region(b,t[0].m);if(!(t[0].v>0&&t[1].v<0&&n%2==1&&n<=5&&n>1==big))return;const w=t.find(x=>X.region(b,x.m)%2==0);return{m:t[0].m,n,v:t[0].v,w:w.v,wm:w.m,wn:X.region(b,w.m)}},par=[...pick('홀짝',1,6,12,parOf(false)),...pick('홀짝 큰 구역',3,6,12,parOf(true))];
  const tp=pick('홀짝 바꾸기',2,7,13,(b,E)=>{const l=legals(b,c),a=l.filter(m=>{const y=after(b,m);return!legals(y,o).length&&legals(y,c).length});if(a.length!=1||l.length<4)return;const t=exact(b);return t[0].m==a[0]&&t[0].v>0&&t[1].v<0&&{a,v:t[0].v,w:-t[1].v}});
  if(miss.length)console.log('모자람:',miss.join(', '));
  const col=n=>`${n}번째`,again='한 번 더 해 봅시다.',O=JSON.parse(rd('course/openings.json')),op=n=>O.find(x=>x.n==n);
  const recall=(m,from,t)=>{const a=seq(m);let b=X.START(),k=0;const out=[];a.forEach((x,i)=>{if(i>=from&&!k)out.push({b:str(b),c:0,k:'f',a:[x],h:0,q:t,e:`맞습니다. 여기까지 ${i+1}수입니다.`,w:'그 자리도 둘 수는 있지만, 이 정석의 길은 아닙니다. 앞에서 본 순서를 떠올려 보세요.'});b=applyMove(b,x,k).b;k=X.turnAfter(b,k)});return out};
  const parts=[{t:'1부 기초',d:'끼우고, 뒤집고, 쉬고, 셉니다',L:[
    {id:'flip',t:'끼우면 뒤집힌다',s:[{b:T0,t:['흑이 먼저 둡니다. 새 돌과 내 돌 사이에 상대 돌이 한 줄로 끼이면, 끼인 돌은 모두 내 색이 됩니다.','한 개도 뒤집지 못하는 자리에는 둘 수 없습니다.'],q:'점이 찍힌 네 자리 가운데 아무 데나 두어 보세요.',k:'f',a:legals(X.START(),0),e:'백 돌 하나가 사이에 끼어 흑이 됐습니다. 네 자리는 판을 돌려 보면 모두 같은 모양입니다.'},{b:T0,p:seq('f5d6c3'),t:['이번에는 두 사람이 번갈아 두는 모습을 보세요. 백도 똑같이 흑 돌을 끼워 뒤집습니다.']}]},
    {id:'find',t:'둘 수 있는 자리 찾기',s:lone.map((p,i)=>F(p,{h:1,t:i?[again]:['이번에는 점을 숨겼습니다. 백 돌에서 출발해 한쪽 끝에 흑이 있고 반대쪽 끝이 비어 있으면, 그 빈칸이 둘 수 있는 자리입니다.'],q:'흑이 둘 수 있는 자리는 판 전체에서 딱 한 곳입니다. 찾아보세요.',a:p.a,e:`맞습니다. ${nf(p.b,p.a[0])}개를 끼웠습니다.`,w:''}))},
    {id:'dirs',t:'여덟 방향을 한꺼번에',s:[...big.map((p,i)=>F(p,{fb:'fl',t:i?[again]:['가로, 세로, 대각선 어느 쪽이든 끼인 줄은 모두 함께 뒤집힙니다.'],q:'가장 많이 뒤집는 자리를 찾아보세요.',a:[p.m],e:`${p.d}방향에서 ${p.n}개를 한꺼번에 뒤집었습니다.`,w:'더 많이 뒤집는 자리가 있습니다.'})),...chain.map(p=>at(p,{x:p.k,p:[p.m],t:[`새로 놓은 돌이 직접 끼운 줄만 뒤집힙니다. 흑이 ${co(p.m)}에 두면 표시한 ${co(p.k[0])} 백 돌도 결국 흑 사이에 놓이지만, 뒤집힌 돌이 다시 뒤집지는 않으므로 그대로 백입니다.`]})),{t:['많이 뒤집으면 기분은 좋지만, 판이 끝나기 전에는 돌 수가 중요하지 않습니다. 왜 그런지는 3부에서 배웁니다.']}]},
    {id:'pass',t:'둘 곳이 없으면 쉰다',s:ps.map((p,i)=>F(p,{fb:'om',t:i?[again]:['뒤집을 수 있는 자리가 하나도 없으면 저절로 쉬고, 상대가 한 번 더 둡니다. 둘 곳이 있는데 일부러 쉴 수는 없습니다.'],q:'흑이 어디에 두면 백이 쉬게 될까요?',a:p.a,e:'백은 둘 곳이 하나도 없습니다. 흑이 이어서 또 둡니다.',w:'두고 난 뒤 백이 뒤집을 수 있는 자리가 하나도 없어야 합니다.'}))},
    {id:'count',t:'마지막 두 칸',s:two.map((p,i)=>F(p,{t:[`빈칸이 두 개 남았습니다. 지금은 흑 ${X.count(p.b,0)}개, 백 ${X.count(p.b,1)}개입니다.`,...(i?[]:['끝났을 때 돌이 많은 쪽이 이깁니다. 두 자리를 끝까지 머릿속에서 두어 보고 고르세요. 내가 하나 놓으면 놓은 돌 1개와 뒤집은 돌만큼 늘고, 상대는 뒤집힌 만큼 줄어듭니다.'])],q:'이기는 자리는 어디일까요?',a:[p.m],e:`끝까지 두면 ${p.v}돌 차이로 이깁니다. 다른 자리에 뒀다면 ${-p.w}돌 차이로 졌습니다.${p.g?' 지금 더 적게 뒤집는 쪽이 정답이었습니다.':''}`,w:`그 자리에 두면 ${-p.w}돌 차이로 집니다. 상대의 마지막 수까지 읽어 보세요.`}))}]},
   {t:'2부 귀와 변',d:'뒤집히지 않는 돌이 힘입니다',L:[
    {id:'corner',t:'귀는 뒤집히지 않는다',s:[{b:T0,x:CORN,t:['네 귀퉁이를 귀라고 합니다. 귀에 놓인 돌은 어느 방향으로도 끼울 수 없어서 끝까지 뒤집히지 않습니다.','귀를 잡으면 거기 붙은 돌까지 차례로 단단해집니다.']},...cor.map((p,i)=>F(p,{fb:'st',t:i?[again]:[],q:'귀를 잡으세요.',a:p.a,e:`${을(p.a[0])} 잡았습니다. 이제 이 판에서 절대 뒤집히지 않는 흑 돌이 ${p.k}개입니다.`,w:'귀가 비어 있고 지금 잡을 수 있습니다.'}))]},
    {id:'xsq',t:'X자리를 조심하라',s:[{b:T0,x:XS,t:['귀에 대각선으로 붙은 네 자리를 X자리라고 부릅니다. 여기 돌을 놓으면 상대가 그 돌을 끼우면서 귀로 들어올 수 있습니다.']},...xs.flatMap((p,i)=>[F(p,{fb:'gv',t:i?[again]:['지금 두면 곧바로 귀를 내주는 자리가 있습니다.'],q:'일부러 그 나쁜 자리를 눌러 보세요.',a:p.g,e:`백이 바로 ${co(p.k)} 귀를 잡을 수 있게 됐습니다. 가장 좋은 수보다 ${p.d}돌쯤 손해입니다.`,w:'귀 가까이를 보세요.'}),...(i?[]:[at(p,{p:[p.m,p.k],t:['어떻게 되는지 보세요. 백이 귀에 들어오고 나면 그 돌은 다시 뒤집을 수 없습니다.']})])])]},
    {id:'csq',t:'C자리도 위험하다',s:[{b:T0,x:CS,t:['귀 바로 옆, 변에 있는 여덟 자리는 C자리입니다. X자리보다는 덜하지만 이곳도 귀를 여는 일이 많습니다.']},...cs.flatMap((p,i)=>[F(p,{fb:'gv',t:i?[again]:[],q:'지금 두면 귀를 내주는 자리를 눌러 보세요.',a:p.g,e:`백이 ${co(p.k)} 귀를 잡을 수 있습니다. 엔진은 ${을(p.best)} 권합니다. ${p.d}돌쯤 차이가 납니다.`,w:'변을 따라 백이 귀로 들어올 수 있는지 보세요.'}),...(i?[]:[at(p,{p:[p.m,p.k],t:['백이 귀로 들어오는 모습입니다.']})])])]},
    {id:'save',t:'귀를 막는 한 수',s:sv.map((p,i)=>F(p,{x:[p.k],fb:'cn',t:[`백이 다음에 ${co(p.k)} 귀를 잡으려 합니다.`,...(i?[]:['상대가 귀로 들어오려면 끼울 흑 돌이 있고, 그 줄 끝에 백 돌이 있어야 합니다. 그 줄을 끊으면 막을 수 있습니다.'])],q:'백이 귀를 잡지 못하게 하세요.',a:p.a,e:'이제 백은 그 귀에 둘 수 없습니다.',w:'귀에서 뻗은 세 줄을 따라가 보세요.'}))},
    {id:'stable',t:'뒤집히지 않는 돌 늘리기',s:std.map((p,i)=>F(p,{fb:'st',t:i?[`이 판에서 흑의 단단한 돌은 ${p.n0}개입니다.`]:[`흑에게는 이미 절대 뒤집히지 않는 돌이 ${p.n0}개 있습니다. 귀에서부터 빈틈없이 이어지는 돌은 단단해집니다.`],q:'뒤집히지 않는 돌을 가장 많이 늘리는 자리를 찾아보세요.',a:[p.m],e:`한 수로 ${p.g}개가 늘어 ${p.n0+p.g}개가 됐습니다. 노란 점이 단단한 돌입니다.`,w:'더 늘릴 수 있습니다. 귀에 이어진 변과 그 안쪽을 살펴보세요.'}))},
    {id:'wedge',t:'변에 쐐기 박기',s:wd.map((p,i)=>F(p,{t:i?[again]:['변에 놓인 돌은 그 변을 따라서만 뒤집힙니다. 그래서 백 돌 두 개 사이의 빈칸에 들어가면, 양옆이 이미 차 있어 백이 바로 되뒤집을 수 없습니다. 쐐기라고 합니다.'],q:'변에서 백 돌 사이에 끼어드는 자리를 찾아보세요.',a:p.a,e:'쐐기를 박았습니다. 엔진도 이 수를 가장 좋게 봅니다. 여기를 발판으로 귀를 노릴 수 있습니다.',w:'네 변에서 백, 빈칸, 백으로 이어진 곳을 찾으세요.'}))},
    {id:'xok',t:'괜찮은 X자리도 있다',s:xok.map((p,i)=>F(p,{t:i?[again]:['X자리라고 늘 나쁜 것은 아닙니다. 백이 그 돌을 끼우려면 대각선 반대쪽에 백 돌이 있어야 합니다. 그 줄에 받쳐 줄 백 돌이 없으면 백은 귀에 들어오지 못합니다.'],q:'귀를 내주지 않는 X자리를 찾아 두세요.',a:[p.m],e:`백은 ${co(p.k)} 귀에 둘 수 없습니다. 둘째로 좋은 수보다 ${p.d}돌쯤 앞섭니다. 다만 나중에 대각선에 백 돌이 생기면 다시 위험해집니다.`,w:'귀에 대각선으로 붙은 자리를 살펴보세요.'}))},
    {id:'lv1',t:'실전: 귀만 생각하며 두기',s:[{t:['배운 것만으로 한 판 두어 봅니다. 귀를 잡을 수 있으면 잡고, 두기 전에 이 수가 귀를 내주는지 한 번만 확인하세요. 이것만 지켜도 1단계와 해볼 만하고, 3부의 둘 곳 세기까지 하면 앞서기 시작합니다.','점선으로 표시된 자리는 두면 귀를 내주는 자리입니다.'],g:1}]}]},
   {t:'3부 초반과 중반',d:'적게 뒤집고, 둘 곳을 지킵니다',L:[
    {id:'greed',t:'많이 뒤집으면 손해',s:[at(gr[0],{p:[gr[0].m,gr[0].rep],t:[`흑이 ${co(gr[0].m)}에 두면 ${gr[0].n}개나 뒤집습니다. 그런데 그 뒤 백이 둘 수 있는 자리는 ${gr[0].o1}곳이나 됩니다.`,'내 돌이 많아지면 상대가 끼울 돌도 많아집니다.']}),...gr.map((p,i)=>F(p,{fb:'om',q:i?`${co(p.m)}에 두면 ${p.n}개를 뒤집지만 좋은 수가 아닙니다. ${p.tn}개만 뒤집는 더 좋은 수는 어디일까요?`:`같은 장면입니다. ${p.tn}개만 뒤집는 더 좋은 수가 있습니다. 어디일까요?`,a:[p.t],e:`백이 둘 곳이 ${p.o2}곳입니다. ${co(p.m)}에 뒀다면 ${p.o1}곳이었습니다. 엔진은 ${p.d}돌쯤 차이로 봅니다.`,w:'두고 난 뒤 상대가 둘 수 있는 자리를 세어 보세요.'}))]},
    {id:'mob',t:'상대가 둘 곳을 줄여라',s:mo.map((p,i)=>F(p,{fb:'om',t:i?[again]:['좋은 자리가 많은 쪽이 유리합니다. 둘 곳이 적으면 싫은 자리, 이를테면 귀 옆에라도 두어야 하기 때문입니다.'],q:'두고 난 뒤 상대가 둘 곳이 가장 적어지는 수를 찾으세요.',a:[p.m],e:`백이 둘 곳은 ${p.n}곳뿐입니다. 다른 자리였다면 많게는 ${p.x}곳이었습니다.`,w:'더 줄일 수 있습니다.'}))},
    {id:'wall',t:'바깥 벽은 짐이 된다',s:[at(wall,{t:[`흑 ${wall.n}개, 백 ${wall.w}개로 흑이 훨씬 많아 보입니다. 하지만 흑이 둘 수 있는 자리는 ${wall.l.length}곳뿐입니다.`,`바깥을 흑이 둘러싸고 있어서 끼울 백 돌이 거의 남지 않았습니다. 엔진은 흑이 ${-Math.round(wall.v)}돌쯤 지는 형세로 봅니다.`]}),...fr.map((p,i)=>F(p,{fb:'fr',t:i?[again]:['빈칸과 맞닿은 돌을 바깥돌이라고 합니다. 내 바깥돌이 많을수록 상대가 끼울 거리가 많아집니다.'],q:'두고 난 뒤 흑의 바깥돌이 가장 적어지는 수를 찾으세요.',a:[p.m],e:`흑의 바깥돌은 ${p.n}개입니다. 다른 자리였다면 많게는 ${p.x}개였습니다. 엔진도 이 수를 가장 좋게 봅니다.`,w:'더 줄일 수 있습니다. 표시한 돌이 바깥돌입니다.'}))]},
    {id:'inner',t:'안쪽 돌만 뒤집기',s:nn.map((p,i)=>F(p,{t:i?[again]:['사방이 이미 다른 돌로 둘러싸인 돌을 뒤집으면, 상대에게 새로 기댈 곳을 주지 않습니다. 조용한 수라고 합니다.'],q:'뒤집히는 돌이 모두 안쪽에 있는 수를 찾아보세요.',a:p.a,e:`${p.n>1?`뒤집은 돌 ${p.n}개가 모두`:'뒤집은 돌이'} 안쪽에 있습니다. 엔진도 이 수를 가장 좋게 봅니다.`,w:'뒤집힌 돌 가운데 빈칸과 맞닿은 돌이 있습니다.'}))},
    {id:'tempo',t:'나만 둘 수 있는 자리',s:mine1.map((p,i)=>F(p,{h:1,t:i?[again]:['흑은 둘 수 있지만 백은 둘 수 없는 자리가 있습니다. 상대가 빼앗아 갈 수 없으니 급하지 않습니다. 다른 둘 곳이 떨어졌을 때 쓰는 비상금으로 아껴 둡니다.','점을 숨겼으니 흑이 둘 수 있는 자리와 백이 둘 수 있는 자리를 모두 세어 보세요.'],q:'지금 흑만 둘 수 있는 자리는 딱 한 곳입니다. 어디일까요?',a:p.a,e:'이 자리는 백이 둘 수 없습니다. 실전에서는 바로 두지 말고 아껴 두는 것도 방법입니다.',w:'그 자리는 백도 둘 수 있습니다.'}))},
    {id:'force',t:'나쁜 수만 남기기',s:sq0.map((p,i)=>F(p,{t:i?[again]:['상대가 둘 곳을 줄이다 보면, 남은 자리가 모두 귀를 내주는 자리가 될 때가 있습니다. 귀는 이렇게 얻습니다.'],q:'백이 어디에 두어도 귀를 내줄 수밖에 없게 만드세요.',a:p.a,fb:'om',e:`${p.n>1?`백이 둘 곳은 ${p.n}곳이고, 어디에 두어도`:'백이 둘 곳은 한 곳뿐이고, 거기에 두면'} 흑이 귀를 잡을 수 있게 됩니다.`,w:'백에게 아직 괜찮은 자리가 남아 있습니다.'}))},
    {id:'quietp',t:'조용한 수 연습',s:[set('quiet',0,6)]},
    {id:'lv3',t:'실전: 둘 곳을 세며 두기',s:[{t:['한 수 두기 전에 세 가지만 보세요. 이 수가 귀를 내주는가, 두고 나면 상대가 둘 곳은 몇 곳인가, 더 적게 뒤집는 수는 없는가.'],g:3}]}]},
   {t:'4부 싸움의 기술',d:'귀를 둘러싼 거래를 읽습니다',L:[
    {id:'nocor',t:'귀보다 급한 곳',s:[{b:T0,t:['귀는 도망가지 않을 때가 많습니다. 상대가 막지 못한다면 다음에 잡아도 됩니다.','귀를 지금 잡는 것보다 상대가 둘 곳을 없애거나 다른 귀까지 함께 노리는 편이 나을 때가 있습니다. 귀를 잡을 수 있는 장면에서 더 좋은 수를 찾아보세요.']},set('nocorner',0,5)]},
    ...(wing.length?[{id:'wing',t:'날개 모양 공격하기',s:wing.flatMap((p,i)=>[...(i?[]:[at(p,{x:p.g.slice(1,6),t:['표시한 백 다섯 돌처럼, 귀가 둘 다 비었는데 변에 다섯 개가 한쪽으로 치우쳐 놓인 모양을 날개라고 합니다.',`약점은 비어 있는 ${co(p.w)}입니다. 귀 하나를 내주고 그 틈에 들어가면 반대쪽 귀를 얻습니다.`]})]),F(p,{q:`${co(p.near)} 귀를 미끼로 내주는 자리는 어디일까요?`,t:i?[again]:[],a:[p.x],e:'X자리에 일부러 두었습니다. 이어지는 수순을 보세요.',w:'빈 틈 쪽 귀에 대각선으로 붙은 자리입니다.'}),at(p,{p:[p.x,p.near,p.w],t:[`백이 ${co(p.near)} 귀를 잡으면 흑은 ${co(p.w)}에 들어갑니다. 이제 흑은 ${co(p.far)} 귀를 잡을 수 있습니다.`]})])}]:[]),
    {id:'sac',t:'귀를 주고 이득 보기',s:[{b:T0,t:['가끔은 귀를 내주는 것이 가장 좋습니다. 그사이 다른 귀나 변을 얻거나, 상대가 둘 곳을 잃을 때입니다.','아래 문제의 정답은 모두 상대에게 귀를 여는 수입니다. 귀를 주고 무엇을 받는지 생각해 보세요.']},set('sacr',0,5)]},
    {id:'mids',t:'급한 한 수 연습',s:[set('mid',0,6)]}]},
   {t:'5부 끝내기',d:'마지막에 두는 사람이 유리합니다',L:[
    {id:'parity',t:'홀수 칸에 먼저',s:par.map((p,i)=>F(p,{t:i?[again]:['빈칸이 여러 구역으로 나뉘면 구역마다 칸 수를 세어 보세요. 번갈아 채우면 홀수 구역은 먼저 들어간 쪽이 마지막 수까지 둡니다.','구역을 마지막으로 채운 돌은 그 자리에서 되뒤집힐 일이 적어 이득이 큽니다.'],q:'이기는 자리는 하나뿐입니다. 홀수 구역에서 찾아보세요.',a:[p.m],e:`${p.n}칸짜리 구역입니다. 끝까지 두면 ${p.v}돌 이깁니다. ${p.wn}칸 구역의 ${co(p.wm)}에 뒀다면 ${p.w<0?`${-p.w}돌 졌습니다`:'비겼습니다'}.`,w:'그 수로는 이길 수 없습니다. 구역마다 빈칸을 세어 보세요.'}))},
    {id:'tempo2',t:'쉬게 해서 홀짝 바꾸기',s:[{b:T0,t:['빈칸은 60개라서, 아무도 쉬지 않으면 마지막 수는 늘 백이 둡니다. 끝내기에서 백이 조금 편한 까닭입니다.','한 번이라도 누가 쉬면 순서가 바뀝니다. 흑은 이 기회를 노려야 합니다.']},...tp.map((p,i)=>F(p,{fb:'om',q:'백을 쉬게 만드는 자리를 찾으세요. 이 판을 이기는 길은 그것뿐입니다.',t:i?[again]:[],a:p.a,e:`백이 쉬고 흑이 또 둡니다. 끝까지 두면 ${p.v}돌 이깁니다. 다른 수로는 이기지 못합니다.`,w:'백이 둘 곳이 하나도 없어야 합니다.'}))]},
    {id:'end6',t:'여섯 칸 끝까지 읽기',s:[{b:T0,t:['이제 끝까지 두어 봅니다. 상대는 가장 좋은 수로 버팁니다. 이기는 길을 벗어나면 바로 알려 줍니다.','요령은 이렇습니다. 내가 둘 수 있는 자리마다 상대의 가장 아픈 응수를 하나씩 떠올리고, 상대가 쉬게 되는 수가 있는지부터 봅니다.']},set('e6',0,5)]},
    {id:'passp',t:'상대를 쉬게 만들기',s:[{b:T0,t:['상대가 쉬면 내가 두 번 연달아 둡니다. 쉬게 만든 다음에 무엇을 둘지까지 생각하고 두세요.']},set('pass',0,4)]},
    {id:'end8',t:'여덟 칸 끝내기',s:[set('e8',0,5)]},
    {id:'end10',t:'열 칸 끝내기',s:[set('e10',0,4)]},
    {id:'end12',t:'열두 칸 끝내기',s:[{b:T0,t:['열두 칸쯤 남으면 끝까지 다 읽기는 어렵습니다. 구역을 나누어 홀수와 짝수를 세고, 상대가 들어올 수 없는 구역은 마지막까지 남겨 두세요.']},set('e12',0,3)]},
    {id:'lv5',t:'실전: 구역을 세며 끝내기',s:[{t:['중반까지 버틴 다음, 빈칸이 열 개쯤 남았을 때 구역을 나누어 세어 보세요. 끝난 뒤에는 복기 분석으로 이기던 판을 놓친 곳이 있는지 확인하면 가장 빨리 늡니다.'],g:5}]}]},
   {t:'6부 첫머리',d:'이름이 붙은 길을 따라가 봅니다',L:[
    {id:'open3',t:'세 가지 시작',s:[{b:T0,p:seq('f5d6'),t:['흑이 f5에 두면 백은 세 갈래로 받을 수 있습니다. 먼저 수직 시작입니다. 가장 많이 두는 길입니다.']},{b:T0,p:seq('f5f6'),t:['대각 시작입니다. 수직과 함께 팽팽한 길로 꼽힙니다.']},{b:T0,p:seq('f5f4'),t:['평행 시작입니다. 백이 처음부터 조금 불리해서 잘 두지 않습니다.']},{b:T0.replace(/./g,(x,i)=>x),t:['정리합니다. 백은 d6(수직)이나 f6(대각)으로 받는 편이 좋습니다.'],q:'흑이 되어 f5에 두며 시작해 보세요.',k:'f',a:[37],e:'이제 백의 응수를 보고 어떤 시작인지 알 수 있습니다.',w:'네 자리는 모두 같지만, 정석은 보통 f5를 기준으로 외웁니다.'}]},
    {id:'tiger',t:'호랑이 정석',s:[{b:T0,p:seq(op('호랑이').m),t:['수직 시작에서 흑이 c3로 받고 가운데를 단단히 하는 길입니다. 가장 널리 두는 정석으로 꼽힙니다.']},...recall(op('호랑이').m,2,'호랑이 정석입니다. 흑이 둘 자리를 기억해 두어 보세요.'),{b:T0,p:seq(op('스티븐슨').m),t:['호랑이에서 이어지는 스티븐슨입니다. 이런 갈래가 많아서 정석 사전에 따로 모았습니다.']}]},
    {id:'rose',t:'로즈 정석',s:[{b:T0,p:seq(op('로즈').m),t:['수직 시작에서 흑이 c5로 받는 길입니다. 오래 연구된 정석입니다.']},...recall(op('로즈').m,2,'로즈 정석입니다. 흑이 둘 자리를 기억해 두어 보세요.')]},
    {id:'buff',t:'대각 시작의 버팔로',s:[{b:T0,p:seq(op('버팔로').m),t:['대각 시작에서 흑이 가운데 백 돌 뒤로 돌아가는 c3를 둡니다.']},...recall(op('버팔로').m,2,'버팔로 정석입니다. 흑이 둘 자리를 기억해 두어 보세요.')]},
    {id:'optrap',t:'첫머리에서 피할 수',s:[{b:T0,p:seq(op('X자리 정석').m),t:[`대각 시작에서 흑이 일찍 g7에 두면 어떻게 될까요? 이름은 있지만 좋지 않습니다. 엔진은 흑이 ${-Math.round(op('X자리 정석').v)}돌쯤 불리하다고 봅니다.`,'초반에 외울 것이 많아 보이지만 원리는 하나입니다. 적게 뒤집고, 안쪽에 머물고, 귀 근처에 가지 않습니다.']},{t:['정석을 다 외우지 않아도 됩니다. 두는 동안 알려진 모양이 나오면 이름을 알려 드리고, 사전에서 그다음 수순을 볼 수 있습니다.']}]}]},
   {t:'7부 마무리',d:'배운 것을 한 판에 모읍니다',L:[
    {id:'check',t:'두기 전에 볼 네 가지',s:[{b:T0,t:['첫째, 이 수가 귀를 내주는가. 둘째, 두고 나면 상대가 둘 곳은 몇 곳인가. 셋째, 더 적게, 더 안쪽만 뒤집는 수가 있는가. 넷째, 빈칸이 열넷 이하면 구역마다 홀수인지 짝수인지.','아래 문제는 갈래를 알려 주지 않고 섞었습니다. 네 가지를 차례로 물어보며 풀어 보세요.']},{set:[['mid',8],['nocorner',7],['quiet',8],['e8',7],['sacr',7],['e10',6],['mid',10],['pass',6]].filter(([k,i])=>P[k][i])}]},
    {id:'lv7',t:'졸업 시험: 상급 이기기',s:[{t:['7단계는 여섯 수 앞을 읽고 빈칸 열둘부터 끝까지 읽습니다. 바로 이기지 못해도 괜찮습니다. 한 판 두고 복기 분석에서 큰 실수 하나만 고친 다음 다시 도전하세요.'],g:7}]}]}];
  let n=0;for(const p of parts)for(const l of p.L)for(const q of l.s){if(q.k=='f'&&!q.a.every(m=>legals(parse(q.b),q.c||0).includes(m)))throw Error('둘 수 없는 답 '+l.id);if(q.k=='f'&&(!q.a.length||q.a.includes(undefined)))throw Error('답 없음 '+l.id);if(q.p){let b=parse(q.b),c=q.c||0;for(const m of q.p){const a=applyMove(b,m,c);if(!a)throw Error('수순 '+l.id);b=a.b;c=X.turnAfter(b,c)}}n++}
  const flatN=parts.reduce((a,p)=>a+p.L.reduce((a,l)=>a+l.s.reduce((a,q)=>a+(q.set?.length||1),0),0),0);console.log('펼친 단계',flatN);
  fs.writeFileSync(D+'course/course.json',JSON.stringify({parts,P:Object.fromEntries(Object.entries(P).map(([k,l])=>[k,l.map(({ver,...p})=>p)])),O}));console.log('강의',parts.reduce((a,p)=>a+p.L.length,0),'단계',n,'문제',Object.values(P).reduce((a,x)=>a+x.length,0));
  console.log(parts.flatMap(p=>p.L.flatMap(l=>l.s.map(q=>q.e||''))).filter(Boolean).join('\n'))});
