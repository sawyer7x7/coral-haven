// This script is served only by the optional local app server.
// Cache the aquarium and launcher artwork. Saved fish stay in the
// browser's separate local storage and are never part of this cache.
const prefix='coral-haven-offline:'
const build='__BUILD__'
const bucket=prefix+build
const page=self.registration.scope
const files=['','icon192.png','icon512.png','mask512.png','manifest.webmanifest'].map(path=>new URL(path,page).href)
const isApp=response=>response.ok&&response.headers.get('X-Coral-Build')===build

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const parts=await Promise.all(files.map(async url=>{
   const response=await fetch(url,{cache:'no-store',redirect:'error'})
   if(!isApp(response))throw Error('This aquarium update is incomplete')
   // Read the body here. Some browsers allow only a few install-time
   // requests in flight and a large unread HTML response holds a slot.
   return new Response(await response.arrayBuffer(),{headers:response.headers})
 }))
 const storage=await caches.open(bucket)
 await Promise.all(files.map((url,i)=>storage.put(url,parts[i])))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const old=(await caches.keys()).filter(name=>name.startsWith(prefix)&&name!==bucket)
 await Promise.all(old.map(name=>caches.delete(name)))
 await self.clients.claim()
})()))

// Restrict the worker to the exact bundled resources in this subdirectory.
// Unrelated local pages and other ports never pass through the game cache.
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 const key=url.origin+url.pathname
 if(!files.includes(key))return
 event.respondWith((async()=>{
   const cached=await caches.match(key,{cacheName:bucket})
   if(cached&&!(key===page&&url.searchParams.has('setup')))return cached
   try{
     const fresh=await fetch(key,{cache:'no-store',redirect:'error'})
     if(isApp(fresh)){
       if(!cached)await (await caches.open(bucket)).put(key,fresh.clone())
       return fresh
     }
     // An explicit setup link may point at a newer desktop kit. The
     // next worker will commit that build only after every icon loads.
     if(key===page&&fresh.ok&&fresh.headers.has('X-Coral-Build'))return fresh
   }catch{/* An installed copy can be launched after the server exits. */}
   return cached||Response.error()
 })())
})

self.addEventListener('message',event=>{
 if(event.data!=='coral-status'||!event.ports[0])return
 event.waitUntil((async()=>{
   const loaded=await Promise.all(files.map(url=>caches.match(url,{cacheName:bucket})))
   event.ports[0].postMessage({build,ready:loaded.every(response=>response&&isApp(response))})
 })())
})
