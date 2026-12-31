// ───────── 강의, 문제집, 정석 사전 ─────────
// 강의는 같은 판을 쓴다. G.mode가 'learn'인 동안 옆 칸에는 강의가 나오고, 두던 판은 held에 잠시 넣어 둔다.
const CO={...JSON.parse($('course-data').textContent),O:OPS},LES=CO.parts.flatMap((p,i)=>p.L.map(l=>({...l,part:i})));
const BOOKS=[['my',tr('내 실수'),tr('복기에서 찾은 내 실수입니다. 이번에는 맞혀 보세요.')],['e6',tr('끝내기 6칸'),tr('빈칸이 여섯 이하입니다. 이기는 첫 수는 하나뿐입니다.')],['e8',tr('끝내기 8칸'),tr('빈칸 일곱이나 여덟. 짝수와 홀수를 세어 보세요.')],['e10',tr('끝내기 10칸'),tr('순서를 바꾸면 결과가 뒤집힙니다.')],['e12',tr('끝내기 12칸'),tr('누가 마지막에 두는지가 승부입니다.')],['e14',tr('끝내기 14칸'),tr('가장 어려운 끝내기입니다.')],['quiet',tr('조용한 수'),tr('조금만 뒤집고 상대가 둘 곳을 줄입니다.')],['mid',tr('급한 한 수'),tr('중반에 하나뿐인 좋은 자리를 찾습니다.')],['nocorner',tr('귀보다 급한 곳'),tr('귀를 잡을 수 있지만 더 좋은 수가 있습니다.')],['sacr',tr('귀를 주고 이득'),tr('귀를 내주고 더 크게 받아 냅니다.')],['pass',tr('쉬게 만들기'),tr('상대가 둘 곳을 모두 없앱니다.')]],books=()=>BOOKS.filter(b=>CO.P[b[0]]?.length);
const bookName=k=>BOOKS.find(b=>b[0]==k)?.[1]||k,pid=([k,i])=>'p/'+k+'/'+CO.P[k][i].b;
const okObj=x=>x&&typeof x=='object'&&!Array.isArray(x)?x:{};let prog=okObj(store.get('learn',{}));prog.done=okObj(prog.done);prog.wrong=okObj(prog.wrong);if(!Array.isArray(prog.my))prog.my=[];let pbox=null;CO.P.my=prog.my??=[];
// 복기에서 찾은 내 실수 가운데 답이 하나로 뚜렷한 것을 문제로 남긴다
function keepMine(){if(!(solo()||netG()&&G.me>=0))return 0;const add=[];for(let i=1;i<=last();i++){const r=G.rv[i],s=S[i-1];if(!r||S[i].by!=G.me||r.loss<6||r.g<2.5)continue;const b=s.b.map(x=>x==null?'-':'XO'[x]).join(''),w=r.x&&r.w&&left64(s)<=14;add.push({b,c:s.c,k:w?'w':'m',a:r.best,v:Math.round(r.g*10)/10})}
  const old=new Set(prog.my.map(z=>z.b)),nw=add.filter(z=>!old.has(z.b));prog.my=CO.P.my=[...nw,...prog.my].slice(0,60);keepProg();return add.length}
