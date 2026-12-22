import {skyFriends} from './dreamCatalog';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {atan,color,cos,float,mix,sin,smoothstep,uniform,uv} from 'three/tsl';
import {birdPose,skyArch,skyIsles} from './skyArt';
import {skyTint} from './skyTrail';
import {useParty} from './partyModels';
import {shortest,pulse} from './wolfSong';
import {StoryMesh} from './storybookMesh';
import type {Game} from './game';

type Props={game:Game;calm:boolean;low:boolean};
const tau=Math.PI*2;
const smooth=T.MathUtils.smoothstep;
function bearing(g:Game,i:number){
 const r=g.layout.rings[i],p=g.layout.rings[i-1]??{x:0,z:12};
 return Math.atan2(p.x-r.x,p.z-r.z);
}

// A thin rotating band of starlight. This is a surface shader, so it
// costs no additional screen pass and doesn't blur other scene content.
function lightBand(hue:string){
 const t=uniform(0),win=uniform(0);
 const m=new MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const a=uv().x.sub(.5),b=uv().y.sub(.5),r=a.mul(a).add(b.mul(b)).sqrt();
 const theta=atan(a,b);
 const wave=sin(theta.mul(7).add(t.mul(2))).mul(.009);
 const edge=r.sub(.438).add(wave);
 const lobe=cos(theta.mul(3).sub(t.mul(2.4))).mul(.5).add(.5).pow(6);
 const soft=smoothstep(.001,.054,edge.abs()).oneMinus().mul(.48);
 const line=smoothstep(.001,.012,edge.abs()).oneMinus();
 m.colorNode=mix(color(hue),color('#a1ffac'),win).mul(float(1.32).add(lobe));
 m.opacityNode=soft.add(line.mul(.7)).mul(lobe.mul(.75).add(.6));
 return {m,t,win};
}

