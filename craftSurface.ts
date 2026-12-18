import {CanvasTexture,LinearMipmapLinearFilter,NearestFilter,RepeatWrapping,SRGBColorSpace} from 'three';
import {random} from './map';

// One repeating 64px tile, including bevels and recess shadows. No normal
// texture or extra lighting pass is needed on smaller screens.
export function workshopTile(kind:number){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d')!,r=random(653+kind);
 const wood=kind===1,brick=kind===7;
 const colors=wood?['#cb8645','#ebb96f','#e19c51','#d59753']:
  brick?['#cd664b','#d77c53','#bd5240','#ef906a']:['#8396ab','#a8b7c3','#99a5b4','#b9bec2'];
 const fill=(color:string,x:number,y:number,w:number,h:number)=>{
  ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
 };
 fill(wood?'#673523':brick?'#f6cf99':'#4e5867',0,0,64,64);
 const height=wood?16:brick?16:32,width=wood?64:32;
 for(let row=0;row<64/height;row++){
  const y=row*height;
  for(let col=0;col<64/width;col++){
   const x=col*width-(row%2)*width/2;
   const tint=colors[Math.floor(r()*colors.length)],seed=Math.floor(r()*100000);
   for(const at of x<0?[x,x+64]:[x]){
    const rand=random(seed);
    fill('#3214237d',at,y,width-1,height-1);
    fill(tint,at+1,y+1,width-2,height-3);
    fill('#ffefbd80',at+1,y+1,width-2,1);
    fill('#ffecc059',at+1,y+1,1,height-3);
    fill('#4a263444',at+2,y+height-4,width-4,2);
    fill('#2d253537',at+width-3,y+1,2,height-3);
    for(let i=0;i<42;i++){
     const px=at+2+Math.floor(rand()*(width-5)),py=y+2+Math.floor(rand()*(height-6));
     fill(i%2?'#fff9b92c':'#47243322',px,py,Math.min(at+width-2-px,1+Math.floor(rand()*(wood?12:4))),wood?1:1+Math.floor(rand()*2));
    }
    if(wood){
     const knot=at+14+Math.floor(rand()*32);
     for(let j=0;j<4;j++)for(let dx=4;dx<width-4;dx++){
      const bend=Math.exp(-((dx+at-knot)**2)/48)*(j<2?-2:2);
      fill('#6d2f182e',at+dx,y+4+j*2+Math.round(Math.sin(dx*.16+j)+bend),1,1);
     }
     fill('#79391e',knot-3,y+6,7,3);fill('#ffa955',knot-1,y+6,4,1);
     for(const pin of [at+4,at+width-7]){
      fill('#593222',pin,y+6,3,3);fill('#ffd38a',pin,y+6,2,1);
     }
    }else{
     for(let i=0;i<3;i++){
      const k=at+3+Math.floor(rand()*(width-8));
      fill('#54243338',k,y+height-4,3,2);
      fill('#fff2c453',k+1,y+height-5,2,1);
     }
    }
   }
  }
 }
 const tex=new CanvasTexture(canvas);
 tex.colorSpace=SRGBColorSpace;tex.magFilter=NearestFilter;tex.minFilter=LinearMipmapLinearFilter;
 tex.wrapS=tex.wrapT=RepeatWrapping;
 return tex;
}
