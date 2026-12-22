import {MeshStandardNodeMaterial} from 'three/webgpu';
import {positionLocal,positionGeometry,uniform,sin,smoothstep,vec3} from 'three/tsl';
import {useContext} from 'react';
import {SoilContext} from './DigSurface';
import type {CanopyLight} from './canopyLight';
import {wetStone} from './rainSurface';
import {atmosphereForWorld,weatherForWorld} from './weather';
import {memo,useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {forestLookLayout} from './forestLookLayout';
import {detailBatch,detailPages,trailSections} from './detailBatch';
import type {LookPlacement} from './forestLookLayout';
import {groundHeight} from './terrain';
import {renderedGroundHeight} from './Ground';
import type {Game} from './game';
import {random,pathDistance} from './map';

function surfaceGrain(){
 const size=128,data=new Uint8Array(size*size*4),rng=random(310);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=155+Math.sin(x*.24+Math.sin(y*.16)*2)*13+Math.cos(y*.31+x*.08)*9+rng()*32,i=(y*size+x)*4;
  data[i]=data[i+1]=data[i+2]=n;data[i+3]=255;
 }
 const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
// A curved leaf with a raised midrib: it catches sunlight from multiple angles.
function leafGeometry(){const g=new THREE.BufferGeometry(),v:number[]=[],uv:number[]=[],ids:number[]=[];
 for(let i=0;i<=4;i++){const t=i/4,width=Math.sin(t*Math.PI)*.24;for(const side of [-1,0,1]){v.push(width*side,t*.19+Math.sin(t*Math.PI)*.08*(side===0?1:.3),t);uv.push(side*.5+.5,t);}}
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){const a=i*3+j;if(i>0)ids.push(a,a+3,a+1);if(i<3)ids.push(a+1,a+3,a+4);}
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g;}
// Keep all sixty folded leaflets but share a vertex at each tip. Each pair
// grows from the curved rachis. The material lights both faces of the ribbon.
function fernGeometry(){
 const g=new THREE.BufferGeometry(),v:number[]=[],uv:number[]=[],ids:number[]=[];
 for(let frond=0;frond<5;frond++){
  const yaw=frond*Math.PI*2/5,dx=Math.sin(yaw),dz=Math.cos(yaw);
  let stem=-1;
  for(let i=0;i<=7;i++){
   const t=i/7,x=dx*t*.85,y=Math.sin(t*2.1)*.65,z=dz*t*.85,r=.015-.012*t;
   const k=v.length/3;
   v.push(x-dz*r,y,z+dx*r,x+dz*r,y,z-dx*r);uv.push(0,t,1,t);
   if(stem>=0)ids.push(stem,k,stem+1,stem+1,k,k+1);
   stem=k;
   if(i===0||i===7)continue;
   for(const side of [-1,1]){
    const a=yaw+side*(1.05-t*.4),sx=Math.sin(a),sz=Math.cos(a),length=(1-t)*.38+.06;
    const j=v.length/3;
    for(const [u,w,h] of [[0,0,0],[.44,-.32,.19],[.48,0,.33],[.44,.32,.19],[1,0,.4]]){
     v.push(x+(sx*u+sz*w)*length,y+h*length,z+(sz*u-sx*w)*length);
     uv.push(.5+w*1.5,u);
    }
    ids.push(j,j+1,j+2,j,j+2,j+3,j+1,j+4,j+2,j+2,j+4,j+3);
   }
  }
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g;
}

// A chipped shoulder, dark soil line and an inset flat walking surface.
// The skirt extends into the earth even where a stone crosses a slope.
export function pavingStone(){
 const g=new THREE.BufferGeometry(),v:number[]=[],uv:number[]=[],ids:number[]=[],colors:number[]=[];
 const rim=[[.51,.25],[.43,-.38],[.16,-.52],[-.37,-.48],[-.5,-.29],[-.48,.33],[-.27,.53],[.34,.49]];
 for(const [scale,y,shade] of [[.98,-.23,.29],[1,.013,.48],[.92,.055,.82],[.8,.06,1]]){
  const k=v.length/3;
  for(const [i,[x,z]] of rim.entries()){
   const chip=k===16&&i%3===0;
   const u=x*scale,w=z*scale;
   v.push(u,y-(chip?.026:0),w);uv.push(.5+.91*u,.5+.91*w);
   const tone=shade*(chip?.76:1);
   colors.push(tone,tone,tone);
   const a=k+i,b=k+(i+1)%rim.length;
   if(k)ids.push(a-8,b-8,a,b-8,b,a);
  }
 }
 for(let i=1;i<7;i++)ids.push(24,24+i,25+i);
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g;
}

// The trail wears thin along each bank and tapers into the grass at the
// entrance. Keep the original sole height and seeded footprint centres.
const moss=new THREE.Color('#809454');
export function stoneWear(p:LookPlacement){
 const bank=THREE.MathUtils.smoothstep(pathDistance(p),.92,1.8);
 const end=THREE.MathUtils.smoothstep(p.z,13.2,16);
 const patch=.5+.5*Math.sin(.82*p.z+.67*p.x+Math.sin(.36*p.x));
 return Math.max(bank*(.24+.51*patch+.25*p.kind/4),end);
}

function grassGeometry(){const parts:THREE.BufferGeometry[]=[],leaf=leafGeometry();for(let i=0;i<9;i++){const g=leaf.clone();g.scale(.2,.8,.8+(i%3)*.17);g.rotateX(-1.05+(i%3)*.15);g.rotateY(i*2.399);parts.push(g);}const result=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());leaf.dispose();return result;}
// One shared draw per cell. Folded petals face both ways and share the stem
// and centre's material. The per-instance tint also warms the gold core.
function flowerGeometry(){
 const v:number[]=[],colors:number[]=[],ids:number[]=[];
 const vertex=(x:number,y:number,z:number,r:number,g:number,b:number)=>{
  v.push(x,y,z);colors.push(r,g,b);
 };
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5,dx=Math.sin(a),dz=Math.cos(a),base=v.length/3;
  vertex(.19*dx,.636,.19*dz,.93,.8,.86);
  for(let k=0;k<8;k++){
   const t=k*Math.PI/4,u=.19+Math.cos(t)*.21,w=Math.sin(t)*.128;
   vertex(dx*u+dz*w,.65+.34*u*u+.011*Math.sin(3*t),dz*u-dx*w,1,.95,1);
   ids.push(base,base+1+k,base+1+(k+1)%8);
  }
 }
 const stem=v.length/3;
 for(let k=0;k<4;k++){
  const a=Math.PI*k/2,x=Math.sin(a),z=Math.cos(a);
  vertex(x*.024,0,z*.024,.09,.38,.023);
  vertex(x*.017,.65,z*.017,.28,.66,.085);
  const a0=stem+2*k,b0=stem+2*((k+1)%4);
  ids.push(a0,b0,a0+1,a0+1,b0,b0+1);
 }
 const core=new THREE.IcosahedronGeometry(.088,0),positions=core.getAttribute('position');
 for(let i=0;i<positions.count;i++){
  ids.push(v.length/3);
  vertex(positions.getX(i),.682+positions.getY(i),positions.getZ(i),1.25,.67,.085);
 }
 core.dispose();
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setIndex(ids);g.computeVertexNormals();return g;
}
function rockGeometry(){const g=new THREE.IcosahedronGeometry(.75,2),p=g.getAttribute('position'),colors:number[]=[],color=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=1+.09*Math.sin(x*11+z*5)*Math.sin(y*8-z*7);p.setXYZ(i,x*noise,y*noise*.8,z*noise);color.set(y>.24?'#708d4a':y>.1?'#747f61':'#656e72');color.multiplyScalar(.88+.1*Math.sin(x*10+y*6));colors.push(color.r,color.g,color.b);}
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;}
function splitDetails(data:ReturnType<typeof forestLookLayout>){
 type Parts={stones:LookPlacement[];rocks:LookPlacement[];ferns:LookPlacement[];flowers:LookPlacement[];grass:LookPlacement[]};
 const cells=new Map<string,Parts&{x:number;z:number}>();
 for(const name of ['stones','rocks','plants'] as const)for(const p of data[name]){
  const key=Math.floor(p.x/40)+':'+Math.floor(p.z/40);
  // All five shapes share the first placement as their distance anchor.
  if(!cells.has(key))cells.set(key,{x:p.x,z:p.z,stones:[],rocks:[],ferns:[],flowers:[],grass:[]});
  const kind=name==='plants'?p.kind<3?'ferns':p.kind<7?'flowers':'grass':name;
  cells.get(key)![kind].push(p);
 }
 const parts=(kind:keyof Parts)=>Array.from(cells.values()).filter(c=>c[kind].length)
  .map(c=>({x:c.x,z:c.z,items:c[kind]}));
 return {stones:parts('stones'),rocks:parts('rocks'),ferns:parts('ferns'),flowers:parts('flowers'),grass:parts('grass')};
}
const stoneColors=['#ead0b5','#ccc3af','#f6debd','#c7aa91','#ded2bd'];
const flowerColors=['#eee1c0','#dc9eaf','#b9afd3','#e5c688'];
const grassColors=['#96bf82','#81b38b','#cfda82'];
function Instances({cells,game,geometry,material,slope,colors,wide}:{
 cells:ReturnType<typeof splitDetails>['stones'];game:Game;geometry:THREE.BufferGeometry;
 material:THREE.Material;slope?:boolean;colors?:string[];wide?:boolean;
}){
 const meshes=useRef<(THREE.InstancedMesh|null)[]>([]);
 const pages=useMemo(()=>{
  const up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3();
  return detailPages(cells).map(page=>detailBatch(trailSections(page),geometry,(p,_i,o,color)=>{
   o.position.set(p.x,renderedGroundHeight(p)+(slope?.025:-.03),p.z);o.quaternion.identity();
   const wear=slope?stoneWear(p):0;
   if(slope){
    normal.set(groundHeight({x:p.x-.3,z:p.z})-groundHeight({x:p.x+.3,z:p.z}),.6,
     groundHeight({x:p.x,z:p.z-.3})-groundHeight({x:p.x,z:p.z+.3})).normalize();
    o.quaternion.setFromUnitVectors(up,normal);
   }
   o.rotateY(p.yaw+(slope&&p.kind%2?Math.PI:0));o.rotateX(p.pitch??0);
   const flower=colors===flowerColors;
   o.scale.set(p.size*(wide?1.4:flower?.9:1)*(1-.12*wear),p.size*(flower?.94:1),p.size*(wide?1.2:flower?.9:1)*(1-.1*wear));
   if(colors)color.set(colors[p.kind%colors.length]).lerp(moss,wear*.48);
  },!!colors));
 },[cells,geometry,slope,colors,wide]);
 useFrame(({camera})=>pages.forEach((batch,i)=>batch.update(camera,game.flying?86:65,meshes.current[i]!)));
 return <>{pages.map((batch,i)=><instancedMesh key={i} ref={m=>{meshes.current[i]=m;}}
  args={[geometry,material,batch.size]} receiveShadow frustumCulled={false}/>)}</>;
}
export const ForestLook=memo(function ForestLook({game,low,canopyLight}:{game:Game;low:boolean;canopyLight:CanopyLight}){
 const cells=useMemo(()=>splitDetails(forestLookLayout(low)),[low]);
 const mask=useContext(SoilContext);
 const pavers=useMemo(()=>{const stone=wetStone(low,canopyLight);stone.material.maskNode=mask;return stone;},[low,canopyLight,mask]);
 useEffect(()=>()=>pavers.dispose(),[pavers]);
 useFrame((_,dt)=>{
  const material=pavers.material;
  const rain=atmosphereForWorld(game).rain;
  pavers.wet.value=THREE.MathUtils.damp(pavers.wet.value,rain,rain>pavers.wet.value?2:.38,Math.min(dt,.25));
  pavers.time.value=game.elapsed+game.portalTime;
  pavers.light.value=.35+.65*weatherForWorld(game).daylight;
  material.color.set('#ecd6ba').multiplyScalar(.99-.24*pavers.wet.value);
 });
 const {wind,feet,parts:assets}=useMemo(()=>{
  const grain=surfaceGrain(),green=new MeshStandardNodeMaterial({color:'#598e55',roughness:.82,side:THREE.DoubleSide,bumpMap:grain,bumpScale:.025,emissive:'#305334',emissiveIntensity:.06}),petals=new THREE.MeshStandardMaterial({roughness:.68,side:THREE.DoubleSide,vertexColors:true}),rock=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97,bumpMap:grain,bumpScale:.14});
  // Share one vertex deformation for the grass and fern instances.
  const wind=uniform(0),feet=uniform(new THREE.Vector3(0,-500,0));
  const away=positionLocal.sub(feet),growth=smoothstep(.03,.61,positionGeometry.y);
  const brush=smoothstep(.03,1.9,away.dot(away)).oneMinus().mul(growth);
  const phase=positionLocal.x.mul(.78).add(positionLocal.z.mul(.55)).add(wind);
  green.positionNode=positionLocal.add(vec3(away.x,-.4,away.z).mul(brush.mul(.67)))
   .add(vec3(.088,.012,.046).mul(sin(phase)).mul(growth));
  const cobble=pavingStone(),fern=fernGeometry(),flower=flowerGeometry();
  return {wind,feet,parts:{grain,green,petals,rock,cobble,fern,flower,grass:grassGeometry(),boulder:rockGeometry()}};

 },[]);
 useFrame(()=>{
  wind.value=game.calm?0:(game.elapsed+game.portalTime+game.introTime)*1.8;
  if(!game.calm&&!game.flying&&game.mode==='playing')feet.value.set(game.player.x,game.standing(game.player)+game.player.y,game.player.z);
  else feet.value.y=-500;
 });
 useEffect(()=>()=>Object.values(assets).forEach(a=>a.dispose()),[assets]);
 return <>
  <Instances cells={cells.stones} game={game} geometry={assets.cobble} material={pavers.material} slope colors={stoneColors}/>
  <Instances cells={cells.rocks} game={game} geometry={assets.boulder} material={assets.rock} wide/>
  <Instances cells={cells.ferns} game={game} geometry={assets.fern} material={assets.green}/>
  <Instances cells={cells.flowers} game={game} geometry={assets.flower} material={assets.petals} colors={flowerColors}/>
  <Instances cells={cells.grass} game={game} geometry={assets.grass} material={assets.green} colors={grassColors}/>
 </>;
});
