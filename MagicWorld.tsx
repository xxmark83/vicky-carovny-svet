import {useParty} from './partyModels';
import {dreamFriends} from './dreamCatalog';
import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {Cubes,boxGeometry} from './Voxel';
import {ink,along,figure,type Figure,type Construct} from './magicBook';
import {distance} from './map';
import {BASIN,BUILD_LOT,CROWN,DOOR,SAPLING} from './building';
import type {Block} from './world';
import {pigments} from './paint';

const gold='#ffd84e',cream='#fff0bb',berry='#ff4775',blue='#71edff',violet='#a575ff';
const tones=pigments.map(p=>p.hex);
type Props={game:Game;calm:boolean};

// One instanced draw for every moving voxel in the puppet. Its front and
// back are authored by the child. Articulated wings, eyes and feet add depth.
function Puppet({game:g,calm,f}:{f:Figure}&Props){
 const detailed=useParty(f.sculpt?dreamFriends[f.id]:null);
 const egg=useParty(!calm&&f.id===0&&g.elapsed+g.portalTime-g.magic.hatch<1.6?'egg':null);
 const shell=useRef<T.Group>(null);
 const root=useRef<T.Group>(null),skin=useRef<T.Group>(null);
 const mesh=useRef<T.InstancedMesh>(null);
 const body=useMemo(()=>{
  const list:{x:number;y:number;z:number;w:number;h:number;d:number;color:string;motion:string}[]=[];
  const brick=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,motion='')=>list.push({x,y,z,w,h,d,color,motion});
  f.rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
   if(ch==='.')return;
   const limb=(f.id===0&&j>=4&&j<=5&&Math.abs(i-4)>=2)?'wing':j>=7?'foot':ch==='0'?'eye':'';
   const thickness=Math.abs(i-4)>2?1.7:j<2?2.45:j<5?4.1:3.3;
   brick(i-4,8.5-j,0,1.005,1.005,thickness,ink(f,ch),limb);
   if(ch==='0'){
    brick(i-4,8.5-j,thickness/2,.94,1.1,.35,'#201934','eye');
    brick(i-4-.19,8.7-j,thickness/2+.24,.32,.33,.13,'#fff','eye');
   }
   if(ch==='H')for(const s of [-1,1]){
    brick(0,8.5-j,s*(thickness/2+.06),1.25,1.25,.25,berry,'heart');
    brick(-.18,8.72-j,s*(thickness/2+.23),.41,.4,.12,cream,'heart');
   }
  }));
  if(f.id===0||f.id===3){
   brick(0,4.35,2.13,2.6,1.03,1.3,cream);
   brick(0,4.69,2.84,.93,.59,.37,'#442d52');
   for(let i=0;i<5;i++)brick(0,2.2+i*.34,-1.7-i*.72,1.47-.16*i,1.2-.1*i,1.12,i===4?cream:ink(f,'1'),'tail');
  }
  if(f.id===0)for(const d of [-1,1])for(let i=2;i<=5;i++){
   brick(d*i,4.4+.68*(i-2),-.55,1.05,1.15,.82,ink(f,'3'),'wing');
   brick(d*i,3.54+.5*(i-2),-.68,1,1.1,.46,ink(f,'1'),'wing');
  }
  return list;
 },[f]);
 const state=useMemo(()=>({o:new T.Object3D(),c:new T.Color(),ever:false,face:0}),[]);
 useFrame(({camera},dt)=>{
  const m=root.current!,pixels=mesh.current!,p=g.player,t=g.elapsed+g.portalTime;
  m.visible=['playing','won','paused','lost'].includes(g.mode);
  if(!m.visible){state.ever=false;return;}
  if(g.mode==='paused'&&state.ever&&(!detailed||skin.current?.visible))return;
  const {o,c}=state,age=t-g.magic.birthday,arrive=calm?1:Math.min(1,Math.max(0,age/1.26));
  const fly=f.id===0||g.flying||g.landing,go=g.magic.sniff&&f.id===3&&!g.inCave&&!fly?g.magic.sniff:null;
  const yaw=go?Math.atan2(go.x-p.x,go.z-p.z):g.cameraYaw;
  const q=go?along(p,yaw,2.35,.72):along(p,yaw,g.mode==='won'?1:arrive<1?.24:-.85,arrive<1?.73:g.mode==='won'?-2.25:'aspect' in camera&&camera.aspect<.86?.89:1.55);
  const x=q.x,z=q.z,y=(g.flying||g.landing?g.flightY:g.standing(q))+(fly?1.25:0)+(calm?0:fly?.115*Math.sin(t*3):.12*Math.abs(Math.sin(t*(g.walking?8:2))));
  const k=state.ever&&Math.hypot(m.position.x-x,m.position.z-z)<9?1-Math.exp(-dt*7):1;
  state.ever=true;
  m.position.x+=(x-m.position.x)*k;m.position.y+=(y-m.position.y)*k;m.position.z+=(z-m.position.z)*k;
  const look=go?yaw:Math.atan2(camera.position.x-m.position.x,camera.position.z-m.position.z);
  state.face+=Math.atan2(Math.sin(look-state.face),Math.cos(look-state.face))*k;
  m.rotation.y=state.face;
  const hatch=t-g.magic.hatch;
  if(shell.current){
   shell.current.visible=hatch>=0&&hatch<1.35;
   shell.current.position.y=-1.24+T.MathUtils.smoothstep(hatch,.7,1.3)*.65;
   shell.current.rotation.z=.16*Math.sin(16*hatch);
   shell.current.scale.setScalar(1.45*(1-T.MathUtils.smoothstep(hatch,1,1.35)));
  }
  const size=(f.id===1?.176:.136)*(arrive<1?1+.29*Math.sin(Math.PI*arrive):1);
  const blend=detailed?(calm?1:T.MathUtils.smoothstep(arrive,.63,1)):0;
  if(skin.current&&detailed){
   const model=skin.current;
   model.visible=blend>0;
   const beat=calm?0:Math.sin(t*(g.walking?8:3.2));
   const grow=blend*(f.id===1?1.38:f.id===3?.92:1.13);
   model.scale.set(grow,grow*(1+.019*beat),grow);
   model.rotation.set(calm?0:.05*Math.sin(t*2.15),calm?0:(1-blend)*Math.PI*2,.035*beat);
   if(detailed.shape.length){
    detailed.shape[0]=calm?0:Math.sin(t*(f.id===0?8.6:5));
    detailed.shape[1]=calm?0:.8*Math.sin(t*2.15);
   }
  }
  pixels.visible=blend<1;
  if(!pixels.visible)return;
  pixels.scale.setScalar(size*(1-blend));
  const flap=calm?0:Math.sin(t*8)*.62;
  body.forEach((b,i)=>{
   const a=calm?1:Math.max(0,Math.min(1,arrive*1.5-i/body.length*.46)),v=(1-a)**2;
   let {x,y,z}=b;let sy=1,angle=0;
   if(b.motion==='wing'){angle=flap*Math.sign(x);y+=flap*(Math.abs(x)-1.5);z+=Math.abs(x)*flap*.48;}
   if(b.motion==='tail')x+=Math.sin(t*5)*Math.abs(z)*.25;
   if(b.motion==='foot'&&g.walking&&!fly)z+=Math.sin(t*10)*Math.sign(x)*.63;
   if(b.motion==='eye'&&!calm&&t%3.8<.12)sy=.17;
   if(b.motion==='heart')sy=1+.15*Math.sin(t*5);
   o.position.set(x+v*Math.sin(i*17)*11,y+v*(6+i%9),z+v*Math.cos(i*13)*8);
   o.rotation.set(0,v*3,angle+v*5);o.scale.set(b.w*a,b.h*a*sy,b.d*a);
   o.updateMatrix();pixels.setMatrixAt(i,o.matrix);pixels.setColorAt(i,c.set(b.color));
  });
  pixels.instanceMatrix.needsUpdate=true;if(pixels.instanceColor)pixels.instanceColor.needsUpdate=true;
 });
 return <group ref={root} visible={false}>
  {egg&&<group ref={shell} visible={false} dispose={null}><primitive object={egg.scene}/></group>}
  {detailed&&<group ref={skin} visible={false} dispose={null}><primitive object={detailed.scene}/></group>}
  <instancedMesh ref={mesh} args={[boxGeometry,undefined,body.length]} visible={false} frustumCulled={false} castShadow>
  <meshStandardMaterial roughness={f.material===1?.19:.68} metalness={f.material===0?.19:.02} emissive="#402143" emissiveIntensity={.28}/>
 </instancedMesh></group>;
}

