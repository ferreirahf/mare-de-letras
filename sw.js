const version='mare-1.1.1'
const files=['./','app.webmanifest','style.css','engine.js','game.js','storage-worker.js','lexico.json','grupos.json','icon.png','small.png','icon.svg','costa.webp','wide.webp','autores.txt','GPL.txt']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(path=>new Request(path,{cache:'reload',redirect:'error'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const id of await caches.keys())if(id.startsWith('mare-')&&id!==version)await caches.delete(id)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
 const cache=await caches.open(version)
 const local=await cache.match(new URL(req.url).pathname===new URL('index.html',self.registration.scope).pathname?"./":req,{ignoreSearch:true,ignoreVary:true})
 return local||fetch(req)
 })())
})
