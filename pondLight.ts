import {basins} from './riverbank';
import {BRIDGE,valleyElevation} from './valleyLayout';
import {Vector3} from 'three';
import type {Frustum} from 'three';
import {Box3} from 'three';

export const mirrors=basins.map(c=>({
 x:c.x,y:c.y,z:c.z+c.length*.5,w:c.width+(c.length===18?7:1.5),d:c.length
}));
mirrors.push({x:BRIDGE.x,y:valleyElevation(BRIDGE.z)-12.8,z:BRIDGE.z,w:400,d:10});
const bounds=mirrors.map(p=>new Box3(
 new Vector3(p.x-p.w/2,p.y-.03,p.z-p.d/2),new Vector3(p.x+p.w/2,p.y+.03,p.z+p.d/2)
));

export function activePond(eye:{x:number;y:number;z:number},frustum:Frustum){
 let selected=-1,nearest=32;
 for(let i=0;i<mirrors.length;i++){
  const p=mirrors[i];
  if(eye.y<=p.y+.08||!frustum.intersectsBox(bounds[i]))continue;
  const distance=Math.hypot(Math.max(0,Math.abs(eye.x-p.x)-p.w/2),
   Math.max(0,Math.abs(eye.z-p.z)-p.d/2),eye.y-p.y);
  if(distance<nearest){nearest=distance;selected=i;}
 }
 return {selected,weight:Math.min(1,(32-nearest)/12)};
}
