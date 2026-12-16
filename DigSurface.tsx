import {createContext,useContext,useEffect,useLayoutEffect,useMemo} from 'react';
import {DataTexture,NearestFilter,RGBAFormat,BufferGeometry,Float32BufferAttribute,Color} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {positionWorld,texture,vec2} from 'three/tsl';
import {BUILD_LOT} from './building';
import type {Game} from './game';
import {layerHeight,pitKey,type Pit} from './earth';
import {areaOf} from './worldCraft';
import {surfacePlane} from './walkSurface';
import {boxGeometry} from './Voxel';

// Two grids use different centres. The red channel is the adventure and
// green is the half-cell-offset meadow. One atlas covers the whole valley.
const width=416,height=560,cx=208,cz=528;
function atlas(){
 const image=new DataTexture(new Uint8Array(width*height*4),width,height,RGBAFormat);
 image.magFilter=image.minFilter=NearestFilter;
 image.generateMipmaps=false;image.needsUpdate=true;
 const sample=(offset:number)=>texture(image,positionWorld.xz.add(vec2(cx+offset,cz+offset)).div(vec2(width,height)));
 const mask=sample(.5).r.add(sample(0).g).lessThan(.5);
 return {image,mask};
}
export const SoilContext=createContext<ReturnType<typeof atlas>['mask']|null>(null);
export function useTerrainHoles(game:Game){
 const a=useMemo(atlas,[]),field=game.craft.field(game),meadow=!game.inCave&&!game.desert?game.build.pits:null;
 useLayoutEffect(()=>{
  const data=a.image.image.data as Uint8Array;data.fill(0);
  for(const p of field.pits)data[((p.z+cz)*width+p.x+cx)*4]=255;
  if(meadow)for(const p of meadow)data[((p.z+BUILD_LOT.z+cz)*width+p.x+BUILD_LOT.x+cx)*4+1]=255;
  a.image.needsUpdate=true;
 },[a,field.pits,meadow]);
 useEffect(()=>()=>a.image.dispose(),[a]);
 return a.mask;
}
export function SoilBox({p,s,color}:{p:[number,number,number];s:[number,number,number];color:string}){
 const mask=useContext(SoilContext);
 const material=useMemo(()=>{const m=new MeshStandardNodeMaterial({color,roughness:.96});m.maskNode=mask;return m;},[mask,color]);
 useEffect(()=>()=>material.dispose(),[material]);
 return <mesh position={p} scale={s} geometry={boxGeometry} material={material} receiveShadow/>;
}
const themes={
 forest:['#96c056','#a8663d','#77412e','#593b41','#ffc463','#fff299'],
 desert:['#ffdd8e','#d89951','#b25b3c','#713752','#6ce5de','#ffe890'],
 cave:['#8e98c4','#636096','#45446f','#322449','#50d2fd','#e697ff']
};
function shaftMesh(pits:Pit[],area:keyof typeof themes,meadow:boolean,low:boolean){
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[];
 const palette=themes[area].map(c=>new Color(c)),shade=new Color();
 function quad(a:number[],b:number[],c:number[],d:number[],color:number,light:number){
  const i=vertices.length/3;vertices.push(...a,...b,...c,...d);
  shade.copy(palette[color]).multiplyScalar(light);
  for(let j=0;j<4;j++)colors.push(shade.r,shade.g,shade.b);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 const tops=new Map<number,number>();
 const surface=(x:number,z:number)=>meadow?.026:surfacePlane({inCave:area==='cave',desert:area==='desert'},{x,z},low).y;
 const base=(p:Pit)=>surface(p.x+(meadow?BUILD_LOT.x+.5:0),p.z+(meadow?BUILD_LOT.z+.5:0))-p.depth*layerHeight;
 for(const p of pits)tops.set(pitKey(p.x,p.z),base(p));
 for(const p of pits){
  const x=p.x+(meadow?BUILD_LOT.x+.5:0),z=p.z+(meadow?BUILD_LOT.z+.5:0),y=base(p);
  const corners=[[-.501,-.501],[.501,-.501],[.501,.501],[-.501,.501]];
  const hash=Math.abs(p.x*727+p.z*991);
  // A tiled floor and flecks of luminous ore remain visible at the bottom.
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   const u=x-.501+i*.2,v=z-.501+j*.2,stone=(hash+i*7+j*11)%19;
   const fleck=p.depth===3&&stone<4||p.depth===2&&stone===0;
   quad([u,y,v],[u,y,v+.202],[u+.202,y,v+.202],[u+.202,y,v],fleck?4+stone%2:p.depth,fleck?1.9:.54+.017*stone);
  }
  for(let side=0;side<4;side++){
   const [u,v]=corners[side],[a,b]=corners[(side+1)%4];
   const adjacent=tops.get(pitKey(p.x+Math.round(u+a),p.z+Math.round(v+b)));
   const top=(t:number)=>adjacent??surface(x+u+(a-u)*t,z+v+(b-v)*t)+.026;
   if(adjacent!==undefined&&adjacent<=y+.001)continue;
   const pt=(t:number,d:number)=>[x+u+(a-u)*t,Math.max(y,top(t)-d),z+v+(b-v)*t];
   for(let j=0;j<4;j++){
    const l=j/4,r=(j+1)/4;
    for(let k=0;k<=p.depth;k++){
     const up=k===0?0:.11+(k-1)*layerHeight,down=k===p.depth?5:.11+k*layerHeight;
     quad(pt(l,up),pt(r,up),pt(r,down),pt(l,down),(p.depth===3&&k>0&&(j+side*2+hash)%5===0)?4:k,
      (side%2?.87:1.04)*(.8+((j*7+hash+k*13)%6)*.06)*(k?1.12-.13*p.depth:1));
    }
   }
  }
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function Shafts({pits,area,meadow=false,low}:{pits:Pit[];area:keyof typeof themes;meadow?:boolean;low:boolean}){
 const geo=useMemo(()=>shaftMesh(pits,area,meadow,low),[pits,area,meadow,low]);
 useEffect(()=>()=>geo.dispose(),[geo]);
 return <mesh geometry={geo}><meshBasicMaterial vertexColors side={2}/></mesh>;
}
export function Excavations({game,low}:{game:Game;low:boolean}){
 const field=game.craft.field(game);
 return <>{!!field.pits.length&&<Shafts pits={field.pits} area={areaOf(game)} low={low}/>}
 {!game.inCave&&!game.desert&&!!game.build.pits.length&&<Shafts pits={game.build.pits} area="forest" low={low} meadow/>}</>;
}
