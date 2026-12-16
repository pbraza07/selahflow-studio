const key='iron-and-amen-v5'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','app.js','data.js','catalog.js','manifest.webmanifest','iron-amen-cross.png',...Array.from({length:172},(_,i)=>Math.floor(i/2)+'-'+i%2+'.jpg')])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))}
