import {BufferGeometry,Float32BufferAttribute} from 'three';
export type WaterPatch={p:[number,number,number];w:number;h:number;fall?:boolean;pool?:boolean;driftX?:number;channel?:boolean};

// UV distances in metres. The curtain runs bottom-to-top along V, the pool
// runs downstream along V. Only impact pools have an upstream foam front.
export function waterGeometry(patches:WaterPatch[]){
 const pos:number[]=[],uv:number[]=[],flow:number[]=[];
 for(const a of patches){
  const [x,y,z]=a.p;
  // Find the crest directly above the upstream edge, independent of patch order.
  const source=a.pool?patches.find(b=>b.fall&&b.p[0]===x&&Math.abs(b.p[2]-(z-a.h/2))<.001):undefined;
  const height=source?Math.max(0,source.p[1]+source.h/2-y):0;
  for(const i of [0,1,2,0,2,3]){
   const u=(a.fall?i===1||i===2:i===2||i===3)?a.w:0;
   const v=(a.fall?i===2||i===3:i===1||i===2)?a.h:0;
   pos.push(x+u-a.w/2+(a.driftX??0)*(v/a.h-.5),a.fall?y+v-a.h/2:y,a.fall?z:z+v-a.h/2);
   uv.push(u-a.w/2,v);
   flow.push(a.fall?1:0,a.pool?1:0,a.w/2,a.channel?-1:height);
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));
 g.setAttribute('waterFlow',new Float32BufferAttribute(flow,4));
 g.computeVertexNormals();
 return g;
}