function construct(g:Game,a:Construct){
 const blocks:Block[]=[];
 const add=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>blocks.push({p:[x,y,z],s:[w,h,d],c});
 if(a.kind==='bridge'||a.kind==='ice'){
  const bridge=a.kind==='bridge';
  for(let i=0;i<=Math.floor(a.length);i++){
   const h=bridge?(a.endY-a.y)*i/a.length:g.standing(along(a,a.yaw,i))+.13-a.y;
   add(0,h-.13,i,2.69,.24,1.01,bridge?i%2?'#a96336':'#d99b50':i%2?'#77dcff':'#59baff');
   for(const s of [-1,1]){
    add(1.3*s,h+.025,i,.13,.09,1,bridge?gold:cream);
    if(bridge&&i%3===0){add(1.32*s,h+.48,i,.21,1,.22,'#81502e');add(1.32*s,h+1,i,.28,.2,.26,cream);}
    if(!bridge){add(.43*s,h+.01,i,.39,.044,.16,'#e1ffff');add(.2*s,h+.013,i+.16,.27,.046,.16,'#e1ffff');}
   }
  }
 }else if(a.kind==='wall'){
  for(let x=-3;x<=3;x++)for(let y=0;y<3+(x%2===0?1:0);y++){
   add(x*.65,.31+y*.63-.15,0,.643,.62,.48,Math.abs(x)===3||y===3?'#7753bd':(x+y)%2?'#3ca2de':'#6387ed');
   if(x===0&&y===2)add(0,y*.63+.15,-.28,.45,.45,.08,gold);
  }
  for(const s of [-1,1])add(s*1.92,1.86,0,.72,.15,.65,gold);
 }else if(a.kind==='spring'){
  for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)add(x*.53,.02,z*.53,.518,.24,.518,
   Math.abs(x)===2||Math.abs(z)===2?'#5c39aa':x===0||z===0?cream:'#5bdf9d');
 }else if(a.kind==='tower'){
  for(let y=0;y<6;y++)add(0,.27+y*.51,0,y===0||y===5?1.52:1,.5,y===0||y===5?1.52:1,y%2?'#634099':'#9273df');
  for(const x of [-.54,.54])for(const z of [-.54,.54])add(x,3.19,z,.4,.43,.4,gold);
  add(0,3.68,0,.7,.7,.7,blue);add(0,4.07,0,.4,.29,.4,cream);
 }else for(const z of [0,a.length])for(let i=0;i<=16;i++){
  const t=i*Math.PI/16;add(Math.cos(t)*1.48,Math.sin(t)*2+.75,z,.44,.51,.5,tones[i%8]);
  if(!i||i===16)add(Math.cos(t)*1.48,.21,z,.57,.97,.59,tones[i%8]);
 }
 return blocks;
}

