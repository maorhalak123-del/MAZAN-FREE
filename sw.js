/* The app page is kept under ONE key and is always the newest copy that was downloaded.
   Online: network first (never the browser's HTTP cache). Slow or no connection: that newest copy.
   Never touches localStorage, where the user's data lives. */
const C='mazan-free-v2',OLD=['mazan-free-v1'],PAGE=new URL('index.html',self.registration.scope).href;
const FILES=['index.html','manifest.webmanifest','icon-180.png','icon-512.png'],WAIT=5000;
const isPage=u=>{const s=new URL(self.registration.scope);return u.origin===s.origin&&(u.pathname===s.pathname||u.pathname===s.pathname+'index.html')};
async function freshPage(){const r=await fetch(PAGE,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);await(await caches.open(C)).put(PAGE,r.clone());return r}
self.addEventListener('install',e=>{self.skipWaiting();
  e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(async f=>{const u=new URL(f,self.registration.scope).href,r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error(f);await c.put(u,r)}))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{let had=false;for(const k of OLD)had=await caches.delete(k)||had;await self.clients.claim();
  /* pages opened by the old worker may be an old version: reload them once, onto the new one.
     Not awaited: the reload waits for this activation to finish, so awaiting it would hang. */
  if(had)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})()));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(u.pathname.endsWith('/version.json'))return;
  if(isPage(u)){const net=freshPage();e.waitUntil(net.catch(()=>{}));
    e.respondWith((async()=>{const saved=()=>caches.open(C).then(c=>c.match(PAGE));
      const slow=new Promise(r=>setTimeout(r,WAIT)).then(saved);
      try{return(await Promise.race([net.then(r=>r.clone()),slow]))||await net}catch(x){return(await saved())||Response.error()}})());return}
  if(u.origin!==location.origin&&!/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
  e.respondWith(fetch(q).then(r=>{if(r.ok){const cp=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(q,cp)).catch(()=>{}))}return r}).catch(async()=>(await caches.match(q))||Response.error()))});
