// node test/recs.js [빈칸마다 판 수] [느리게 몇 배]  : 화면에 보여 주는 추천 수를 끝까지 읽은 정답과 견준다
const fs=require('fs'),D=__dirname+'/../';const X=new Function(fs.readFileSync(D+'web/rules.js','utf8')+fs.readFileSync(D+'web/brain.js','utf8')+';return{loadEngine,START,legals,applyMove,turnAfter,toBits,flipBits,co}')();
const app=fs.readFileSync(D+'web/app.js','utf8'),STAGE=eval(/const STAGE=(\[.*?\]);/.exec(app)[1]),N=+process.argv[2]||12,slow=+process.argv[3]||1;
let seed=20261228;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
X.loadEngine(fs.readFileSync(D+'engine/engine.wasm')).then(e=>{let bad=0;
  for(const E of [10,14,18,20,22]){const r=[0,0,0,0].map(()=>({hit:0,loss:0,max:0,ex:0,err:0,sign:0}));let t2=0;
    for(let g=0;g<N;){let b=X.START(),c=0;while(c!=null&&b.filter(x=>x==null).length>E){const L=X.legals(b,c),lv=rnd()<.25?1:5,m=e.run({...X.toBits(b,c),fl:X.flipBits(b,c),lv}).best;b=X.applyMove(b,L.includes(m)?m:L[0],c).b;c=X.turnAfter(b,c)}
      if(c==null||X.legals(b,c).length<2)continue;g++;e.clear();const q=X.toBits(b,c),T=e.go({...q,depth:12,end:E,all:1}),val=Object.fromEntries(T.top.map(x=>[x.m,x.v])),best=T.top[0].v;
      e.clear();const t=performance.now();for(let k=0;k<4;k++){const s=STAGE[k],a=e.go({...q,all:10,pv:7,sel:1.6,...s,ms:s.ms/slow}),l=best-val[a.top[0].m],o=r[k];o.hit+=l==0;o.loss+=l;o.max=Math.max(o.max,l);o.ex+=a.exact;o.err+=Math.abs(a.top[0].v-best);
        if(a.exact){if(l)bad++;for(const x of a.top){if(x.x&&x.v!=val[x.m]||x.lo&&x.v<val[x.m]){bad++;console.log('틀림',X.co(x.m),x.v,val[x.m])}
            if(x.x&&x.pv.length){let z=X.applyMove(b,x.m,c).b,w=X.turnAfter(z,c);for(const m of x.pv){const y=w==null?null:X.applyMove(z,m,w);if(!y){bad++;console.log('수순이 규칙에 어긋남');break}z=y.b;w=X.turnAfter(z,w)}}}}
        if(a.exact&&k<3){for(let j=k+1;j<4;j++){r[j].hit+=l==0;r[j].ex++}break}}}
    console.log(`빈칸 ${E}: `+r.map((o,k)=>`${k+1}단계 정답 ${Math.round(100*o.hit/N)}% 손해 ${(o.loss/N).toFixed(2)} 최대 ${o.max} 끝까지 ${Math.round(100*o.ex/N)}%`).join(' | '))}
  console.log(bad?`확정이라고 한 값 가운데 틀린 것 ${bad}개`:'끝까지 읽었다고 한 값은 모두 정답');process.exit(bad?1:0)});
