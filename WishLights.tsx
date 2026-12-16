import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {StoryMesh} from './storybookMesh';
import {halo} from './glowTextures';
import {badges} from './journey';

function circlet(){
 const b=new StoryMesh();
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=Math.sin(a)*.29,z=Math.cos(a)*.29;
  b.piece('cube',[x,0,z],[.13,.089,.056],'#ffc04c',0,a,0);
  if(i%2===0){
   b.piece('peak',[x,.096,z],[.083,.154,.067],'#ffda57',0,a,0);
   b.piece('gem',[x,.176,z],[.043,.056,.043],i%4?'#6cffff':'#fc78ab');
  }
 }
 b.piece('gem',[0,.035,.317],[.083,.109,.04],'#72fff1');
 return b.finish();
}
export function WolfCrown({game:g}:{game:Game}){
 const ref=useRef<T.Mesh>(null),shape=useMemo(circlet,[]);
 useEffect(()=>()=>shape.dispose(),[shape]);
 useFrame(({clock})=>{
  const m=ref.current!,t=g.calm?0:g.mode==='menu'?clock.elapsedTime:g.elapsed+g.portalTime;
  m.position.set(0,1.79+.045*Math.sin(t*2.35),.45);m.rotation.set(.04,.18*Math.sin(t*1.1),-.09);
 });
 return <mesh ref={ref} geometry={shape}><meshStandardMaterial vertexColors metalness={.24} roughness={.38} emissive="#ffc55e" emissiveIntensity={.26}/></mesh>;
}

// A single transparent batch for the trails, the celebratory rings and the fireflies.
export function WishLights({game:g,low}:{game:Game;low:boolean}){
 const ref=useRef<T.InstancedMesh>(null);
 const state=useMemo(()=>({o:new T.Object3D(),c:new T.Color(),light:halo(true)}),[]);
 useEffect(()=>()=>state.light.dispose(),[state]);
 useFrame(({camera,clock})=>{
  const m=ref.current!,{o,c}=state;m.visible=false;
  const won=g.mode==='won',menu=g.mode==='menu',t=g.calm?1:menu?clock.elapsedTime:g.elapsed+g.portalTime;
  if(!menu&&!won&&g.mode!=='playing'||g.flying||g.inCave||g.landing)return;
  let n=0;
  const dot=(x:number,y:number,z:number,r:number,color:string)=>{
   if(n>=192)return;
   o.position.set(x,y,z);o.quaternion.copy(camera.quaternion);o.rotateZ(t*.34+x);
   o.scale.setScalar(r);o.updateMatrix();m.setMatrixAt(n,o.matrix);m.setColorAt(n++,c.set(color));
  };
  if(menu){
   for(let i=0;i<(low?22:40);i++){
    const a=2.4*i,x=Math.sin(a)*(2.1+i%6*.59),z=9.4+Math.cos(a)*2.1;
    dot(x+.21*Math.sin(t+i),.35+(i*3.79)%4.4+.22*Math.sin(t*.6+i),z,.115+.135*(.5+.5*Math.sin(i+t*2)),i%3?'#ffe272':'#71fff7');
   }
  }
  if(!menu&&!won&&g.guide.until>g.elapsed){
   const path=g.guide.path;
   for(let i=0;i<Math.min(path.length,14);i++){
    const p=path[i],v=.5+.5*Math.cos(t*4-i*.96);
    dot(p.x,g.standing(p)+.43+.18*v,p.z,.18+.37*v,i%3?'#ffe876':'#fffed6');
   }
  }
  if(!g.calm&&g.journey.remaining>0&&!menu&&!won){
   const u=4.4-g.journey.remaining;
   for(let i=0;i<26;i++){
    const a=i*Math.PI/13+t*.91;
    dot(g.player.x+Math.sin(a)*1.47,g.standing(g.player)+.3+(u*1.6+i*.035)%3.2,g.player.z+Math.cos(a)*1.47,.36,badges[g.journey.fresh].color);
   }
  }
  if(!g.calm&&!menu){
   const total=low?24:44;
   const burst=(x:number,y:number,z:number,age:number,index:number)=>{
    if(age<0||age>2.65)return;
    const u=age/2.65,r=(1-(1-u)**3)*(won?2.45:1.55);
    for(let i=0;i<total;i++){
     const a=i/total*Math.PI*2+index*.8,v=i%2?r:r*.73;
     dot(x+v*Math.sin(a),y+v*Math.cos(a)-1.4*u*u,z+Math.sin(a*4)*v*.43,(1-u)*.74+.04,i%4===0?'#fffbd2':['#ff89c2','#ffcf4c','#65fff7'][index%3]);
    }
   };
   if(won){
    const p=g.layout.chest;
    for(let i=0;i<6;i++)burst(p.x+(i%2?1:-1)*(2.4+i%3*.69),g.floor(p)+4.4+(i%3)*.84,p.z-1.6,g.portalTime-.38-i*.92,i);
   }else g.shrinePulse.forEach((v,i)=>{if(v>4.5){
    const p=g.layout.shrines[i];
    burst(p.x,g.floor(p)+3.6,p.z,8-v-.22,i);
   }});
  }
  m.count=n;m.visible=n>0;
  if(n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
 });
 return <instancedMesh ref={ref} args={[undefined,undefined,192]} frustumCulled={false} visible={false}>
  <planeGeometry/><meshBasicMaterial map={state.light} transparent blending={T.AdditiveBlending} depthWrite={false} toneMapped={false}/>
 </instancedMesh>;
}
