import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {CanvasTexture,Mesh,BufferGeometry,MeshBasicMaterial,SRGBColorSpace,Vector3} from 'three';
import type {Game} from './game';
import {surfacePlane} from './walkSurface';
import {compassMark} from './compassMark';

// A single illuminated inlay. A dark enamel border keeps the gold legible
// on pale sand and bright cobbles without a second outline or glow pass.
function enamel(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const pen=canvas.getContext('2d')!;
 pen.lineJoin='round';
 const gold=pen.createLinearGradient(64,14,64,114);
 gold.addColorStop(0,'#fffde4');gold.addColorStop(.52,'#ffde72');gold.addColorStop(1,'#efa242');
 for(const path of ['M64 11 L111 72 L64 52 L17 72 Z','M64 69 L102 86 L64 104 L26 86 Z']){
  const shape=new Path2D(path);
  pen.shadowColor='#ffbf44';pen.shadowBlur=10;
  pen.strokeStyle='#49321b';pen.lineWidth=7;pen.stroke(shape);
  pen.shadowBlur=0;pen.fillStyle=gold;pen.fill(shape);
  pen.strokeStyle='#fff4c2';pen.lineWidth=2;pen.stroke(shape);
 }
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;
 return map;
}

export function TrailCompass({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const ref=useRef<Mesh<BufferGeometry,MeshBasicMaterial>>(null);
 const map=useMemo(enamel,[]);
 useEffect(()=>()=>map.dispose(),[map]);
 const up=useMemo(()=>new Vector3(0,1,0),[]);
 const normal=useMemo(()=>new Vector3(),[]);
 useFrame(()=>{
  const mark=ref.current!;
  mark.visible=false;
  if(game.freePlay||game.mode!=='playing'||game.flying||game.landing||game.chimes.shot||game.dragon.shot)return;
  // The collision-safe paw trail takes precedence over a direct bearing.
  if(!game.inCave&&game.guide.until>game.elapsed&&game.guide.path.length)return;
  const bell=game.chimes.target(game);
  const target=game.dragon.nearby(game)?game.dragon.target(game):
   game.chimes.active&&!game.inCave&&Math.hypot(bell.x-game.player.x,bell.z-game.player.z)<21?bell:game.target();
  const p=compassMark(game.player,target);
  if(!p)return;
  const floor=surfacePlane(game,p,low);
  mark.visible=true;
  mark.position.set(p.x,floor.y+.16,p.z);
  mark.quaternion.setFromUnitVectors(up,normal.set(-floor.dx,1,-floor.dz).normalize());
  mark.rotateY(p.yaw);
  mark.rotateX(-Math.PI/2);
  mark.material.opacity=calm?.94:.89+.1*Math.sin(game.elapsed*3);
 });
 return <mesh ref={ref} visible={false}>
  <planeGeometry args={[1.06,1.42]}/>
  <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false}/>
 </mesh>;
}
