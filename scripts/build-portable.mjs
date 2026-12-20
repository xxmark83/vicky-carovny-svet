// Run from the project root after the web build. This file is a separate
// download and deliberately stays out of the service worker's asset list.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, writeFileSync, mkdirSync} from 'node:fs';
import {extname} from 'node:path';
import {build} from 'vite';
import {instanceLimit} from './instance-limit.mjs';
import react from '@vitejs/plugin-react';

const media={
 '.glb':'model/gltf-binary', '.mp3':'audio/mpeg', '.txt':'text/plain;charset=utf-8',
 '.jpg':'image/jpeg', '.png':'image/png', '.woff2':'font/woff2', '.svg':'image/svg+xml'
};
const base64=path=>readFileSync(path,'base64');
const packed={};
for(const dir of ['models','cast','voices']){
 for(const file of readdirSync('public/'+dir)){
  const type=media[extname(file)];
  if(!type)continue;
  const path='/'+dir+'/'+file;
  packed[path]=[type,base64('public'+path)];
 }
}

// Resolve the game's GLTFLoader requests through Three's own loading hook.
// Voice playback uses fetch instead, so point those URLs at the same store.
// Create a Blob only on first use and keep one stable URL per asset.
const store='virtual:portable-assets';
const plugin={
 name:'portable-assets',enforce:'pre',
 resolveId(id){if(id===store)return '\0'+id;},
 load(id){
  if(id!=='\0'+store)return;
  return `
   import {DefaultLoadingManager} from 'three';
   const node=document.getElementById('packed');
   const files=JSON.parse(node.textContent);
   node.remove();
   const urls=new Map();
   export function localAsset(path){
    if(urls.has(path))return urls.get(path);
    if(!Object.hasOwn(files,path))return path;
    const [type,data]=files[path], binary=atob(data);
    const bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([bytes],{type}));
    urls.set(path,url);
    delete files[path];
    return url;
   }
   DefaultLoadingManager.setURLModifier(localAsset);
  `;
 },
 transform(code,id){
  const imports="import {localAsset} from '"+store+"';\n";
  if(id.endsWith('/lessonVoice.ts')){
   assert.ok(code.includes('fetch(path,'));
   return imports+code.replace('fetch(path,','fetch(localAsset(path),');
  }
  if(id.endsWith('/dialogue.ts')){
   assert.ok(code.includes('fetch(voiceURL(clip))'));
   return imports+code.replace('fetch(voiceURL(clip))','fetch(localAsset(voiceURL(clip)))');
  }
  if(id.endsWith('/VoiceGuide.tsx')){
   assert.ok(code.includes('href="/voices/CREDITS.txt"'));
   return imports+code.replace('href="/voices/CREDITS.txt"',`href={localAsset('/voices/CREDITS.txt')}`);
  }
 }
};
const {output}=await build({
 configFile:false,plugins:[plugin,instanceLimit(),react()],logLevel:'error',
 build:{write:false,copyPublicDir:false,cssCodeSplit:false,assetsInlineLimit:Infinity,
  rollupOptions:{input:'main.tsx',output:{format:'iife',inlineDynamicImports:true}}}
});
assert.equal(output.length,2,'Unexpected external resource in portable build');
const js=output.find(f=>f.type==='chunk').code;
const css=output.find(f=>f.fileName.endsWith('.css')).source
 .replace(/@import\s*(?:url\()?["']https?:[^"']+["']\)?;/g,'')
 .replace(/url\(["']?(\/[^"')]+)["']?\)/g,(_,path)=>{
  const type=media[extname(path)];
  assert.ok(type,'Unsupported CSS resource '+path);
  return 'url(data:'+type+';base64,'+base64('public'+path)+')';
 });
assert.doesNotMatch(css,/@import|url\(["']?(?:https?:|\/)|<\/style/i);
assert.match(js,/packed/);
const template=readFileSync('index.html','utf8');
const head=template.split('</head>')[0].replace(/<link\b[^>]*>/g,'');
const shell=template.split('<body>')[1].split('<script type="module"')[0];
const licenses=['dm-sans','playfair-display'].map(family=>
 readFileSync('node_modules/@fontsource-variable/'+family+'/LICENSE','utf8')).join('\n');
assert.doesNotMatch(licenses,/<\/script/i);
const html=`${head}
<link rel="icon" href="data:image/svg+xml;base64,${base64('icon.svg')}">
<style>${css}</style></head>
<body>${shell}
<script type="text/plain" id="font-licenses">${licenses}</script>
<script id="packed" type="application/json">${JSON.stringify(packed).replaceAll('<','\\u003c')}</script>
<script>${js.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
mkdirSync('dist',{recursive:true});
writeFileSync('dist/vikousek-offline.html',html);
console.log('Portable game:',Object.keys(packed).length,'assets,',Buffer.byteLength(html),'bytes');
