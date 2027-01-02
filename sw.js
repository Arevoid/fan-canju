const prefix='fan-'+self.registration.scope+'-',version=prefix+'15'
const local=['./','./index.html','./assets/style.css','./assets/app.mjs','./assets/core.mjs','./assets/unpack.mjs','./assets/zip-full.min.js','./manifest.webmanifest','./icon.svg']
const deps=['7z-wasm@1.2.0/7zz.es6.js','7z-wasm@1.2.0/7zz.wasm'].map(x=>'https://cdn.jsdelivr.net/npm/'+x)
self.oninstall=e=>{self.skipWaiting();e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(local)
 await Promise.allSettled(deps.map(url=>cache.add(url)))
})())}
self.onactivate=e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await clients.claim()
})())
const allow=new Set([...local.map(x=>new URL(x,self.location).href),...deps])
self.onfetch=e=>{
 if(!allow.has(e.request.url))return
 e.respondWith((async()=>{
  const cache=await caches.open(version)
  const hit=await cache.match(e.request)
  if(hit)return hit
  const res=await fetch(e.request)
  if(res.ok)await cache.put(e.request,res.clone())
  return res
 })())
}
