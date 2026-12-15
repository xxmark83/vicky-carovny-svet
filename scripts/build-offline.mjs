// Bundle the exact HTML into the worker. Hosts may redirect index.html or
// inject a preview toolbar that would otherwise depend on the network.
import {createHash} from 'node:crypto';
import {readFile,writeFile,readdir,copyFile} from 'node:fs/promises';
const digest=bytes=>createHash('sha256').update(bytes).digest('base64');
for(const font of ['dm-sans','playfair-display']){
 await copyFile('node_modules/@fontsource-variable/'+font+'/LICENSE','dist/'+font+'-OFL.txt');
}
const files=[];
for(const path of (await readdir('dist',{recursive:true})).sort()){
 if(!/^(assets|art|cast|icons|models|voices)\/[^/]+$|^(webgpu\/)?index\.html$|^(game\.webmanifest|[\w-]+-OFL\.txt)$/.test(path))continue;
 const data=await readFile('dist/'+path);
 files.push({path:'/'+path,bytes:data.length,hash:digest(data),
  ...(path.endsWith('.html')?{html:data.toString()}:{} )});
}
const worker=await readFile('scripts/offline-worker.js','utf8');
const inventory=JSON.stringify(files);
const revision=digest(worker+inventory).slice(0,22);
await writeFile('dist/sw.js','const files='+inventory+',revision='+JSON.stringify(revision)+';\n'+worker);
console.log('Offline pack:',files.length,'files,',files.reduce((sum,f)=>sum+f.bytes,0),'bytes');
