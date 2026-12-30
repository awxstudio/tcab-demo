/* Cache PWA réservé à la version publiée. Incrémenter CACHE à chaque livraison. */
const CACHE='tcab-demo-v0-7-1';
const FILES=['./','./index.html','./manifest.webmanifest','./assets/css/style.css','./assets/js/config.js','./assets/js/icones.js','./assets/js/outils.js','./assets/js/donnees.js','./assets/js/fichiers.js','./assets/js/sauvegarde.js','./assets/js/vues.js','./assets/js/impression.js','./assets/js/app.js','./assets/images/logo-cachet.png','./assets/images/icon-192.png','./assets/images/icon-512.png'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));
  self.skipWaiting();
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('tcab-demo-')&&key!==CACHE).map(key=>caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(fetch(event.request,{cache:'no-cache'}).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}
    return response;
  }).catch(()=>caches.match(event.request)));
});
