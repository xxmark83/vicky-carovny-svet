// Run against the production build and an isolated Chromium profile.
// CDP_PORT=9382 node qa/offline.mjs /tmp/offline [portable]
import {connect} from './chromium.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {extname} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2],portable=process.argv[3]==='portable';
await mkdir(dir,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
 '.webmanifest':'application/manifest+json','.jpg':'image/jpeg','.svg':'image/svg+xml',
 '.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.glb':'model/gltf-binary'};
let broken=!portable;
const requests=[];
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 requests.push(path);
 try{
  if(portable&&path!=='/vikousek-offline.html')throw Error();
  const file=path==='/'||path==='/hrat'?'/index.html':path;
  if(!portable&&file!=='/sw.js'&&!inventory.includes(file))throw Error();
  const data=await readFile('dist'+file);
  res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
  res.end(broken&&path==='/voices/duck1.mp3'?'corrupt':data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const url='http://127.0.0.1:'+server.address().port+'/'+(portable?'vikousek-offline.html':'');
function stop(){server.close();server.closeAllConnections();}
const inventory=(await readdir('dist',{recursive:true,withFileTypes:true})).filter(f=>f.isFile()&&!['sw.js','vikousek-offline.html'].includes(f.name)&&!f.parentPath.includes('qa')).map(f=>f.parentPath.slice(4)+'/'+f.name);
const {cdp,run,wait,frame,errors,close}=await connect();
const click=selector=>run('document.querySelector('+JSON.stringify(selector)+').click()');
const shot=async label=>{
 await frame(2);
 const {data}=await cdp('Page.captureScreenshot',{format:'png'});
 await writeFile(dir+'/'+label+'.png',Buffer.from(data,'base64'));
};
const size=(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
const offline=()=>cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
try{
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
 await cdp('Network.setCacheDisabled',{cacheDisabled:true});
 await size(390,844);
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('vicky-quality-v21','low')}catch{}"});
 await cdp('Page.navigate',{url});
 await wait("!!document.querySelector('.primary.start')");
 assert.equal(await run("document.querySelector('.intro .release-mark').textContent"),'BETA 12.1');
 assert.match(await run('document.title'),/BETA 12\.1 · CINEMATIC MAGIC EDITION/);
 assert.match(await run("document.querySelector('.intro .eyebrow').textContent"),/BETA 12\.1 · CINEMATIC MAGIC EDITION/);
 if(!portable){
  await wait("!!document.querySelector('.primary.start:not(:disabled)')");
  await shot('home');
  await click('.home-foot button:last-child');
  await wait("!!document.querySelector('.more-menu[open] .offline-open')");
  await click('.offline-open');
  await shot('menu');
  await click('.offline-save');
  await wait("document.querySelector('.pack-status')?.textContent.includes('nezdařilo')");
  console.log('Corrupt file rejected');
  broken=false;
  await click('.offline-save');
  await wait("document.querySelector('.pack-status')?.textContent.includes('uložená')");
  await shot('ready');
  const keys=await run("(async()=>{const name=(await caches.keys()).find(n=>n.startsWith('vikousek-game-'));return (await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname)})()");
  assert.deepEqual(keys.sort(),inventory.sort());
  console.log('Downloaded and checked',keys.length,'files.');
  await run("(async()=>{const cache=await caches.open((await caches.keys()).find(n=>n.startsWith('vikousek-game-')));await cache.delete('/voices/duck1.mp3');document.querySelector('.offline-panel').close()})()");
  await click('.offline-open');
  await wait("document.querySelector('.pack-status')?.textContent.includes('chybí')");
  await click('.offline-save');
  await wait("document.querySelector('.pack-status')?.textContent.includes('uložená')");
  console.log('Missing file repaired');
  // A changed home document must be visible online even under a saved pack.
  // Stop the server below and verify both entry points fall back to the pack.
  await cdp('Page.navigate',{url:url+'hrat'});
  await wait("location.pathname==='/hrat'&&document.querySelector('.release-mark')?.textContent==='BETA 12.1'");
  assert.ok(requests.includes('/hrat'));
  await cdp('Page.navigate',{url:'about:blank'});
  await wait("location.href==='about:blank'");
 }else{
  assert.deepEqual(requests,['/vikousek-offline.html']);
 }
 stop();await offline();
 await size(640,360);
 for(const level of (portable?['desert']:['forest','desert'])){
  if(!portable){
   await cdp('Page.navigate',{url:url+(level==='desert'?'hrat':'')+'?levelTest='+level});
   await wait("document.querySelector('.offline-open')?.textContent.includes('Připraveno')");
   assert.equal(await run("fetch('/voices/duck1.mp3').then(r=>r.arrayBuffer()).then(b=>b.byteLength)"),(await readFile('dist/voices/duck1.mp3')).length);
  }
  await wait("!!document.querySelector('.primary.start:not(:disabled)')");
  if(level==='desert'){
   await click('.level-picker button:last-child');
   await wait("!!document.querySelector('.level-desert .primary.start:not(:disabled)')");
  }
  await click('.primary.start');
  await wait("!!document.querySelector('.skip-film,.mode-playing')");
  await run("document.querySelector('.skip-film')?.click()");
  await wait(`!!document.querySelector('.level-${level}.mode-playing canvas')`);
  await frame(4);
  await shot(level);
  console.log('Playing with server stopped',await run('document.title'));
 }
 assert.deepEqual(errors,[]);
 console.log('No page errors.');
}finally{
 if(server.listening)stop();
 await close();
}
