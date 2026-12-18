// files and revision are supplied by build-offline.mjs. A new worker cannot
// replace the running version until every file passes its integrity check.
const prefix='vikousek-game-';
const cacheName=prefix+revision;
const previousAssets=prefix+'previous-assets';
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
// Reuse unchanged models and audio from earlier packs only after checking
// their contents against the new manifest. URLs alone aren't versioned.
async function verifiedCopy(old,file){
 const response=await old.match(file.path);
 if(!response||response.status!==200)return;
 const data=await response.clone().arrayBuffer();
 if(data.byteLength!==file.bytes)return;
 const hash=await crypto.subtle.digest('SHA-256',data);
 if(btoa(String.fromCharCode(...new Uint8Array(hash)))===file.hash)return response;
}
async function download(visible){
 const cache=await caches.open(cacheName);
 const prior=(await caches.keys()).reverse().find(key=>key.startsWith(prefix)&&key!==cacheName&&key!==previousAssets);
 const old=prior&&await caches.open(prior);
 let bytes=0;
 const queue=files.slice();
 const stop=new AbortController();
 async function next(){
  while(queue.length&&!stop.signal.aborted){
   const f=queue.shift();
   if(!await cache.match(f.path)){
    const response=f.html?new Response(f.html,{headers:{'Content-Type':'text/html; charset=utf-8'}}):
     (old&&await verifiedCopy(old,f))||await fetch(f.path,{cache:'no-store',redirect:'error',signal:stop.signal,integrity:'sha256-'+f.hash});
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
// Switch only after a complete download. Never reload a running game.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 await ensurePack(!self.registration.active);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Keep only the retired hashed chunks for tabs still running the last
 // build. Never use old HTML as a fallback for the new version.
 const old=(await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==cacheName&&key!==previousAssets);
 await caches.delete(previousAssets);
 if(old.length&&(await self.clients.matchAll({includeUncontrolled:true,type:'window'})).length){
  const prior=await caches.open(old[old.length-1]);
  const chunks=await caches.open(previousAssets);
  for(const request of await prior.keys()){
   const path=new URL(request.url).pathname;
   if(!path.startsWith('/assets/')||paths.has(path))continue;
   const hit=await prior.match(request);
   if(hit)await chunks.put(request,hit);
  }
 }
 await self.clients.claim();
 for(const key of old)await caches.delete(key);
 await notify('ready',total);
})()));
self.addEventListener('message',event=>{
 if(event.data==='vikousek-repair')event.waitUntil(ensurePack().then(()=>notify('ready',total)));
 if(event.data==='vikousek-status')event.waitUntil(complete().then(ok=>{
  event.source.postMessage({kind:'vikousek-pack',state:ok?'ready':'missing',bytes:ok?total:0,total});
 }));
});
// /hrat was never part of the old precache, so even a 9.0 worker lets
// that navigation reach Vercel. Use the same policy for future home visits.
async function openGame(req){
 const stop=new AbortController();
 const timeout=setTimeout(()=>stop.abort(),4000);
 try{
  const fresh=await fetch(req,{cache:'no-store',signal:stop.signal});
  if(fresh.ok&&fresh.headers.get('content-type')?.includes('text/html'))return fresh;
 }catch{/* Offline or slow connection: open the last verified game. */}
 finally{clearTimeout(timeout);}
 return (await caches.match('/index.html',{cacheName}))||fetch(req);
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 let path=url.pathname;
 if(req.mode==='navigate'&&['/','/index.html','/hrat'].includes(path)){
  event.respondWith(openGame(req));
  return;
 }
 if(path.startsWith('/assets/')&&!paths.has(path)){
  event.respondWith(caches.match(path,{cacheName:previousAssets}).then(hit=>hit||fetch(req)));
  return;
 }
 if(path==='/')path='/index.html';
 if(path==='/webgpu'||path==='/webgpu/')path='/webgpu/index.html';
 if(!paths.has(path))return;
 event.respondWith(caches.match(path,{cacheName}).then(hit=>hit||fetch(req)));
});
