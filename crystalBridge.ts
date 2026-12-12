import type {Vec} from './map';

export const pool={x:17,near:-51,far:-57,halfWidth:2};
export const spans=3;
export const panelLength=(pool.near-pool.far)/spans;
export const panelCenter=(index:number)=>({x:pool.x,z:pool.near-panelLength*(index+.5)});

export function caveWalkable(p:Vec,built:number){
 if(p.x<9||p.x>25||p.z< -62||p.z> -45)return false;
 return Math.abs(p.x-pool.x)>=pool.halfWidth||p.z<=pool.far||p.z>=pool.near-built*panelLength;
}
export function withinReach(p:Vec,built:number){
 if(built>=spans)return false;
 const panel=panelCenter(built);
 return Math.hypot(p.x-panel.x,p.z-panel.z)<3.05;
}
