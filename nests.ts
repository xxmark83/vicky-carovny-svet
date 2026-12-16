import {BUILD_LOT,type BuildCell} from './building';
import type {Game} from './game';
import {distance} from './map';

export type Roost={x:number;y:number;z:number;home:boolean};
// Nest anchors are part of the editor's atomic snapshots. Don't keep a second
// set of coordinates which could diverge after a pickaxe edit or undo.
export function roosts(cells:BuildCell[],home=false):Roost[]{
 const result:Roost[]=[];
 for(const c of cells)if(c.nest)result.push({
  x:c.x+(home?BUILD_LOT.x+.5:0),y:c.y+1,z:c.z+(home?BUILD_LOT.z+.5:0),home
 });
 return result;
}
export function nearbyNest(g:Game,sites:Roost[]){
 if(!sites.length||g.flying||g.landing||g.inCave||g.auriLanding||g.inDialog||
    g.mode!=='playing'&&g.mode!=='building'&&g.mode!=='craft')return;
 if(g.mode==='building'){for(let i=sites.length-1;i>=0;i--)if(sites[i].home)return sites[i];return;}
 let target:Roost|undefined,best=16;
 for(let i=sites.length-1;i>=0;i--){
  const s=sites[i];
  if(g.mode==='craft'&&s.home)continue;
  const d=distance(s,g.mode==='craft'&&g.craft.focus?g.craft.focus:g.player);
  if(d<best){best=d;target=s;}
 }
 return target;
}
