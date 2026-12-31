// ───────── 기보 읽기 ─────────
// 글자 코드를 가려 읽는다
async function readText(file){const b=new Uint8Array(await file.arrayBuffer());
  if(b[0]==0xff&&b[1]==0xfe)return new TextDecoder('utf-16le').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('euc-kr').decode(b)}}
function scan(text){ // 글 → [{h:머리말, m:[칸…]}]. 이 게임의 글 기보, "f5d6c3" 같은 좌표 글, GGF("B[F5//]")를 읽는다
  if(/\(;\s*GM\[/i.test(text))return text.split(/\(;(?=\s*GM\[)/i).filter(t=>/[BW]\[/.test(t)).map(t=>{const g=k=>new RegExp('(?:^|[^A-Z])'+k+'\\[([^\\]]*)\\]').exec(t)?.[1]||'';return{h:{흑:g('PB'),백:g('PW'),날짜:g('DT'),대회:g('EV')},m:[...t.matchAll(/[^A-Z][BW]\[\s*([a-h][1-8])/gi)].map(x=>sq(x[1]))}}).filter(g=>g.m.length);
  const games=[],HK={event:'대회',date:'날짜',black:'흑',white:'백',handicap:'접기',result:'결과'};let g=null;const fresh=()=>games.push(g={h:{},m:[]});
  for(const x of text.matchAll(/\[\s*([^\]"\n]+?)\s*"([^"\n]*)"\s*\]|([a-h][1-8])|(\n\s*\n|\r\n\s*\r\n)/gi)){
    if(x[4]){if(g?.m.length>20)g=null}else if(x[1]!=null){if(!g||g.m.length)fresh();g.h[HK[x[1].trim().toLowerCase()]||x[1].trim()]=x[2].trim()}else{if(!g)fresh();g.m.push(sq(x[3]))}}
  return games.filter(g=>g.m.length)}
function toItem(g,file){const h=g.h,hand=+h.접기||0;let b=START(hand),c=0;const mv=[];for(const n of g.m){const a=c==null?null:applyMove(b,n,c);if(!a)break;b=a.b;mv.push(n);c=turnAfter(b,c)}
  if(!mv.length)return null;const clean=v=>v&&!/^(미상|\?)$/.test(v)?v.replace(/^(Black|White) wins/,(_,k)=>k=='Black'?'흑 승':'백 승').replace(/^Draw/,'무승부'):'',o=outcome(b),res=clean(h.결과)||(c==null?(o>0?'흑 승':o<0?'백 승':'무승부')+` ${count(b,0)}:${count(b,1)}`:'');
  return{id:crypto.randomUUID?.()??String(Math.random()).slice(2),b:clean(h.흑),w:clean(h.백),res,r:/^흑/.test(res)?1:/^백/.test(res)?-1:0,event:clean(h.대회),date:clean(h.날짜),file,hand,moves:mv,lost:g.m.length-mv.length,at:Date.now()}}
function toText(it){if(!KO){const t=(k,v)=>`[${k} "${String(v||'?').replace(/"/g,"'")}"]`;return[t('Event',dn(it.event)),t('Date',it.date),t('Black',dn(it.b)),t('White',dn(it.w)),...(it.hand?[t('Handicap',it.hand)]:[]),t('Result',(it.res||'').replace('흑 승','Black wins').replace('백 승','White wins').replace('무승부','Draw').replace('두는 중','*')),'',it.moves.map(co).join('')].join('\r\n')+'\r\n'}
  const t=(k,v)=>`[${k} "${String(v||'미상').replace(/"/g,"'")}"]`;return[t('대회',it.event||'친선'),t('날짜',it.date),t('흑',it.b),t('백',it.w),...(it.hand?[t('접기',it.hand)]:[]),t('결과',it.res),'',it.moves.map(co).join('')].join('\r\n')+'\r\n'}

// ───────── 기보함: 이 브라우저에 저장하고, Claude에서 열면 계정에도 함께 저장한다 ─────────
let lib=[store.get('lib',[])].flat().filter(x=>x&&Array.isArray(x.moves)),box=null,libMsg='';
const packItem=x=>JSON.parse(JSON.stringify(x));
function keep(){try{localStorage.setItem('othello.lib',JSON.stringify(lib));return true}catch{libMsg=tr('이 브라우저의 저장 공간이 가득 찼습니다. 필요 없는 기보를 지워 주세요.');return false}}
let chain=Promise.resolve();
const push=x=>{if(box)chain=chain.then(()=>box.doc(x.id).set(packItem({...x,cloud:1}))).then(()=>{const y=lib.find(z=>z.id==x.id);if(y&&!y.cloud){y.cloud=1;keep()}}).catch(()=>{})};
function putItem(x){if(!x?.id)return;const i=lib.findIndex(y=>y.id==x.id);if(i<0)lib.unshift(x);else lib[i]=x;keep();push(x)}
function dropItem(id){const x=lib.find(y=>y.id==id);lib=lib.filter(y=>y.id!=id);keep();if(box)chain=chain.then(()=>box.doc(id).delete()).catch(()=>{});return x}
async function cloud(){try{navigator.storage?.persist?.();if(!window.claude?.use)return;
  const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;const col=db.collection('data/users/'+id);
  const snap=await col.get();box=col;const have=new Map(snap.docs.map(d=>[d.id,d.data()]));
  if(!snap.metadata?.fromCache)lib=lib.filter(x=>!x.cloud||have.has(x.id));            // 다른 기기에서 지운 기보
  for(const[k,d]of have)if(!lib.some(x=>x.id==k)&&Array.isArray(d.moves))lib.push(packItem(d));
  lib.sort((a,b)=>b.at-a.at);keep();lib.filter(x=>!x.cloud).forEach(push);if($('lib').open)drawLib();cloudLearn(db,id)}catch(e){console.warn('cloud',e)}}
// 기보함에는 한국어로 적어 둔다. 게임이 스스로 붙인 이름과 결과만 지금 말로 바꿔 보여 주고, 사람이 적은 것은 그대로 둔다
const dn=s=>{if(KO||!s)return s;let m=/^(\S+) \((\d+)단계\)$/.exec(s);if(m&&DIC[m[1]])return tr`${DIC[m[1]]} (${m[2]}단계)`;if(/^(나|흑|백|두는 중|내 대국|친선|붙여넣은 기보)$/.test(s))return tr(s);if(m=/^손님(\d+)$/.exec(s))return tr`손님${m[1]}`;if(m=/^(흑 승|백 승|무승부)( \d+:\d+)?$/.exec(s))return tr(m[1])+(m[2]||'');return s};
const title=x=>x.b||x.w?tr`${dn(x.b)||tr('흑')} 대 ${dn(x.w)||tr('백')}`:dn(x.event||x.file)||tr('이름 없는 기보');
async function importTexts(list){let ok=0,bad=0,part=0,dup=0,lastIt=null;
  for(const[text,file]of list){const gs=scan(text);if(!gs.length)bad++;
    for(let i=0;i<gs.length;i++){if(i%4==0){libMsg=tr`읽는 중… ${ok}판`;drawLib();await new Promise(z=>setTimeout(z))}
      const it=toItem(gs[i],file);if(!it){bad++;continue}
      const same=lib.find(x=>(x.hand||0)==it.hand&&x.moves.join()==it.moves.join()&&x.b==it.b);if(same){dup++;lastIt=same;continue}
      if(it.lost)part++;lib.unshift(it);lastIt=it;ok++}}
  const fresh=lib.slice(0,ok);if(!keep()){lib=lib.slice(ok);keep();return drawLib()}fresh.forEach(push);
  libMsg=[ok?tr`${ok}판을 기보함에 넣었습니다.`:'',dup?tr`${dup}판은 이미 있습니다.`:'',part?tr`${part}판은 규칙에 맞지 않는 수가 있어 그 앞까지만 읽었습니다.`:'',bad?tr`읽지 못한 기보가 ${bad}개 있습니다.`:''].filter(Boolean).join(' ')||tr('기보를 찾지 못했습니다.');
  if(ok+dup==1&&!bad){openItem(lastIt.id);return}drawLib()}
function openItem(id){const x=lib.find(y=>y.id==id);if(!x)return;$('lib').close();if(T)leave(true);
  if(N)leaveTable(true);else if(G.mode!='view'&&G.moves.length&&!ended)store.set('resume',G);stop();
  G={v:1,mode:'view',level:cfg.level,me:0,hand:x.hand||0,moves:[...x.moves],ev:[],top:[],item:x.id,names:[x.b,x.w],res:x.res,r:x.r,...(x.an?packItem(x.an):{})};memo={};cur=tipMark=null;
  rebuild();view=0;save();page('main');fit();draw();look()}
function drawLib(){const q=$('libq').value.trim().toLowerCase(),l=lib.filter(x=>!q||(title(x)+x.event+x.file+x.res).toLowerCase().includes(q));
  $('libmsg').textContent=libMsg;$('libq').hidden=lib.length<6;$('libn').textContent=tr`${lib.length}판`;$('keepCur').disabled=$('saveCur').disabled=!G?.moves.length;if($('main').hidden){$('keepCur').disabled=$('saveCur').disabled=true}$('keepCur').hidden=G?.mode=='view';
  $('liblist').innerHTML=l.slice(0,200).map(x=>`<li><button data-o="${esc(x.id)}"><b>${esc(title(x))}</b><span>${esc([dn(x.res),tr`${x.moves.length}수`,x.an?tr('분석함'):'',dn(x.event),dn(x.file)].filter(Boolean).join(' · '))}</span></button><button data-d="${esc(x.id)}">${tr('삭제')}</button></li>`).join('')||`<li class="none">${lib.length?tr('찾는 기보가 없습니다.'):tr('아직 기보가 없습니다. 파일을 불러오거나 지금 판을 보관해 보세요.')}</li>`}
const curItem=()=>{const it=lib.find(x=>x.id==G.item);if(it)return it;const lv=solo()?`${CH[G.level].ko} (${G.level}단계)`:'',d=new Date;return{id:crypto.randomUUID?.()??String(Math.random()).slice(2),b:netG()?G.names[0]:solo()?(G.me?lv:'나'):'흑',w:netG()?G.names[1]:solo()?(G.me?'나':lv):'백',res:ended?(ended.r>0?'흑 승':ended.r<0?'백 승':'무승부')+(S[last()].c==null?` ${count(S[last()].b,0)}:${count(S[last()].b,1)}`:''):'두는 중',r:ended?.r||0,event:'내 대국',
  date:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,file:'',hand:G.hand||0,moves:[...G.moves],at:Date.now(),...(G.rv?{an:packItem({ev:G.ev,rv:G.rv})}:{})}};
$('open').onclick=()=>{if(!G)return;libMsg='';drawLib();modal('lib')};$('libx').onclick=()=>$('lib').close();$('libq').oninput=drawLib;
$('file').onchange=async e=>{const fs=[...e.target.files];e.target.value='';importTexts(await Promise.all(fs.map(async f=>[await readText(f),f.name])))};
$('pasteGo').onclick=()=>{const t=$('paste').value;if(t.trim()){$('paste').value='';importTexts([[t,tr('붙여넣은 기보')]])}};
$('keepCur').onclick=()=>{const x=curItem();x.date+='';putItem(x);if(keep())libMsg=tr('지금 판을 기보함에 넣었습니다.');drawLib()};
$('saveCur').onclick=async()=>{const it=curItem(),data=toText(it),nm=`${tr('리버시')}_${title(it)}`.replace(/[^\p{L}\p{N}_ .-]/gu,'').slice(0,60);
  try{const d=window.claude?.use?await claude.use('downloads'):null;if(d)await d.save({filename:nm+'.txt',data});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/plain'}));a.download=nm+'.txt';a.click()}libMsg=tr('기보 파일을 만들었습니다.')}
  catch(e){libMsg=e?.code=='declined'?tr('저장을 취소했습니다.'):tr('여기서는 파일로 저장할 수 없습니다.')}drawLib()};
let delId=null;
$('liblist').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o)return openItem(b.dataset.o);
  if(delId!=b.dataset.d){delId=b.dataset.d;b.textContent=tr('정말요?');setTimeout(()=>{if(b.isConnected)b.textContent=tr('삭제');delId=null},3000);return}
  delId=null;if(G.item==b.dataset.d)delete G.item;dropItem(b.dataset.d);libMsg=tr('기보를 지웠습니다.');drawLib()};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',async e=>{e.preventDefault();const fs=[...e.dataTransfer.files];if(!fs.length||!G)return;$('dlg').close();if(!$('lib').open)modal('lib');importTexts(await Promise.all(fs.map(async f=>[await readText(f),f.name])))});
