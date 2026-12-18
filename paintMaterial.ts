import {CanvasTexture,LinearMipmapLinearFilter,MeshStandardMaterial,NearestFilter,SRGBColorSpace} from 'three';
import {pattern} from './paint';
import type {BuildCell} from './building';
import {meadowPieceGeometry} from './meadowPieces';

// Share one mesh per motif across all eight dyes. Keep the physical shape for
// beams, stairs, etc. All solid painted cubes can share the same draw call.
export function batchKey(c:BuildCell){
 if(c.finish===undefined)return c.kind;
 return 1000+(meadowPieceGeometry[c.kind]?c.kind+1:0)*4+pattern(c.finish);
}
const art=[
 [],
 ['01100110','11111111','11111111','11111111','01111110','00111100','00011000'],
 ['000010000','000111000','000111000','111111111','011111110','001111100','001101100','011000110'],
 ['000001111','001111111','001111001','001000001','001000001','001000111','111000111','111000010','010000000']
];
export function paintMaterial(motif:number){
 const canvas=document.createElement('canvas'),halo=document.createElement('canvas');
 canvas.width=canvas.height=halo.width=halo.height=32;
 const p=canvas.getContext('2d')!,glow=halo.getContext('2d')!;
 const rect=(col:string,x:number,y:number,w:number,h:number)=>{p.fillStyle=col;p.fillRect(x,y,w,h);};
 rect('#686478',0,0,32,32);rect('#adabb5',1,1,30,30);rect('#f4f3fc',1,1,29,28);
 rect('#fff',2,2,27,24);
 for(let y=4;y<28;y+=2)for(let x=3;x<29;x+=2){
  const n=(x*5+y*11+x*y)%17;
  if(n<6)rect(n<3?'#ece7f4':'#f6f4ff',x,y,2,2);
 }
 rect('#d3cfe0',3,27,26,2);rect('#fff',5,4,12,1);rect('#fff',3,5,2,6);
 glow.fillStyle='#ffedda';glow.fillRect(4,3,11,1);glow.fillRect(3,4,1,6);
 glow.fillStyle='#fff9ec';glow.fillRect(5,5,3,2);glow.fillRect(25,24,2,2);
 if(!motif){
  rect('#c1bbcf',7,7,18,18);rect('#eeedfa',8,8,16,16);rect('#fff',9,9,14,13);
  glow.fillRect(8,8,13,1);glow.fillRect(8,9,1,8);
 }else{
  const rows=art[motif],ox=Math.floor((32-rows[0].length*2)/2),oy=Math.floor((30-rows.length*2)/2);
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
   if(ch!=='1')return;
   const x=ox+i*2,y=oy+j*2;
   rect('#916a8b',x-1,y,4,4);
   glow.fillStyle=motif===2?'#ffeb91':motif===1?'#ffe9ed':'#fffde5';
   glow.fillRect(x,y,2,2);
  }));
 }
 const texture=(c:HTMLCanvasElement)=>{
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.magFilter=NearestFilter;t.minFilter=LinearMipmapLinearFilter;return t;
 };
 return new MeshStandardMaterial({map:texture(canvas),emissiveMap:texture(halo),emissive:'#fff9f4',emissiveIntensity:1.55,roughness:.4,metalness:.035});
}
