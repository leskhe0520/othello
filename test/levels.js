// node test/levels.js 40  : 이웃한 단계끼리 맞붙여 난이도 순서를 확인한다. 엔진이 고르는 수가 규칙과 맞는지도 함께 본다
const fs=require('fs'),D=__dirname+'/../';const X=new Function(fs.readFileSync(D+'web/rules.js','utf8')+fs.readFileSync(D+'web/brain.js','utf8')+';return{LEVELS,loadEngine,START,legals,applyMove,turnAfter,toBits,flipBits,outcome,co,sq}')();
const N=+process.argv[2]||40,from=+process.argv[3]||1,to=+process.argv[4]||9;
X.loadEngine(fs.readFileSync(D+'engine/engine.wasm')).then(e=>{let t=performance.now();const r=e.go({...X.toBits(X.START(),0),depth:14,all:1});console.log('첫 수',r.top.map(x=>X.co(x.m)+x.v).join(' '),(performance.now()-t|0)+'ms');
  for(const l of [8,9,10])for(let i=l;i<=10;i++){X.LEVELS[i].ms=Math.min(X.LEVELS[i].ms||9e9,250)}
  for(let l=from;l<=to;l++){let w=0,d=0,sum=0;t=performance.now();for(let g=0;g<N;g++){let b=X.START(),c=0;const me=g%2;while(c!=null){const q={...X.toBits(b,c),lv:c==me?l+1:l,fl:X.flipBits(b,c)},m=e.run(q).best,a=X.applyMove(b,m,c);if(!a)throw Error('불법 수');const L=X.legals(b,c);if(L.length!=e.go({...q,depth:1,end:0}).top.length)throw Error('둘 곳 수가 다름');b=a.b;c=X.turnAfter(b,c)}
      const o=X.outcome(b)*(me?-1:1);sum+=o;if(o>0)w++;else if(!o)d++}
    console.log(`${l+1}단계 대 ${l}단계: ${w}승 ${d}무 ${N-w-d}패, 평균 ${(sum/N).toFixed(1)}돌, ${((performance.now()-t)/N|0)}ms/판`)}});
