import {breezeAt} from './mist';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {atan,dot,float,floor,fract,mix,normalize,positionLocal,sin,smoothstep,uniform,vec2,vec3} from 'three/tsl';
import type {Node} from 'three/webgpu';
import type {ShaderNodeObject} from 'three/tsl';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {random} from './game';
import type {Game} from './game';
import {atmosphereForWorld,weatherForWorld} from './weather';
import {skyGradient} from './ambienceRates';
// 3.5.0 decoration only: nothing here touches collisions, the story clock or saved games.
const RAIN_BOX=26,RAIN_HEIGHT=17;
function Rain({game,low}:{game:Game;low:boolean}){
 const total=low?360:800,mesh=useRef<THREE.InstancedMesh>(null),strength=useRef(0),o=useMemo(()=>new THREE.Object3D(),[]);
 const drops=useMemo(()=>{const r=random(311);return Array.from({length:800},()=>({x:r()*RAIN_BOX,z:r()*RAIN_BOX,phase:r()*RAIN_HEIGHT,speed:13+r()*5}));},[]);
 const material=useMemo(()=>new THREE.MeshBasicMaterial({color:'#e3f1ff',transparent:true,opacity:0,depthWrite:false}),[]);useEffect(()=>()=>material.dispose(),[material]);
 useFrame(({camera},dt)=>{const m=mesh.current;if(!m)return;strength.current=THREE.MathUtils.damp(strength.current,atmosphereForWorld(game).rain,1.5,Math.min(dt,.1));const s=strength.current;m.visible=s>.02;if(!m.visible)return;
  const t=game.elapsed+game.portalTime,wind=.06+.155*breezeAt(t),count=Math.max(1,Math.round(total*Math.min(1,s*1.3))),wrap=(v:number,c:number)=>((v-c)%RAIN_BOX+RAIN_BOX)%RAIN_BOX-RAIN_BOX/2+c;
  // Drops right in front of the lens would look like thick bars, so the nearest ones are hidden.
  // Drops keep their place in the world while the box of rain travels with the camera.
  for(let i=0;i<count;i++){const d=drops[i],fall=(t*d.speed+d.phase)%RAIN_HEIGHT;o.position.set(wrap(d.x,camera.position.x)+fall*wind,camera.position.y+RAIN_HEIGHT*.55-fall,wrap(d.z,camera.position.z));o.rotation.set(0,0,wind);const near=Math.hypot(o.position.x-camera.position.x,o.position.z-camera.position.z);const width=near<5?0:.014;o.scale.set(width,.31+d.phase*.008,width);o.updateMatrix();m.setMatrixAt(i,o.matrix);}
  m.count=count;m.instanceMatrix.needsUpdate=true;material.opacity=.42*Math.min(1,s*1.5);});
 return <instancedMesh ref={mesh} args={[undefined,undefined,total]} material={material} frustumCulled={false} visible={false}><boxGeometry/></instancedMesh>;
}
const BANDS=['#ff5a5a','#ff9d42','#ffe35c','#7fdc6b','#5cc8f2','#6f86ee','#b07be6'];
function rainbowGeometry(){const segments=64,inner=.86,positions:number[]=[],colors:number[]=[],index:number[]=[],c=new THREE.Color();
 for(let band=0;band<=BANDS.length;band++){const radius=1-(1-inner)*band/BANDS.length;for(let i=0;i<=segments;i++){const a=Math.PI*i/segments;positions.push(Math.cos(a)*radius,Math.sin(a)*radius,0);c.set(BANDS[Math.min(band,BANDS.length-1)]);
  // The outer and inner rims and both feet dissolve into the sky.
  const edge=band===0||band===BANDS.length?0:1,foot=Math.min(1,Math.sin(a)/.3);colors.push(c.r,c.g,c.b,edge*foot);}}
 for(let band=0;band<BANDS.length;band++)for(let i=0;i<segments;i++){const a=band*(segments+1)+i,b=a+segments+1;index.push(a,b,a+1,a+1,b,b+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));g.setIndex(index);
 // The r180 node builder requests normals for the two-sided rainbow
 // even on the unlit, translucent path.
 g.computeVertexNormals();return g;}
