// Onda Studio: copia local para usar sin conexión.
// La página se pide primero a internet (para recibir actualizaciones). Si no hay red,
// o la red tarda más de 4 segundos, se abre la copia guardada en el teléfono.
const C='onda-v2',LAME='https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(async c=>{
  await c.addAll(['./','./index.html']);
  try{const r=await fetch(LAME,{mode:'cors'});if(r.ok)await c.put(LAME,r)}catch(err){}
}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='estado')caches.open(C).then(c=>c.match('./index.html')).then(m=>e.source&&e.source.postMessage({offline:!!m}))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('/index.html');
    const key=page?'./index.html':r;
    const fromCache=()=>caches.match(key,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'));
    const net=fetch(r).then(res=>{if(res.ok&&res.type==='basic'){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res});
    e.waitUntil(net.catch(()=>{}));
    e.respondWith(new Promise(ok=>{let done=false;const end=v=>{if(!done&&v){done=true;ok(v)}};
      const tm=setTimeout(()=>fromCache().then(end),4000);
      net.then(res=>{clearTimeout(tm);end(res)}).catch(()=>{clearTimeout(tm);fromCache().then(m=>end(m||Response.error()))});
    }));
  }else if(/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.hostname)){
    e.respondWith(caches.match(r,{ignoreVary:true}).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})));
  }
});
