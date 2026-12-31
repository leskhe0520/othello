// ───────── 홈, 내 기록, 배지, 안내 ─────────
const VERSION='3.0';$('ver').textContent=VERSION;
const BADGE=[['first',tr('첫 승리'),tr('컴퓨터를 처음 이겼습니다')],['big',tr('대승'),tr('30돌 이상 차이로 이겼습니다')],['close',tr('한 끗 차이'),tr('2돌 차이로 이겼습니다')],['corners',tr('네 귀 싹쓸이'),tr('한 판에서 귀를 모두 잡았습니다')],['clean',tr('흠 없는 한 판'),tr('복기에서 실수가 하나도 없었습니다')],['clock',tr('시간의 달인'),tr('시간을 재고 이겼습니다')],['net',tr('마주 앉기'),tr('다른 사람과 끝까지 두었습니다')],['fox',tr('여우 잡기'),tr('7단계 꾀돌이를 이겼습니다')],['dragon',tr('여의주'),tr('10단계 여의를 이겼습니다')],['les10',tr('열 강의'),tr('강의 열 개를 마쳤습니다')],['lesall',tr('개근상'),tr('모든 강의를 마쳤습니다')],['pz50',tr('문제 쉰 개'),tr('문제 쉰 개를 풀었습니다')],['day3',tr('사흘 연속'),tr('오늘의 문제를 사흘 이었습니다')],['day7',tr('이레 연속'),tr('오늘의 문제를 이레 이었습니다')],['redo',tr('오답 정복'),tr('내 실수 문제 다섯 개를 풀었습니다')]];
const badges=()=>store.get('badge',{});let bq=[];
function award(...ids){const b=badges();let nw=0;for(const id of ids)if(id&&!b[id]){b[id]=dayOf();bq.push(id);nw=1}if(nw){store.set('badge',b);keepProg();if(!bt)nextBadge()}}
let bt=0;function nextBadge(){const id=bq.shift(),el=$('medal');if(!id){el.hidden=true;bt=0;return}const x=BADGE.find(b=>b[0]==id);el.innerHTML=`${medal(id,1)}<span><b>${x[1]}</b>${x[2]}</span>`;el.hidden=false;bt=setTimeout(nextBadge,3600)}
const medal=(id,on)=>{const i=BADGE.findIndex(b=>b[0]==id),c=['#e2411c','#17804a','#1c4f9c','#8a3f8f','#b5642c'][i%5],a=[...Array(12)].map((_,k)=>{const t=k*Math.PI/6;return`<circle cx="${32+23*Math.cos(t)}" cy="${32+23*Math.sin(t)}" r="7" fill="${on?c:'#d3a23a'}"/>`}).join('');return`<svg viewBox="0 0 64 64" aria-hidden="true">${a}<circle cx="32" cy="32" r="22" fill="${on?c:'#d3a23a'}"/><circle cx="32" cy="32" r="16" fill="${on?'#fff6dc':'#e9bd55'}"/>${on?`<path d="M24 32a8 8 0 0 1 16 0z" fill="#17181b"/><path d="M24 32a8 8 0 0 0 16 0z" fill="#fff" stroke="#17181b" stroke-width="1.5"/>`:''}</svg>`};
function checkBadges(){const n=LES.filter(l=>isDone(l.id)).length,p=Object.keys(prog.done).filter(k=>k.startsWith('p/')).length,m=prog.my.filter((_,i)=>isDone(pid(['my',i]))).length;award(n>9&&'les10',n>=LES.length&&'lesall',p>49&&'pz50',streak()>2&&'day3',streak()>6&&'day7',m>4&&'redo')}
function gameBadges(){if(!ended)return;const v=outcome(S[last()].b)*(G.me?-1:1),win=(ended.r<0)==!!G.me&&ended.r!=0,full=S[last()].c==null;if(netG()&&G.me>=0&&full)award('net');if(!solo()||!win)return;
  award('first',full&&v>=30&&'big',full&&v==2&&'close',full&&!G.hand&&CORN.every(n=>S[last()].b[n]===G.me)&&S.filter(s=>s.by==G.me&&CORN.includes(s.mv)).length==4&&'corners',G.clk&&'clock',G.level>6&&!G.hand&&'fox',G.level>9&&!G.hand&&'dragon')}

// ── 화면 바꾸기 ──
const PAGES=['home','main','course','stat'];
// 폰의 뒤로 가기: 앱이 닫히는 대신 열린 창, 설명, 화면 차례로 한 단계씩 물러난다
const deep=()=>{if(!inClaude&&!history.state?.deep)try{history.pushState({deep:1},'')}catch{}},modal=id=>{deep();$(id).showModal()};let askOut=0;
if(!inClaude&&!history.state)try{history.replaceState({base:1},'')}catch{}
addEventListener('popstate',e=>{if(inClaude||!G||!e.state)return;const d=document.querySelector('dialog[open]');
  if(d)d.close();else if(tip)closeTip();else if(line)show(view);else if(T)openCourse();
  else if(onMain()&&N?.st&&!ended&&G.me>=0&&Date.now()-askOut>3500){askOut=Date.now();note=tr('한 번 더 뒤로 가면 테이블에서 나갑니다.');say()}
  else if($('home').hidden)openHome();
  if(!$('home').hidden){if(!N&&location.hash)history.replaceState(history.state,'',location.pathname+location.search)}else deep()});
