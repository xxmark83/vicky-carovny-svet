// files and revision are supplied by build-offline.mjs. A new worker cannot
// replace the running version until every file passes its integrity check.
const prefix='vikousek-game-';
const cacheName=prefix+revision;
const paths=new Set(files.map(file=>file.path));
const total=files.reduce((sum,file)=>sum+file.bytes,0);
async function notify(state,bytes=0){
 const windows=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
 for(const tab of windows)tab.postMessage({kind:'vikousek-pack',state,bytes,total});
}
async function complete(){
 const cache=await caches.open(cacheName);
 const found=new Set((await cache.keys()).map(req=>new URL(req.url).pathname));
 return files.every(f=>found.has(f.path));
}
async function download(visible){
 const cache=await caches.open(cacheName);
 let bytes=0;
 const queue=files.slice();
 const stop=new AbortController();
 async function next(){
  while(queue.length&&!stop.signal.aborted){
   const f=queue.shift();
   if(!await cache.match(f.path)){
    const response=f.html?new Response(f.html,{headers:{'Content-Type':'text/html; charset=utf-8'}}):
     await fetch(f.path,{cache:'no-store',redirect:'error',signal:stop.signal,integrity:'sha256-'+f.hash});
    if(response.status!==200)throw Error('Missing '+f.path);
    await cache.put(f.path,response);
   }
   bytes+=f.bytes;
   if(visible)await notify('loading',bytes);
  }
 }
 try{
  await Promise.all(Array.from({length:4},next));
  if(!await complete())throw Error('Incomplete pack');
 }catch(error){
  stop.abort();
  if(visible)await notify('failed');
  throw error;
 }
}
let job;
function ensurePack(visible=true){
 if(!job)job=download(visible).finally(()=>{job=undefined;});
 return job;
}
// A background upgrade waits for old tabs to close. Keep showing the
// active version as ready until the replacement actually takes control.
self.addEventListener('install',event=>event.waitUntil(ensurePack(!self.registration.active)));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 for(const key of await caches.keys()){
  if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 }
 await notify('ready',total);
})()));
self.addEventListener('message',event=>{
 if(event.data==='vikousek-repair')event.waitUntil(ensurePack().then(()=>notify('ready',total)));
 if(event.data==='vikousek-status')event.waitUntil(complete().then(ok=>{
  event.source.postMessage({kind:'vikousek-pack',state:ok?'ready':'missing',bytes:ok?total:0,total});
 }));
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 let path=url.pathname;
 if(path==='/')path='/index.html';
 if(path==='/webgpu'||path==='/webgpu/')path='/webgpu/index.html';
 if(!paths.has(path))return;
 event.respondWith(caches.match(path,{cacheName}).then(hit=>hit||fetch(req)));
});
