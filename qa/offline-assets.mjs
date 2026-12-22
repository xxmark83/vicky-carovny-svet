// Run after a production build. Adding a new file to dist must not silently
// leave it out of the web pack. Check the standalone game's embedded bytes too.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
const dist=file=>readFile('dist/'+file);
const worker=String(await dist('sw.js'));
const files=JSON.parse(worker.slice('const files='.length,worker.indexOf(',revision=')));
const all=(await readdir('dist',{recursive:true,withFileTypes:true}))
 .filter(f=>f.isFile()&&!['sw.js','vikousek-offline.html'].includes(f.name)&&!f.parentPath.includes('qa'))
 .map(f=>f.parentPath.slice(4)+'/'+f.name);
assert.deepEqual(files.map(f=>f.path).sort(),all.sort());
const html=String(await dist('vikousek-offline.html'));
assert.doesNotMatch(html,/speechSynthesis|SpeechSynthesisUtterance|api\.openai\.com/);
const voices=files.map(f=>f.path).filter(path=>path.startsWith('/voices/')&&path.endsWith('.mp3'));
assert.equal(voices.filter(path=>!path.startsWith('/voices/uceni-')).length,609);
const expected=['p',...['q','f','b','c','m','w'].flatMap((prefix,i)=>Array.from({length:[51,51,6,3,20,18][i]},(_,j)=>prefix+j))];
assert.deepEqual(voices.filter(path=>path.startsWith('/voices/uceni-')).sort(),expected.map(id=>'/voices/uceni-'+id+'.mp3').sort());
assert.doesNotMatch(html,/<script[^>]+\bsrc=|<link[^>]+href="(?!data:)/i);
for(const content of [String(await dist('index.html')),worker,html]){
 assert.ok(content.includes('BETA 12.0 · CINEMATIC MAGIC EDITION'),'Missing offline release label');
 assert.ok(!content.includes('Final Edition 2.0'),'Found previous offline release label');
}
for(const page of [String(await dist('index.html')),html]){
 const start=page.indexOf('id="boot"');
 assert.ok(start>0&&start<page.indexOf('id="root"'));
 assert.ok(page.includes('id="activity"')&&page.includes('id="stage"'));
 assert.doesNotMatch(page,/<link[^>]*rel="preload"[^>]*creator-album/);
}
const packed=JSON.parse(html.split('<script id="packed" type="application/json">')[1].split('</script>')[0]);
for(const file of files){
 const bytes=await dist(file.path.slice(1));
 assert.equal(bytes.length,file.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('base64'),file.hash);
 if(file.html)assert.equal(file.html,String(bytes));
 if(/\.(glb|mp3|txt)$/.test(file.path)&&!file.path.endsWith('-OFL.txt')){
  assert.equal(packed[file.path]?.[1]===bytes.toString('base64'),true,file.path);
 }
 if(/\.(woff2|jpg|webp)$/.test(file.path))assert.ok(html.includes(bytes.toString('base64')),file.path);
}
console.log('Verified',files.length,'offline files and',Object.keys(packed).length,'portable game assets.');
