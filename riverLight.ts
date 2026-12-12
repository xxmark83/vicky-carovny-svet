import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,RepeatWrapping} from 'three';
import {random} from './map';

// Periodic cellular caustics. Store just the soft ridge between the
// nearest two sites. The shader blends two moving scales of this field.
export function riverRidges(){
 const n=8,size=256,rand=random(817);
 const seeds=Array.from({length:n*n},()=>[.12+rand()*.76,.12+rand()*.76]);
 const data=new Uint8Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*n/size,v=y*n/size,ix=Math.floor(u),iy=Math.floor(v);
  let a=10,b=10;
  for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
   const [dx,dy]=seeds[(i+n)%n+n*((j+n)%n)];
   const d=(i+dx-u)**2+(j+dy-v)**2;
   if(d<a){b=a;a=d;}else if(d<b)b=d;
  }
  const gap=Math.sqrt(b)-Math.sqrt(a);
  data[x+size*y]=Math.round(255*(.72*Math.exp(-gap*gap*156)+.28*Math.exp(-gap*gap*18)));
 }
 return data;
}
export function riverTile(){
 const map=new DataTexture(riverRidges(),256,256,RedFormat);
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.wrapS=map.wrapT=RepeatWrapping;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
