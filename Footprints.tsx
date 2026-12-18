import {passByMira} from './miraHover';
import {meetMira} from './dragon';
import {den} from './chimes';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import type {Game} from './game';
import type {Vec} from './map';
import {footSide,footBase,rigs,stride,trackLimit,type Contact,type Walker} from './footsteps';
import {offset,surfacePlane} from './walkSurface';

const tiles={vicky:0,wolf:1,chicken:2,shade:3};
const sizes={vicky:[.325,.43],wolf:[.29,.31],chicken:[.36,.42]};
const sand=new THREE.Color('#a25b27'),grass=new THREE.Color('#345327'),shade=new THREE.Color('#251d27');

// One original atlas. The heart stamped into the tread matches the heroine's shirt.
function tracksTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d')!;
 const oval=(x:number,y:number,w:number,h:number,angle=0)=>{
  ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);ctx.fill();
 };
 ctx.fillStyle='white';
 ctx.beginPath();ctx.roundRect(24,9,80,74,[32,32,14,14]);ctx.fill();
 ctx.beginPath();ctx.roundRect(29,88,70,31,[5,5,14,14]);ctx.fill();
 ctx.globalCompositeOperation='destination-out';
 ctx.beginPath();ctx.moveTo(64,68);ctx.bezierCurveTo(26,42,52,29,64,43);ctx.bezierCurveTo(76,29,102,42,64,68);ctx.fill();
 for(const x of [22,89])for(const y of [26,44,62])ctx.fillRect(x,y,17,5);
 ctx.globalCompositeOperation='source-over';
 ctx.translate(128,0);
 for(const side of [-1,1]){
  oval(64+side*17,32,13,19,side*.18);
  oval(64+side*42,53,11,16,side*.45);
  oval(64+side*16,89,20,19,side*.46);
 }
 oval(64,79,22,22);
 ctx.translate(128,0);
 oval(64,75,14,34);oval(64,37,8,31);
 for(const side of [-1,1])oval(64+side*20,50,8,36,side*.62);
 ctx.translate(128,0);
 const feather=ctx.createRadialGradient(64,64,0,64,64,61);
 feather.addColorStop(0,'white');feather.addColorStop(.55,'rgba(255,255,255,.62)');feather.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=feather;ctx.fillRect(0,0,128,128);
 const texture=new THREE.CanvasTexture(canvas);
 texture.anisotropy=4;
 return texture;
}

