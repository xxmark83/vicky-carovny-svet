import {useParty} from './partyModels';
import {treasures} from './dreamCatalog';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {finishColor,noteCode,musical,pattern} from './paint';
import {BUILD_KINDS,BUILD_LOT,type BuildCell} from './building';
import type {Game} from './game';
import {boxGeometry,Cubes} from './Voxel';
import type {Block} from './world';
import {surfacePlane} from './walkSurface';

const rainbow=['#ff6288','#ffac54','#ffe166','#84ef88','#44e3ed','#b587ff','#ff8bef'];
const axe:Block[]=[
 {p:[0,.48,0],s:[.132,1.25,.148],c:'#a15e32'},
 {p:[0,.04,0],s:[.16,.33,.18],c:'#553046'},
 {p:[0,.21,0],s:[.18,.08,.2],c:'#ffc055'},
 {p:[0,1.08,0],s:[.3,.32,.28],c:'#ffb83c'},
 {p:[0,1.11,.16],s:[.15,.16,.08],c:'#fff8af'}
];
for(const side of [-1,1])for(let i=0;i<5;i++){
 axe.push({p:[side*(.21+.116*i),1.08-.019*i*i,0],s:[.16,.25-.02*i,.19],c:'#0f5a78'},
  {p:[side*(.21+.116*i),1.15-.019*i*i,.018],s:[.15,.145-.016*i,.21],c:i===4?'#fafcca':i%2?'#55e4eb':'#99fff5'});
}
const symbols=[
 ['0110110','1111111','1111111','0111110','0011100','0001000'],
 ['0001000','0011100','1111111','0111110','0011100','0110110'],
 ['0011111','0011111','0010001','0010001','0010011','1110011','1110000'],
 ['1100011','1110111','0111110','0011100','0111110','0100010']
].map(rows=>rows.flatMap((row,j)=>[...row].flatMap((v,i)=>v==='1'?[[i-3,3-j]]:[])));
const obj=new T.Object3D(),color=new T.Color(),tip=new T.Vector3();
export function WorkshopMagic({game,calm,meadow=false,sites}:{game:Game;calm:boolean;meadow?:boolean;sites?:BuildCell[]}){
 const parts=useRef<T.InstancedMesh>(null),pulse=useRef<T.Mesh>(null),pick=useRef<T.Group>(null),hover=useRef<T.Mesh>(null);
 const hand=useRef<HTMLElement|null>(null),reward=useRef<T.Group>(null);
 const prizeBlocks=useMemo(()=>rainbow.map((c,i):Block=>({p:[0,.48-i*.16,0],s:[1.1,.162,1.1],c})),[]);
 const b=game.build,c=game.craft,field=c.field(game),state=meadow?b:c;
 const toolModel=useParty('pick'),relic=useParty(state.flash?.prize&&game.book.count?treasures[game.book.count-1]:null);
 const x0=meadow?BUILD_LOT.x+.5:0,z0=meadow?BUILD_LOT.z+.5:0;
 const first=useMemo(()=>{
  if(meadow)return {x:9,z:8};
  let best=Infinity,cell:BuildCell|undefined;
  for(const p of sites??[]){
   const d=(p.x-game.player.x+Math.sin(c.yaw)*3)**2+(p.z-game.player.z+Math.cos(c.yaw)*3)**2;
   if(d<best){best=d;cell=p;}
  }
  return cell;
 },[meadow,game,c,sites,c.yaw]);
 useEffect(()=>()=>{if(hand.current)hand.current.style.visibility='hidden';},[]);
 useFrame(({camera,clock,size})=>{
  const now=performance.now();
  const key=state.music.step(meadow?b.cells:field.cells,now);
  if(key){
   game.soundQueue.emit('construct',noteCode(key.finish!));
   state.flash={...key,at:now,remove:false};
  }
  const f=state.flash,mesh=parts.current!,r=pulse.current!,tool=pick.current!,tile=hover.current!;
  const t=f?(now-f.at)/(f.prize||f.design!==undefined?1450:f.size&&f.size>8?1020:710):2;
  const helping=!!first&&!(meadow?b.cells.length+b.pits.length:field.cells.length+field.pits.length)&&
   !state.preview.length&&!state.erase&&!state.fill&&!state.flash&&!(meadow?b:field).history.length&&
   (meadow?b.brush==='block'&&!b.plan&&!b.pan.x&&!b.pan.z:c.tool==='block'&&!c.focus);
  const target=state.hover??(helping?first:null);
  tile.visible=!!target&&!state.preview.length;
  if(!hand.current?.isConnected)hand.current=document.getElementById('first-block-hand');
  if(hand.current)hand.current.style.visibility='hidden';
  if(target&&tile.visible){
   const x=x0+target.x,z=z0+target.z;
   const cell=state.hover;
   const hit=cell&&state.erase&&(meadow?b.at(cell):field.at(cell));
   const y=hit?hit.y+1:cell&&!state.erase&&!state.fill&&cell.y>0&&!meadow&&cell.y>game.floor(target)+.5?
    cell.y:meadow?cell?.y??0:surfacePlane({inCave:game.inCave,desert:game.desert},target,false).y;
   tile.position.set(x,y+.122,z);
   tile.scale.setScalar(calm?1:1+.055*Math.sin(clock.elapsedTime*5));
   (tile.material as T.MeshBasicMaterial).color.set(state.erase?'#ff9b43':state.fill?'#8effc1':'#fff496');
   if(helping&&!state.hover&&hand.current){
    tip.set(x,y+.16,z).project(camera);
    if(Math.abs(tip.x)<.84&&tip.y>-.51&&tip.y<.63&&tip.z<1){
     const el=hand.current;
     el.style.transform='translate3d('+Math.round((tip.x+1)*size.width*.5)+'px,'+Math.round((1-tip.y)*size.height*.5)+'px,0)';
     el.style.visibility='visible';
    }
   }
  }
  const star=reward.current!;star.visible=tool.visible=mesh.visible=r.visible=false;
  if(!f||t>=1||t<0)return;
  const x=x0+f.x,z=z0+f.z,y=f.dig?(meadow?.05:surfacePlane({inCave:game.inCave,desert:game.desert},f,false).y)+.1:f.y+.65;
  const big=f.design!==undefined||f.prize||!!f.size&&f.size>8;
  const painted=f.finish!==undefined&&!f.remove,dyed=painted?finishColor(f.finish!):'';
  const stamped=painted&&pattern(f.finish!)!==0;
  if(f.prize&&!calm){
   star.visible=true;star.position.set(x,y+.75+Math.sin(t*2.35)*1.95,z);
   star.rotation.set(.18+Math.sin(t*6)*.16,t*Math.PI*2,.23);
   star.scale.setScalar(Math.min(1,t*5,(1-t)*5)*1.14);
  }
  const s=Math.min(1,(now-f.at)/480);
  if(s<1){
   r.visible=true;r.position.set(x,y+.047,z);
   r.scale.setScalar(calm?.64:(.1+.94*Math.sqrt(s))*(big?1.8:1));
   const m=r.material as T.MeshBasicMaterial;m.opacity=(1-s)*.95;m.color.set(dyed||(f.remove&&!f.prize?f.kind>=36?'#78ffef':'#ffbc69':'#fff898'));
  }
  if(calm)return;
  if(f.remove&&s<.91){
   tool.visible=true;tool.position.set(x,y+.24,z);tool.quaternion.copy(camera.quaternion);
   tool.rotateZ(-.62+1.65*Math.sin(Math.min(1,s*1.53)*Math.PI*.83));
   tool.scale.setScalar(Math.min(1,s*15,(.91-s)*6)*1.05);
  }
  // A short pixel heart, star or note rises from the actual painted cell.
  // The same instanced pool covers sparkles and symbols, including playback.
  mesh.visible=true;
  const butterfly=f.design===2;
  const glyph=butterfly?symbols[3]:f.design!==undefined?symbols[1]:stamped?symbols[musical(f)?2:pattern(f.finish!)===1?0:1]:null;
  mesh.count=glyph?glyph.length+12:big?48:f.remove?32:19;
  for(let i=0;i<mesh.count;i++){
   if(glyph&&i<glyph.length){
    const [u,v]=glyph[i],scale=(.105+.065*Math.min(1,t*5))*Math.min(1,(1-t)*4);
    const flap=butterfly?.7+.3*Math.cos(t*28):1;
    obj.position.set(u*scale*flap,v*scale,0).applyQuaternion(camera.quaternion);
    obj.position.x+=x+(butterfly?Math.sin(t*7)*.8:0);obj.position.y+=y+1+1.6*t;obj.position.z+=z;
    obj.quaternion.copy(camera.quaternion);obj.scale.setScalar(scale*1.04);obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(v>=1?'#fffbd6':butterfly?'#ff8fd1':f.design!==undefined?'#ffbf35':dyed));continue;
   }
   const k=i%7,a=i*2.3999,age=Math.max(0,(t-.017*k)/(1-.017*k));
   if(f.remove&&!big&&i%4!==0){
    // Splinters tumble end over end. Rock chips have one short rebound.
    const timber=(f.kind===1||f.kind>=36)&&!f.dig,stone=(f.kind===2||f.kind===7)&&!f.dig;
    const u=Math.min(1,age/.66),bounce=Math.max(0,(age-.66)/.34);
    const arc=4*u*(1-u)*(.34+k*.093)+4*bounce*(1-bounce)*(stone?.23:.065);
    const r=(.14+u*(.65+k*.086)+bounce*.17)*(f.dig?.8:1);
    const scale=(.078+i%5*.021)*Math.min(1,age*16,(1-age)*4);
    obj.position.set(x+Math.cos(a)*r,y+arc-u*(f.dig?.04:.49),z+Math.sin(a)*r);
    obj.rotation.set(a+u*7,age*9,a+u*(timber?12:6));
    obj.scale.set(scale*(timber?2.36:1),scale*(timber?.44:.88),scale*(timber?.48:.93));
    obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
    mesh.setColorAt(i,color.set(f.dig?'#9b5836':BUILD_KINDS[f.kind].color).multiplyScalar(.69+k*.14));
    continue;
   }
   const radius=(.12+age*(1.15+k*.134))*(big?1.85:.82);
   const arc=4*age*(1-age)*(big?1.5+k*.33:.63+k*.127);
   const turn=big&&i%2===0?a+age*3.1:a;
   obj.position.set(x+Math.cos(turn)*radius,y+arc+(big?.65*age:0),z+Math.sin(turn)*radius);
   const scale=(1-age*age)*(.08+.022*(i%4))*(big?1.32:1);
   obj.scale.set(scale,scale*(i%3===0?1.7:1),scale*(big?.47:1));obj.rotation.set(a+age*8,age*9,a-age*6);obj.updateMatrix();
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(dyed?i%3?dyed:'#fffac7':big||f.kind===25?rainbow[k]:i%3===1?'#fff5b0':i%3===2?'#ffb325':f.dig?'#9b5736':BUILD_KINDS[f.kind].color));
  }
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 });
 return <>
  <group ref={reward} visible={false}>
   {relic?<primitive object={relic.scene} dispose={null} scale={1.42} position-y={-.64}/>:<><Cubes blocks={prizeBlocks} castShadow={false}/>
   <mesh position={[0,.59,0]} rotation-x={-Math.PI/2}><circleGeometry args={[.28,4]}/><meshBasicMaterial color="#fff4ab" toneMapped={false}/></mesh></>}
  </group>
  <mesh ref={hover} visible={false} rotation={[-Math.PI/2,0,Math.PI/4]} renderOrder={4}>
   <ringGeometry args={[.604,.689,4]}/><meshBasicMaterial transparent opacity={.95} depthWrite={false} toneMapped={false}/>
  </mesh>
  <group ref={pick} visible={false}><group position={[.57,.14,0]} rotation-z={.12}>{toolModel?<primitive object={toolModel.scene} scale={1.48} position-y={-.19} dispose={null}/>:<Cubes blocks={axe} castShadow={false}/>}</group></group>
  <mesh ref={pulse} visible={false} rotation-x={-Math.PI/2}><ringGeometry args={[.9,1,36]}/><meshBasicMaterial transparent depthWrite={false} toneMapped={false}/></mesh>
  <instancedMesh ref={parts} args={[boxGeometry,undefined,48]} frustumCulled={false} visible={false}><meshBasicMaterial toneMapped={false}/></instancedMesh>
 </>;
}
