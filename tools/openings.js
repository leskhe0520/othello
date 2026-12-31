// 이름난 첫머리 수순(course/openings.json: 이름, 영어 이름, 수순)의 형세와 그다음 수순을 엔진으로 다시 잰다
const fs=require('fs'),D=__dirname+'/../';const X=new Function(fs.readFileSync(D+'web/rules.js','utf8')+fs.readFileSync(D+'web/brain.js','utf8')+';return{loadEngine,START,applyMove,turnAfter,toBits,co,sq}')();
X.loadEngine(fs.readFileSync(D+'engine/engine.wasm')).then(e=>{const out=JSON.parse(fs.readFileSync(D+'course/openings.json','utf8')).map(({n,h,m})=>{let b=X.START(),c=0;for(const s of m.match(/../g)){const a=X.applyMove(b,X.sq(s),c);if(!a)throw Error(n);b=a.b;c=X.turnAfter(b,c)}
    const a=e.go({...X.toBits(b,c),depth:19,end:0,sel:1.6}),r=e.go({...X.toBits(b,c),depth:20,end:0,pv:6,sel:1.6}),v=(a.top[0].v+r.top[0].v)/2*(c?-1:1);return{n,h,m,v:Math.round(v*10)/10,pv:[r.top[0].m,...r.top[0].pv].map(X.co).join('')}});
  const z=out.find(o=>o.n=='수직 시작').v;for(const o of out)o.v=Math.round((o.v-z)*10)/10; // 팽팽하다고 밝혀진 수직 시작을 0으로 맞춘다
  fs.writeFileSync(D+'course/openings.json',JSON.stringify(out));console.log(out.map(o=>o.n+' '+o.v).join(', '))});
