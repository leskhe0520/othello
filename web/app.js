{
const $=i=>document.getElementById(i);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('othello.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('othello.'+k,JSON.stringify(v))}catch{}}};
const inClaude=!!window.claude?.use,sleep=t=>new Promise(r=>setTimeout(r,t));
/*I18N*/
/*RULES*/
/*BRAIN*/
/*CHARS*/
// ───────── 엔진 연결: 수읽기는 별도 워커가 맡는다 ─────────
async function bytes(){const b=Uint8Array.from(atob($('wasm').textContent.trim()),c=>c.charCodeAt(0));
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
class Thinker{
  constructor(bin){this.bin=bin;this.wait=new Map;this.n=0;
    this.url=URL.createObjectURL(new Blob([`const LEVELS=${JSON.stringify(LEVELS)},bits=${bits};\n${loadEngine}\n${choose}
let ready;onmessage=e=>{const d=e.data;if(d.bin){ready=loadEngine(d.bin);return}ready.then(g=>postMessage(g.run(d)))}`],{type:'text/javascript'}));this.spawn()}
  spawn(){try{this.w=new Worker(this.url);this.w.onmessage=e=>{const r=this.wait.get(e.data.id);this.wait.delete(e.data.id);r?.(e.data)};
      this.w.onerror=()=>{this.w=null;const old=[...this.wait.values()];this.wait.clear();old.forEach(r=>r(null))};this.w.postMessage({bin:this.bin})}catch{this.w=null}}
  ask(q){q={...q,id:++this.n};if(!this.w){this.local??=loadEngine(this.bin);return this.local.then(async g=>{await sleep(60);return g.run(q)})}
    return new Promise(r=>{this.wait.set(q.id,r);this.w.postMessage(q)})}
  cancel(){if(!this.wait.size)return;this.w?.terminate();const old=[...this.wait.values()];this.wait.clear();old.forEach(r=>r(null));if(this.w)this.spawn()}
}

// ───────── 상태 ─────────
// G.moves는 칸 번호만 차례로 적는다. 쉬는 차례는 규칙으로 알 수 있어 적지 않는다. 형세(ev)는 흑이 이기는 돌 수
let brain,G=null,S=[],view=0,cur=null,busy='',tok=0,ended=null,note='',tipMark=null,line=null,memo={},T=null,held=null,N=null,coach=null;
const coarse=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)');
const opt=Object.assign({legal:true,arrows:false,warn:true,pre:true,nums:false,twice:false,bar:true,sound:true,voice:false,skin:'felt',coach:true,talk:true},store.get('opt',{}));
if(!/^(felt|jade|wood|night)$/.test(opt.skin))opt.skin='felt';
const lvl=n=>Number.isInteger(+n)&&n>=1&&n<=10?+n:3;let cfg=Object.assign({mode:'ai',level:3,side:'0',hand:'0',clock:'0'},store.get('cfg',{}));cfg.level=lvl(cfg.level);
const save=()=>{if(!['learn','net'].includes(G.mode))store.set('game',G)};
const last=()=>S.length-1,live=()=>view==last(),solo=()=>G.mode=='ai',netG=()=>G.mode=='net';
const myTurn=()=>(!T||T.wait)&&!ended&&live()&&!line&&S[last()].c!=null&&(solo()||netG()?S[last()].c==G.me:true);
const cname=c=>c?tr('백'):tr('흑'),other=c=>1-c,CORN=[0,7,56,63],isX=s=>[9,14,49,54].includes(s),nearCorner=s=>({9:0,1:0,8:0,14:7,6:7,15:7,49:56,48:56,57:56,54:63,55:63,62:63})[s];
const q=(s,o)=>({...toBits(s.b,s.c),...o}),byC=(v,c)=>c?-v:v,left64=s=>s.b.filter(x=>x==null).length;
const parse=t=>[...t].map(x=>x=='X'?0:x=='O'?1:null);
// 한 장면: 판, 둘 사람(끝났으면 null), 방금 둔 자리와 뒤집은 돌, 쉰 사람
const first=()=>{const b=G.b0?parse(G.b0):START(G.hand),c=G.c0??0;return{b,c:legals(b,c).length?c:legals(b,1-c).length?1-c:null,mv:null,f:[],by:null,pass:null}};
function after(s,n){const a=applyMove(s.b,n,s.c);if(!a)return null;const c=turnAfter(a.b,s.c);return{b:a.b,c,mv:n,f:a.f,by:s.c,pass:c==s.c?1-s.c:null}}
function rebuild(){S=[first()];const m=G.moves;for(let i=0;i<m.length;i++){const x=S.at(-1).c==null?null:after(S.at(-1),m[i]);if(!x){m.length=i;break}S.push(x)}view=last();judge()}
function judge(){const s=S[last()];ended=null;const o=outcome(s.b);
  if(s.c==null){const e=left64(s);ended={r:Math.sign(o),why:((x,y,z)=>e&&o?tr`흑 ${x}, 백 ${y}. 빈칸 ${e}개를 더해 ${z}돌 차이입니다.`:o?tr`흑 ${x}, 백 ${y}, ${z}돌 차이입니다.`:tr`흑 ${x}, 백 ${y}입니다.`)(count(s.b,0),count(s.b,1),Math.abs(o))}}
  else if(G.resign!=null)ended={r:G.resign?1:-1,why:tr`${cname(G.resign)}이 기권했습니다.`};
  else if(G.flag!=null)ended={r:G.flag?1:-1,why:tr`${cname(G.flag)}의 시간이 다 됐습니다.`};
  else if(G.mode=='view')ended={r:G.r||0,why:G.res?tr`기록된 결과는 '${dn(G.res)}'입니다.`:tr('끝까지 두지 않은 기보입니다.')};
  if(G.mode=='learn'&&s.c!=null)ended=null}
const wipe=n=>{delete G.rv;G.ev.length=Math.min(G.ev.length,n+1);(G.top??=[]).length=Math.min(G.top.length,n+1);memo={}};
const shown=()=>line?line.S[line.k]:S[view];

// ───────── 판 그리기 ─────────
const M=72,C=107,X=n=>M+C*(n%8+.5),Y=n=>M+C*((n>>3)+.5),RD=C*.43,FR=184,FU=FR/70*RD;
const cv=$('cv'),cx=cv.getContext('2d');let ART=null,IM={},anim=null,raf=0,drawn=null;
function blob(u){const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return URL.createObjectURL(new Blob([a],{type:'image/webp'}))}
const shade=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,34,64,64,62);r.addColorStop(0,'rgba(0,12,4,.62)');r.addColorStop(.45,'rgba(0,12,4,.34)');r.addColorStop(1,'rgba(0,12,4,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return c})();
const SKIN={felt:{n:tr('초록 융'),rim:'#d9b26a',bg:'#1f8f53',ln:'#0a3a20',ring:'#ffd23c',warn:'#ff9166'},jade:{n:tr('연옥과 놋쇠'),rim:'#3a2408',bg:'#8fc2a4',ln:'#2f5f48',ring:'#0e4fb8',warn:'#c22d0c'},wood:{n:tr('호두나무'),rim:'#e3c08a',bg:'#cf9a5b',ln:'#4d2a10',ring:'#0e4fb8',warn:'#b3240c'},night:{n:tr('밤하늘 자개'),rim:'#c9d6e8',bg:'#2a5592',ln:'#0c1f42',ring:'#ffd23c',warn:'#ff9166'}},SK=()=>SKIN[opt.skin];
let BASEDISC=null;
const pic=(k,p)=>{const a=ART[k];if(typeof a[p]=='string'){const i=new Image;i.src=blob(a[p]);a[p]=i;i.onload=paint;i.decode?.().then(paint,()=>{})}return a[p]};
async function skin(){if(!SKIN[opt.skin])opt.skin='felt';BASEDISC=pic('felt','disc');const a=IM={board:pic(opt.skin,'board'),disc:/jade|night/.test(opt.skin)?pic('jade','disc'):BASEDISC};$('bg').src=a.board.src;paint()}
function fit(){const r=$('board').getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w&&(cv.width!=w||cv.height!=h)){cv.width=w;cv.height=h;paint()}}
// 각도 a(0 검은 면, 180 흰 면), 기우는 방향 d(0~7)
function face(x,y,a,d,sc){const k=Math.round(a/15),sx=k<=0?0:k>=12?1:k-1,sy=k<=0||k>=12?0:1+d;const w=FU*sc;cx.drawImage(IM.disc,sx*FR,sy*FR,FR,FR,x-w/2,y-w/2,w,w)}
function shadow(x,y,h,sq,d){cx.save();cx.translate(x+4+h*13,y+6+h*20);cx.rotate(d*Math.PI/4);cx.scale(Math.max(.16,sq),1);cx.globalAlpha=1-.45*h;const w=RD*(2.32+.5*h);cx.drawImage(shade,-w/2,-w/2,w,w);cx.restore()}
const ease=t=>t<.5?2*t*t:1-(2-2*t)**2/2;
function paint(){if(!drawn||!cv.width)return;const k=cv.width/1000;cx.setTransform(k,0,0,k,0,0);cx.clearRect(0,0,1000,1030);if(!IM.disc?.complete||!IM.disc.naturalWidth)return;
  const now=performance.now(),mv=new Map;let on=false;if(anim){for(const a of anim.l){const t=(now-anim.t-a.at)/a.len;if(t<1){on=true;mv.set(a.s,{...a,t:Math.max(0,t),wait:t<0})}}}
  const jobs=[];drawn.forEach((c,s)=>{if(c==null)return;const a=mv.get(s);if(!a)return jobs.push([0,X(s),Y(s),c*180,0,1,0,1]);
    if(a.put){if(a.wait)return;const e=1-(1-a.t)**3;return jobs.push([(1-e)*.9,X(s),Y(s),c*180,0,1+.35*(1-e),(1-e),1])}
    const p=ease(a.t),h=Math.sin(Math.PI*a.t),phi=180*p,ang=c?phi:180-phi,d=c?a.d:(a.d+4)%8;jobs.push([h,X(s),Y(s)-9*h,a.wait?(1-c)*180:ang,d,1+.24*h,h,a.wait?1:Math.abs(Math.cos(phi*Math.PI/180))])});
  jobs.sort((a,b)=>a[0]-b[0]);for(const j of jobs)shadow(j[1],j[2],j[6],j[7],j[4]);for(const j of jobs)face(j[1],j[2],j[3],j[4],j[5]);
  cancelAnimationFrame(raf);if(on)raf=requestAnimationFrame(paint);else if(anim){anim=null;$('mk').classList.remove('wait')}}
const dirOf=(a,b)=>{const dx=Math.sign(b%8-a%8),dy=Math.sign((b>>3)-(a>>3));return DIRS.findIndex(d=>d[0]==dx&&d[1]==dy)};
const far=(a,b)=>Math.max(Math.abs(b%8-a%8),Math.abs((b>>3)-(a>>3)));
// 앞 장면에서 한 수 나아간 것이면 뒤집는 모습을 보여 준다
function setDiscs(s,go){if(!go&&drawn===s.b)return paint();drawn=s.b;if(go&&s.mv!=null&&!calm.matches){const l=[{s:s.mv,put:1,at:0,len:170}];for(const x of s.f)l.push({s:x,d:dirOf(s.mv,x),at:90+62*far(s.mv,x),len:400});anim={t:performance.now(),l};$('mk').classList.add('wait')}else{anim=null;$('mk').classList.remove('wait')}paint()}
// 끝나면 돌을 걷어 흑은 위에서, 백은 아래에서부터 다시 놓으며 센다
let tally=0;
function countUp(b){const n=[count(b,0),count(b,1)],k=Math.max(...n),l=[],gap=Math.min(60,2000/k);if(calm.matches)return 0;drawn=Array(64).fill(null);
  for(let i=0;i<k;i++){if(i<n[0]){drawn[i]=0;l.push({s:i,put:1,at:i*gap,len:190})}if(i<n[1]){drawn[63-i]=1;l.push({s:63-i,put:1,at:i*gap,len:190})}}
  anim={t:performance.now(),l};$('mk').innerHTML='';const low=solo()||netG()&&G.me>=0?G.me:0,t0=anim.t,A=anim;clearInterval(tally);
  tally=setInterval(()=>{const j=Math.floor((performance.now()-t0)/gap)+1,on=drawn&&anim===A;for(const[el,c]of[[$('bot'),low],[$('top'),1-low]])el.querySelector('strong').textContent=on?Math.min(j,n[c]):n[c];if(!on)clearInterval(tally);else if(opt.sound&&j%2)try{tick(0,1+.5*j/k,.3)}catch{}},gap);
  paint();return k*gap+250}
const animLeft=()=>anim?Math.max(0,Math.max(...anim.l.map(a=>a.at+a.len))-(performance.now()-anim.t)):0;
const txt=(n,t,fill,size,st)=>`<text x="${X(n)}" y="${Y(n)+size*.35}" font-size="${size}" font-weight="600" text-anchor="middle" fill="${fill}"${st?` stroke="${st}" stroke-width="7" paint-order="stroke" stroke-linejoin="round"`:''}>${t}</text>`;
const sg=v=>{const r=Math.round(v);return r>0?'+'+r:r<0?'−'+-r:'0'};
function drawBoard(go){const s=shown(),m=s.mv;let h='';setDiscs(s,go);
  if(T)for(const n of T.c.x||[])h+=s.b[n]==null?`<rect x="${X(n)-C*.42}" y="${Y(n)-C*.42}" width="${C*.84}" height="${C*.84}" rx="12" fill="#ffd23c" fill-opacity=".42" stroke="#ffd23c" stroke-width="5"/>`:`<circle cx="${X(n)}" cy="${Y(n)}" r="${RD+3}" fill="none" stroke="#ffd23c" stroke-width="8"/>`;
  if(opt.nums&&!line&&!T)G.moves.slice(0,view).forEach((n,i)=>{h+=txt(n,i+1,i==view-1?'#e2411c':s.b[n]?'#1c1f24':'#fff',36)});
  else if(line)for(let k=0;k<line.k;k++){const n=line.m[k];h+=txt(n,k+1,s.b[n]?'#1c1f24':'#fff',40)}
  else if(m!=null)h+=`<circle cx="${X(m)}" cy="${Y(m)}" r="9" fill="#e2411c" stroke="#fff" stroke-width="2.5"/>`;
  if(T&&(T.solved||T.bad)&&/st|fr/.test(T.c.fb)){const c=s.by??0;(T.c.fb=='st'?[...stable(s.b,c)]:s.b.map((x,n)=>x===c&&!inner(s.b,n)?n:-1).filter(n=>n>=0)).forEach(n=>{if(n!=m)h+=`<circle cx="${X(n)}" cy="${Y(n)}" r="10" fill="#ffd23c"/>`})}
  const open=s.c!=null&&!line&&(!ended||!live()||G.mode=='view'),L=open?legals(s.b,s.c):[],tp=tops();
  if(tp.length){const best=tp[0].v;for(const x of tp){const b=best-x.v<.5;h+=`<g><circle cx="${X(x.m)}" cy="${Y(x.m)}" r="${C*.36}" fill="${b?'#0e4fb8':best-x.v<2.5?'#1c1a17':'#1c1a17'}" fill-opacity="${b?1:best-x.v<2.5?.74:.5}" ${b?'stroke="#fff" stroke-width="3"':''}/>${txt(x.m,sg(x.v)+(x.lo?'↓':''),'#fff',x.lo?25:36)}</g>`}}
  else if((opt.legal||T)&&open&&tipMark==null&&!(T?.c.h&&T.wait)&&(G.mode=='view'||!live()||myTurn()||T))for(const n of L)h+=`<circle cx="${X(n)}" cy="${Y(n)}" r="13" fill="${s.c?'#fff':'#101113'}" fill-opacity="${s.c?.85:.62}"/>`;
  if(open&&opt.warn&&!T&&!tp.length&&myTurn()&&!busy)for(const n of L)if(gives(s,n).length)h+=`<circle cx="${X(n)}" cy="${Y(n)}" r="25" fill="none" stroke="${SK().warn}" stroke-width="5" stroke-dasharray="9 7"/>`;
  if(tipMark!=null&&!line)h+=`<circle cx="${X(tipMark)}" cy="${Y(tipMark)}" r="${C*.36}" fill="#0e4fb8" stroke="#fff" stroke-width="3"/><path d="M${X(tipMark)-19} ${Y(tipMark)}l13 14 25-28" fill="none" stroke="#fff" stroke-width="7"/>`;
  $('mk').innerHTML=h+'<g id="gh"></g>';drawGhost()}
function drawGhost(){const el=$('gh');if(!el)return;el.innerHTML='';if(cur==null||!myTurn()||busy)return;const s=S[view],f=flipsOf(s.b,cur,s.c);if(!f.length)return;
  const r=SK().ring;el.innerHTML=`<circle cx="${X(cur)}" cy="${Y(cur)}" r="${RD}" fill="${s.c?'#f3f1e8':'#15161a'}" fill-opacity=".72" stroke="${r}" stroke-width="${opt.twice?6:0}"/>`+(opt.pre?f.map(n=>`<circle cx="${X(n)}" cy="${Y(n)}" r="${RD-3}" fill="none" stroke="${r}" stroke-width="6"/>`).join(''):'')}
// 지금 판에 보여 줄 추천 수
function tops(){if(!opt.arrows||T||line||tipMark!=null||netG()&&!ended||busy=='ai'||busy=='review'||(live()&&!ended&&!myTurn())||S[view].c==null)return[];const e=G.top?.[view];return e?.n?e.top:[]}

// ───────── 정석 이름 ─────────
const OPS=JSON.parse($('course-data').textContent).O,SYM=[s=>s,s=>63-s,s=>(s%8)*8+(s>>3),s=>63-((s%8)*8+(s>>3))],opMap=new Map;
const keyOf=(b,c)=>SYM.map(f=>{const o=Array(64);for(let i=0;i<64;i++)o[f(i)]=b[i]??2;return o.join('')}).sort()[0]+c;
const seqOf=t=>(t.match(/[a-h][1-8]/gi)||[]).map(sq);
for(const o of OPS){let b=START(),c=0;for(const n of seqOf(o.m)){b=applyMove(b,n,c).b;c=turnAfter(b,c)}o.b=b;opMap.set(keyOf(b,c),o)}
const opName=s=>!G.hand&&!G.b0&&s.c!=null&&64-left64(s)<17?opMap.get(keyOf(s.b,s.c)):null;

// ───────── 화면 글자 ─────────
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function strip(el,c){const s=shown(),me=!(solo()||netG())||G.me==c,nm=G.names?.[c],on=(line||!ended||G.mode=='view'&&!live())&&s.c==c;
  el.className='who'+(on?' on':'');const op=solo()&&!me,sp=op&&talk&&performance.now()<talk.to;
  el.innerHTML=`${op?`<span class="av">${portrait(G.level,ended&&G.mode!='view'&&live()?(ended.r?(ended.r<0)==!!c?'joy':'sad':''):busy=='ai'?'hm':sp?talk.m:'')}<span class="dot d${c}"></span></span>`:`<span class="dot d${c}"></span>`}<b></b><i class="${sp?'sp':''}"></i><span class="t"></span>${G.clk?`<time data-c="${c}" class="${G.clk[c]<20500?'low':''}">${mmss(G.clk[c])}</time>`:''}<strong>${count(s.b,c)}</strong>`;
  el.querySelector('b').textContent=netG()?me?tr`${dn(nm)} (나)`:dn(nm):!solo()?(dn(nm)||cname(c)):me?tr('나'):CH[G.level].n;if(!netG()&&(solo()||nm))el.querySelector('b').insertAdjacentHTML('beforeend',`<em> (${cname(c)})</em>`);
  el.querySelector('i').textContent=sp?talk.t:op?tr`${G.level}단계`:netG()&&!here(c)?tr('자리를 비웠습니다'):'';el.querySelector('.t').textContent=solo()&&!me&&busy=='ai'?tr('생각 중'):tr('둘 차례')}
// 상대가 한마디 한다
let talk=null,tkt=0;function chat(k,m){if(!solo()||!opt.talk)return;const l=CH[G.level][k]||[tr('비겼네! 한 판 더 두자.')];talk={t:l[Math.random()*l.length|0],m:m||'',to:performance.now()+3600};clearTimeout(tkt);if(onMain()&&!T)strips();tkt=setTimeout(()=>{talk=null;if(G&&onMain()&&!T)strips()},3700)}
const wr=v=>.5+.5*Math.tanh(v/14);
function draw(go){const low=solo()||netG()&&G.me>=0?G.me:0;drawBoard(go);strip($('bot'),low);strip($('top'),1-low);$('table').hidden=!N||!!T;if(T){$('bar').hidden=true;return drawLesson()}
  const quiet=netG()&&!ended,e=S[view].c==null?outcome(S[view].b):G.ev?.[view];$('bar').hidden=!opt.bar||quiet;$('bar').className=low?'flip':'';if(e!=null)$('bar').firstChild.style.height=Math.round(3+94*wr(e))+'%';
  const n=last(),t=myTurn()&&!busy;$('undo').disabled=!undoTo().ok||busy=='review';$('hint').disabled=!t||netG();$('resign').disabled=!!ended||!n||busy=='review'||netG()&&G.me<0;
  $('review').disabled=busy!='review'&&(n<4||busy!=''||quiet||!ended&&!(solo()?S[n].c==G.me:true));$('review').textContent=busy=='review'?tr`분석 중 ${G.done}/${n+1}, 멈추기`:G.rv?tr('다시 분석'):tr('복기 분석');
  $('fork').hidden=netG()||busy!=''||(live()&&G.mode!='view')||S[view].c==null;$('fork').textContent=G.mode=='view'?tr('이 장면부터 컴퓨터와 두기'):tr('이 장면부터 다시 두기');
  $('back').hidden=G.mode!='view'||!store.get('resume',null);
  document.querySelectorAll('#nav button').forEach(b=>b.disabled=/first|prev/.test(b.dataset.n)?!view:live());
  $('coach').hidden=!coach;if(coach)$('coachText').innerHTML=`<h2>${tr('잠깐만요')}</h2>`+[tr`이 수는 ${Math.round(coach.d)}돌쯤 손해로 보입니다.`,...coach.x.slice(0,3)].map(t=>`<p>${esc(t)}</p>`).join('');
  const tp=tops(),td=told();$('recs').hidden=!tp.length&&!td.length;$('recs').innerHTML=td.length?`<button data-i="0" class="wide"><b>${tr`${co(td[0].m)}, 왜 좋은지 자세히 보기`}</b></button>`:tp.slice(0,3).map((x,i)=>`<button data-i="${i}"><b>${co(x.m)} ${sg(x.v)}</b><small>${tr('왜 좋은지 보기')}</small></button>`).join('')+(tp.length?`<p>${readNote(G.top[view])}</p>`:'');
  drawLog();drawGraph();drawSum();drawDay();say();drawWhy()}
const readNote=e=>(e.exact?tr('끝까지 읽어 확인한 점수입니다.'):e.n<STAGE.length&&sd?tr`${e.depth}수 앞까지 읽었습니다. 더 깊이 읽는 중입니다…`:tr`${e.depth}수 앞까지 읽은 예상 점수입니다.`)+(e.top.some(x=>x.lo)?tr(' ↓가 붙은 자리는 그 점수보다 더 나쁠 수 있습니다.'):'');
// 훈수를 받은 뒤에는 그 자리의 까닭을 펼쳐 볼 수 있다
const told=()=>!T&&!line&&!ended&&!busy&&live()&&tipMark!=null&&G.top?.[view]?.n?G.top[view].top:[];
function drawLog(){let h='';for(let i=1;i<=last();i++){const k=mark(i);h+=`<button data-i="${i}" class="${S[i].by?'w':''} ${i==view?'cur':''}" aria-label="${tr`${i}수 ${cname(S[i].by)} ${co(S[i].mv)}`} ${MARK[k]}">${co(S[i].mv)}${k?`<em>${['','?','✕','✕✕'][k]}</em>`:''}</button>`}
  $('log').innerHTML=h||`<p style="grid-column:1/5;margin:6px">${tr('둔 수가 여기에 차례로 적힙니다.')}</p>`;const c=$('log').querySelector('.cur');if(c)$('log').scrollTop=c.offsetTop-80}
const loss=i=>G.rv?.[i]?.loss||0;
const MARK=['',tr('아쉬운 수'),tr('실수'),tr('큰 실수')];
function mark(i){const d=loss(i);return d>=12?3:d>=6?2:d>=2.5?1:0}
const mine=i=>!(solo()||netG()&&G.me>=0)||S[i].by==G.me;
function drawGraph(){const el=$('graph');el.toggleAttribute('hidden',!G.rv);if(!G.rv)return;const w=el.clientWidth||340,n=last()||1,x=i=>6+(w-12)*i/n,y=v=>98-92*wr(v),e=i=>S[i].c==null?outcome(S[i].b):G.ev[i];
  const p=S.map((_,i)=>e(i)==null?'':`${x(i).toFixed(1)} ${y(e(i)).toFixed(1)}`).filter(Boolean).join('L');el.setAttribute('viewBox',`0 0 ${w} 104`);
  el.innerHTML=`<path d="M0 52H${w}" stroke="#a97708"/><path d="M${p}" fill="none" stroke="#1d1a17" stroke-width="2.5" stroke-linejoin="round"/>`+S.map((_,i)=>loss(i)>=6?`<circle cx="${x(i)}" cy="${y(e(i))}" r="4.5" fill="#b3240c"/>`:'').join('')+`<path d="M${x(view)} 0V104" stroke="#1d1a17" stroke-dasharray="3 3"/><g fill="#5b4508" font-size="13"><text x="6" y="15">${tr('흑 유리')}</text><text x="6" y="98">${tr('백 유리')}</text></g>`}
const result=()=>G.mode=='view'?tr('기보의 마지막 장면입니다.'):!ended.r?tr('비겼습니다.'):!(solo()||netG()&&G.me>=0)?tr`${cname(ended.r<0)} 승리!`:(ended.r<0)==!!G.me?tr('이겼습니다!'):tr('졌습니다.');
function say(){let t;const s=S[view];
  if(line)t=line.k?`${line.title} ${line.k}/${line.m.length}: ${cname(line.S[line.k].by)} ${co(line.m[line.k-1])}`:line.title;
  else if(note)t=note;
  else if(busy=='review')t=tr('처음부터 한 수씩 다시 읽고 있습니다.');
  else if(!live()||(ended&&G.rv)){const bad=view&&mark(view);t=view?tr`${view}수째 ${cname(s.by)} ${co(s.mv)}.`:tr('시작 장면입니다.');
    if(bad)t+=[,tr(' 아쉬운 수입니다.'),tr(' 실수입니다.'),tr(' 큰 실수입니다.')][bad];else if(G.rv&&view)t+=loss(view)<.5?tr(' 가장 좋은 수입니다.'):tr(' 괜찮은 수입니다.');if(ended&&live())t=say2(result(),ended.why)}
  else if(ended)t=say2(result(),ended.why);
  else if(coach)t=tr`${이(CH[G.level].n)} 두기 전에 한 번 더 생각해 볼까요?`;
  else if(busy=='ai')t=tr`${이(CH[G.level].n)} 생각하고 있습니다…`;
  else if(busy=='hint')t=tr('좋은 수를 찾고 있습니다…');
  else{const w=s.c;t=(solo()||netG()?(w==G.me?tr('내 차례입니다.'):netG()?tr`${dn(G.names[w])} 차례입니다.`:''):tr`${cname(w)} 차례입니다.`);if(s.pass!=null)t=say2(tr`${가(s.pass)} 둘 곳이 없어 쉽니다.`,t);
    else if(!last()&&w==G.me&&!G.hand)t+=tr(' 첫 수는 어디에 둬도 같습니다.');
    else if(opt.warn&&myTurn()){const z=tops().length?G.top[view]:null,k=legals(s.b,w).filter(n=>CORN.includes(n)),g=legals(s.b,w).filter(n=>gives(s,n).length);if(k.length)t+=tr` ${k.map(co).join(LJ)} 귀를 잡을 수 있습니다.`+(z&&!k.includes(z.top[0].m)&&!k.some(n=>z.top.some(x=>x.m==n&&z.top[0].v-x.v<2.5))?tr` 그래도 지금은 ${이(co(z.top[0].m))} 더 급합니다.`:'');else if(g.length)t+=g.length>4?tr` ${g.slice(0,4).map(co).join(LJ)} 같은 자리에 두면 상대가 귀를 잡을 수 있습니다.`:tr` ${g.map(co).join(LJ)}에 두면 상대가 귀를 잡을 수 있습니다.`}}
  const o=!line&&!note&&!busy&&(!ended||!live())&&opName(s);if(o)t+=tr` 이 모양은 ‘${tx(o.n)}’입니다.`;
  $('say').textContent=t}

// ───────── 이유 설명 ─────────
// 엔진이 읽은 값과 판에서 바로 세어 확인되는 사실만 문장으로 만든다.
const bat=w=>{const c=w.at(-1);return/\d/.test(c)?[17,8,0,16,0,0,1,8,8,0][c]:/[가-힣]/.test(c)?(c.charCodeAt(0)-44032)%28:0};
const J=(w,a,b)=>KO?w+(bat(w)?a:b):w,을=w=>J(w,'을','를'),이=w=>J(w,'이','가');
const ro=v=>{if(!KO)return'';const b=bat(String(Math.abs(Math.round(v))));return b&&b!=8?'으로':'로'};
const who=c=>netG()&&G.me<0?dn(G.names[c]):!(solo()||netG())?cname(c):G.me==c?ME:netG()?FOE:CH[G.level]?.n||FOE,가=c=>KO&&who(c)==ME?'내가':이(who(c)),의=c=>KO&&who(c)==ME?'내':who(c);
const cornersOf=(b,c)=>CORN.filter(n=>flipsOf(b,n,c).length);
// n에 두면 새로 내주는 귀
function gives(s,n){const a=applyMove(s.b,n,s.c);if(!a)return[];const o=1-s.c,before=cornersOf(s.b,o);return cornersOf(a.b,o).filter(k=>!before.includes(k))}
const LINES=[[1,0],[0,1],[1,1],[1,-1]].map(([dx,dy])=>Array.from({length:64},(_,s)=>{const o=[s];for(const g of[1,-1]){let x=s%8+dx*g,y=(s>>3)+dy*g;while(x>=0&&y>=0&&x<8&&y<8){o.push(y*8+x);x+=dx*g;y+=dy*g}}return{all:o,nb:[1,-1].map(g=>{const x=s%8+dx*g,y=(s>>3)+dy*g;return x>=0&&y>=0&&x<8&&y<8?y*8+x:-1})}}));
// 다시는 뒤집힐 수 없는 돌
function stable(b,c){const st=new Set;for(let go=true;go;){go=false;for(let s=0;s<64;s++)if(b[s]===c&&!st.has(s)&&LINES.every(L=>L[s].nb.some(n=>n<0||st.has(n))||L[s].all.every(n=>b[n]!=null))){st.add(s);go=true}}return st}
function region(b,n){const seen=new Set([n]),l=[n];while(l.length){const s=l.pop();for(const L of LINES)for(const k of L[s].nb)if(k>=0&&b[k]==null&&!seen.has(k)){seen.add(k);l.push(k)}}return seen.size}
const inner=(b,n)=>LINES.every(L=>L[n].nb.every(k=>k<0||b[k]!=null));
function reasons(s,n,best){const c=s.c,o=1-c,a=applyMove(s.b,n,c);if(!a)return[];const t=after(s,n),out=[],om=legals(a.b,o),was=legals(s.b,o),gv=gives(s,n),E=left64(s),bc=cornersOf(s.b,o),ac=cornersOf(a.b,o),saved=bc.filter(k=>!ac.includes(k)&&k!=n);
  if(t.c==null){const v=outcome(t.b)*(c?-1:1);return[v>0?tr`판이 끝나고 ${v}돌 차이로 이깁니다`:v?tr('판이 끝납니다'):tr('판이 비긴 채 끝납니다')]}
  if(CORN.includes(n))out.push(tr('귀를 차지합니다. 귀의 돌은 다시 뒤집히지 않습니다'));
  if(!om.length)out.push(tr`${가(o)} 둘 곳이 없어 쉬어야 합니다. 한 번 더 둘 수 있습니다`);
  if(saved.length)out.push(tr`${가(o)} ${saved.map(co).join(LJ)} 귀를 잡으려던 길을 막습니다`);
  if(CORN.includes(n)){const k=stable(a.b,c).size-stable(s.b,c).size;if(k>2)out.push(tr`뒤집히지 않는 돌이 한꺼번에 ${k}개 늘어납니다`)}
  if(om.length&&om.length<=4&&E>6)out.push(tr`${가(o)} 둘 수 있는 자리가 ${om.length}곳뿐입니다`);
  else if(om.length&&was.length-om.length>=3&&E>6)out.push(tr`${가(o)} 둘 수 있는 자리를 ${was.length}곳에서 ${om.length}곳으로 줄입니다`);
  if(E>16&&a.f.every(x=>inner(a.b,x)))out.push(tr`안쪽 돌 ${a.f.length}개만 뒤집어 상대가 기댈 바깥 벽을 만들지 않습니다`);
  else if(E>16&&a.f.length<=2&&om.length>4&&om.length<=was.length&&was.length-om.length<3)out.push(tr`${a.f.length}개만 조용히 뒤집어 ${가(o)} 둘 수 있는 자리를 늘리지 않습니다`);
  if(E<=16&&om.length&&region(s.b,n)%2==1&&region(s.b,n)<E)out.push(tr`빈칸이 홀수(${region(s.b,n)}개)인 구역에 먼저 들어갑니다. 서로 번갈아 채우면 그 구역의 마지막 수를 내가 둡니다`);
  if(gv.length)out.push(best?tr`${gv.map(co).join(LJ)} 귀를 열어 주지만, 앞을 읽어 보면 다른 자리보다 낫습니다`:tr`${gv.map(co).join(LJ)} 귀를 여는 수입니다`);
  return out}
// 눈앞에서 보이는 까닭이 모자라면, 서로 잘 두었을 때 벌어질 일에서 사실을 찾는다: 이름난 첫머리, 잡게 되는 귀, 몇 수 뒤 둘 자리의 넓이
function ahead(s,x){const c=s.c,w=walk(0,s,[x.m,...x.pv||[]]),out=[],o=!G.hand&&!G.b0&&!T&&opName(w.S[1]);if(o)out.push(tr`이름난 첫머리 ‘${tx(o.n)}’의 모양이 됩니다`);
  const g=w.m.findIndex((m,k)=>k>1&&w.S[k+1].by==c&&CORN.includes(m)),l=w.m.findIndex((m,k)=>k&&w.S[k+1].by!=c&&CORN.includes(m));if(g>0&&(l<0||l>g))out.push(tr`서로 잘 두면 ${g+1}수째에 ${가(c)} ${co(w.m[g])} 귀를 잡습니다`);
  for(const k of[6,4])if(w.S[k]&&w.S[k].c!=null){const a=legals(w.S[k].b,c).length,b=legals(w.S[k].b,1-c).length;if(a-b>=3)out.push(tr`서로 잘 두면 ${k}수 뒤에 ${가(c)} 둘 수 있는 자리는 ${a}곳, 상대는 ${b}곳이 됩니다`);break}
  return out}
const whyOf=(s,x,best)=>{const a=reasons(s,x.m,best);return a.length>1?a:[...a,...ahead(s,x)]};
const pct=(v,x)=>x?(v>0?tr`${Math.round(v)}돌 이김`:v<0?tr`${-Math.round(v)}돌 짐`:tr('비김')):tr`예상 차이 ${sg(v)}`;
function walk(at,s,mv){const out=[s],m=[];for(const n of mv){const p=out.at(-1);if(p.c==null)break;const x=after(p,n);if(!x)break;m.push(n);out.push(x)}return{at,S:out,m}}
function explain(i){return memo[i]??=explainOf(i,G.rv[i])}
function explainOf(i,r){const pre=S[i-1],post=S[i],c=post.by,o=1-c,u=post.mv,out=[],flawed=r.loss>=2.5,b=r.best;if(!r||b==null)return{out:[]};
  const good=walk(i-1,pre,[b,...r.pv]),bad=walk(i-1,pre,[u,...(r.pvb||[])]),w=r.v,l=r.v-r.loss;
  if(flawed){
    if(r.x)out.push(w>0&&l<0?tr`끝까지 읽으면 ${가(c)} ${Math.round(w)}돌 이기던 판이 ${-Math.round(l)}돌 지는 판으로 바뀌었습니다.`:w>0&&l==0?tr('이기던 판이 비기는 판이 됐습니다.'):tr`끝까지 읽은 결과가 ${pct(w,1)}에서 ${pct(l,1)}으로 바뀌었습니다.`);
    else out.push(tr`${의(c)} 쪽 예상 차이가 ${sg(w)}에서 ${sg(l)+ro(l)} 나빠졌습니다.`);
    const gv=gives(pre,u),ga=applyMove(pre.b,b,c),om=legals(post.b,o).length,bm=legals(ga.b,o).length;
    if(CORN.includes(b)&&!CORN.includes(u))out.push(tr`${co(b)} 귀를 잡을 수 있었는데 놓쳤습니다.`);
    if(gv.length)out.push(tr`${gv.map(co).join(LJ)} 귀를 내줬습니다.`+(isX(u)?tr(' 귀에 대각선으로 붙은 자리는 귀를 여는 문이 되기 쉽습니다.'):''));
    if(om-bm>=3)out.push(tr`${가(o)} 둘 수 있는 자리가 ${om}곳이 됐습니다. ${co(b)}에 뒀다면 ${bm}곳이었습니다.`);
    if(post.f.length-ga.f.length>=4&&left64(pre)>14)out.push(tr`${post.f.length}개를 한꺼번에 뒤집었습니다. 중간에는 많이 뒤집을수록 상대가 기댈 돌이 늘어납니다.`)
    if(r.pvb?.length&&post.c==o){const n=r.pvb[0],q=reasons(post,n)[0];out.push(tr`이제 ${가(o)} ${co(n)}에 두는 것이 좋습니다.`+(q?SP+q+P:''))}}
  if(flawed||r.loss<.5){const why=reasons(pre,b,1);out.push((r.loss<.5?'':tr`대신 ${이(co(b))} 더 좋았습니다. `)+(why.length?full(why.slice(0,3)):r.x?tr('끝까지 읽어 확인한 가장 좋은 수입니다.'):tr('눈에 띄는 수는 아니지만 앞을 읽어 보면 형세가 가장 좋게 남습니다.')))}
  return{out,bad:flawed&&bad.m.length>1?bad:null,good:flawed&&good.m.length?good:null}}

// ───────── 추천 수 설명 카드 ─────────
let tip=null,help=null;const vars=new Map,aide=()=>help??=new Thinker(brain.bin);   // 설명은 따로 읽어 분석을 막지 않는다
function closeTip(){tip=null;$('tip').hidden=true}
function openTip(i,l=tip&&tip.at==view?tip.list:tops().length?tops():told()){const x=l[i];if(!x)return;tip={at:view,m:x.m,x,list:l,exact:G.top[view].exact,s:S[view],v:0};drawTip();loadVars(tip)}
async function loadVars(t){const s1=after(t.s,t.m),key=s1.b.map(x=>x??2).join('')+s1.c;if(vars.has(key)){t.vars=vars.get(key);return drawTip()}
  if(s1.c==null||s1.c==t.s.c){t.vars=[];return drawTip()}
  const r=await aide().ask(q(s1,{all:16,depth:40,end:22,ms:1200,pv:7,sel:1.6}));if(!r){t.vars=[];if(tip==t)drawTip();return}
  const v=r.top.filter((y,n)=>!n||y.v>=r.top[0].v-14).slice(0,3).map(y=>({m:y.m,pv:y.pv,v:-y.v,x:y.x}));vars.set(key,v);if(vars.size>200)vars.delete(vars.keys().next().value);t.vars=v;if(tip==t)drawTip()}
const feel=(v,w,n)=>v>14?tr` 그 뒤 ${w} 크게 앞섭니다 (${n}).`:v>4?tr` 그 뒤 ${w} 앞섭니다 (${n}).`:v>1.5?tr` 그 뒤 ${w} 조금 앞섭니다 (${n}).`:v>=-1.5?tr` 그 뒤 형세는 팽팽합니다 (${n}).`:v>=-4?tr` 그 뒤 ${w} 조금 밀립니다 (${n}).`:tr` 그 뒤 ${w} 밀립니다 (${n}).`;
function story(t,y){const c=t.s.c,o=1-c,w=walk(0,t.s,[t.m,y.m,...y.pv]),f=reasons(w.S[1],y.m)[0],a=w.m[2],s2=w.S[2];let h=tr`${가(o)} ${co(y.m)}에 둡니다.`+(f?SP+f+P:'');
  if(a!=null&&s2.c==c){const g=reasons(s2,a)[0];h+=tr` 그러면 ${가(c)} ${co(a)}에 받습니다.`+(g?SP+g+P:'')}
  const m=Math.abs(Math.round(y.v));return h+(y.x?y.v>0?tr` 끝까지 두면 ${가(c)} ${m}돌 이깁니다.`:y.v<0?tr` 끝까지 두면 ${가(c)} ${m}돌 집니다.`:tr` 끝까지 두면 비깁니다.`:feel(y.v,가(c),sg(y.v)))}
function mini(s,k,cap){let o='';for(let i=1;i<8;i++)o+=`M${i*20} 0V160M0 ${i*20}H160`;const j=SK();
  return`<svg viewBox="0 0 160 160" aria-hidden="true"><rect width="160" height="160" fill="${j.bg}"/><path d="${o}" stroke="${j.ln}" fill="none"/>${s.b.map((c,n)=>c==null?'':`<circle cx="${n%8*20+10}" cy="${(n>>3)*20+10}" r="8.2" fill="${c?'#f6f4ec':'#141518'}"/>`).join('')}${s.mv!=null?`<circle cx="${s.mv%8*20+10}" cy="${(s.mv>>3)*20+10}" r="2.6" fill="#e2411c"/>`:''}</svg>`}
function drawTip(){const t=tip;if(!t)return;const z=t.vars?.[0];if(z&&!t.x.x){if(z.x||t.x.lo)t.x={...t.x,v:z.v,x:z.x,lo:false};else if(z.v!=t.x.v){const d=t.x.v-z.v;t.vars=t.vars.map(y=>y.x?y:{...y,v:y.v+d})}}   // 끝까지 읽은 쪽을 믿고, 둘 다 예상이면 머리말의 점수와 같은 잣대로 맞춘다
  const el=$('tip'),c=t.s.c,y=t.vars?.[t.v],w=walk(t.at,t.s,y?[t.m,y.m,...y.pv]:[t.m,...t.x.pv]);t.w=w;const rs=whyOf(t.s,t.x,t.list[0].m==t.m),fr=Math.min(4,w.m.length);
  el.innerHTML=`<div class="tabs">${t.list.slice(0,3).map((x,i)=>`<button data-i="${i}" class="${x.m==t.m?'on':''}">${i+1}. ${co(x.m)}</button>`).join('')}<button data-x aria-label="${tr('설명 닫기')}">${tr('닫기')}</button></div>
  <h2>${KO?가(c):cname(c)} ${co(t.m)}</h2><p class="pc">${t.x.x?tr`끝까지 읽었습니다. ${pct(t.x.v,1)}, 돌 ${flipsOf(t.s.b,t.m,c).length}개를 뒤집습니다`:tr`예상 차이 ${sg(t.x.v)}돌, 돌 ${flipsOf(t.s.b,t.m,c).length}개를 뒤집습니다`}</p>
  <ul>${(rs.length?rs:[(t.list[0].v-t.x.v<.5?tr('눈에 띄는 까닭은 없지만, 앞을 읽어 보면 형세가 좋게 남는 자리입니다'):tr`가장 좋은 ${co(t.list[0].m)}보다 ${Math.max(1,Math.round(t.list[0].v-t.x.v))}돌쯤 덜 좋은 자리입니다`)]).map(x=>`<li>${x}${P}</li>`).join('')}</ul>
  <h3>${tr('다음에 벌어질 일')}</h3><div class="film">${Array.from({length:fr},(_,k)=>`<button class="fr" data-k="${k+1}">${mini(w.S[k+1])}${k+1}. ${cname(w.S[k+1].by)} ${co(w.m[k])}</button>`).join('')}</div><button data-p class="go">${tr('판에서 이 수순 재생')}</button>`+
  (t.vars?(t.vars.length?`<h3>${tr('상대가 어떻게 받느냐에 따라')}</h3>`:'')+t.vars.map((v,i)=>`<button class="var ${i==t.v?'on':''}" data-v="${i}"><b>${i?(v.v-t.vars[0].v>3?tr('상대가 실수하면'):tr('다르게 받으면')):tr('상대의 가장 좋은 응수')}</b>${story(t,v)}</button>`).join(''):`<p>${tr('상대의 응수를 읽고 있습니다…')}</p>`);el.hidden=false}
$('tip').onclick=e=>{if(!tip)return;const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('x'in d)closeTip();else if(d.i)openTip(+d.i);else if(d.v){tip.v=+d.v;drawTip()}
  else{const w=tip.w,k=+d.k;closeTip();if(k){endLine();line={...w,k,title:tr('추천 수순')};draw()}else playLine(w,tr('추천 수순'))}};
$('recs').onclick=e=>{const b=e.target.closest('[data-i]');if(b)openTip(+b.dataset.i)};

const PHASE=[[tr('초반'),41,60,'quiet'],[tr('중반'),17,40,'mid'],[tr('끝내기'),0,16,'e8']];
function drawSum(){const el=$('sum');el.hidden=!G.rv||busy=='review';if(el.hidden)return;const one=solo()||netG()&&G.me>=0,sides=one?[G.me]:[0,1];let h=`<h2>${tr('복기 성적표')}</h2>`,weak=null,worst=0;
  for(const c of sides){if(!one)h+=`<h3>${esc(G.names?.[c]?cname(c)+LJ+dn(G.names[c]):cname(c))}</h3>`;for(const[t,a,b,k]of PHASE){let n=0,d=0;for(let i=1;i<=last();i++){const E=left64(S[i-1]);if(S[i].by==c&&E>=a&&E<=b){n++;d+=loss(i);if(loss(i)>loss(worst))worst=i}}if(!n)continue;const v=d/n;if(one&&n>2&&v>=1.5&&(!weak||v>weak.v))weak={v,t,k};
    h+=`<div class="ph"><b>${t}</b><span><i style="width:${Math.max(3,100-Math.min(97,v*16))}%"></i></span><small>${v<.7?tr('아주 좋음'):v<1.5?tr('좋음'):v<3?tr('보통'):tr('아쉬움')}</small></div><p>${tr`${n}수, 한 수에 평균 ${v.toFixed(1)}돌 손해`}</p>`}}
  if(loss(worst)>=2.5)h+=`<button data-r="${worst}">${tr`승부가 갈린 곳: ${worst}수 ${co(S[worst].mv)}, ${Math.round(loss(worst))}돌 손해`}</button>`;
  if(G.mk)h+=`<button data-k="my">${tr`이 판의 실수 ${G.mk}개를 문제로 담았습니다. 풀어 보기`}</button>`;if(weak&&CO.P[weak.k]?.length)h+=`<button data-k="${weak.k}">${tr`${이(weak.t)} 가장 약합니다. ‘${bookName(weak.k)}’ 풀기`}</button>`;el.innerHTML=h}
const nextBad=()=>S.findIndex((_,i)=>i>view&&mark(i)&&mine(i));
function drawWhy(){const el=$('why'),on=(G.rv||line)&&busy!='review';el.hidden=!on;if(!on)return;const e=G.rv&&view?explain(view):null,nb=G.rv?nextBad():-1,c=[0,0,0];if(G.rv)for(let i=1;i<=last();i++)if(mine(i)){const k=mark(i);if(k)c[k-1]++}
  if(G.rv)$('whyText').innerHTML=(e?.out.length?e.out:[view?'':!(solo()||netG())?tr`이 판에는 큰 실수 ${c[2]}번, 실수 ${c[1]}번, 아쉬운 수 ${c[0]}번이 있었습니다.`:tr`나는 큰 실수 ${c[2]}번, 실수 ${c[1]}번, 아쉬운 수 ${c[0]}번이 있었습니다.`]).filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('');else $('whyText').textContent=tr('앞으로 벌어질 수순을 미리 보는 중입니다.');
  $('seeBad').hidden=!e?.bad;$('seeGood').hidden=!e?.good;$('nextBad').disabled=nb<0;$('nextBad').hidden=!G.rv;$('nextBad').textContent=nb<0?tr('남은 실수 없음'):tr('다음 실수');$('lineBack').hidden=!line}
let lt=0;
function playLine(w,title){clearTimeout(lt);closeTip();const t=line={...w,k:0,title};cur=null;draw();if($('board').getBoundingClientRect().top<0)$('play').scrollIntoView({behavior:calm.matches?'auto':'smooth'});const step=()=>{if(line!=t||t.k>=t.m.length)return;t.k++;clack(t.S[t.k].f.length);draw(1);lt=setTimeout(step,Math.max(1000,animLeft()+450))};lt=setTimeout(step,500)}
const endLine=()=>{clearTimeout(lt);line=null};

// ───────── 소리 ─────────
let ac;
function tick(at,v,g){const t=ac.currentTime+at,n=ac.createBufferSource(),b=ac.createBuffer(1,1400,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<1400;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/100);n.buffer=b;
  const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=2500*v;f.Q.value=1.4;const a=ac.createGain();a.gain.value=g;n.connect(f).connect(a).connect(ac.destination);n.start(t);
  for(const[hz,l]of[[820,.05],[300,.08]]){const o=ac.createOscillator(),k=ac.createGain();o.frequency.value=hz*v;k.gain.setValueAtTime(.2*g,t);k.gain.exponentialRampToValueAtTime(.0008,t+l);o.connect(k).connect(ac.destination);o.start(t);o.stop(t+l+.01)}}
function clack(n=0){if(!opt.sound)return;try{ac??=new AudioContext;if(ac.state!='running')ac.resume();tick(.05,.9+Math.random()*.1,1);for(let i=0;i<Math.min(n,8);i++)tick(.36+i*.062,1.25+i*.05,.42)}catch{}}
const tone=(hz,at,l)=>{const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=hz;g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.0008,t+l);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+l)};
function shout(t,win){const e=$('toast');e.textContent=t;e.classList.remove('show');void e.offsetWidth;e.classList.add('show');if(opt.sound&&win!=null)try{ac??=new AudioContext;(win?[523,659,784,1047]:[440,392,330]).forEach((h,i)=>tone(h,i*.13,.4))}catch{}}

