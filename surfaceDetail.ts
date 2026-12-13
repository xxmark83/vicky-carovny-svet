import * as T from 'three';
import {random} from './map';

// Seamless height, tangent-space normal and roughness from the same material grain.
export function surfaceDetail(kind:'wood'|'stone'){
 const size=256,wood=kind==='wood',rng=random(wood?703:404);
 const heights=new Float32Array(size*size);
 const normal=new Uint8Array(size*size*4),grain=new Uint8Array(size*size*4);
 const index=(x:number,y:number)=>(y+size)%size*size+(x+size)%size;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*Math.PI*2/size,v=y*Math.PI*2/size;
  const warp=Math.sin(2*u+Math.sin(v*2))*.48+Math.cos(u*3-v)*.29;
  const veins=wood?Math.sin(v*13+warp*2)+.55*Math.cos(v*47+warp*6):
   Math.sin(u*4+v*3+warp*4)*Math.cos(v*7+Math.sin(u*6));
  const edge=Math.min(x,y,size-x,size-y);
  heights[index(x,y)]=.5+.13*veins+(rng()-.5)*(wood?.15:.37)-.17*Math.exp(-edge*.35);
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=index(x,y),n=i*4;
  const dx=heights[index(x-1,y)]-heights[index(x+1,y)];
  const dy=heights[index(x,y-1)]-heights[index(x,y+1)];
  const scale=127/Math.hypot(dx,dy,1);
  normal[n]=128+dx*scale;normal[n+1]=128+dy*scale;normal[n+2]=128+scale;normal[n+3]=255;
  // Warm mineral specks and dark sediment sit in the same cracks that
  // catch the normal map. The filtered colour survives distant mip levels.
  const h=heights[i],value=Math.min(255,wood?165+h*103:85+h*245);
  const ochre=wood?0:Math.max(0,.52-h);
  grain[n]=value;grain[n+1]=value*(1-.18*ochre);
  grain[n+2]=value*(1-.39*ochre);grain[n+3]=255;
 }
 function texture(data:Uint8Array){
  const t=new T.DataTexture(data,size,size);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
  return t;
 }
 const map=texture(grain),normalMap=texture(normal);
 const material=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.65,.65),roughnessMap:map,roughness:.93});
 return {material,dispose(){material.dispose();map.dispose();normalMap.dispose();}};
}