function Rainbow({game}:{game:Game}){
 const mesh=useRef<THREE.Mesh>(null),strength=useRef(0),geometry=useMemo(rainbowGeometry,[]);
 const material=useMemo(()=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide}),[]);
 useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);
 useFrame((_,dt)=>{const m=mesh.current;if(!m)return;strength.current=THREE.MathUtils.damp(strength.current,atmosphereForWorld(game).rainbow,1.2,Math.min(dt,.1));m.visible=strength.current>.02;if(!m.visible)return;
  // It stands in front of the far hills, over the path ahead; near trees still cover it. After the victory a small one arches over the treasure.
  if(game.living.bow>0&&game.mode==='playing'&&!game.flying){m.position.set(-6,.28,-19.8);m.scale.setScalar(4.5);}
  else if(game.mode==='won'){const c=game.layout.chest;m.position.set(c.x,game.floor(c)-.3,c.z-2.6);m.scale.setScalar(6.4);}
  else{const p=game.player,size=64*(window.innerWidth/window.innerHeight<.9?.62:1);m.position.set(p.x+24,game.floor(p)-size*.15,Math.max(p.z-140,game.bounds.minZ-30));m.scale.setScalar(size);}
  material.opacity=strength.current*.78;});
 return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} visible={false} renderOrder={-1}/>;
}
// 3.6.0: the flat sky colour becomes a dome that deepens overhead and glows softly around the sun. Its horizon is the fog colour.
// 3.18.0: soft clouds drift across the dome and thicken with the weather, the sun has a disc, and on clear forest nights a slow aurora sways in the north.
function skyNoise(point:Node){
 const p=vec2(point),cell=floor(p),f=fract(p),blend=f.mul(f).mul(vec2(3).sub(f.mul(2)));
 const hash=(at:Node)=>fract(sin(dot(at,vec2(127.1,311.7))).mul(43758.5453));
 return mix(mix(hash(cell),hash(cell.add(vec2(1,0))),blend.x),
  mix(hash(cell.add(vec2(0,1))),hash(cell.add(vec2(1))),blend.x),blend.y);
}
function cloudsAt(point:Node,octaves:number){
 let p=vec2(point);
 let sum:ShaderNodeObject<Node>=float(0);
 for(let i=0;i<octaves;i++){
  sum=sum.add(skyNoise(p).mul(Math.pow(.5,i+1)));
  p=p.mul(2.03).add(vec2(17,9));
 }
 return sum;
}
function SkyDome({game,low}:{game:Game;low:boolean}){
 const mesh=useRef<THREE.Mesh>(null),target=useMemo(()=>new THREE.Color(),[]);
 const u=useMemo(()=>({
  horizon:uniform(new THREE.Color('#acd8ed')),zenith:uniform(new THREE.Color('#5d9fe0')),
  sunColor:uniform(new THREE.Color('#fff1c1')),sunDir:uniform(new THREE.Vector3(0,.4,-1)),
  glow:uniform(.3),dusk:uniform(0),time:uniform(0),cover:uniform(.42),grey:uniform(0),night:uniform(0),aurora:uniform(0),disc:uniform(1),
 }),[]);
 const material=useMemo(()=>{
  const m=new MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,fog:false});
  const d=normalize(positionLocal),h=smoothstep(-.05,.54,d.y),horizonGlow=smoothstep(0,.42,d.y).oneMinus();
  const baseSky=mix(u.horizon,u.zenith.mul(mix(vec3(.58,.8,1.08),vec3(1),u.grey.max(u.night))),h.sqrt().mul(.95))
   .add(vec3(1,.52,.18).mul(u.dusk).mul(horizonGlow.pow(2)).mul(.55));
  const sun=dot(d,u.sunDir).max(0);
  const sunSky=baseSky.add(u.sunColor.mul(sun.pow(16).mul(.22).add(sun.pow(90).mul(.65)).add(sun.pow(470).mul(.69)).mul(u.glow)))
   .add(u.sunColor.mul(smoothstep(.9986,.9993,sun)).mul(u.disc).mul(1.5));
  const angle=atan(d.x,d.z.negate());
  const base=sin(angle.mul(2).add(u.time.mul(.07))).mul(.06).add(.15);
  const band=sin(angle.mul(3).add(u.time.mul(.16)).add(sin(angle.mul(7).sub(u.time.mul(.11))).mul(.6))).mul(.5).add(.5).pow(3);
  const rise=smoothstep(base,base.add(.05),d.y).mul(smoothstep(base.add(.05),base.add(.5),d.y).oneMinus());
  const rays=sin(angle.mul(58).add(sin(u.time.mul(.5).add(angle.mul(9))).mul(2))).mul(.38).add(.62);
  const glow=mix(vec3(.25,1,.6),vec3(.75,.4,1),smoothstep(base,base.add(.42),d.y))
   .mul(band).mul(rise).mul(rays).mul(u.aurora).mul(smoothstep(-.25,.45,d.z.negate())).mul(.85);
  const uv=d.xz.div(d.y.add(.5).max(.08)).mul(1.5).add(u.time.mul(vec2(.012,.005)));
  const octaves=low?3:4,n=cloudsAt(uv,octaves);
  const density=smoothstep(u.cover.oneMinus(),float(1.36).sub(u.cover),n).mul(smoothstep(.015,.2,d.y)).mul(.93);
  const lit=low?float(.85):n.sub(cloudsAt(uv.add(u.sunDir.xz.mul(.16)),octaves)).mul(2).add(.78).clamp();
  const bright=mix(vec3(1),u.sunColor,.35).add(vec3(.9,.36,.2).mul(u.dusk).mul(.55));
  const shade=mix(u.zenith,vec3(.86,.9,.97),.72);
  const cloud=mix(mix(shade,bright,lit),vec3(.66,.69,.74).mul(lit.mul(.25).add(.75)),u.grey);
  m.colorNode=mix(sunSky.add(glow),mix(cloud,cloud.mul(vec3(.3,.34,.55)),u.night.mul(.82)),density);
  return m;
 },[low,u]);
 useEffect(()=>()=>material.dispose(),[material]);
 useFrame(({camera,scene},delta)=>{const m=mesh.current;if(!m)return;m.position.copy(camera.position);
  // Let opaque scenery fill depth before running the cloud noise shader.
  // The intro has special actors that deliberately do not write depth.
  m.renderOrder=game.mode==='intro'?-1000:1000;
  const dt=Math.min(delta,.1),w=weatherForWorld(game),g=skyGradient(w),ease=Math.min(1,dt*1.5);
  if(scene.background instanceof THREE.Color)u.horizon.value.copy(scene.background);u.zenith.value.lerp(target.set(g.zenith),ease);u.sunColor.value.set(w.sun);u.glow.value=THREE.MathUtils.damp(u.glow.value,g.glow,1.5,dt);u.dusk.value=THREE.MathUtils.damp(u.dusk.value,g.dusk,1.2,dt);
  // Clouds keep drifting in the menu and the film; a pause holds them still.
  if(game.mode!=='paused')u.time.value+=dt;u.cover.value=THREE.MathUtils.damp(u.cover.value,(game.desert?.51:.565)+w.overcast*.36,1,dt);u.grey.value=THREE.MathUtils.damp(u.grey.value,w.overcast*.85,1,dt);u.night.value=THREE.MathUtils.damp(u.night.value,g.night,1.2,dt);u.aurora.value=THREE.MathUtils.damp(u.aurora.value,game.desert?0:g.night,.6,dt);u.disc.value=(1-u.night.value)*(1-w.overcast*.9);
  u.sunDir.value.set(game.player.x+w.sunX*4-camera.position.x,230+w.daylight*80-camera.position.y,game.player.z-600-camera.position.z).normalize();});
 return <mesh ref={mesh} material={material} frustumCulled={false}><sphereGeometry args={[900,24,12]}/></mesh>;
}
// 3.16.0: stars, a moon and now and then a shooting star, only while the sun is at its lowest.
function NightSky({game,low}:{game:Game;low:boolean}){
 const group=useRef<THREE.Group>(null),moon=useRef<THREE.Group>(null),streak=useRef<THREE.Mesh>(null),night=useRef(0),shot=useRef({wait:14,t:9,x:0,y:0,z:0});
 const stars=useMemo(()=>{const r=random(1602),n=low?140:320,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=r()*Math.PI*2,e=Math.asin(.12+r()*.86);p[i*3]=Math.cos(a)*Math.cos(e)*820;p[i*3+1]=Math.sin(e)*820;p[i*3+2]=Math.sin(a)*Math.cos(e)*820;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));return g;},[low]);
 const dots=useMemo(()=>new THREE.PointsMaterial({color:'#fff8e2',size:2.4,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false}),[]),pale=useMemo(()=>new THREE.MeshBasicMaterial({color:'#fff6d8',transparent:true,opacity:0,fog:false,toneMapped:false,depthWrite:false}),[]),halo=useMemo(()=>new THREE.MeshBasicMaterial({color:'#cfd8ff',transparent:true,opacity:0,fog:false,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),[]);
 useEffect(()=>()=>{stars.dispose();dots.dispose();pale.dispose();halo.dispose();},[stars,dots,pale,halo]);
 useFrame(({camera,clock},dt)=>{const g=group.current;if(!g)return;const w=weatherForWorld(game);night.current=THREE.MathUtils.damp(night.current,skyGradient(w).night,1.2,Math.min(dt,.1));const n=night.current;g.visible=n>.02;if(!g.visible)return;g.position.copy(camera.position);
  dots.opacity=n*(.75+Math.sin(clock.elapsedTime*1.7)*.12);pale.opacity=n;halo.opacity=n*.16;moon.current!.position.set(-w.sunX*5-140,300,-560);
  const s=shot.current;s.wait-=dt;if(s.wait<=0&&n>.7){s.wait=18+Math.random()*26;s.t=0;s.x=-300+Math.random()*500;s.y=330+Math.random()*120;s.z=-600;}s.t+=dt;const m=streak.current!;m.visible=s.t<.9;if(m.visible){m.position.set(s.x+s.t*260,s.y-s.t*110,s.z);(m.material as THREE.MeshBasicMaterial).opacity=Math.sin(s.t/.9*Math.PI)*n;}});
 return <group ref={group} visible={false} renderOrder={-900}><points geometry={stars} material={dots} frustumCulled={false}/><group ref={moon}><mesh material={pale}><sphereGeometry args={[26,20,14]}/></mesh><mesh material={halo}><sphereGeometry args={[60,16,12]}/></mesh></group><mesh ref={streak} visible={false} rotation={[0,0,-.4]}><boxGeometry args={[46,1.4,1.4]}/><meshBasicMaterial color="#ffffff" transparent opacity={0} fog={false} depthWrite={false} toneMapped={false}/></mesh></group>;
}
// A single instanced cloud bank replaces the regular grid of 128 spheres.
// Flat undersides and coral edges use the same sky cycle as the dome.
function CloudBanks({game,low}:{game:Game;low:boolean}){
 const bank=useMemo(()=>{
  const rng=random(game.desert?357:364);
  const sphere=new THREE.IcosahedronGeometry(1,low?0:1);
  const pos=sphere.getAttribute('position'),tints=new Float32Array(pos.count*3);
  const dim=new THREE.Color(game.desert?'#e4b496':'#adbfde'),bright=new THREE.Color('#fffbef'),c=new THREE.Color();
  for(let i=0;i<pos.count;i++){
   const h=pos.getY(i);
   c.copy(dim).lerp(bright,THREE.MathUtils.smoothstep(h+.31*pos.getX(i),-.95,.27));
   c.toArray(tints,i*3);
   if(h<0)pos.setY(i,h*.53);
  }
  sphere.setAttribute('color',new THREE.BufferAttribute(tints,3));
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.81,depthWrite:false,fog:false});
  const n=game.desert?11:19;
  const mesh=new THREE.InstancedMesh(sphere,mat,n*11),o=new THREE.Object3D();
  for(let i=0;i<n;i++){
   const a=(i+rng()*.68)*Math.PI*2/n,r=238+rng()*117;
   const scale=(game.desert?.61:.82)+rng()*.64;
   const x=r*Math.sin(a),z=r*Math.cos(a);
   const y=game.flightPlane+58+Math.pow(rng(),2)*162;
   for(let j=0;j<11;j++){
    const u=j===0?0:(rng()-.5)*68*scale;
    const h=(j===0?5.4:(7+rng()*17)*(1-Math.abs(u)*.019))*scale;
    o.position.set(x+Math.cos(a)*u,y+(j?h*.43+(rng()*2-1)*2:0),z-Math.sin(a)*u+rng()*5);
    o.scale.set((j?7+rng()*9:34)*scale,h,(j?11:16)*scale);
    o.rotation.y=a;
    o.updateMatrix();mesh.setMatrixAt(i*11+j,o.matrix);
   }
  }
  return {mesh,mat,sphere,day:new THREE.Color('#ffffff'),night:new THREE.Color('#606491'),
   storm:new THREE.Color('#96a7bf'),dawn:new THREE.Color('#ffbe96')};
 },[game.desert,game.flightPlane,low]);
 useEffect(()=>()=>{bank.mesh.dispose();bank.sphere.dispose();bank.mat.dispose();},[bank]);
 useFrame(({camera})=>{
  const w=weatherForWorld(game),{mat,mesh,day,night,storm,dawn}=bank;
  const t=game.mode==='intro'?game.introTime:game.elapsed;
  mesh.position.set(camera.position.x*.48+Math.sin(.013*t)*39,0,camera.position.z*.75);
  const dusk=1-THREE.MathUtils.smoothstep(Math.abs(w.daylight-.34),0,.22);
  mat.color.copy(day).lerp(dawn,.68*dusk).lerp(night,skyGradient(w).night).lerp(storm,.72*w.overcast);
  mat.opacity=(game.desert?.39:.67)+w.overcast*.17;
 });
 return <primitive object={bank.mesh} dispose={null}/>;
}

export function SkyWeather({game,low}:{game:Game;low:boolean}){return <><SkyDome game={game} low={low}/><CloudBanks game={game} low={low}/><NightSky game={game} low={low}/><Rain game={game} low={low}/><Rainbow game={game}/></>;}