// Each animal waits beside its arch and celebrates above the flight lane.
function SkyFriend({game:g,calm,index:i}:Omit<Props,'low'>&{index:number}){
 const role=skyFriends[+g.desert][i],friend=useParty(role);
 const ref=useRef<T.Group>(null);
 useFrame(()=>{
  if(!ref.current||!friend)return;
  const t=calm?0:g.elapsed,age=g.sky.last===i?g.elapsed-g.sky.at:10;
  const celebrate=calm||age<0||age>2.4?0:Math.sin(Math.PI*age/2.4);
  const a=i*1.6+t,side=i===1?-1:1;
  ref.current.position.set(side*(4.4+.46*Math.sin(a)),3.08+.31*Math.cos(a*1.65)+celebrate*1.85,1.3-2*celebrate);
  ref.current.rotation.set(.078*Math.sin(t*2),-side*.48+.23*Math.sin(a),.095*Math.cos(a*1.5)+celebrate*.36*side);
  friend.shape[0]=calm?0:Math.sin(a*(role==='whale'||role==='ray'?2.9:6.5));
 });
 if(!friend)return null;
 return <group ref={ref} scale={role==='whale'?2.25:role==='ray'?1.95:2.28} dispose={null}><primitive object={friend.scene}/></group>;
}
function Gate({game:g,calm,low,index:i}:Props&{index:number}){
 const ref=useRef<T.Group>(null),isles=useRef<T.Mesh>(null),flare=useRef<T.Mesh>(null);
 const dust=useRef<T.InstancedMesh>(null),rim=useRef<T.MeshBasicMaterial>(null);
 const tint=skyTint(g.desert)[i],p=g.layout.rings[i],yaw=bearing(g,i);
 const kit=useMemo(()=>({arch:skyArch(g.desert,i,low),isles:skyIsles(g.desert,i,low),
  band:lightBand(tint),o:new T.Object3D(),c:new T.Color()}),[g.desert,i,low,tint]);
 useEffect(()=>()=>{kit.isles.dispose();kit.arch.dispose();kit.band.m.dispose();},[kit]);
 useFrame(({camera})=>{
  const root=ref.current!,q=g.elapsed,d=Math.hypot(camera.position.x-p.x,camera.position.y-p.y,camera.position.z-p.z);
  const completed=g.flightRings.has(i),target=g.sky.next(g)===i;
  const age=g.sky.last===i?q-g.sky.at:10;
  root.visible=(g.flying||g.landing)&&d<(low?128:220);
  if(!root.visible)return;
  // Split the silhouettes outwards on a side approach, keeping the near
  // towers away from the flight path. Distant wings stay on the horizon.
  const dx=g.player.x-p.x,dz=g.player.z-p.z;
  const side=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw));
  const depth=dx*Math.sin(yaw)+dz*Math.cos(yaw);
  const clear=smooth(Math.hypot(Math.max(0,side-4),depth*.47),1,8);
  const appear=1-smooth(d,low?90:168,low?126:217);
  const t=calm?0:q;
  const island=isles.current!;
  island.visible=d<(low?87:155);
  island.position.y=-1.05-.3*clear+.35*Math.sin(t*.92+i)-smooth(side,4,9)*(1-smooth(Math.abs(depth+4),6,17))*11;
  root.scale.setScalar(Math.max(.001,appear));
  kit.band.t.value=t;kit.band.win.value=completed?1:0;
  rim.current!.color.set(completed?'#83ffbd':target?'#ffeb91':tint).multiplyScalar(target?1.8:1.04);
  const f=flare.current!;
  f.visible=!calm&&age>=0&&age<1.38;
  if(f.visible){
   f.scale.setScalar(1+age*1.72);
   (f.material as T.MeshBasicMaterial).opacity=.81*(1-age/1.38)**2;
  }
  const motes=dust.current!,{o,c}=kit;
  const count=calm?0:d>70?8:low?30:64;
  let n=0;
  for(let k=0;k<count;k++){
   const a=t*.66+tau*k/count,h=Math.sin(a*7-t*.85);
   const v=(t*.435+k*.618)%1;
   const blast=age<2&&age>=0?1-(1-age*.5)**3:0;
   const r=blast?3+blast*(1.9+3.1*v):2.92+.19*h;
   const size=(blast?.13*(1-age*.5):.033+.042*v)*(1+.36*h);
   o.position.set(Math.sin(a)*r,Math.cos(a)*r,blast?-blast*(10*v-2):Math.sin(a*3+t)*.36);
   o.rotation.set(t,a,-a);o.scale.set(size,size*(blast?2.97:1.91),size);
   o.updateMatrix();motes.setMatrixAt(n,o.matrix);
   motes.setColorAt(n++,c.set(k%3?tint:'#fff7b2').multiplyScalar(1.57));
  }
  motes.count=n;motes.visible=n>0;
  if(n)motes.instanceMatrix.needsUpdate=motes.instanceColor!.needsUpdate=true;
 });
 return <group ref={ref} visible={false} position={[p.x,p.y,p.z]} rotation-y={yaw}>
  <SkyFriend game={g} calm={calm} index={i}/>
  <mesh ref={isles} geometry={kit.isles}><meshStandardMaterial side={T.DoubleSide} vertexColors roughness={.85}/></mesh>
  <mesh geometry={kit.arch}><meshStandardMaterial vertexColors metalness={.21} roughness={.43}/></mesh>
  <mesh><torusGeometry args={[3.014,.055,6,56]}/><meshBasicMaterial ref={rim}/></mesh>
  {!low&&<mesh material={kit.band.m} position-z={.24}><ringGeometry args={[2.45,3.54,64]}/></mesh>}
  <mesh ref={flare} visible={false}><torusGeometry args={[3,.064,5,56]}/>
   <meshBasicMaterial color={tint} transparent depthWrite={false} blending={T.AdditiveBlending}/>
  </mesh>
  <instancedMesh ref={dust} args={[undefined,undefined,64]} frustumCulled={false}>
   <octahedronGeometry args={[1]}/><meshBasicMaterial toneMapped={false}/>
  </instancedMesh>
 </group>;
}

function featherFan(desert:boolean,win:boolean){
 const m=new StoryMesh();
 const colors=win?['#ffd053','#fff5a6','#ffa740']:desert?['#ff962d','#ffcb54','#f25438']:['#7ffbff','#e9f9ff','#7581ff'];
 for(let i=0;i<7;i++){
  const rise=.44-.172*i,length=1.86-i*.16,y=.08-i*.044;
  const angle=Math.atan2(rise,length);
  m.piece('gem',[.18+length*.5,y+rise*.5,-i*.05],[Math.hypot(length,rise)*.58,.164,.081],colors[i%3],0,0,angle);
  m.beam([.16,y,-i*.05],[.21+length,y+rise,-i*.05],.022,'#fffac9');
 }
 m.piece('gem',[.373,.05,.058],[.438,.183,.16],'#e9a237',0,0,.24);
 return m.finish();
}