// ── 오늘의 세 문제: 날짜로 골라 누구에게나 같은 문제가 나온다 ──
const dayOf=(k=0)=>{const d=new Date;d.setDate(d.getDate()+k);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dayset=()=>{let h=2166136261;for(const c of dayOf())h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return[['e6','quiet'],['mid','pass'],['e8','nocorner','sacr']].map(g=>{h=Math.imul(h^h>>>15,2246822507)>>>0;const k=g[h%g.length];return[k,(h>>>8)%CO.P[k].length]})};
const dayN=()=>prog.day?.d==dayOf()?prog.day.n.length:0,streak=()=>[dayOf(),dayOf(-1)].includes(prog.str?.d)?prog.str.n:0;
function dayDone(id){const d=dayOf();if(prog.day?.d!=d)prog.day={d,n:[]};if(!prog.day.n.includes(id))prog.day.n.push(id);if(prog.day.n.length==3&&prog.str?.d!=d)prog.str={d,n:streak()+1};keepProg()}
function drawDay(){const n=dayN(),k=streak(),h=`<span>${tr('오늘의 세 문제')}</span><small>${(n>2?tr('다 풀었습니다'):n+'/3')+(k?LJ+tr`${k}일째 이어 가는 중`:'')}</small>`;$('day').innerHTML=$('day2').innerHTML=h}
function openDay(){if(!G)return;const a=dayset(),i=a.findIndex(p=>!(prog.day?.d==dayOf()&&prog.day.n.includes(pid(p))));if(N)leaveTable(true),resume();stop();startLearn({id:'day',t:tr('오늘의 세 문제'),s:[{set:a}]});if(i>0)step(i)}
$('day').onclick=$('day2').onclick=$('hdayb').onclick=e=>{e.stopPropagation();openDay()};
const isDone=id=>!!prog.done[id],keepProg=()=>{store.set('learn',prog);prog.me={rec:store.get('rec',{}),badge:store.get('badge',{}),best:store.get('best',{})};if(pbox)chain=chain.then(()=>pbox.set(packItem(prog))).catch(()=>{})};
const beat=l=>(store.get('rec',{})[l]?.[0]||0)>0;
// 계정에 저장된 진도와 합친다
async function cloudLearn(db,id){try{const d=db.collection('data/users/'+id+'/lists/learn').doc('progress'),s=await d.get(),x=s.exists?s.data():null;if(x){for(const k in x.done||{})prog.done[k]??=x.done[k];for(const k in x.wrong||{})if(!prog.done[k]&&prog.wrong[k]==null)prog.wrong[k]=x.wrong[k];if(x.last&&!prog.last)prog.last=x.last;if(x.me){const r=store.get('rec',{}),sum=a=>(a||[]).reduce((p,q)=>p+q,0);for(const k in x.me.rec||{})if(sum(x.me.rec[k])>sum(r[k]))r[k]=x.me.rec[k];store.set('rec',r);store.set('badge',{...x.me.badge,...store.get('badge',{})});const b=store.get('best',{}),y=x.me.best||{};store.set('best',{run:Math.max(b.run||0,y.run||0),big:Math.max(b.big||0,y.big||0),now:b.now||0})}const have=new Set(prog.my.map(z=>z.b));prog.my=CO.P.my=[...prog.my,...(x.my||[]).filter(z=>!have.has(z.b))].slice(0,60);if(x.day&&(!prog.day||x.day.d>prog.day.d||x.day.d==prog.day.d&&x.day.n.length>prog.day.n.length))prog.day=x.day;if(x.str&&(!prog.str||x.str.d>prog.str.d||x.str.d==prog.str.d&&x.str.n>prog.str.n))prog.str=x.str}
  pbox=d;keepProg();if(!$('course').hidden)drawCourse();if(!$('home').hidden)drawHome()}catch(e){console.warn('learn',e)}}

// ── 첫 화면 ──
function openCourse(){if(!G)return;if(T)leave(true);if(N)leaveTable(true),resume();stop();tickClock(0);page('course');drawCourse()}
function drawCourse(){drawDay();const n=LES.filter(l=>isDone(l.id)).length,every=Object.keys(CO.P).flatMap(k=>CO.P[k].map((_,i)=>[k,i])),all=every.filter(p=>p[0]!='my'),ok=all.filter(p=>isDone(pid(p))).length,wr=every.filter(p=>prog.wrong[pid(p)]).length;
  const nx=LES.find(l=>l.id==prog.last&&!isDone(l.id))||LES.find(l=>!isDone(l.id));
  $('cgo').textContent=nx?n?tr`이어서 배우기: ${tx(nx.t)}`:tr`처음부터 배우기: ${tx(nx.t)}`:tr('강의를 모두 마쳤습니다');$('cgo').disabled=!nx;$('cgo').dataset.l=nx?.id||'';
  $('cstat').textContent=tr`강의 ${n}/${LES.length}, 문제 ${ok}/${all.length}`;$('cbar').style.width=100*(n+ok/4)/(LES.length+all.length/4)+'%';
  $('parts').innerHTML=CO.parts.map(p=>`<section><h2>${tx(p.t)}</h2><p>${tx(p.d)}</p><ol>${p.L.map(l=>`<li><button data-l="${l.id}"><span>${tx(l.t)}</span><i>${isDone(l.id)?tr('마침'):''}</i></button></li>`).join('')}</ol></section>`).join('');
  $('wrongGo').hidden=!wr;$('wrongGo').textContent=tr`틀린 문제 다시 풀기 (${wr})`;
  $('books').innerHTML=books().map(([k,n,d])=>{const c=CO.P[k].filter((_,i)=>isDone(pid([k,i]))).length,t=CO.P[k].length;return`<button data-b="${k}"><b>${n}</b><span>${d}</span><i style="--p:${100*c/t}%">${c}/${t}</i></button>`}).join('');
  $('ops').innerHTML=CO.O.map((o,i)=>`<button data-o="${i}">${mini({b:o.b,mv:sq(o.m.slice(-2))})}<b>${tx(o.n)}</b><span>${tr`흑 ${sg(o.v)}, ${o.m.length/2}수`}</span></button>`).join('')}

// ── 강의 진행 ──
const flat=s=>s.flatMap(x=>x.set?x.set.map((p,i)=>({pz:p,of:[i+1,x.set.length]})):[x]);
const pzStep=(p,of)=>{const z=CO.P[p[0]][p[1]];return{pz:p,of,b:z.b,c:z.c,k:z.k,a:[z.a],v:z.v,q:z.k=='w'?tr`${cname(z.c)} 차례, 빈칸 ${[...z.b].filter(x=>x=='-').length}개입니다. 끝까지 두어 이기세요.`:tr`${cname(z.c)} 차례입니다. 가장 좋은 한 수를 찾으세요.`}};
function startLearn(o){if(N)leaveTable(true),resume();if(!T)held=G;tickClock(0);page('main');document.body.classList.add('learn');T={...o,s:flat(o.s),i:-1,skip:new Set,okd:new Set};if(LES.some(l=>l.id==o.id)){prog.last=o.id;keepProg()}step(0);scrollTo(0,0);fit()}
function leave(quiet){clearTimeout(T?.tm);stop();T=null;document.body.classList.remove('learn');try{speechSynthesis.cancel()}catch{}G=held;held=null;memo={};cur=tipMark=null;rebuild();fit();if(!quiet)draw()}
function pos(b,c,m){G={mode:'learn',level:1,me:0,b0:b,c0:c,moves:[...(m||[])],ev:[],top:[]};cur=tipMark=null;memo={};rebuild()}
// i단계의 판. 판이 없는 단계는 앞 단계의 끝 장면을 잇는다
function baseOf(i){let m=[];for(let k=i;k>=0;k--){const s=T.s[k];if(k<i&&s.p)m=[...s.p,...m];if(s.pz){const z=CO.P[s.pz[0]][s.pz[1]];return{b:z.b,c:z.c,m}}if(s.b)return{b:s.b,c:s.c||0,m}}return{b:START().map(x=>x==null?'-':'XO'[x]).join(''),c:0,m}}
function step(i){clearTimeout(T.tm);stop();T.i=i;const raw=T.s[i];if(!raw){finishLesson();return}const b=baseOf(i),s=raw.pz?pzStep(raw.pz,raw.of):raw;T.c={...s};for(const k of['q','e','w'])T.c[k]=tx(s[k]);if(s.t)T.c.t=s.t.map(tx);if(s.o)T.c.o=s.o.map(tx);T.wait=false;T.msg='';T.bad=false;T.solved=false;T.seq=null;T.k=0;T.tries=0;T.hinted=0;T.showed=0;pos(b.b,b.c,b.m);T.at=G.moves.length;
  if(s.p)T.seq=s.p;if(s.k&&s.k!='c')T.wait=true;draw();speak([...(T.c.t||[]),T.c.q].filter(Boolean).join(' '))}
function speak(t){if(!opt.voice||!t)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/([a-h])(\d)/g,'$1 $2'));u.lang=LTAG[LANG];speechSynthesis.speak(u)}catch{}}
function caption(i){const s=S[i],w=reasons(S[i-1],s.mv);return tr`${cname(s.by)} ${co(s.mv)}, ${s.f.length}개를 뒤집습니다.`+(w[0]?SP+w[0]+P:'')}
function advance(){if(!T.seq||T.k>=T.seq.length)return;addMove(T.seq[T.k++]);T.msg=caption(last());draw(1);speak(T.msg)}
function autoplay(){const t=T;clearTimeout(t.tm);if(!t.seq||t.k>=t.seq.length)return;advance();t.tm=setTimeout(()=>T==t&&autoplay(),1900)}
function good(msg,go){T.wait=false;T.solved=true;T.bad=false;T.msg=msg;const s=T.s[T.i];if(s.pz){const id=pid(s.pz);if(!T.hinted&&!T.tries)delete prog.wrong[id];else prog.wrong[id]=1;if(!T.showed)prog.done[id]=1;keepProg();if(T.id=='day'&&!T.showed)dayDone(id)}draw(go);speak(say2(tr('정답입니다.'),msg))}
function wrong(msg,go){T.tries++;T.bad=true;T.wait=false;T.msg=msg;const s=T.s[T.i];if(s.pz){prog.wrong[pid(s.pz)]=1;keepProg()}draw(go);speak(msg)}
async function learnPut(n){const s=T.c,pre=S[last()],c=pre.c,o=1-c,t0=tok;
  if(s.k=='f'){const ok=s.a.includes(n),w=reasons(pre,n);addMove(n);if(ok)return good(s.e||(w[0]?w[0]+P:''),1);const nw=S[last()],L=legals(nw.b,o).length,wn=cname(o),fb={om:L?tr`그렇게 두면 ${wn}이 둘 곳은 ${L}곳입니다.`:'',fl:tr`${nw.f.length}개를 뒤집었습니다.`,st:tr`${cname(c)}의 단단한 돌은 이제 ${stable(nw.b,c).size}개입니다.`,fr:tr`${cname(c)}의 바깥돌은 ${nw.b.filter((x,n)=>x===c&&!inner(nw.b,n)).length}개가 됐습니다.`,gv:tr('그 자리는 당장 귀를 내주지는 않습니다.'),cn:cornersOf(nw.b,o).length?tr`${wn}이 아직 ${cornersOf(nw.b,o).map(co).join(LJ)} 귀를 잡을 수 있습니다.`:''}[s.fb];return wrong([fb,s.w||(fb?'':tr('그 자리는 아닙니다. 다시 살펴보세요.'))].filter(Boolean).join(SP),1)}
  if(s.k=='m'){const ok=s.a[0]==n,w=reasons(pre,n);addMove(n);if(ok)return good([...w.slice(0,3).map(x=>x+P),tr`둘째로 좋은 수보다 ${Math.round(s.v)}돌쯤 앞섭니다.`].join(SP),1);
    T.wait=false;T.msg=tr('상대의 다음 수를 보겠습니다…');draw(1);const r=await brain.ask(q(S[last()],{depth:12,end:15,ms:1200}));await sleep(animLeft()+300);if(t0!=tok||!T)return;if(!r?.top?.length||S[last()].c!=o)return wrong(tr('더 좋은 자리가 있습니다. 상대가 둘 곳을 세어 보세요.'));
    const m=r.top[0].m,x=reasons(S[last()],m)[0];addMove(m);return wrong(say2(tr`${cname(o)}이 ${co(m)}에 받습니다.`,x&&x+P,tr('더 좋은 자리를 찾아보세요.')),1)}
  // 끝내기: 엔진이 끝까지 읽어 아직 이기는 길인지 확인한다
  addMove(n);const fin=()=>{const v=outcome(S[last()].b)*(c?-1:1);return v>0?good(tr`${count(S[last()].b,c)} 대 ${count(S[last()].b,o)}, ${v}돌 차이로 이겼습니다.`):wrong(v?tr('이번에는 졌습니다.'):tr('비겼습니다. 이기는 길이 있습니다.'))};
  T.wait=false;T.msg='';draw(1);if(S[last()].c==null){await sleep(animLeft()+200);return t0==tok&&T&&fin()}
  const x=S[last()],r=await brain.ask(q(x,{all:1,depth:4,end:20,pv:1}));await sleep(animLeft()+350);if(t0!=tok||!T)return;const v=r.top[0].v*(x.c==c?1:-1);
  if(v<=0){if(x.c==o)addMove(r.top[0].m);{const m=co(r.top[0].m);return wrong(say2(x.c==o?v?tr`${cname(o)}이 ${m}에 받으면 끝까지 읽어 ${-v}돌 차이로 집니다.`:tr`${cname(o)}이 ${m}에 받으면 끝까지 읽어 비깁니다.`:v?tr`끝까지 읽어 ${-v}돌 차이로 집니다.`:tr('끝까지 읽어 비깁니다.'),tr('다시 생각해 보세요.')),1)}}
  if(x.c==c){T.wait=true;T.msg=tr`좋습니다. ${cname(o)}은 둘 곳이 없어 쉽니다. 이어서 두세요.`;return draw()}
  while(S[last()].c==o){const y=S[last()],z=y==x?r:await brain.ask(q(y,{all:1,depth:4,end:20}));if(t0!=tok||!T)return;addMove(z.top[0].m);T.msg=tr`${cname(o)}이 ${co(z.top[0].m)}에 받았습니다.`;draw(1);await sleep(animLeft()+250);if(t0!=tok||!T)return}
  if(S[last()].c==null)return fin();T.wait=true;T.msg+=tr(' 계속 이기는 길을 찾으세요.');draw()}
