import type {Game} from './game';
import {BRIDGE,CASCADES,onValleyFootbridge} from './valleyLayout';
import {distance,pathDistance} from './map';
import type {Vec} from './map';
import {CAVE} from './adventure';
import {clearApproach} from './perception';
import {pool} from './crystalBridge';

export function surfaceAt(g:Game){
 const p=g.player;
 if(g.inCave)return Math.abs(p.x-pool.x)<pool.halfWidth&&p.z<pool.near&&p.z>pool.far?'wood':'stone';
 if(g.desert)return 'sand';
 if(onValleyFootbridge(p)||Math.abs(p.x-BRIDGE.x)<5.3&&Math.abs(p.z-BRIDGE.z)<10.4)return 'wood';
 return pathDistance(p)<2.35?'stone':'grass';
}

export function closestWater(g:Game){
 const player=g.player;
 if(g.inCave)return {x:pool.x,z:(pool.near+pool.far)/2};
 const candidates:Vec[]=g.desert?g.layout.shrines.filter((_,i)=>g.shrines.has(i)).map(p=>({x:p.x+4,z:p.z-3})):
  [CAVE.entry,...CASCADES,{x:player.x,z:BRIDGE.z}];
 let best:Vec|undefined;
 for(const p of candidates)if(!best||distance(p,player)<distance(best,player))best=p;
 return best;
}

export function waterMix(g:Game){
 const water=closestWater(g);
 if(!water||g.flying)return {gain:0,x:0,z:-1,cutoff:2400};
 const dx=water.x-g.player.x,dz=water.z-g.player.z;
 const d=Math.hypot(dx,dz),c=Math.cos(g.cameraYaw),s=Math.sin(g.cameraYaw);
 const blocked=!g.inCave&&d<25&&d>3&&!clearApproach(g,g.player,water);
 return {gain:(g.inCave?.035:Math.max(0,1-d/25)*.056)*(blocked?.68:1),
  x:dx*c-dz*s,z:dx*s+dz*c,cutoff:blocked?850:g.inCave?3400:2550};
}