// ───────── 대국 진행 ─────────
function addMove(n){const s=after(S[last()],n);if(!s)return false;quit();endLine();wipe(G.moves.length);G.moves.push(n);S.push(s);view=last();cur=tipMark=null;note='';closeTip();judge();clack(s.f.length);if(s.pass!=null&&!T)setTimeout(()=>shout(tr`${cname(s.pass)} 쉼`),animLeft()+500);return true}
function play(n){const by=S[last()].c;if(!addMove(n))return;if(solo()&&!ended){if(S[last()].pass==G.me)chat('pass','joy');else if(CORN.includes(n))by==G.me?chat('lost','sad'):chat('got','joy')}save();if(netG())netPlay();if(ended)finish();draw(1);if(!ended)next()}
function finish(){if(solo()&&!G.scored){G.scored=1;save();const r=store.get('rec',{}),k=r[G.level]??=[0,0,0];const w=!ended.r?1:(ended.r<0)==!!G.me?0:2;k[w]++;store.set('rec',r);if(!G.hand){const h=store.get('hist',{});h[G.level]=[...(h[G.level]||[]),w].slice(-3);store.set('hist',h)}
    const b=store.get('best',{}),v=S[last()].c==null?outcome(S[last()].b)*(G.me?-1:1):0;b.now=w?0:(b.now||0)+1;b.run=Math.max(b.run||0,b.now);if(!w)b.big=Math.max(b.big||0,v);store.set('best',b);keepProg()}
  tickClock(0);
  if(S[last()].c==null&&!calm.matches)note=tr('돌을 세어 봅니다…');const my=G,t=tok;setTimeout(async()=>{if(G==my&&tok==t&&ended){const full=S[last()].c==null&&live(),wait=full?countUp(S[last()].b):0;if(wait)await sleep(wait);if(G!=my||tok!=t)return;note='';say();if(solo())chat(!ended.r?'draw':(ended.r<0)==!!G.me?'lose':'win',!ended.r?'':(ended.r<0)==!!G.me?'sad':'joy');if(S[last()].c==null)shout(`${count(S[last()].b,0)} : ${count(S[last()].b,1)}`,!ended.r?null:!(solo()||netG()&&G.me>=0)||(ended.r<0)==!!G.me);setTimeout(()=>{if(G==my&&tok==t&&ended)showEnd()},S[last()].c==null?1300:0)}},900)}
