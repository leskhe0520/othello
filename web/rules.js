// ───────── 규칙 (화면과 시험 코드가 함께 쓴다) ─────────
// 칸 번호 a1=0, h1=7, a8=56, h8=63. 판은 64칸 배열: 0 흑, 1 백, null 빈칸
const DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const RAYS=Array.from({length:64},(_,s)=>DIRS.map(([dx,dy])=>{const r=[];let x=s%8+dx,y=(s>>3)+dy;while(x>=0&&y>=0&&x<8&&y<8){r.push(y*8+x);x+=dx;y+=dy}return r}));
const co=n=>'abcdefgh'[n%8]+((n>>3)+1),sq=t=>'abcdefgh'.indexOf(t[0].toLowerCase())+8*(t[1]-1);
const flipsOf=(b,s,c)=>{if(b[s]!=null)return[];const out=[];for(const r of RAYS[s]){let k=0;while(k<r.length&&b[r[k]]===1-c)k++;if(k&&k<r.length&&b[r[k]]===c)for(let i=0;i<k;i++)out.push(r[i])}return out};
const legals=(b,c)=>{const o=[];for(let s=0;s<64;s++)if(b[s]==null&&flipsOf(b,s,c).length)o.push(s);return o};
const count=(b,c)=>b.reduce((a,x)=>a+(x===c),0);
const START=(h=0)=>{const b=Array(64).fill(null);b[27]=b[36]=1;b[28]=b[35]=0;[0,63,7,56].slice(0,h).forEach(s=>b[s]=0);return b};
// 다음에 둘 사람. 둘 곳이 없으면 쉬고, 둘 다 없으면 null(끝)
const turnAfter=(b,c)=>legals(b,1-c).length?1-c:legals(b,c).length?c:null;
const applyMove=(b,s,c)=>{const f=flipsOf(b,s,c);if(!f.length)return null;const n=[...b];n[s]=c;for(const x of f)n[x]=c;return{b:n,f}};
const toBits=(b,c)=>{let p=0n,o=0n;for(let i=63;i>=0;i--){p<<=1n;o<<=1n;if(b[i]===c)p|=1n;else if(b[i]===1-c)o|=1n}return{p,o}};
const flipBits=(b,c)=>{const o={};for(const s of legals(b,c)){let f=0n;for(const x of flipsOf(b,s,c))f|=1n<<BigInt(x);o[s]=f}return o};
const outcome=b=>{const x=count(b,0),y=count(b,1);return x>y?64-2*y:x<y?2*x-64:0};
