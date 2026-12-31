// ───────── 함께 두기 ─────────
// 같은 테이블 주소를 연 두 사람이 마주 앉고, 더 온 사람은 구경한다. 누구나 지금까지의 수순 전체를 걸어 두므로
// 한쪽이 새로 고치거나 잠깐 끊겨도 상대가 들고 있던 판에서 이어진다.
/*SECP*/
/*NET*/
/*QR*/
const HOME='https://leskhe0520.github.io/othello/',me=(()=>{try{return sessionStorage.oid??=Math.random().toString(36).slice(2,12)}catch{return Math.random().toString(36).slice(2,12)}})();
let nick=store.get('nick','')||tr`손님${10+Math.random()*90|0}`,tname='';
const EMO=[tr('잘 부탁해요'),tr('좋은 수네요'),tr('잠깐만요'),tr('아이고'),tr('고마워요'),tr('한 판 더?')];
const clean=t=>String(t||tr('손님')).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').slice(0,8)||tr('손님');
const okS=s=>s&&typeof s=='object'&&typeof s.id=='string'&&s.id.length<20&&Number.isInteger(s.rd)&&s.rd>0&&s.rd<1e6&&typeof s.b=='string'&&typeof s.w=='string'&&typeof s.nb=='string'&&typeof s.nw=='string'&&Array.isArray(s.mv)&&s.mv.length<=60&&s.mv.every(n=>Number.isInteger(n)&&n>=0&&n<64)&&(s.rs==null||s.rs===0||s.rs===1);
const newer=(a,b)=>!b||a.rd>b.rd||a.rd==b.rd&&(a.id<b.id||a.id==b.id&&(a.mv.length>b.mv.length||a.mv.length==b.mv.length&&a.rs!=null&&b.rs==null));
const people=()=>{const m=new Map(N.net?.peers()||[]);m.set(me,N.P);return[...m.values()].sort((a,b)=>(+a.t||0)-(+b.t||0)||(a.id<b.id?-1:1))};
const here=c=>!N||!N.st||people().some(p=>p.id==(c?N.st.w:N.st.b));
const newTable=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');
const addr=()=>(inClaude||!/^https?:/.test(location.protocol)?HOME:location.origin+location.pathname)+'#t-'+tname;
async function sit(name){if(N)leaveTable(true);if(T)leave(true);page('main');if(!ended&&G.moves.length&&!['view','net'].includes(G.mode))store.set('resume',G);stop();
  tname=name;store.set('nick',nick);N={P:{id:me,n:nick,t:Date.now()},st:null,net:null,born:Date.now(),said:{}};const n=N;if(!inClaude)history.replaceState(history.state,'','#t-'+name);
  const poke=()=>{if(N==n)pull()};if(inClaude){const room=await claude.use('room').catch(()=>null);if(N!=n)return;if(room)n.net=new RoomNet(room,'t-main',me,poke);else n.fail=1}else n.net=new OpenNet(name,me,poke);
  n.net?.set({...n.P});n.iv=setInterval(poke,1500);G={v:1,mode:'net',me:-1,hand:0,moves:[],ev:[],top:[],names:[cname(0),cname(1)]};memo={};rebuild();pull(1);draw()}
function leaveTable(quiet){const n=N;N=null;if(!n)return;clearInterval(n.iv);n.net?.close();if(!inClaude&&location.hash)history.replaceState(history.state,'',location.pathname+location.search);$('table').hidden=true;if(!quiet){resume();openHome()}}
const publish=()=>{N.P.st=N.st||undefined;N.P.n=nick;N.net?.set({...N.P})};
function pull(){if(!N)return;for(const p of people()){if(p.id!=me&&okS(p.st)&&newer(p.st,N.st))adopt(p.st);if(p.id==me)continue;const n=Number.isInteger(p.em?.n)&&EMO[p.em.k]?p.em.n:0,old=N.said[p.id];N.said[p.id]=n;if(n&&n!==old&&(old!=null||Math.abs(Date.now()%1e9-n)<4000)){shout(EMO[p.em.k]);note=`${clean(p.n)}: ${EMO[p.em.k]}`;if(!T)say()}}drawTable();if(!T&&netG()&&!busy&&!line&&!anim)strips()}
function strips(){const low=G.me>=0?G.me:0;strip($('bot'),low);strip($('top'),1-low)}
function adopt(st){const o=N.st,nw=!o||o.id!=st.id;let b=START(),c=0;for(const n of st.mv){const a=c==null?null:applyMove(b,n,c);if(!a)return;b=a.b;c=turnAfter(b,c)}N.st=st;note='';publish();if(!netG())return;const m=st.b==me?0:st.w==me?1:-1;
  if(nw){stop();G={v:1,mode:'net',me:m,hand:0,moves:[...st.mv],ev:[],top:[],names:[clean(st.nb),clean(st.nw)],gid:st.id};if(st.rs!=null)G.resign=st.rs;memo={};cur=tipMark=null;rebuild();if(st.mv.length<2&&!ended)shout(m<0?tr('구경합니다'):m?tr('나는 백'):tr('나는 흑'));draw();return}
  if(st.mv.slice(0,G.moves.length).some((n,i)=>n!=G.moves[i])){G.moves=[...st.mv];rebuild();return draw()}
  let k=0;const was=ended;while(G.moves.length<st.mv.length&&addMove(st.mv[G.moves.length]))k++;if(st.rs!=null&&G.resign==null){G.resign=st.rs;judge()}if(ended&&!was)finish();if(G.resign!=null&&st.rs==null&&G.me>=0)netPlay();   // 내 기권과 상대의 수가 엇갈렸으면 기권을 다시 알린다
  if(k==1)draw(1);else draw();if(k&&m>=0&&S[last()].c==m)try{navigator.vibrate?.(40)}catch{}}