const wdl=r=>r[1]?tr`${r[0]}승 ${r[1]}무 ${r[2]}패`:tr`${r[0]}승 ${r[2]}패`,recText=l=>{const r=store.get('rec',{})[l];return r?wdl(r):''};
// 같은 단계에서 세 판 내리 이기면 올리고, 세 판 내리 지면 내리기를 권한다
function advice(){if(!solo()||G.hand)return 0;const h=store.get('hist',{})[G.level]||[];return h.length<3?0:h.every(x=>x==0)&&G.level<10?G.level+1:h.every(x=>x==2)&&G.level>1?G.level-1:0}
function showEnd(){gameBadges();$('end').querySelector('h2').textContent=result();$('end').querySelector('p').textContent=ended.why+(solo()&&recText(G.level)?tr` ${CH[G.level].n} 상대 전적은 ${recText(G.level)}입니다.`:'');$('endNew').textContent=tr('한 판 더');const a=advice();$('endLv').hidden=!a;if(a){$('endLv').textContent=a>G.level?tr`${CH[a].n}에게 도전`:tr`${J(CH[a].n,'과','와')} 두기`;$('endLv').dataset.l=a}$('endReview').textContent=G.rv?tr('성적표 보기'):tr('복기하기');$('end').hidden=false}
async function next(){
  if(solo()&&opt.coach&&!G.clk&&!ended&&S[last()].c!=G.me&&S[last()].by==G.me&&G.ok!=last()&&G.level<9){if(await check())return}
  if(solo()&&S[last()].c!=G.me){busy='ai';draw();const t=tok,s=S[last()],t0=performance.now(),wait=Math.max(650,animLeft()+280),r=await brain.ask(q(s,{lv:G.level,fl:flipBits(s.b,s.c)}));
    await sleep(Math.max(0,wait-(performance.now()-t0)));if(t!=tok)return;busy='';const L=legals(s.b,s.c);return play(L.includes(r?.best)?r.best:L[0])}
  look()}