function retry(){clearTimeout(T.tm);stop();let n=G.moves.length-1;const c=S[T.at].c;while(n>T.at&&S[n].c!=c)n--;if(T.c.k!='w')n=T.at;G.moves.length=n;rebuild();T.wait=true;T.bad=false;T.msg=n>T.at?tr('틀리기 바로 앞에서 다시 둡니다.'):'';draw()}
async function hintL(){const s=T.c;T.hinted++;let a=s.a?.[0];if(s.k=='w'&&last()>T.at){const t=tok,r=await brain.ask(q(S[last()],{all:1,depth:4,end:20}));if(t!=tok||!T)return;a=r.top[0].m}
  if(T.hinted%2){const w=reasons(S[last()],a)[0];T.msg=w?say2(w+P,tr('그런 자리를 찾아보세요.')):tr('많이 뒤집는 수보다 상대가 둘 곳을 줄이는 수를 찾아보세요.')}else{tipMark=a;T.msg=tr`${co(a)}입니다. 까닭을 생각하며 두어 보세요.`}draw()}
async function answer(){const s=T.c;clearTimeout(T.tm);stop();T.showed=1;T.hinted++;G.moves.length=T.at;rebuild();T.wait=false;T.bad=false;T.solved=true;if(T.s[T.i].pz){prog.wrong[pid(T.s[T.i].pz)]=1;keepProg()}
  if(s.k=='w'){const t=tok;T.msg=tr('이기는 수순을 읽고 있습니다…');draw();const r=await brain.ask(q(S[last()],{all:1,depth:4,end:20,pv:60}));if(t!=tok||!T)return;T.seq=[r.top[0].m,...r.top[0].pv];T.k=0;autoplay()}
  else{addMove(s.a[0]);T.msg=s.e||caption(last());draw(1)}}
