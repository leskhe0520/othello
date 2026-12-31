// ───────── 앱으로 설치, 인터넷 없이 열기 ─────────
if(!inClaude&&/^https?:/.test(location.protocol)){for(const[r,h]of[['icon','icon-192.png'],['manifest',KO?'manifest.json':`manifest.${LANG}.json`],['apple-touch-icon','icon-192.png']]){const l=document.createElement('link');l.rel=r;l.href=h;document.head.append(l)}navigator.serviceWorker?.register('sw.js').catch(()=>{})}