// ── 분석: 훈수, 자리마다 점수, 형세 막대가 모두 이 하나의 결과(G.top)를 쓴다 ──
// 짧게 읽어 먼저 보여 주고, 차례로 더 깊이 읽어 고친다. 치환표가 남아 있어 앞에서 읽은 것은 다시 읽지 않는다
const STAGE=[{depth:12,end:16,ms:400},{depth:40,end:24,ms:1000},{depth:40,end:24,ms:2200},{depth:40,end:24,ms:4500}];
let sd=null;const read1=(s,o)=>brain.ask(q(s,{all:10,pv:7,sel:1.6,...o}));
const enough=(e,k)=>!!e&&(e.exact||e.n>=k);
function study(i,need){const s=S[i],t=tok;G.top??=[];if(enough(G.top[i],need))return Promise.resolve(true);
  if(sd){if(sd.s==s){sd.need=Math.max(sd.need,need);return sd.p}quit()}
  const me=sd={s,need};me.p=(async()=>{let e=G.top[i];if(!e?.n)e=null;
    while(!enough(e,me.need)){const was=e?.top[0].m,r=await read1(s,STAGE[e?.n||0]);if(sd!=me)return false;if(t!=tok||!r?.top?.length||S[i]!=s){sd=null;return false}
      const n=(e?.n||0)+1,sure=n>1&&was==r.top[0].m&&(r.top.length<2||r.top[0].v-r.top[1].v>5);e=G.top[i]={top:r.top,exact:r.exact,depth:r.depth,n:sure?STAGE.length:n};G.ev[i]=byC(r.top[0].v,s.c);
      if(view==i&&onMain()&&!T&&busy!='ai'){draw();if(tip?.at==i&&tip.s==s){const y=r.top.find(x=>x.m==tip.m);if(y){Object.assign(tip,{x:y,list:r.top,exact:r.exact});drawTip()}}}}
    sd=null;save();return true})();return me.p}
