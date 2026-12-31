// ───────── 여러 나라 말 ─────────
// 원문은 한국어다. tr`…${값}…`의 글 자체가 사전의 열쇠이고, 값은 {0}, {1}…로 바뀐다. 사전은 i18n/ 아래에 말마다 하나씩 있다.
//   {0|disc|discs}  수에 맞춘 이름   {0~take~takes}  '나'일 때와 남일 때의 동사   {0's}  누구의
const LANGS={ko:'한국어',en:'English',ja:'日本語',zh:'简体中文'},LTAG={ko:'ko-KR',en:'en-US',ja:'ja-JP',zh:'zh-CN'};
// 고른 말이 없으면 기기의 언어 차례에서 처음 만나는 말, 하나도 없으면 영어
const sysLang=()=>{for(const l of navigator.languages?.length?navigator.languages:[navigator.language||'']){const k=l.slice(0,2).toLowerCase();if(LANGS[k])return k}return'en'};
const picked=(()=>{try{return JSON.parse(localStorage.getItem('othello.lang'))}catch{return null}})(),LANG=LANGS[picked]?picked:sysLang(),KO=LANG=='ko',CJ=LANG=='ja'||LANG=='zh';
const DIC=KO?null:/*DIC*/[LANG],SP=CJ?'':' ',P=CJ?'。':'.',LJ=CJ?'、':', ';
const ME=KO?'나':{en:'you',ja:'あなた',zh:'你'}[LANG];
const FOE=KO?'상대':{en:'your opponent',ja:'相手',zh:'对手'}[LANG];
const fill=(v,a)=>{if(typeof v=='function')return v(...a);const s=v.replace(/\{(\d+)('s|[|~][^}]*)?\}/g,(_,i,x)=>{const w=a[i];if(!x)return w;if(x=="'s")return w=='you'?'your':w+'’s';const[p,q]=x.slice(1).split(x[0]);return x[0]=='|'?`${w} ${Math.abs(w)==1?p:q}`:w=='you'?p:q});return LANG=='en'&&v[0]=='{'&&!/^[a-h][1-8]/.test(s)?s[0].toUpperCase()+s.slice(1):s};
const missed=window.__missed=new Set;
function tr(s,...a){const raw=typeof s=='string'?s:s.raw?s.reduce((p,q,i)=>p+'{'+(i-1)+'}'+q):s;if(KO)return a.length?raw.replace(/\{(\d+)\}/g,(_,i)=>a[i]):raw;
  const k=raw.trim(),v=DIC[k];if(v==null){missed.add(k);return raw.replace(/\{(\d+)\}/g,(_,i)=>a[i])}return(raw[0]==' '?SP:'')+fill(v,a)+(raw.at(-1)==' '?SP:'')}
// 강의처럼 수와 자리가 글 속에 박힌 문장: 수와 자리를 뽑아 {0}, {1}…로 바꾼 열쇠로 찾는다
const TXR=/(?<![a-zA-Z])[a-h][1-8](?!\d)|\d+/g;
function tx(s){if(KO||!s||!/[가-힣]/.test(s))return s;if(DIC[s]!=null)return fill(DIC[s],[]);const a=[],k=s.replace(TXR,m=>'{'+(a.push(m)-1)+'}');return DIC[k]!=null?fill(DIC[k],a):(missed.add(k),s)}
const say2=(...p)=>p.filter(Boolean).join(SP),full=l=>l.map(x=>x+P).join(SP);
// 화면 뼈대의 글을 통째로 바꾼다. <b>만 섞인 문단은 한 덩어리로 옮긴다
function trPage(){document.documentElement.lang=LTAG[LANG];document.documentElement.dataset.tongue=LANG;if(KO)return;const H=/[가-힣]/,T=s=>{const k=s.trim().replace(/\s+/g,' ');if(DIC[k]==null){missed.add(k);return s}return s.replace(s.trim(),()=>DIC[k])};document.title=T(document.title);
  const go=el=>{if(/^(SCRIPT|STYLE|PRE)$/.test(el.tagName))return;for(const a of['aria-label','title','placeholder'])if(H.test(el.getAttribute(a)||''))el.setAttribute(a,T(el.getAttribute(a)));
    if(el.children.length&&[...el.children].every(c=>c.tagName=='B'&&!c.id)&&H.test(el.textContent)&&[...el.childNodes].some(n=>n.nodeType==3&&n.data.trim())){el.innerHTML=T(el.innerHTML);return}
    for(const n of[...el.childNodes])if(n.nodeType==3){if(H.test(n.data))n.data=T(n.data)}else if(n.nodeType==1)go(n)};go(document.body)}
trPage();
function setLang(l){try{localStorage.setItem('othello.lang',JSON.stringify(l))}catch{}location.reload()}
