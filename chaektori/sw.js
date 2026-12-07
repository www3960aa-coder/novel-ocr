/* 책토리 서비스워커: 공유로 받은 파일을 임시 보관하고 앱으로 넘김 + 오프라인 캐시 */
var CACHE='chaektori-v1';
var SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE&&k!=='shared-books'}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var req=e.request,url=new URL(req.url);
  if(req.method==='POST'&&/\/share-target$/.test(url.pathname)){
    e.respondWith((async function(){
      try{
        var fd=await req.formData(),files=fd.getAll('books'),c=await caches.open('shared-books');
        var old=await c.keys();for(var i=0;i<old.length;i++)await c.delete(old[i]);
        for(var k=0;k<files.length;k++){
          var f=files[k];if(!f||!f.name)continue;
          await c.put(new Request(self.registration.scope+'shared/'+k),new Response(f,{headers:{'x-name':encodeURIComponent(f.name),'content-type':f.type||'application/octet-stream'}}));
        }
      }catch(err){}
      return Response.redirect(self.registration.scope+'?shared=1',303);
    })());
    return;
  }
  if(req.method!=='GET')return;
  e.respondWith(fetch(req).then(function(res){
    if(res&&(res.ok||res.type==='opaque')){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(req,cp)})}
    return res;
  }).catch(function(){return caches.match(req).then(function(m){return m||caches.match('index.html')})}));
});
