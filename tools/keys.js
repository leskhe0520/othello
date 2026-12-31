// node tools/keys.js  : 옮겨야 할 글을 모두 뽑는다(화면 코드, 뼈대, 강의). --check면 사전마다 빠진 것과 자리표 수가 다른 것을 알린다
const fs=require('fs'),D=__dirname+'/../',H=/[가-힣]/,K=new Map;let A;try{A=require('acorn')}catch{A=require('/tmp/i18n/node_modules/acorn')}
const add=(k,w)=>{k=k.trim().replace(/^\s+|\s+$/g,'');if(H.test(k)&&!K.has(k))K.set(k,w)};
for(const f of['app.js','home.js','gibo.js','learn.js','table.js','chars.js']){const walk=n=>{if(!n||typeof n!='object')return;if(Array.isArray(n))return n.forEach(walk);if(!n.type)return;
  if(n.type=='CallExpression'&&n.callee.name=='tr'){const g=x=>{if(x.type=='Literal'&&typeof x.value=='string')add(x.value,f);else if(x.type=='ConditionalExpression'){g(x.consequent);g(x.alternate)}};if(n.arguments[0])g(n.arguments[0])}
  if(n.type=='TaggedTemplateExpression'&&n.tag.name=='tr')add(n.quasi.quasis.map((q,i)=>(i?`{${i-1}}`:'')+q.value.cooked).join(''),f);for(const k in n)if(k!='type'&&typeof n[k]=='object')walk(n[k])};walk(A.parse(fs.readFileSync(D+'web/'+f,'utf8'),{ecmaVersion:2024,sourceType:'script',allowAwaitOutsideFunction:true}))}
for(const m of fs.readFileSync(D+'web/brain.js','utf8').matchAll(/\{n:'([^']+)'/g))add(m[1],'brain.js');
{let h=fs.readFileSync(D+'web/page.html','utf8').replace(/<(style|pre|script)[^>]*>[\s\S]*?<\/\1>/g,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<meta[^>]*>/g,'');for(const m of h.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g))add(m[1],'page');
  h=h.replace(/<(?!\/?b>)[^>]*>/g,'\n');for(const t of h.split('\n')){const x=t.replace(/\s+/g,' ').trim();const y=/^<b>[^<]*<\/b>$/.test(x)?x.slice(3,-4):x.replace(/^<\/b>|<b>$/g,'');add(y,'page')}}
const TXR=/(?<![a-zA-Z])[a-h][1-8](?!\d)|\d+/g,co=JSON.parse(fs.readFileSync(D+'course/course.json','utf8')),w=o=>{if(typeof o=='string'){let i=0;if(H.test(o))add(o.replace(TXR,()=>`{${i++}}`),'course')}else if(o&&typeof o=='object')Object.values(o).forEach(w)};w(co.parts);co.O.forEach(o=>add(o.n,'op'));
for(const k of['흑 승','백 승','무승부','두는 중','내 대국','친선'])add(k,'기보함에 적힌 말');
module.exports=K;
if(require.main==module){if(process.argv[2]=='--check'){let bad=0;for(const l of['en','ja','zh']){const d=eval('('+fs.readFileSync(D+`i18n/${l}.js`,'utf8').replace(/^\/\/.*\n/gm,'')+')');for(const[k,f]of K){const v=d[k];if(v==null){bad++;console.log(l,'빠짐',f,k);continue}if(typeof v=='string'){const n=x=>[...new Set([...x.matchAll(/\{(\d+)/g)].map(m=>m[1]))].sort().join();if(n(k)!=n(v)){bad++;console.log(l,'자리표',k,'→',v)}if(H.test(v)){bad++;console.log(l,'한글',v)}}}for(const k in d)if(!K.has(k)){console.log(l,'안 쓰는 글',k)}}console.log(K.size,'개, 문제',bad);process.exit(bad?1:0)}
  let p='';for(const[k,f]of K){if(f!=p)console.log('##',p=f);console.log(k)}}