// All tracks and both soft contact shadows share one dynamic mesh. Cache each
// static print's four vertices until that contact leaves the bounded history.
function createBatch(){
 const capacity=trackLimit+10+13;
 const position=new THREE.BufferAttribute(new Float32Array(capacity*12),3).setUsage(THREE.DynamicDrawUsage);
 const uv=new THREE.BufferAttribute(new Float32Array(capacity*8),2).setUsage(THREE.DynamicDrawUsage);
 const color=new THREE.BufferAttribute(new Float32Array(capacity*16),4).setUsage(THREE.DynamicDrawUsage);
 const geometry=new THREE.BufferGeometry(),indices:number[]=[];
 for(let i=0;i<capacity*4;i+=4)indices.push(i,i+2,i+1,i+1,i+2,i+3);
 const normal=new THREE.BufferAttribute(new Float32Array(capacity*12),3);
 for(let i=0;i<capacity*4;i++)normal.setY(i,1);
 geometry.setAttribute('normal',normal);
 geometry.setIndex(indices);geometry.setAttribute('position',position);geometry.setAttribute('uv',uv);geometry.setAttribute('color',color);
 geometry.setDrawRange(0,0);
 const texture=tracksTexture();
 const vertices=[new WeakMap<Contact,Float32Array>(),new WeakMap<Contact,Float32Array>()];
 let count=0;
 function quad(corners:Float32Array,tile:number,tint:THREE.Color,alpha:number){
  position.array.set(corners,count*12);
  for(let i=0;i<4;i++){
   const k=count*4+i;
   uv.setXY(k,(tile+(i%2?.987:.013))/4,i<2?.013:.987);
   color.setXYZW(k,tint.r,tint.g,tint.b,alpha);
  }
  count++;
 }
 const scratch=new Float32Array(12);
 function draw(game:Game,low:boolean,calm:boolean){
  count=0;
  if(!['playing','paused','building','won'].includes(game.mode)){
   geometry.setDrawRange(0,0);return;
  }
  const corners=(p:Vec,yaw:number,w:number,h:number,out:Float32Array)=>{
   const plane=surfacePlane(game,p,low);
   const c=Math.cos(yaw),s=Math.sin(yaw);
   for(let i=0;i<4;i++){
    const side=(i%2-.5)*w,forward=(i<2?-.5:.5)*h;
    const dx=c*side+s*forward,dz=-s*side+c*forward;
    out[i*3]=p.x+dx;
    out[i*3+1]=plane.y+plane.dx*dx+plane.dz*dz+.012;
    out[i*3+2]=p.z+dz;
   }
   return out;
  };
  if(game.mode!=='building'){
   const cache=vertices[low?1:0];
   const limit=low?32:trackLimit;
   for(let i=game.tracks.length-1;i>=Math.max(0,game.tracks.length-limit);i--){
    const mark=game.tracks[i],age=game.elapsed+game.portalTime-mark.time;
    const sandy=mark.surface==='sand',life=(sandy?4.7:2.7)*(calm?.65:1);
    if(age<0||age>=life)continue;
    let points=cache.get(mark);
    if(!points){
     const [w,h]=sizes[mark.walker];
     points=corners(mark,mark.yaw,w,h,new Float32Array(12));
     cache.set(mark,points);
    }
    const fade=1-THREE.MathUtils.smoothstep(age,life*.36,life);
    quad(points,tiles[mark.walker],sandy?sand:grass,(sandy?.54:.38)*fade);
   }
  }
  if(!game.inCave&&(game.mode==='playing'||game.mode==='paused')&&Math.hypot(game.player.x-den.x,game.player.z-den.z)<42){
   if(!game.dragon.stage||game.dragon.shot&&!game.dragon.solved)
    {
     const lift=calm?0:Math.sin(game.elapsed*2.9);
     const aside=game.dragon.shot?null:passByMira(game.player,game.cameraYaw,calm);
     quad(corners(aside??meetMira,0,1.73+.16*lift,1.54+.12*lift,scratch),tiles.shade,shade,
      (.39-.055*lift)/(1+(aside?.rise??0)));
    }
   const t=game.chimes.shot?game.elapsed-game.chimes.shot.at:0;
   const hop=!calm&&game.chimes.shot?.returning&&t>2.1&&t<2.85;
   quad(corners(den,0,1.08,1.28,scratch),tiles.shade,shade,hop?.23:.5);
   if(!calm&&t>=.59&&t<=5.2){
    geometry.setDrawRange(0,count*6);
    position.needsUpdate=uv.needsUpdate=color.needsUpdate=true;
    return;
   }
  }
  // The tighter contact follows each supporting foot and fades as it lifts.
  const contacts=(walker:Walker,p:Vec & {yaw:number},phase:number,speed:number)=>{
   const wolf=walker==='wolf',r=rigs[walker],weight=Math.min(1,speed/1.35);
   for(let i=0;i<(wolf?4:2);i++){
    const arc=stride(walker,i,phase,weight);
    const strength=1-THREE.MathUtils.smoothstep(arc.lift,0,r.lift*.85);
    if(strength<.02)continue;
    const center=offset(p,p.yaw,footSide(walker,i)*r.scale,(footBase(walker,i)+arc.z+r.toe)*r.scale);
    quad(corners(center,p.yaw,wolf?.42:.49,wolf?.51:.63,scratch),tiles.shade,shade,.55*strength*strength);
   }
  };
  // Guardians use the same shadow atlas and draw call as the footprints.
  if(game.mode==='playing'&&!game.inCave&&!game.flying){
   for(const e of game.enemies){
    if(e.hp<=0||Math.hypot(e.x-game.player.x,e.z-game.player.z)>(low?14:32))continue;
    const size=e.type===2?3.15:1.55;
    quad(corners(e,e.yaw,size,size*.8,scratch),tiles.shade,shade,.39);
   }
  }
  const height=Math.max(0,game.player.y);
  if(!game.flying&&!game.landing&&height<2)
   quad(corners(game.player,game.player.yaw,1.28,1.17,scratch),tiles.shade,shade,.44/(1+height*2));
  quad(corners(game.wolf,game.wolf.yaw,1.25,1.94,scratch),tiles.shade,shade,.43);
  if(!low&&game.mode!=='building'){
   if(!game.flying&&!game.landing&&height<.035)contacts(game.character==='marek'?'vicky':game.character,game.player,game.heroGait,game.heroSpeed);
   if(!['roll','play','happy'].includes(game.wolfMood))contacts('wolf',game.wolf,game.wolfGait,game.wolfSpeed);
  }
  geometry.setDrawRange(0,count*6);
  position.needsUpdate=uv.needsUpdate=color.needsUpdate=true;
 }
 return {geometry,texture,draw};
}

export function Footprints({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const batch=useMemo(createBatch,[]);
 const mesh=useRef<THREE.Mesh>(null);
 useEffect(()=>()=>{batch.geometry.dispose();batch.texture.dispose();},[batch]);
 useFrame(()=>{
  batch.draw(game,low,calm);
  if(mesh.current)mesh.current.visible=batch.geometry.drawRange.count>0;
 },-1);
 return <mesh ref={mesh} visible={false} geometry={batch.geometry} frustumCulled={false} renderOrder={1}>
  <meshBasicMaterial map={batch.texture} vertexColors transparent toneMapped={false} depthWrite={false}/>
 </mesh>;
}