// Sample the moving wingtips in world space. A single reusable strip follows
// the turn, dissolves when hovering, and has no screen-space feedback.
function WingTrails({game:g}:Props){
 const mesh=useRef<T.Mesh>(null);
 const data=useMemo(()=>{
  const geometry=new T.BufferGeometry(),indices:number[]=[];
  const xyz=new T.BufferAttribute(new Float32Array(2*24*2*3),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(2*24*2*4),4).setUsage(T.DynamicDrawUsage);
  for(let side=0;side<2;side++)for(let j=0;j<23;j++){
   const k=side*48+j*2;
   indices.push(k,k+1,k+3,k,k+3,k+2);
  }
  // Three's node pipeline reads a normal even on this unlit surface.
  const normals=new T.BufferAttribute(new Float32Array(xyz.count*3),3);
  for(let i=0;i<normals.count;i++)normals.setZ(i,1);
  geometry.setAttribute('normal',normals);
  geometry.setIndex(indices);geometry.setAttribute('position',xyz);geometry.setAttribute('color',rgba);
  return {geometry,xyz,rgba,start:0,next:0,time:new Float64Array(24).fill(-1),last:-1,tour:false,
   tips:Array.from({length:48},()=>new T.Vector3()),tint:new T.Color(),local:new T.Vector3(),inverse:new T.Matrix4()};
 },[]);
 useEffect(()=>()=>data.geometry.dispose(),[data]);
 useFrame(()=>{
  const q=g.elapsed,m=mesh.current!;
  if(!g.flying||q<data.last||q-data.last>.5||data.tour!==g.riverRide.active){
   data.tour=g.riverRide.active;
   data.time.fill(-1);data.last=-1;m.visible=false;
   if(!g.flying)return;
  }
  const {xyz,rgba,tint,tips,local,time}=data;
  const event=pulse(q-g.sky.at,0,2.4,.6);
  if((g.walking||g.riverRide.active)&&q-data.last>=.022){
   data.start=data.next;data.next=(data.next+1)%24;
   data.last=time[data.start]=q;
   m.parent!.updateWorldMatrix(true,false);
   const angle=.13+Math.sin(q*4.86)*.19+event*.25+.219;
   for(let side=0;side<2;side++){
    tips[side*24+data.start].set((side?1:-1)*2.12*Math.cos(angle),.08+2.07*Math.sin(angle),0)
     .applyMatrix4(m.parent!.matrixWorld);
   }
  }
  m.visible=q-data.last<.64&&data.last>=0;
  if(!m.visible)return;
  tint.set(g.riverRide.active||g.flightRings.size===3?'#ffe066':g.desert?'#ff8b38':'#4dd1ff');
  data.inverse.copy(m.parent!.matrixWorld).invert();
  for(let s=0;s<2;s++)for(let j=0;j<24;j++){
   const slot=(data.start-j+24)%24,k=s*48+j*2;
   const age=q-time[slot],f=time[slot]<0?0:1-smooth(age,0,.62);
   const width=f*(.067+.079*event);
   local.copy(tips[s*24+(time[slot]<0?0:slot)]);
   local.applyMatrix4(data.inverse);
   xyz.setXYZ(k,local.x,local.y-width,local.z);
   xyz.setXYZ(k+1,local.x,local.y+width,local.z);
   rgba.setXYZW(k,tint.r,tint.g,tint.b,f*(g.riverRide.active?.46:.11));
   rgba.setXYZW(k+1,tint.r*1.6,tint.g*1.6,tint.b*1.6,f*.87);
  }
  xyz.needsUpdate=rgba.needsUpdate=true;
 });
 return <mesh ref={mesh} geometry={data.geometry} visible={false} frustumCulled={false}>
  <meshBasicMaterial vertexColors side={T.DoubleSide} transparent depthWrite={false} blending={T.AdditiveBlending}/>
 </mesh>;
}

function Wings({game:g,calm,low}:Props){
 const air=useRef<T.Group>(null),left=useRef<T.Mesh>(null),right=useRef<T.Mesh>(null);
 const kit=useMemo(()=>[featherFan(g.desert,false),featherFan(g.desert,true)],[g.desert]);
 useEffect(()=>()=>kit.forEach(m=>m.dispose()),[kit]);
 useFrame((_,dt)=>{
  const root=air.current!,t=g.elapsed,completed=g.flightRings.size===3;
  root.visible=g.flying||g.landing;
  if(!root.visible)return;
  const event=calm?0:pulse(t-g.sky.at,0,2.4,.6);
  const height=g.flightY-g.floor(g.player);
  root.position.set(g.player.x,g.flightY+1.04+(calm?0:Math.sin(t*2)*.08),g.player.z);
  const turn=shortest(g.player.yaw-root.rotation.y);
  root.rotation.y+=turn*(1-Math.exp(-dt*12));
  const flap=calm?.08:.13+Math.sin(t*4.86)*.19+event*.25;
  root.scale.setScalar((.89+g.flightRings.size*.083+event*.13)*smooth(height,0,5));
  left.current!.rotation.z=-flap;right.current!.rotation.z=flap;
  left.current!.geometry=right.current!.geometry=kit[completed?1:0];
 });
 return <group ref={air} visible={false}>
  {!calm&&!low&&<WingTrails game={g} low={low} calm={calm}/>}
  <mesh ref={left} scale-x={-1} geometry={kit[0]}><meshBasicMaterial vertexColors side={T.DoubleSide}/></mesh>
  <mesh ref={right} geometry={kit[0]}><meshBasicMaterial vertexColors side={T.DoubleSide}/></mesh>
 </group>;
}