function finishLesson(){const id=T.id;if(LES.some(l=>l.id==id)&&!T.skip.size){prog.done[id]=1;keepProg()}T.end=true;T.wait=false;T.seq=null;T.msg='';T.c={t:[]};draw()}
const xy=t=>esc(t).replace(/(^|[^a-z#&;])([a-h][1-8])(?!\d)/g,'$1<b>$2</b>');
function drawLesson(){const s=T.c,el=$('lesson'),N=T.s.length,p=[];$('ltitle').textContent=T.t;$('lcount').textContent=T.end?'':`${T.i+1}/${N}`;$('lfill').style.width=100*(T.end?1:T.i/N)+'%';
  const btn=(id,t,go)=>`<button data-a="${id}" class="${go?'go':''}">${t}</button>`;let b='';
  if(T.end){const i=LES.findIndex(l=>l.id==T.id),nx=i>=0?LES[i+1]:null;p.push(i>=0?(T.skip.size?tr`건너뛴 문제가 ${T.skip.size}개 있어 아직 마친 것으로 치지 않았습니다. 앞으로 돌아가 풀거나 나중에 다시 와도 됩니다.`:tr('이 강의를 마쳤습니다.')):T.id=='day'?(dayN()>2?tr`오늘의 세 문제를 모두 풀었습니다. ${streak()}일째입니다. 내일 새 문제가 나옵니다.`:tr('아직 풀지 않은 문제가 있습니다. 앞으로 돌아가 풀어 보세요.')):tr('묶음을 모두 풀었습니다.'));b=(T.id=='day'||T.id=='book'?btn('play',tr('홈으로'),1):'')+(nx?btn('nextl',tr`다음 강의: ${tx(nx.t)}`,1):'')+btn('home',tr('강의 목록'))}
  else{if(s.of)p.push(tr`연습 문제 ${s.of[0]}/${s.of[1]}, ${bookName(s.pz[0])}`);p.push(...(s.t||[]));if(s.q)p.push(s.q);
    if(s.g)p.push(beat(s.g)?tr`${s.g}단계를 이긴 적이 있습니다. 다시 두어도 좋습니다.`:tr`실전 과제: ${s.g}단계 ${을(CH[s.g].n)} 이겨 보세요. 지금 건너뛰고 나중에 해도 됩니다.`);
    const ask=s.k&&!T.solved,more=T.seq&&T.k<T.seq.length;
    if(s.k=='c'&&ask)b+=s.o.map((o,i)=>btn('c'+i,o)).join('');
    if(T.bad&&s.k!='c')b+=btn('retry',tr('다시 두기'),1);if(ask&&s.k!='c'){if(T.wait)b+=btn('hint',tr('힌트'));b+=btn('answer',tr('정답 보기'))}
    if(more)b+=btn('adv',tr('한 수 보기'),1)+btn('auto',tr('이어서 재생'));if(s.opg!=null)b+=btn('op0',tr('흑으로 두기'),1)+btn('op1',tr('백으로 두기'));if(s.g)b+=btn('game',tr('대국 시작'),!beat(s.g));
    b+=`<span class="mv">${T.i?btn('prev',tr('이전')):''}${btn('next',ask?tr('건너뛰기'):T.i==N-1?tr('마치기'):tr('다음'),!ask&&!more&&!(s.g&&!beat(s.g)))}</span>`}
  $('ltext').innerHTML=p.map((t,i)=>`<p class="${t==s.q?'q':''}">${xy(t)}</p>`).join('');const m=$('lmsg');m.hidden=!T.msg;m.className=T.solved&&s.k?'ok':T.bad?'no':'';m.innerHTML=(T.solved&&s.k&&!T.seq?`<strong>${tr('정답입니다.')}</strong> `:T.bad?`<strong>${tr('아쉽습니다.')}</strong> `:'')+xy(T.msg);$('lbtn').innerHTML=b}
$('lbtn').onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(!a||!T)return;const s=T.c;
  if(a=='next'){if(T.solved)T.okd.add(T.i);if(s.k&&!T.okd.has(T.i))T.skip.add(T.i);else T.skip.delete(T.i);step(T.i+1)}else if(a=='prev')step(T.i-1);else if(a=='adv'){clearTimeout(T.tm);advance()}else if(a=='auto')autoplay();else if(a=='retry')retry();else if(a=='hint')hintL();else if(a=='answer')answer();
  else if(a=='play')openHome();else if(a=='home')openCourse();else if(a=='nextl')openLesson(LES[LES.findIndex(l=>l.id==T.id)+1].id);
  else if(a=='game'){const lv=s.g;leave(true);page('main');cfg={...cfg,mode:'ai',level:lv,hand:'0',clock:'0'};store.set('cfg',cfg);begin()}
  else if(a=='op0'||a=='op1'){const o=CO.O[s.opg];leave(true);G={v:1,mode:'ai',level:cfg.level,me:+a[2],hand:0,moves:seqOf(o.m),ev:[],top:[]};memo={};rebuild();save();draw();next()}
  else if(a[0]=='c'){const i=+a.slice(1);if(i==s.a[0])good(s.e);else{T.tries++;T.bad=true;T.msg=tr('다시 한번 생각해 보세요.');draw()}}};
$('lexit').onclick=()=>openCourse();
const openLesson=id=>{const l=LES.find(l=>l.id==id);startLearn({id,t:tx(l.t),s:l.s})};
function openBook(k,list){const a=list||CO.P[k].map((_,i)=>[k,i]);let i=list?0:a.findIndex(p=>!isDone(pid(p)));startLearn({id:'book',t:list?tr('틀린 문제 다시 풀기'):bookName(k),s:[{set:a}]});if(i>0)step(i)}
function openOp(i){const o=CO.O[i];startLearn({id:'op',t:LANG=='en'?tx(o.n):`${tx(o.n)} (${o.h})`,s:[{p:seqOf(o.m),t:[tr`‘${tx(o.n)}’ 정석입니다. ${o.m.length/2}수로 이 모양이 됩니다.`,say2(tr`엔진이 본 형세는 흑 ${sg(o.v)}입니다.`,Math.abs(o.v)<1.5?tr('팽팽한 갈림입니다.'):Math.abs(o.v)<4?tr`${cname(o.v>0?0:1)}이 조금 편합니다.`:tr`${cname(o.v>0?0:1)}이 꽤 좋습니다.`),tr('한 수씩 넘기며 돌이 뒤집히는 순서를 익혀 보세요.')]},{p:seqOf(o.pv),t:[tr('엔진이 고른 그다음 수순입니다.')]},{opg:i,t:[tr('이 모양에서 바로 컴퓨터와 두어 볼 수 있습니다. 단계는 새 대국 창에서 고른 것을 씁니다.')]}]})}
$('course').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.l)openLesson(d.l);else if(d.b)openBook(d.b);else if(d.o)openOp(+d.o)};
$('sum').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.r)show(+d.r);else openBook(d.k)};
$('wrongGo').onclick=()=>openBook('',Object.keys(CO.P).flatMap(k=>CO.P[k].map((_,i)=>[k,i])).filter(p=>prog.wrong[pid(p)]));
$('learn').onclick=openCourse;