function quit(){if(sd){sd=null;brain.cancel()}}
let lk=0;
function look(){clearTimeout(lk);lk=setTimeout(async()=>{if(!G||T||busy||line||netG()&&!ended||!onMain())return;const t=tok,i=view,s=S[i];
  if(s.c==null||(live()&&!ended&&!myTurn())||!opt.arrows&&(!opt.bar||G.ev[i]!=null))return;
  await study(i,opt.arrows?STAGE.length:1);if(t==tok&&view!=i&&!busy)look()},Math.max(view==last()?0:200,animLeft()))}
function stop(){tok++;sd=null;coach=null;clearInterval(tally);endLine();closeTip();busy='';note='';brain.cancel();$('end').hidden=true}
function undoTo(){let n=G.moves.length;if(!n||G.flag!=null||['view','net'].includes(G.mode))return{ok:false};if(G.resign!=null)return{ok:true,n};if(!solo())return{ok:true,n:n-1};do n--;while(n>0&&S[n].c!=G.me);return{ok:S[n].c==G.me,n}}
function cut(n){stop();G.moves.length=n;wipe(n);delete G.resign;delete G.flag;S.length=n+1;view=n;cur=tipMark=null;judge();save();draw();if(!ended){next();tickClock(1)}}
// 코치: 컴퓨터가 두기 전에 내 수를 다시 읽어, 크게 손해면 멈추고 묻는다. 훈수로 알려 준 수는 탓하지 않는다
async function check(){const i=last(),t=tok,pre=S[i-1],u=S[i].mv;if(legals(pre.b,pre.c).length<2)return false;let r=G.top?.[i-1];if(r?.top[0].m==u)return false;busy='ai';draw();
  if(!enough(r,2))r=await read1(pre,{all:14,depth:16,end:18,ms:900});if(t!=tok)return true;busy='';const p=r?.top?.find(x=>x.m==u);if(!p)return false;const b=r.top[0],d=b.v-p.v;if(d<8||p.v>16||b.v<-24)return false;
  await sleep(animLeft()+150);if(t!=tok)return true;const x=explainOf(i,{best:b.m,v:b.v,loss:d,pv:b.pv,pvb:p.pv,x:r.exact&&p.x}).out.filter(s=>!s.includes(co(b.m)));coach={i,d,x};draw();$('coach').scrollIntoView({block:'nearest'});return true}
