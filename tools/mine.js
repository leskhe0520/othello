// node tools/mine.js <씨앗> <초> > pool-N.jsonl  : 엔진끼리 둔 판에서 배울 만한 장면을 모은다
const fs=require('fs'),D=__dirname+'/../';const X=new Function(fs.readFileSync(D+'web/rules.js','utf8')+fs.readFileSync(D+'web/brain.js','utf8')+';return{LEVELS,loadEngine,START,legals,applyMove,turnAfter,toBits,flipBits,flipsOf,outcome,count,co,sq,choose}')();
let s=+process.argv[2]||1;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/2**32};const T=Date.now()+1000*(+process.argv[3]||30);
const CR=[0,7,56,63],XS=[9,14,49,54];
X.loadEngine(fs.readFileSync(D+'engine/engine.wasm')).then(e=>{while(Date.now()<T){let b=X.START(),c=0,n=4;const taken={};
  while(c!=null){const E=64-n,B=X.toBits(b,c),L=X.legals(b,c);
    if(n>18&&L.length>2){const ex=E<=14,k=E<=6?'e6':E<=8?'e8':E<=10?'e10':E<=12?'e12':E<=14?'e14':'mid';
      if(!taken[k]&&(ex||rnd()<.35)){const r=e.go({...B,depth:ex?8:10,end:ex?14:0,all:1}),t=r.top,gap=t[0].v-t[1].v;
        const win=ex&&t[0].v>0&&t[1].v<0;let ok=ex?win&&t[0].v<=24:gap>=4&&Math.abs(t[0].v)<24;
        if(ok&&!ex){const q=e.go({...B,depth:15,end:0,all:1,ms:4000}).top;ok=q[0].m==t[0].m&&q[0].v-q[1].v>=4;if(ok)t.splice(0,99,...q)}
        if(ok){const m=t[0].m,a=X.applyMove(b,m,c),om=X.legals(a.b,1-c),tag=[],flips=L.map(x=>[X.flipsOf(b,x,c).length,x]).sort((p,q)=>q[0]-p[0]);
          if(!om.length)tag.push('pass');if(CR.includes(m))tag.push('corner');if(!CR.includes(m)&&L.some(x=>CR.includes(x)))tag.push('nocorner');
          if(om.some(x=>CR.includes(x))&&!X.legals(b,1-c).some(x=>CR.includes(x)))tag.push('sacr');if(XS.includes(m))tag.push('x');if(a.f.length<=1)tag.push('quiet');
          const g=flips[0];console.log(JSON.stringify({b:b.map(x=>x===0?'X':x===1?'O':'-').join(''),c,E,k,ex,m,gap,v:t.map(x=>[x.m,x.v]),tag,om:om.length,f:a.f.length,g:[g[1],g[0],t.find(x=>x.m==g[1]).v]}));taken[k]=1}}}
    const m=n<12?L[rnd()*L.length|0]:X.choose({...B,fl:X.flipBits(b,c)},{depth:n>44?4:3,end:8,shake:n>40?2.2:1.4,greedy:0},e.go,rnd).best;b=X.applyMove(b,m,c).b;n++;c=X.turnAfter(b,c)}}});