function page(id){if(id!='home')deep();for(const p of PAGES)$(p).hidden=p!=id;if(id!='home')cancelAnimationFrame(hraf);scrollTo(0,0)}
const onMain=()=>!$('main').hidden;
function park(){if(T)leave(true);if(N)leaveTable(true),resume();stop();tickClock(0);unview()}
// 기보를 보다가 나오면 두던 판을 되돌려 놓는다
function unview(){const g=G.mode=='view'&&store.get('resume',null);if(!g)return;store.set('resume',null);G=g;memo={};cur=tipMark=null;rebuild();save()}
function openHome(){if(!G)return;park();page('home');drawHome()}
function goMain(){page('main');fit();draw();if(!ended&&G.mode!='learn')next();tickClock(1)}
function openStat(){if(!G)return;park();page('stat');drawStat()}
const totals=()=>Object.entries(store.get('rec',{})).reduce((a,[k,r])=>[a[0]+r[0],a[1]+r[1],a[2]+r[2]],[0,0,0]);
function drawHome(){checkBadges();const r=store.get('rec',{}),t=totals(),fresh=!(t[0]+t[1]+t[2])&&!Object.keys(prog.done).length&&!G.moves.length&&!store.get('met',0),going=G.moves.length&&!ended&&G.mode!='view',les=LES.filter(l=>isDone(l.id)).length;
  $('meet').hidden=!fresh;$('hplay').hidden=$('hnew').hidden=fresh;$('hplay').textContent=going?tr('이어 두기'):tr('바로 두기');const op=going?solo()?tr`${CH[G.level].n} 상대, ${G.moves.length}수째`:tr('둘이서 두던 판'):tr`${J(CH[cfg.level].n,'과','와')} 한 판`;$('hsub').textContent=fresh?'':op;
  const top=Math.max(0,...Object.keys(r).filter(k=>r[k][0]).map(Number));
  $('ladder').innerHTML=CH.slice(1).map((c,i)=>{const k=i+1,w=r[k]?.[0];return`<button data-v="${k}" class="${w?'won':''}${k==Math.min(10,top+1)?' nxt':''}" aria-label="${w?tr`${k}단계 ${c.n}, 이긴 적 있음`:tr`${k}단계 ${c.n}`}">${portrait(k,w?'sad':'')}<b>${c.n}</b><small>${w?tr`${k}단계, 이김`:tr`${k}단계`}</small></button>`}).join('');
  $('hles').textContent=les?tr`${les}/${LES.length} 마침`:tr('처음부터 차근차근');const n=dayN(),k=streak();$('hday').textContent=n>2?tr`다 풀었습니다. ${k}일째`:k?tr`${n}/3, ${k}일째`:n+'/3';$('hlib').textContent=lib.length?tr`${lib.length}판 보관 중`:tr('둔 판을 모아 둡니다');$('hrec').textContent=t[0]+t[2]+t[1]?tr`${t[0]}승 ${t[2]}패, 배지 ${Object.keys(badges()).length}개`:tr('승패와 배지');wave()}
// 큰 돌들이 물결치며 뒤집힌다
let hraf=0;function wave(){cancelAnimationFrame(hraf);const c=$('disco'),r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;c.width=r.width*d;c.height=r.height*d;const x=c.getContext('2d'),im=BASEDISC;if(!im?.naturalWidth){hraf=requestAnimationFrame(wave);return}
  const n=Math.max(4,Math.round(r.width/118)),z=c.width/n,m=Math.ceil(c.height/z)+1,t0=performance.now()-900;let lastk='';
  const frame=()=>{const t=calm.matches?0:(performance.now()-t0)/1000,per=5.2;x.clearRect(0,0,c.width,c.height);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const cxx=(i+.5)*z,cy=(j+.5)*z,ph=(t-(i*.13+j*.17))/per,cyc=Math.floor(ph),f=(ph-cyc)*per/.62,base=(i+j+(cyc&1))&1,p=f<1&&!calm.matches?ease(Math.max(0,f)):1,h=f<1?Math.sin(Math.PI*Math.max(0,f)):0,to=base,ang=to?180*p:180-180*p,dir=to?1:5,k=Math.round(ang/15),sx=k<=0?0:k>=12?1:k-1,sy=k<=0||k>=12?0:1+dir,w=FR/70*z*.41*(1+.2*h);
      x.save();x.translate(cxx+z*.04+h*z*.1,cy+z*.06+h*z*.15);x.rotate(Math.PI/4);x.scale(Math.max(.16,Math.abs(Math.cos(ang*Math.PI/180))),1);x.globalAlpha=.8-.35*h;const q=z*.98;x.drawImage(shade,-q/2,-q/2,q,q);x.restore();x.drawImage(im,sx*FR,sy*FR,FR,FR,cxx-w/2,cy-w/2-h*z*.07,w,w)}
    if(!calm.matches&&!$('home').hidden)hraf=requestAnimationFrame(frame)};frame()}
