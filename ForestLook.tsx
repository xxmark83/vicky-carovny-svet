import type {CanopyLight} from './canopyLight';
import {wetStone} from './rainSurface';
import {atmosphereForWorld,weatherForWorld} from './weather';
import {memo,useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {forestLookLayout} from './forestLookLayout';
import type {LookPlacement} from './forestLookLayout';
import {groundHeight} from './terrain';
import type {Game} from './game';
import {random} from './map';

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

// Bevel only the visible shoulder of each paving stone. The inset lid stays
// flat for the rain highlights, even when the outside edge is irregular.
function pavingStone(){
 const g=new THREE.BufferGeometry(),v:number[]=[],uv:number[]=[],ids:number[]=[];
 const rim=[[.5,.4],[.5,-.4],[.39,-.525],[-.39,-.525],[-.5,-.4],[-.5,.4],[-.39,.525],[.39,.525]];
 for(const [scale,y] of [[.98,-.06],[1,.018],[.93,.06],[.89,.06]]){
  const k=v.length/3;
  for(const [i,[x,z]] of rim.entries()){
   const u=x*scale*(1+.065*Math.sin(z*8+x*4)),w=z*scale*(1+.055*Math.cos(x*9+z*3));
   v.push(u,y,w);uv.push(.5+u,.5+w);
   const a=k+i,b=k+(i+1)%8;
   if(k)ids.push(a-8,b-8,a,b-8,b,a);
  }
 }
 for(let i=1;i<7;i++)ids.push(24,24+i,25+i,0,i+1,i);
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g;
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
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=1+.09*Math.sin(x*11+z*5)*Math.sin(y*8-z*7);p.setXYZ(i,x*noise,y*noise*.8,z*noise);color.set(y>.24?'#86a651':y>.1?'#8c9970':'#8b9690');color.multiplyScalar(.88+.1*Math.sin(x*10+y*6));colors.push(color.r,color.g,color.b);}
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;}
function DetailCell({items,game,children}:{items:LookPlacement[];game:Game;children:React.ReactNode}){
 const ref=useRef<THREE.Group>(null),center=items[0];useFrame(({camera})=>{const x=camera.position.x-center.x,z=camera.position.z-center.z;ref.current!.visible=x*x+z*z<(game.flying?86:65)**2;});return <group ref={ref}>{children}</group>;
}
function Instances({items,geometry,material,slope=false,colors,scale=[1,1,1]}:{items:LookPlacement[];geometry:THREE.BufferGeometry;material:THREE.Material;slope?:boolean;colors?:string[];scale?:[number,number,number]}){
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const mesh=ref.current;if(!mesh)return;const o=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3(),color=new THREE.Color();
  items.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.quaternion.identity();if(slope){normal.set(groundHeight({x:p.x-.3,z:p.z})-groundHeight({x:p.x+.3,z:p.z}),.6,groundHeight({x:p.x,z:p.z-.3})-groundHeight({x:p.x,z:p.z+.3})).normalize();o.quaternion.setFromUnitVectors(up,normal);}o.rotateY(p.yaw);o.rotateX(p.pitch??0);o.scale.set(p.size*scale[0],p.size*scale[1],p.size*scale[2]);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(colors)mesh.setColorAt(i,color.set(colors[p.kind%colors.length]));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
 },[items,slope,colors,scale]);return items.length?<instancedMesh ref={ref} args={[geometry,material,items.length]} receiveShadow/>:null;
}
export const ForestLook=memo(function ForestLook({game,low,canopyLight}:{game:Game;low:boolean;canopyLight:CanopyLight}){
 const root=useRef<THREE.Group>(null),data=useMemo(()=>forestLookLayout(low),[low]);
 const pavers=useMemo(()=>wetStone(low,canopyLight),[low,canopyLight]);
 useEffect(()=>()=>pavers.dispose(),[pavers]);
 useFrame((_,dt)=>{
  const material=pavers.material;
  const rain=atmosphereForWorld(game).rain;
  pavers.wet.value=THREE.MathUtils.damp(pavers.wet.value,rain,rain>pavers.wet.value?2:.38,Math.min(dt,.25));
  pavers.time.value=game.elapsed+game.portalTime;
  pavers.light.value=.35+.65*weatherForWorld(game).daylight;
  material.color.set('#ecd6ba').multiplyScalar(.99-.24*pavers.wet.value);
 });
 const assets=useMemo(()=>{
  const grain=surfaceGrain(),green=new THREE.MeshStandardMaterial({color:'#7bac45',roughness:.82,side:THREE.DoubleSide,bumpMap:grain,bumpScale:.025,emissive:'#52792a',emissiveIntensity:.09}),petals=new THREE.MeshStandardMaterial({roughness:.68,side:THREE.DoubleSide,vertexColors:true}),rock=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97,bumpMap:grain,bumpScale:.14});
  const cobble=pavingStone(),fern=fernGeometry(),flower=flowerGeometry();
  return {grain,green,petals,rock,cobble,fern,flower,grass:grassGeometry(),boulder:rockGeometry()};
 },[]);
 const cells=useMemo(()=>{const cells=new Map<string,{stones:LookPlacement[];rocks:LookPlacement[];plants:LookPlacement[]}>();for(const name of ['stones','rocks','plants'] as const)for(const p of data[name]){const key=`${Math.floor(p.x/40)}:${Math.floor(p.z/40)}`;if(!cells.has(key))cells.set(key,{stones:[],rocks:[],plants:[]});cells.get(key)![name].push(p);}return [...cells.entries()];},[data]);
 useEffect(()=>()=>Object.values(assets).forEach(a=>a.dispose()),[assets]);
 return <group ref={root}>{cells.map(([key,c])=>{const ferns=c.plants.filter(p=>p.kind<3),flowers=c.plants.filter(p=>p.kind>=3&&p.kind<7),leaves=c.plants.filter(p=>p.kind>=7),items=[...c.stones,...c.rocks,...c.plants];return <DetailCell key={key} items={items} game={game}>
  <Instances items={c.stones} geometry={assets.cobble} material={pavers.material} slope colors={['#d9c8aa','#b9b9a0','#e8d8b5','#b8a58b','#d0c5b2']}/>
  <Instances items={c.rocks} geometry={assets.boulder} material={assets.rock} scale={[1.4,1,1.2]}/>
  <Instances items={ferns} geometry={assets.fern} material={assets.green}/>
  <Instances items={flowers} geometry={assets.flower} material={assets.petals} colors={['#fff4c8','#f2a3c8','#c4aff1','#ffe29b']}/>
  <Instances items={leaves} geometry={assets.grass} material={assets.green} colors={['#8cb64e','#6e9d3a','#b3c96c']}/>
 </DetailCell>;})}</group>;
});
