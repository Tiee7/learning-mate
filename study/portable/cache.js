// Included only in the exported local package, where the manifest fixes the exact file set.
const scope=new URL(self.registration.scope)
const cacheId='study-'+scope.pathname+'-'+VERSION
const asset=url=>new URL(url,scope).href
const urls=new Set(FILES.map(asset))
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const store=await caches.open(cacheId)
  // Limit concurrent connections to the loopback server.
  for(let i=0;i<FILES.length;i+=5)await store.addAll(FILES.slice(i,i+5).map(name=>new Request(asset(name),{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const url=new URL(event.request.url)
  if(url.origin!==scope.origin)return
  if(url.pathname.endsWith('/'))url.pathname+='index.html'
  // Never store private files, search strings, or responses obtained after installation.
  url.search=''
  url.hash=''
  if(!urls.has(url.href))return
  event.respondWith((async()=>{
    try{
      const live=await fetch(event.request)
      if(live.ok)return live
    }catch{}
    return (await (await caches.open(cacheId)).match(url.href))||Response.error()
  })())
})