function FlightHerald({game:g,calm}:Props){
 const root=useRef<T.Group>(null);
 const actor=useParty(g.desert?'sunbird':'owl');
 const local=useMemo(()=>featherFan(g.desert,false),[g.desert]);
 const last=useRef({active:false,yaw:0});
 useEffect(()=>()=>local.dispose(),[local]);
 useFrame(({camera,size},dt)=>{
  const body=root.current!,s=last.current;
  const air=g.flying||g.landing;
  const t=g.elapsed,age=t-g.sky.at;
  const present=!g.riverRide.active&&!g.inCave&&(g.mode==='playing'||g.mode==='paused')&&
   (air||g.flightRings.size===3&&!g.lantern.shot&&!g.dragon.shot&&!g.chimes.shot&&!g.fair.visit&&!g.trail.shot&&!g.lilies.shot&&!g.song.shot);
  if(!present){body.visible=false;s.active=false;return;}
  if(g.mode==='paused')return;
  const bold=size.width/size.height>.86;
  const scout=air?null:g.sky.scout(g);
  const moving=g.walking&&!g.landing;
  const pace=air&&moving?1:0;
  const a=g.cameraYaw,c=Math.cos(a),sn=Math.sin(a);
  const celebrate=calm?0:pulse(age,0,3.6,.7);
  const side=air?(bold?-3.89:-2.35):1.47;
  const along=air?(moving?1.26:-1.36):.41;
  const x=scout?.x??g.player.x+c*side-sn*along;
  const z=scout?.z??g.player.z-sn*side-c*along;
  // Rise out of the line of sight if our screen position would cover the
  // next arch, especially at takeoff where the desert route starts left.
  let lift=0;
  if(air){
   const gate=g.layout.rings[g.sky.next(g)];
   if(gate){
    const dx=gate.x-g.player.x,dz=gate.z-g.player.z;
    const ahead=-sn*dx-c*dz,back=Math.hypot(camera.position.x-g.player.x,camera.position.z-g.player.z);
    if(ahead>0){
     const offset=(c*dx-sn*dz)*(back+along)/(back+ahead);
     lift=1.94*(1-smooth(Math.abs(side-offset),1.54,bold?3.71:2.24))*smooth(ahead,1,10);
    }
   }
  }
  const y=(air?g.flightY:g.standing(scout??g.player))+(air?(bold?4.51:4.15)+lift:scout?3.04:2.25)+
   (calm?0:.18*Math.sin(t*2.7)+celebrate*.54);
  const cameraBearing=Math.atan2(camera.position.x-x,camera.position.z-z);
  const yaw=moving&&!celebrate?g.player.yaw:cameraBearing;
  const snap=!s.active||Math.hypot(body.position.x-x,body.position.y-y,body.position.z-z)>26;
  const k=snap?1:1-Math.exp(-Math.min(dt,.1)*7);
  body.position.x+=(x-body.position.x)*k;body.position.z+=(z-body.position.z)*k;
  body.position.y+=(y-body.position.y)*(air?1:k);
  const turn=shortest(yaw-s.yaw);
  s.yaw+=turn*k;
  body.visible=s.active=true;
  const bank=calm?0:T.MathUtils.clamp(-turn*.34,-.53,.53);
  body.rotation.set(air&&moving?.18:0,s.yaw,bank,'YXZ');
  body.scale.setScalar(air?(bold?2.68:2.19)*(1+.22*celebrate):1.14);
  if(actor)birdPose(actor,t,pace,bank,calm);
 });
 return <group ref={root} visible={false}>
  {actor?<primitive object={actor.scene} dispose={null}/>:<group scale={.245}>
   {[-1,1].map(s=><mesh key={s} scale-x={s} geometry={local}><meshBasicMaterial vertexColors side={T.DoubleSide}/></mesh>)}
   <mesh><icosahedronGeometry args={[.69,1]}/><meshStandardMaterial color={g.desert?'#fa6b26':'#e5faff'}/></mesh>
   <mesh position-z={.61}><octahedronGeometry args={[.27]}/><meshStandardMaterial color="#ffac32"/></mesh>
  </group>}
 </group>;
}

export function SkyVoyage(props:Props){
 const g=props.game;
 const flying=g.flying||g.landing;
 return <>
  {flying&&g.layout.rings.map((_,i)=><Gate key={i} index={i} {...props}/>)}
  {flying&&<Wings {...props}/>}
  {(g.flying||g.landing||g.flightRings.size===3)&&<FlightHerald {...props}/>}
 </>;
}
