// node test/rules.js [판 수] : 화면 쪽 규칙과 엔진 규칙이 같은지, '뒤집히지 않는 돌'이 정말 안 뒤집히는지, 귀 경고가 맞는지 무작위 대국으로 본다
const fs=require('fs'),D=__dirname+'/../',app=fs.readFileSync(D+'web/app.js','utf8'),cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
const X=new Function(fs.readFileSync(D+'web/rules.js','utf8')+fs.readFileSync(D+'web/brain.js','utf8')+'const CORN=[0,7,56,63];'+cut('const cornersOf=','function reasons(')+';return{START,legals,flipsOf,applyMove,turnAfter,toBits,outcome,count,stable,gives,cornersOf,loadEngine}')();
const N=+process.argv[2]||3000,pick=a=>a[Math.random()*a.length|0];
WebAssembly.instantiate(fs.readFileSync(D+'engine/engine.wasm'),{e:{now:()=>performance.now()}}).then(({instance:{exports:x}})=>{x.init();let bad=0,pos=0,pass=0,early=0;const no=m=>{if(bad++<10)console.log('틀림:',m)};
  for(let g=0;g<N;g++){let b=X.START(g%5==4?g%4+1:0),c=0,st=[new Set,new Set];if(!X.legals(b,0).length)continue;while(c!=null){pos++;const L=X.legals(b,c),q=X.toBits(b,c),m=BigInt.asUintN(32,BigInt(x.legal_lo(q.p,q.o)))|BigInt.asUintN(32,BigInt(x.legal_hi(q.p,q.o)))<<32n;
      if(L.reduce((a,n)=>a|1n<<BigInt(n),0n)!=m)no('둘 곳');for(const k of[0,1]){for(const n of st[k])if(b[n]!==k)no('단단한 돌이 뒤집힘');if(g%3==0)st[k]=X.stable(b,k)}
      const n=pick(L),gv=X.gives({b,c},n),a=X.applyMove(b,n,c);if(a.b.filter(z=>z!=null).length!=b.filter(z=>z!=null).length+1)no('돌 수');for(const k of gv)if(!X.flipsOf(a.b,k,1-c).length)no('귀 경고');const t=X.turnAfter(a.b,c);if(t==c)pass++;b=a.b;c=t}
    if(b.includes(null))early++;const p=X.count(b,0),w=X.count(b,1),e=64-p-w,o=X.outcome(b);if(o!=(p>w?p+e-w:p<w?-(w+e-p):0))no('결과')}
  console.log(`${N}판 ${pos}장면, 쉰 차례 ${pass}, 빈칸을 남기고 끝난 판 ${early}, 틀린 것 ${bad}`);process.exit(bad?1:0)});
