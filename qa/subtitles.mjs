import {connect} from './chromium.mjs';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {cdp,run,close}=await connect();
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
try{
 await cdp('Page.enable');
 await cdp('Runtime.enable');
 const markup='<main class="app mode-playing level-forest"><div class="hud child-hud"><div class="game-message visible gift-line"><b>Vlk</b><span>Haf! Za bránou doprava, po zlatých světýlkách až ke Knotkovi.</span></div></div></main>';
 await run('document.head.innerHTML="<meta name=viewport content=width=device-width>";const style=document.createElement("style");style.textContent='+JSON.stringify(css)+';document.head.append(style);document.body.innerHTML='+JSON.stringify(markup));
 for(const [width,height] of [[1280,720],[844,390],[390,844],[320,568]]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});
  const result=await run(`(()=>{
   const box=document.querySelector('.gift-line'),text=box.querySelector('span'),r=box.getBoundingClientRect();
   return {width:r.width,height:r.height,top:r.top,clipped:text.scrollHeight>text.clientHeight+1||r.left<0||r.right>innerWidth};
  })()`);
  console.log(width,height,result);
  assert.ok(result.height<=100&&result.top>0&&result.height+result.top<height*.45&&!result.clipped);
 }
}finally{await close();}