// 내가 두었다
function netPlay(){if(!N?.st)return;N.st={...N.st,mv:[...G.moves],...(G.resign!=null?{rs:G.resign}:{})};publish()}
function pair(){const l=people(),o=N.st,k=o&&[o.b,o.w].filter(i=>l.some(p=>p.id==i));if(k?.length==2)return[o.w,o.b];const a=[...(k||[]),...l.map(p=>p.id)].filter((x,i,z)=>z.indexOf(x)==i).slice(0,2);return a.length==2&&Math.random()<.5?[a[1],a[0]]:a}
function netStart(){if(!N)return;const[b,w]=pair();if(!w||N.st&&!ended&&here(0)&&here(1))return;const nm=i=>clean(people().find(p=>p.id==i)?.n);adopt({id:Math.random().toString(36).slice(2,10),rd:(N.st?.rd||0)+1,b,w,nb:nm(b),nw:nm(w),mv:[]});drawTable()}
function drawTable(){if(!N)return;const l=people(),up=N.net?.up,st=N.st,playing=st&&!ended&&netG()&&G.gid==st.id,two=l.length>1,away=playing&&Date.now()-N.born>4000&&!(here(0)&&here(1));
  $('tstat').textContent=N.fail?tr('이 화면에서는 함께 둘 수 없습니다. 초대하기의 주소로 들어와 주세요.'):!up?(Date.now()-N.born>15000?tr('연결이 잘 되지 않습니다. 인터넷을 확인하거나 다른 통신망에서 열어 보세요. 계속 시도하고 있습니다.'):tr('연결하고 있습니다…')):!two?(playing?tr('상대가 자리를 비웠습니다. 돌아오면 이어서 둡니다.'):tr('상대를 기다립니다. 초대하기로 주소를 보내세요.')):playing?(away?tr('한 사람이 자리를 비웠습니다. 돌아오면 이어집니다.'):tr('두는 중입니다.')):tr('둘 다 앉았습니다. 누구든 시작할 수 있습니다.');
  const ids=playing?[st.b,st.w]:l.slice(0,2).map(p=>p.id);$('seats').innerHTML=[0,1].map(i=>{const p=l.find(p=>p.id==ids[i]),n=playing?(i?st.nw:st.nb):p?.n;return`<div class="${p?'in':''}"><b>${n?esc(clean(n)):tr('빈자리')}</b><span>${[playing?cname(i):'',ids[i]==me?tr('나'):'',n&&!p?tr('자리 비움'):''].filter(Boolean).join(LJ)||(n?tr('앉음'):tr('기다리는 중'))}</span></div>`}).join('');
  $('tgo').hidden=!!playing&&!away;$('tgo').disabled=!two||!l.slice(0,2).some(p=>p.id==me)&&!(st&&[st.b,st.w].includes(me));$('tgo').textContent=st?tr('한 판 더'):tr('시작하기');$('emo').hidden=!two;if(l.length>2)$('tstat').textContent+=tr` 구경 ${l.length-2}명.`}
$('emo').innerHTML=EMO.map((t,i)=>`<button data-e="${i}">${t}</button>`).join('');$('emo').onclick=e=>{const k=e.target.dataset.e;if(k==null||!N)return;N.P.em={k:+k,n:Date.now()%1e9};publish();note=tr`나: ${EMO[k]}`;say()};
$('tgo').onclick=netStart;$('tout').onclick=()=>leaveTable();$('tinv').onclick=()=>openNet();
function openNet(){if(!tname)tname=newTable();$('nick').value=nick;$('nin').hidden=!!N;const u=addr();$('netx').textContent=inClaude?tr('claude.ai 안에서는 위쪽 공유 메뉴로 이 화면을 나눈 사람과 둘 수 있습니다. 아래는 로그인 없이 누구나 열 수 있는 주소이고, 이 화면과는 다른 테이블입니다.'):tr('이 주소를 연 사람과 마주 앉습니다. 가입은 필요 없습니다. 카메라로 찍으면 바로 열립니다.');
  const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+2} ${y+2}h1v1h-1z`;
  $('qr').innerHTML=`<svg viewBox="0 0 ${n+4} ${n+4}" role="img" aria-label="${tr('테이블 주소 QR 코드')}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n+4}v${n+4}H0z"/><path d="${d}"/></svg>`;$('addr').value=u;$('share').hidden=!navigator.share||inClaude;$('invm').textContent='';modal('dnet')}
$('net').onclick=()=>G&&openNet();$('nx').onclick=()=>$('dnet').close();$('nick').onchange=e=>{nick=clean(e.target.value.trim());store.set('nick',nick);if(N)publish()};
$('nin').onclick=()=>{nick=clean($('nick').value.trim());$('dnet').close();sit(tname)};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(addr());$('invm').textContent=tr('주소를 복사했습니다. 카카오톡에 붙여 넣어 보내세요.')}catch{$('addr').select();$('invm').textContent=tr('주소를 길게 눌러 복사하세요.')}};
$('share').onclick=()=>navigator.share({title:tr('리버시'),text:tr('같이 리버시 한 판 둬요'),url:addr()}).catch(()=>{});
function fromHash(){const m=/^#t-([a-z0-9]{3,20})$/.exec(location.hash);if(m&&!inClaude&&(!N||tname!=m[1])){if(!history.state)try{history.replaceState({base:1},'')}catch{}sit(m[1])}}
addEventListener('hashchange',()=>G&&fromHash());addEventListener('pagehide',()=>N?.net?.bye?.());