$('cRe').onclick=()=>{if(coach)cut(coach.i-1)};$('cGo').onclick=()=>{if(!coach)return;coach=null;G.ok=last();save();draw();next()};
function hintNote(i){const s=S[i],e=G.top[i],[b,...o]=e.top,w=whyOf(s,b,1),tie=o.filter(x=>!x.lo&&b.v-x.v<(e.exact?.01:.3)).slice(0,2).map(x=>co(x.m)),r=Math.round(b.v),old=tipMark;tipMark=b.m;
  note=say2(tr`훈수: ${co(b.m)}.`,old!=null&&old!=b.m&&tr('더 읽어 보니 이쪽이 낫습니다.'),w[0]?w[0]+P:tr('앞을 읽어 보면 형세가 가장 좋게 남습니다.'),tie.length&&(e.exact?tr`${tie.join(LJ)}도 결과가 같습니다.`:tr`${tie.join(LJ)}도 결과가 거의 같습니다.`),
    e.exact?tr('끝까지 읽어 확인했습니다.'):tr`${e.depth}수 앞까지 읽었습니다.`,e.exact&&(r>0?tr`잘 두면 ${r}돌 이깁니다.`:r<0?tr`서로 잘 두면 ${-r}돌 지지만 가장 덜 집니다.`:tr('서로 잘 두면 비깁니다.')));draw()}
