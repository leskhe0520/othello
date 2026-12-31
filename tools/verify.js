// node tools/verify.js [ms] [나머지/나눔]  : 문제집 정답을 지금 엔진으로 더 깊이 읽어 다시 확인한다
const fs=require('fs'),D=__dirname+'/../';const X=new Function(fs.readFileSync(D+'web/rules.js','utf8')+fs.readFileSync(D+'web/brain.js','utf8')+';return{loadEngine,toBits,co}')();
const P=JSON.parse(fs.readFileSync(D+'course/course.json','utf8')).P,ms=+process.argv[2]||5000,[r,m]=(process.argv[3]||'0/1').split('/').map(Number),parse=t=>[...t].map(x=>x=='X'?0:x=='O'?1:null);
X.loadEngine(fs.readFileSync(D+'engine/engine.wasm')).then(e=>{let n=0,bad=0,ex=0,low=99,i=0;for(const k in P)P[k].forEach((p,j)=>{if(i++%m!=r)return;n++;const b=parse(p.b);const t=e.go({...X.toBits(b,p.c),all:p.k=='w'?1:10,depth:40,end:26,ms,sel:2}),[a,c]=t.top,gap=c?a.v-c.v:99;ex+=t.exact;low=Math.min(low,p.k=='m'?gap:99);
  const ok=a.m==p.a&&(p.k!='w'||t.exact&&a.v>0&&(!c||c.v<=0));if(!ok||p.k=='m'&&gap<2){bad++;console.log(k,j,p.k,'정답',X.co(p.a),'엔진',X.co(a.m),a.v,c&&X.co(c.m)+c.v,t.exact?'끝까지':t.depth+'수')}});
  console.log(`${n}문제 확인, 끝까지 읽은 것 ${ex}, 어긋난 것 ${bad}, 둘째 수와 가장 작은 차이 ${low.toFixed(1)}`)});