function QuickBuild({game:g,a,calm}:{a:Construct}&Props){
 const root=useRef<T.Group>(null),blocks=useMemo(()=>construct(g,a),[g,a]);
 const mesh=useRef<T.InstancedMesh>(null),state=useMemo(()=>({o:new T.Object3D(),c:new T.Color(),last:-1}),[]);
 useFrame(()=>{
  const t=g.elapsed-a.born,k=calm?1:Math.min(1,t/.49);
  const group=root.current!;group.visible=t<a.life&&g.mode!=='building'&&g.mode!=='menu';
  group.scale.y=calm?1:Math.min(1,(a.life-t)*3);
  if(k===state.last)return;state.last=k;
  const {o,c}=state,m=mesh.current!;
  blocks.forEach((b,i)=>{
   const v=Math.max(.001,Math.min(1,k*1.75-i/blocks.length*.72)),s=v*(1+.18*Math.sin(v*Math.PI));
   o.position.set(...b.p);o.position.y+=2.6*(1-v)**2;
   o.scale.set(...b.s).multiplyScalar(s);o.rotation.set(0,(1-v)*1.5,0);
   o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(b.c));
  });
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
 });
 return <group ref={root} position={[a.x,a.y,a.z]} rotation-y={a.yaw}>
  <instancedMesh args={[boxGeometry,undefined,blocks.length]} ref={mesh} castShadow frustumCulled={false}>
   <meshStandardMaterial transparent={a.kind==='wall'} opacity={a.kind==='wall'?.56:1} depthWrite={a.kind!=='wall'} roughness={.5} emissive={a.kind==='bridge'?'#422800':'#17375a'} emissiveIntensity={.47}/>
  </instancedMesh>
 </group>;
}