new ResizeObserver(()=>{if(!$('home').hidden)wave()}).observe($('disco'));
function drawStat(){checkBadges();const r=store.get('rec',{}),t=totals(),n=t[0]+t[1]+t[2],b=badges(),st=store.get('best',{});
  $('nums').innerHTML=[[n,tr('둔 판')],[n?Math.round(100*t[0]/n)+'%':'0%',tr('승률')],[st.run||0,tr('최고 연승')],[st.big?tr`${st.big}돌`:tr('없음'),tr('가장 큰 승리')]].map(([a,c])=>`<div><strong>${a}</strong><span>${c}</span></div>`).join('');
  $('versus').innerHTML=CH.slice(1).map((c,i)=>{const x=r[i+1]||[0,0,0],m=x[0]+x[1]+x[2];return`<li>${portrait(i+1,x[0]?'sad':'')}<b>${c.n}</b><span class="wl" style="--w:${m?100*x[0]/m:0}%"></span><small>${m?wdl(x):tr('아직')}</small></li>`}).join('');
  $('bads').innerHTML=BADGE.map(([k,a,d])=>`<li class="${b[k]?'on':''}">${medal(k,b[k])}<b>${a}</b><span>${d}</span></li>`).join('');$('bcount').textContent=`${Object.keys(b).length}/${BADGE.length}`}
// ── 기록 옮기기 ──
const KEEP=['rec','hist','best','badge','learn','lib','opt','cfg','nick','met'];
$('bkOut').onclick=async()=>{const data=JSON.stringify({app:'eopchirak',v:1,at:dayOf(),d:Object.fromEntries(KEEP.map(k=>[k,store.get(k,null)]))}),name=tr`리버시 기록 ${dayOf()}.json`;try{const d=window.claude?.use?await claude.use('downloads'):null;if(d)await d.save({filename:name,data});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;a.click()}$('bkMsg').textContent=tr('기록 파일을 만들었습니다. 다른 기기의 이 화면에서 불러오세요.')}catch(e){$('bkMsg').textContent=e?.code=='declined'?tr('저장을 취소했습니다.'):tr('여기서는 파일로 저장할 수 없습니다.')}};
$('bkIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const x=JSON.parse(await f.text());if(x.app!='eopchirak'||typeof x.d!='object')throw 0;for(const k of KEEP)if(x.d[k]!=null&&typeof x.d[k]==typeof store.get(k,x.d[k]))store.set(k,x.d[k]);$('bkMsg').textContent=tr('기록을 불러왔습니다. 화면을 다시 엽니다…');setTimeout(()=>location.reload(),900)}catch{$('bkMsg').textContent=tr('이 게임의 기록 파일이 아닙니다.')}};
// ── 홈 단추 ──
$('homeb').onclick=$('cclose').onclick=$('sclose').onclick=openHome;$('hplay').onclick=()=>{store.set('met',1);ended||G.mode=='view'?begin():goMain()};
$('ladder').onclick=e=>{const b=e.target.closest('[data-v]');if(b)openDlg(+b.dataset.v)};$('hnew').onclick=()=>openDlg();$('hstat').onclick=openStat;$('foot').insertAdjacentHTML('afterbegin',langBox());$('foot').onchange=e=>{if(e.target.dataset.lang!=null)setLang(e.target.value)};$('hinfo').onclick=()=>modal('info');$('ix').onclick=()=>$('info').close();
$('meet').onclick=e=>{const k=e.target.closest('button')?.dataset.m;if(!k)return;store.set('met',1);if(k=='0')return openLesson(LES[0].id);cfg={...cfg,mode:'ai',level:+k,side:'0',hand:'0',clock:'0'};store.set('cfg',cfg);begin()};

// ───────── 시간 재기 ─────────
let citv=0,ctk=0;const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return`${s/60|0}:${String(s%60).padStart(2,'0')}`};
function tickClock(on){clearInterval(citv);citv=0;if(!on||!G?.clk||ended)return;ctk=performance.now();citv=setInterval(()=>{const now=performance.now(),d=Math.min(now-ctk,1500);ctk=now;if(!G?.clk||ended||!onMain())return tickClock(0);if(document.hidden||T||busy=='review')return;const c=S[last()].c;if(c==null)return;const was=Math.ceil(G.clk[c]/1000);G.clk[c]-=d;const s=Math.ceil(G.clk[c]/1000);
  if(s!=was){for(const el of document.querySelectorAll(`.who time[data-c="${c}"]`)){el.textContent=mmss(G.clk[c]);el.classList.toggle('low',s<=20)}if(s<=5&&s>0&&opt.sound&&(!solo()||c==G.me))try{tick(0,.8,.5)}catch{}save()}
  if(G.clk[c]<=0){G.clk[c]=0;stop();G.flag=c;view=last();cur=tipMark=null;judge();save();finish();draw()}},200)}
