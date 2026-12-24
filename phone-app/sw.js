// Keeps a copy of the app on the device so it opens with no internet.
const CACHE='routine-v1',SHELL=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const FONTS='https://fonts.googleapis.com/css2?family=Gabarito:wght@400;500;700&family=Righteous&display=swap';
const saveFonts=async c=>{
  const css=await fetch(FONTS);if(!css.ok)return;
  await c.put(FONTS,css.clone());
  const urls=[...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]);
  await Promise.all(urls.map(u=>c.add(u)));
};
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);await c.addAll(SHELL);await saveFonts(c).catch(()=>{});self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('routine-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const opts={ignoreVary:true,ignoreSearch:e.request.mode==='navigate'};
  if(e.request.mode==='navigate')e.respondWith((async()=>{ // newest version when online, saved copy otherwise
    const c=await caches.open(CACHE);
    try{
      const r=await fetch(e.request,{signal:AbortSignal.timeout(4000)});
      if(r.ok)await c.put('./',r.clone());
      return r;
    }catch{return(await c.match('./',opts))||Response.error()}
  })());
  else e.respondWith((async()=>(await caches.match(e.request,opts))||fetch(e.request))());
});