// 3단계까지 읽고 알려 준 뒤에도 뒤에서 마저 읽는다. 답이 바뀌면 고쳐 말한다
async function hint(){busy='hint';tipMark=null;const t=tok,i=last();draw();const ok=await study(i,3);if(t!=tok)return;busy='';if(!ok||!G.top[i]?.top?.length){note=tr('수를 읽지 못했습니다. 한 번 더 눌러 주세요.');return draw()}
  hintNote(i);const m=tipMark;if(await study(i,STAGE.length)&&t==tok&&last()==i&&live()&&!line&&tipMark==m)hintNote(i)}
// 복기: 끝에서부터 거꾸로 읽는다. 뒤 장면의 답이 치환표에 남아 앞 장면을 더 깊고 빠르게 읽는다
async function review(){stop();busy='review';const t=tok,n=last(),rv=[],ev=[],got=[],g=G,old=G.top||[];G.done=0;wipe(n);tipMark=null;draw();
  const read=async(i,o)=>{const s=S[i];if(s.c==null){ev[i]=outcome(s.b);got[i]={exact:true,depth:0};return true}
    let r=!o.again&&enough(old[i],3)?old[i]:await read1(s,{all:16,pv:8,...o});if(t!=tok)return false;if(!r?.top?.length){busy='';note=tr('분석하지 못했습니다. 한 번 더 눌러 주세요.');draw();return false}got[i]=r;let v=r.top[0].v;
    if(i<n){const u=G.moves[i],p=r.top.find(x=>x.m==u),b=r.top[0],nx=got[i+1];let pv=p.v,px=p.x;const nv=byC(ev[i+1],s.c);          // 실제로 둔 수는 다음 장면에서 더 깊이 읽었다. 그쪽이 더 좋게 보면 그 값을 믿는다
      if(!r.exact&&nv>pv&&(nx.exact||nx.depth+1>=r.depth)){pv=nv;v=Math.max(v,pv)}
      const same=v-pv<.01;rv[i+1]={best:same?u:b.m,v,loss:Math.max(0,v-pv),pv:(same?p:b).pv,pvb:p.pv,x:r.exact&&px?1:0,g:r.top[1]?b.v-r.top[1].v:0,w:b.v>0&&r.top[1]?.v<=0?1:0}}
    ev[i]=byC(v,s.c);return true};
  for(let i=n;i>=0;i--){if(!await read(i,{depth:40,end:22,ms:left64(S[i])>22?380:1500}))return;G.done=n-i+1;$('review').textContent=tr`분석 중 ${G.done}/${n+1}, 멈추기`}
  const sus=rv.map((r,i)=>r?.loss>=2&&!r.x&&!enough(old[i-1],3)?i:0).filter(Boolean);let c=0;for(const i of sus){$('review').textContent=tr`실수 확인 중 ${++c}/${sus.length}, 멈추기`;if(!await read(i-1,{depth:40,end:24,ms:2000,again:1}))return}
  for(let i=1;i<=n;i++)if(rv[i]?.loss>=2.5&&!rv[i].pvb.length&&S[i].c!=null){const r=await read1(S[i],{depth:14,end:16,ms:1000,all:0});if(t!=tok)return;if(r?.top?.length)rv[i].pvb=[r.top[0].m,...r.top[0].pv]}
  if(t!=tok||G!=g)return;Object.assign(G,{ev,rv});G.top=[];got.forEach((e,i)=>{if(e?.top)G.top[i]={top:e.top.map(x=>({...x})),exact:e.exact,depth:e.depth,n:enough(old[i],3)?old[i].n:2}});memo={};busy='';G.mk=keepMine();if(solo()&&S[last()].c==null&&G.moves.length>40&&!S.some((_,i)=>i&&mine(i)&&loss(i)>=6))award('clean');save();if(G.item)putItem({...lib.find(x=>x.id==G.item),an:{ev,rv}});view=0;const bad=nextBad();view=last();if(bad>0)show(bad);else{note=tr('뚜렷한 실수가 없습니다.');draw()}}
function show(i){i=Math.max(0,Math.min(last(),i));const fwd=!line&&i==view+1;endLine();view=i;cur=null;note='';tipMark=i&&mark(i)?G.rv[i].best:null;closeTip();$('end').hidden=true;
  if(fwd)clack(S[i].f.length);if(tipMark!=null&&S[i].b[tipMark]!=null)tipMark=null;draw(fwd);look()}
function begin(){stop();store.set('resume',null);const c=cfg,h=+c.hand,t=(+c.clock||0)*6e4,me=c.mode=='duo'||h?0:c.side=='rand'?Math.random()*2|0:+c.side;G={v:1,mode:c.mode,level:c.level,me,hand:h,moves:[],ev:[],top:[],...(t?{clk:[t,t]}:{})};memo={};cur=tipMark=null;rebuild();save();page('main');fit();draw();chat('hi','joy');next();tickClock(1)}

// ───────── 조작 ─────────
function hit(e){const b=$('board').getBoundingClientRect(),x=Math.floor(((e.clientX-b.left)/b.width*1000-M)/C),y=Math.floor(((e.clientY-b.top)/b.height*1030-M)/C);return x<0||y<0||x>7||y>7?null:y*8+x}
function put(n){if(busy||!myTurn()||n==null)return;const s=S[last()];if(!flipsOf(s.b,n,s.c).length){if(s.b[n]==null){note=tr`${co(n)}에는 둘 수 없습니다. 상대 돌을 사이에 끼우는 자리여야 합니다.`;if(T){T.msg=note;return drawLesson()}say()}return}
  if(T)return learnPut(n);play(n)}
const board=$('board');
board.addEventListener('pointermove',e=>{if(!G||e.pointerType!='mouse'||opt.twice)return;const n=hit(e);if(n!=cur){cur=n;drawGhost()}});
board.addEventListener('pointerleave',e=>{if(e.pointerType=='mouse'&&!opt.twice&&cur!=null){cur=null;drawGhost()}});
board.addEventListener('click',e=>{if(!G)return;const n=hit(e);if(line)return show(view);if(!myTurn()||busy)return;const s=S[last()];if(!opt.twice||n==cur||n==null||!flipsOf(s.b,n,s.c).length)return put(n);
  cur=n;note=tr`${co(n)}. 한 번 더 누르면 둡니다.`;if(T){T.msg=note;drawLesson()}else say();drawGhost()});
