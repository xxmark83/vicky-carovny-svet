import {finishColor} from './paint';
import {Color} from 'three';
import {cellKey, isGem, firstOre, LANTERN_KIND, type BuildCell} from './building';
import {meadowPieceGeometry} from './meadowPieces';

// Bake a soft cool tint under eaves and a warm pool round lamps on edits.
// A vertex multiplier costs no extra point lights, textures or draw calls.
export function blockLight(cells:BuildCell[]){
 const solid=new Set<string>(),lit=new Map<string,number>();
 for(const c of cells){
  if(c.kind===LANTERN_KIND){
   for(let x=-3;x<=3;x++)for(let y=-3;y<=2;y++)for(let z=-3;z<=3;z++){
    const d=x*x+z*z+y*y*(y>0?1.7:.86);
    if(d>10)continue;
    const k=cellKey({x:c.x+x,y:c.y+y,z:c.z+z});
    lit.set(k,Math.max(lit.get(k)??0,Math.min(1,1.34/(.42+d))));
   }
  }else if(!isGem(c.kind)&&![6,27,31].includes(c.kind)&&!meadowPieceGeometry[c.kind])solid.add(cellKey(c));
 }
 const tint=new Color();
 return (c:BuildCell)=>{
  if(c.finish!==undefined){
   const covered=solid.has(cellKey({...c,y:c.y+1}));
   return tint.set(finishColor(c.finish)).multiplyScalar(covered?.91:1.22);
  }
  if(c.kind===LANTERN_KIND||isGem(c.kind)||c.kind>=firstOre)return tint.setRGB(1,1,1);
  const {x,y,z}=c;
  const shade=solid.has(cellKey({x,y:y+1,z}))?.21:solid.has(cellKey({x,y:y+2,z}))?.1:0;
  const warm=lit.get(cellKey(c))??0;
  return tint.setRGB(1-shade+warm*.48,1-shade*.86+warm*.21,1-shade*.58-warm*.095);
 };
}