function Wonders({game:g,calm}:Props){
 const mesh=useRef<T.InstancedMesh>(null);
 const o=useMemo(()=>new T.Object3D(),[]),tint=useMemo(()=>new T.Color(),[]);
 useFrame(()=>{
  const m=mesh.current!,magi=g.magic,p=g.player,t=g.elapsed+g.portalTime;
  m.visible=g.mode==='playing'||g.mode==='won';if(!m.visible)return;
  let n=0;
  const dot=(x:number,y:number,z:number,size:number,color:string,r=0,h=1)=>{
   if(n>=240)return;
   o.position.set(x,y,z);o.rotation.set(r*.35,r,r*.75);o.scale.set(size,size*h,size);o.updateMatrix();
   m.setMatrixAt(n,o.matrix);m.setColorAt(n++,tint.set(color));
  };
  const time=t-magi.blast.at;
  if(time<.65){
   const b=magi.blast,r=6.9*Math.sqrt(time/.65);
   for(let i=0;i<40;i++){const a=i*.15708;dot(b.x+Math.sin(a)*r,g.floor(b)+.4+Math.sin(a*4)*.26,b.z+Math.cos(a)*r,.22*(1-time/.67),tones[i%8],a,2);}
  }
  if(magi.beam&&t-magi.beam.at<.46){
   const {from,to,height,at}=magi.beam;
   for(let i=0;i<12;i++){
    const u=Math.min(1,Math.max(0,(t-at)*3-i*.027));
    dot(from.x+(to.x-from.x)*u,g.standing(from)+height+(g.standing(to)+1-g.standing(from)-height)*u+Math.sin(u*Math.PI)*.74,from.z+(to.z-from.z)*u,.08+i*.007,i%2?blue:cream,t);
   }
  }
  const boss=g.enemies[12];
  if(magi.wind>0&&boss.hp>0){
   const phase=calm?.35:t;
   for(let i=0;i<50;i++){
    const a=phase*(.38+i%3*.11)+i*2.39,r=5+i%11;
    dot(boss.x+Math.sin(a)*r,g.floor(boss)+.35+(i*7+phase*.87)%7.9,boss.z+Math.cos(a)*r,.08+i%4*.035,g.desert?i%2?gold:cream:i%2?violet:blue,a,1.9);
   }
   if(magi.stormWarning>0){
    const r=1+2.6*magi.stormWarning;
    for(let i=0;i<32;i++){const a=i*Math.PI/16;dot(p.x+Math.sin(a)*r,g.standing(p)+.16,p.z+Math.cos(a)*r,.18,i%2?cream:berry,a,1.6);}
   }
   if(g.rootsActive){
    const at=along(p,g.cameraYaw,-1.26);
    for(let i=-2;i<=2;i++){const w=3-Math.abs(i);dot(at.x,g.standing(p)+3.42+i*.18,at.z,.19*w,i%2?blue:gold,phase,.23/w*4);}
   }
  }
  if(!g.inCave&&!g.flying&&!g.landing){
   for(const [i,q] of g.layout.gems.entries()){
    if(g.gems.has(i))continue;
    const d=distance(q,p),magnet=g.book.active===2?9:3.9;
    if(d>magnet)continue;
    for(let j=0;j<7;j++){
     const u=(t*1.65+j/7)%1;
     dot(q.x+(p.x-q.x)*u,g.standing(q)*(1-u)+g.standing(p)*u+1.05+.43*Math.sin(u*Math.PI),q.z+(p.z-q.z)*u,.09,blue,t);
    }
   }
   if(magi.sniff&&g.book.active===3){
    const a=Math.atan2(magi.sniff.x-p.x,magi.sniff.z-p.z);
    for(let i=0;i<6;i++){const at=along(p,a,2.9+i*.69);dot(at.x,g.standing(at)+.36,at.z,.12,cream,t+i,1.4);}
   }
  }
  if(t>=magi.birthday&&t-magi.birthday<1.6||g.mode==='won'){
   for(let i=0;i<32;i++){
    const a=i*.19635+t,r=g.mode==='won'?3.2:1.35;
    dot(p.x+Math.cos(a)*r,g.standing(p)+.28+((i*.31+t*1.65)%3),p.z+Math.sin(a)*r,.091,tones[i%8],a);
   }
  }
  m.visible=n>0;m.count=n;if(n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
 });
 return <instancedMesh ref={mesh} args={[boxGeometry,undefined,240]} visible={false} frustumCulled={false}><meshBasicMaterial toneMapped={false}/></instancedMesh>;
}

const door:Block[]=[
 {p:[.44,.88,0],s:[.86,1.76,.085],c:'#9f5834'},
 ...[.18,.87,1.56].map((y):Block=>({p:[.44,y,-.015],s:[.86,.098,.135],c:'#643a33'})),
 ...[-1,1].map((z):Block=>({p:[.74,.84,.098*z],s:[.105,.12,.12],c:gold})),
 {p:[.44,1.37,0],s:[.38,.36,.15],c:'#ffda91'}
];
function CabinDoor({game:g,x,y,z,turn}:{game:Game;x:number;y:number;z:number;turn:number}){
 const ref=useRef<T.Group>(null);
 useFrame((_,dt)=>{
  const angle=(g.mode!=='building'&&g.mode!=='craft'&&Math.hypot(x-g.player.x,z-g.player.z)<2.12||g.living.doorVisitor(x,z))?-Math.PI/2:0;
  ref.current!.rotation.y=T.MathUtils.damp(ref.current!.rotation.y,angle,12,dt);
 });
 return <group position={[x,y,z]} rotation-y={turn*Math.PI/2}><group position-x={-.44} ref={ref}><Cubes blocks={door}/></group></group>;
}
function HomeLife({game:g,calm}:Props){
 const field=g.craft.field(g),home=!g.inCave&&!g.desert?g.build.cells:null;
 const objects=useMemo(()=>{
  const parts=[...field.cells.filter(c=>[BASIN,DOOR,SAPLING,CROWN].includes(c.kind)),
   ...(home??[]).filter(c=>[BASIN,DOOR,SAPLING,CROWN].includes(c.kind)).map(c=>({...c,x:c.x+BUILD_LOT.x+.5,z:c.z+BUILD_LOT.z+.5}))];
  return {doors:parts.filter(c=>c.kind===DOOR),trees:parts.filter(c=>c.kind===SAPLING),jets:parts.filter(c=>c.kind===BASIN&&c.y>=2),cups:parts.filter(c=>c.kind===CROWN)};
 },[field.cells,home]);
 const mesh=useRef<T.InstancedMesh>(null),o=useMemo(()=>new T.Object3D(),[]),shade=useMemo(()=>new T.Color(),[]);
 useFrame(({camera})=>{
  const m=mesh.current!;let n=0;
  const t=g.meadowTime;
  const piece=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>{
   if(n>=384)return;
   o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(n,o.matrix);m.setColorAt(n++,shade.set(c));
  };
  for(const a of objects.trees){
   if(n>=370||Math.hypot(camera.position.x-a.x,camera.position.z-a.z)>55)continue;
   const h=(.3+g.book.growth*.27);
   piece(a.x,a.y+.84+h*.56,a.z,.22,1.3*h,.22,'#80432c');
   for(const s of [-1,1])piece(a.x+s*.36*h,a.y+.77+1.19*h,a.z,.81*h,.79*h,.91*h,s<0?'#84c443':'#54ad63');
   piece(a.x,a.y+.8+1.74*h,a.z,.97*h,.8*h,.94*h,'#b4e554');
   for(let i=0;i<5;i++)piece(a.x+Math.sin(5*i)*.56*h,a.y+.83+h*(1.49+.29*Math.sin(i)),a.z+.47*Math.cos(i)*h,.18*h,.2*h,.18*h,i%2?'#ff697a':'#ffe069');
  }
  for(const a of objects.jets){
   if(n>=350||Math.hypot(camera.position.x-a.x,camera.position.z-a.z)>55)continue;
   for(let i=0;i<25;i++){
    const u=(i/25+(calm?0:t*.83))%1,v=i%5*1.256;
    piece(a.x+Math.sin(v)*u*1.6,a.y+.86+Math.sin(u*Math.PI)*1.45-2*u*u,a.z+Math.cos(v)*u*1.6,.105,.15,.105,i%2?blue:cream);
   }
  }
  for(const a of objects.cups)for(const s of [-1,1])if(s===1?g.build.sunUnlocked:g.build.starUnlocked){
   piece(a.x+s*.9,a.y+.48+(calm?0:.15*Math.sin(t*2)),a.z,.53,.53,.53,s>0?gold:'#f64c93');
  }
  m.visible=n>0;m.count=n;if(n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
 });
 return <>{objects.doors.slice(0,48).map(a=><CabinDoor game={g} key={a.x+':'+a.y+':'+a.z} {...a} turn={a.turn??0}/>)}<instancedMesh ref={mesh} args={[boxGeometry,undefined,384]} frustumCulled={false} visible={false}><meshStandardMaterial roughness={.7}/></instancedMesh></>;
}
const guestDragon={...figure(0),sculpt:true};
export function MagicWorld({game,calm}:Props){
 const f=game.book.current??(game.magic.wind>0||game.mode==='won'?guestDragon:undefined);
 return <>{f&&<Puppet game={game} f={f} calm={calm}/>}
  {game.magic.structures.map(a=><QuickBuild game={game} a={a} key={a.id} calm={calm}/>)}
  <Wonders game={game} calm={calm}/><HomeLife game={game} calm={calm}/>
 </>;
}