board.addEventListener('pointerdown',()=>board.classList.add('ptr'));
board.addEventListener('keydown',e=>{board.classList.remove('ptr');const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!G||!myTurn()||busy)return;
  if(d){e.preventDefault();e.stopPropagation();const c=cur??19;cur=cur==null?c:Math.max(0,Math.min(7,(c>>3)+d[1]))*8+Math.max(0,Math.min(7,c%8+d[0]));const s=S[view],f=flipsOf(s.b,cur,s.c).length;note=s.b[cur]!=null?tr`${co(cur)} ${cname(s.b[cur])}돌`:f?tr`${co(cur)} 둘 수 있음, ${f}개 뒤집기`:tr`${co(cur)} 빈자리`;if(T){T.msg=note;drawLesson()}else say();
    drawGhost();$('gh').insertAdjacentHTML('beforeend',`<rect x="${X(cur)-C/2+4}" y="${Y(cur)-C/2+4}" width="${C-8}" height="${C-8}" fill="none" stroke="#fff" stroke-width="6"/>`)}
  else if((e.key=='Enter'||e.key==' ')&&cur!=null){e.preventDefault();put(cur)}});
$('undo').onclick=()=>{const u=undoTo();if(u.ok)cut(u.n)};$('hint').onclick=hint;
let sure=0;$('resign').onclick=()=>{if(!sure){sure=setTimeout(()=>{sure=0;$('resign').textContent=tr('기권')},3000);$('resign').textContent=tr('정말요?');return}
  clearTimeout(sure);sure=0;$('resign').textContent=tr('기권');stop();G.resign=solo()||netG()?G.me:S[last()].c;view=last();cur=tipMark=null;judge();save();if(netG())netPlay();finish();draw()};
$('review').onclick=()=>{if(busy=='review'){stop();note=tr('분석을 멈췄습니다.');draw();tickClock(1)}else review()};$('nextBad').onclick=()=>show(nextBad());$('lineBack').onclick=()=>show(view);
$('seeBad').onclick=()=>{const w=explain(view).bad;playLine(w,tr('실수한 뒤의 수순'))};$('seeGood').onclick=()=>playLine(explain(view).good,tr('좋은 수를 뒀을 때'));
$('fork').onclick=()=>{const n=view;if(G.mode!='view')return cut(n);const c=S[n].c;stop();G={v:1,mode:'ai',level:cfg.level,me:c,hand:G.hand||0,moves:G.moves.slice(0,n),ev:[],top:[]};memo={};cur=tipMark=null;store.set('resume',null);rebuild();save();draw();if(!ended)next()};
const resume=()=>{const g=store.get('resume',null);stop();store.set('resume',null);if(!g)return begin();G=g;memo={};cur=tipMark=null;rebuild();save();draw();if(!ended)next();else look()};$('back').onclick=resume;
$('log').onclick=e=>{const b=e.target.closest('[data-i]');if(b&&busy!='review')show(+b.dataset.i)};
$('graph').onclick=e=>{const b=$('graph').getBoundingClientRect();show(Math.round((e.clientX-b.left-6)/(b.width-12)*last()))};
$('nav').onclick=e=>{const n=e.target.dataset.n;if(n&&busy!='review')show({first:0,prev:view-1,next:view+1,last:last()}[n])};
addEventListener('keydown',e=>{if(T||$('main').hidden||document.querySelector('dialog[open]')||!G||busy=='review'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key=='ArrowLeft'&&view){show(view-1);e.preventDefault()}if(e.key=='ArrowRight'&&!live()){show(view+1);e.preventDefault()}if(e.key=='Escape'){cur=null;note='';closeTip();if(line)show(view);else draw()}});
$('endNew').onclick=()=>netG()?netStart():begin();$('endLv').onclick=e=>{cfg.level=+e.target.dataset.l;store.set('cfg',cfg);begin()};$('endClose').onclick=()=>{$('end').hidden=true;draw()};$('endReview').onclick=()=>{$('end').hidden=true;if(G.rv)show(last());else review();$('graph').scrollIntoView({block:'nearest'})};
$('opts').innerHTML=[['legal',tr('둘 곳 표시')],['pre',tr('뒤집힐 돌 미리 보기')],['arrows',tr('자리마다 점수 보기')],['warn',tr('귀 알려 주기')],['coach',tr('큰 실수 짚어 주기')],['nums',tr('수순 번호')],['twice',tr('두 번 눌러 두기')],['bar',tr('형세 막대')],['sound',tr('소리')],['talk',tr('상대 말풍선')],['voice',tr('강의 읽어 주기')]].map(([k,t])=>`<label class="chk"><input type="checkbox" id="o-${k}" ${opt[k]?'checked':''}>${t}</label>`).join('')+`<label class="chk">${tr('판')} <select id="o-skin">`+Object.entries(SKIN).map(([k,x])=>`<option value="${k}">${x.n}</option>`).join('')+'</select></label>'+langBox();$('o-skin').value=opt.skin;
$('opts').onchange=e=>{if(e.target.dataset.lang!=null)return setLang(e.target.value);const k=e.target.id.slice(2);opt[k]=e.target.type=='checkbox'?e.target.checked:e.target.value;closeTip();cur=null;store.set('opt',opt);if(k=='skin'){rim();skin()}if(!G)return;draw();look()};
function rim(){const f=SK().rim;$('rim').innerHTML=`<g font-size="25" font-weight="600" text-anchor="middle" fill="${f}">`+[0,1,2,3,4,5,6,7].map(i=>`<text x="${X(i)}" y="39">${'abcdefgh'[i]}</text><text x="28" y="${Y(i*8)+9}">${i+1}</text>`).join('')+'</g>'}

// 말 고르기. 어느 말로 보고 있어도 알아볼 수 있게 이름은 저마다의 말로 적는다
function langBox(){return`<label class="chk lang">${KO?'언어 (Language)':tr('언어')} <select data-lang>${Object.entries(LANGS).map(([k,n])=>`<option value="${k}" lang="${k}" ${k==LANG?'selected':''}>${n}</option>`).join('')}</select></label>`}
// 새 대국 창
const SEG={mode:[['ai',tr('컴퓨터와')],['duo',tr('둘이서')]],side:[['0',tr('흑 (먼저)')],['1',tr('백 (나중)')],['rand',tr('무작위')]],clock:[['0',tr('없음')],['3',tr('3분')],['5',tr('5분')],['10',tr('10분')]],hand:[['0',tr('없음')],['1',tr('귀 하나')],['2',tr('귀 둘')],['4',tr('귀 넷')]]};
document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k;el.innerHTML=SEG[k].map(([v,t],i)=>`<label><input type="radio" name="${k}" id="${k}-${i}" value="${v}">${t}</label>`).join('')});
const form=$('form');$('lvs').onclick=e=>{const b=e.target.closest('button');if(b){$('level').value=b.dataset.v;sync()}};
function sync(){const l=$('level').value,ai=form.mode.value=='ai',h=+form.hand.value;document.querySelectorAll('.ai').forEach(e=>e.hidden=!ai);$('sideRow').hidden=!ai||h>0;$('lvs').innerHTML=LEVELS.slice(1).map((x,i)=>`<button type="button" data-v="${i+1}" class="${i+1==l?'on':''}${store.get('rec',{})[i+1]?.[0]?' won':''}" aria-pressed="${i+1==l}" aria-label="${tr`${i+1}단계 ${CH[i+1].n}`}">${portrait(i+1,'')}<small>${CH[i+1].n}</small></button>`).join('');$('lvout').textContent=tr`${l}단계, ${tr(LEVELS[l].n)}`;$('lvrec').textContent=CH[l].d+(recText(l)?tr` 전적 ${recText(l)}.`:'');$('handx').textContent=h?ai?tr`내가 흑을 잡고 귀에 돌 ${h}개를 놓고 시작합니다.`:tr`흑이 귀에 돌 ${h}개를 놓고 시작합니다.`:tr('실력이 비슷하면 그대로 두세요.')}
form.oninput=sync;
function openDlg(l){for(const k in SEG)form[k].value=cfg[k];if(l)form.mode.value='ai';$('level').value=l||cfg.level;sync();modal('dlg')}
$('new').onclick=()=>G&&openDlg();$('cancel').onclick=()=>$('dlg').close();
form.onsubmit=()=>{store.set('met',1);for(const k in SEG)cfg[k]=form[k].value;cfg.level=+$('level').value;store.set('cfg',cfg);if(N)leaveTable(true);begin()};
const gro=new ResizeObserver(()=>G&&drawGraph());gro.observe($('graph'));const bro=new ResizeObserver(fit);bro.observe(board);

/*LIB*/
/*LEARN*/
/*HOME*/
/*TABLE*/
/*PWA*/
// 자리가 넉넉한 화면에서는 설정을 펼쳐 둔다. 누르거나 돌려도 사람이 바꾼 상태를 따른다
$('set').open=store.get('set',matchMedia('(min-width:600px) and (min-height:521px)').matches);$('set').addEventListener('toggle',()=>store.set('set',$('set').open));
// ───────── 시작 ─────────
const hot=window.claude?.hot;
async function boot(d){
  ART=JSON.parse($('art').textContent);rim();skin();
  try{brain=new Thinker(await bytes())}catch(e){console.error(e);$('say').textContent=tr('엔진을 불러오지 못했습니다. 브라우저를 최신으로 올리거나 최신 크롬에서 다시 열어 주세요.');return}
  G=d?.G??store.get('game',null);
  try{if(!Array.isArray(G?.moves)||!['ai','duo','view'].includes(G.mode))throw 0;G.level=lvl(G.level);if(!Array.isArray(G.ev))G.ev=[];if(!Array.isArray(G.top))G.top=[];G.ev??=[];G.top??=[];rebuild();fit();if(d?.G)goMain();else openHome()}catch{G={v:1,mode:'ai',level:cfg.level,me:0,hand:0,moves:[],ev:[],top:[]};rebuild();openHome()}
  hot?.snapshot?.(()=>({G:held||(netG()?store.get('resume',null):G)}));cloud();fromHash()}
hot?.ready?hot.ready(boot):boot(hot?.data);
}
