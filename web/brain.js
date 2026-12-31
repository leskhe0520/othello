// ───────── 엔진 다루기 (워커, 시험 코드가 함께 쓴다) ─────────
// 판은 BigInt 비트 두 개 [둘 사람, 상대]. 값은 둘 사람 기준의 돌 차이(빈칸은 이긴 쪽 몫)
// 난이도: depth 앞을 읽는 수, end 끝까지 읽기 시작하는 빈칸 수, shake 고르는 수의 흔들림(돌 개수 단위), greedy 많이 뒤집는 수에 끌리는 정도
const LEVELS=[null,
  {n:'입문',depth:1,end:1,shake:60,greedy:8},{n:'초보',depth:1,end:1,shake:30,greedy:3},{n:'초급',depth:1,end:2,shake:16,greedy:1},
  {n:'초중급',depth:2,end:4,shake:10,greedy:0},{n:'중급',depth:2,end:8,shake:3.4,greedy:0},{n:'중상급',depth:4,end:10,shake:1.1,greedy:0},
  {n:'상급',depth:6,end:12,shake:.55,greedy:0},{n:'고수',depth:9,end:15,shake:.35,greedy:0},{n:'최고수',depth:14,end:20,ms:4000,shake:.12,greedy:0},{n:'끝판왕',depth:30,end:24,ms:6000,shake:.06,greedy:0}];
async function loadEngine(bin){
  const{instance}=await WebAssembly.instantiate(bin,{e:{now:()=>performance.now()}}),x=instance.exports;x.init();
  const at=x.result()>>2,R=()=>new Int32Array(x.memory.buffer,at*4,4+34*64);
  const go=q=>{x.go(q.p,q.o,q.depth??12,q.end??20,q.ms??0,+q.all||0,q.pv??0,q.sel??1.3);const r=R(),top=[];
    for(let i=0;i<r[0];i++){const k=4+i*64;top.push({m:r[k],v:r[k+1]/32,x:r[k+2]==1,lo:r[k+2]==2,pv:[...r.subarray(k+4,k+4+r[k+3])]})}
    return{top,exact:!!r[1],depth:r[2],nodes:r[3]}};
  const run=q=>({...(q.lv?choose(q,LEVELS[q.lv],go):go(q)),id:q.id});
  return{go,run,clear:()=>x.clear(),evalnow:(p,o)=>x.evalnow(p,o)/32};
}
const bits=b=>{let n=0;b=BigInt.asUintN(64,b);while(b){n+=Number(b&1n);b>>=1n}return n};
// 사람처럼 두기: 약한 단계일수록 앞을 덜 읽고, 고르는 수가 흔들리고, 눈앞에서 많이 뒤집는 수를 좋아한다
function choose(q,L,go,rnd=Math.random){
  const full=L.depth>=14,r=go({p:q.p,o:q.o,depth:L.depth,end:L.end,ms:L.ms||0,all:!full,sel:1.3});if(!r.top.length)return r;
  if(full){const E=64-bits(q.p|q.o);if(E<50)return{...r,best:r.top[0].m};                    // 초반만 비슷하게 좋은 수를 섞는다
    const a=go({p:q.p,o:q.o,depth:10,end:0,all:1});r.top=a.top}
  let b=null,bv=-1e9;for(const t of r.top){const f=L.greedy?bits(q.fl[t.m]):0,x=t.v+L.greedy*f-L.shake*Math.log(1/Math.max(1e-9,rnd()));if(x>bv){bv=x;b=t.m}}
  return{...r,best:b};
}
