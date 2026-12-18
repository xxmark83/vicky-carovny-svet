import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {distance} from './map';
import {halo} from './glowTextures';

// An eight-sided table, alternating crown facets, bright girdle and deep pavilion.
export function cutStone(){
 const p:number[]=[],c:number[]=[];
 const facet=(a:number[],b:number[],d:number[],hex:string,l=1)=>{
  p.push(...a,...b,...d);
  const rgb=new T.Color(hex).multiplyScalar(l).toArray();
  c.push(...rgb,...rgb,...rgb);
 };
 const pt=(i:number,r:number,y:number)=>[r*Math.cos(i*Math.PI/4),y,r*Math.sin(i*Math.PI/4)];
 for(let i=0;i<8;i++){
  const a=pt(i,.51,.11),b=pt(i+1,.51,.11),u=pt(i+.5,.28,.37),v=pt(i+1.5,.28,.37);
  const lo=pt(i,.51,.065),next=pt(i+1,.51,.065);
  facet(a,b,u,i%2?'#11d7ff':'#8afaff',1.45);
  facet(u,v,b,i%3?'#19a4ff':'#ecffff',1.42);
  facet(u,v,[0,.37,0],'#8affff',1.58);
  facet(a,b,lo,'#e1ffff',1.85);facet(b,lo,next,'#bcffff',1.85);
  facet(lo,next,[0,-.61,0],['#1465ee','#10caff','#09ecff','#1989ff'][i%4],1.27);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.computeVertexNormals();
 return g;
}

export function JewelTrail({game}:{game:Game}){
 const gems=useRef<T.InstancedMesh>(null),glow=useRef<T.InstancedMesh>(null);
 const spark=useRef<T.InstancedMesh>(null),rings=useRef<T.InstancedMesh>(null);
 const count=game.layout.gems.length;
 const kit=useMemo(()=>({stone:cutStone(),o:new T.Object3D(),soft:halo(),star:halo(true)}),[]);
 useEffect(()=>()=>{kit.soft.dispose();kit.star.dispose();kit.stone.dispose();},[kit]);
 useFrame(({camera,clock})=>{
  const {o}=kit,t=clock.elapsedTime,robot=game.book.active===2;
  let n=0;
  for(let i=0;i<count;i++){
   if(game.gems.has(i))continue;
   const p=game.layout.gems[i],d=distance(game.player,p),floor=game.floor(p);
   const pull=game.flying||game.inCave||game.landing?0:.86*T.MathUtils.clamp(1-(d-(robot?7.2:1.65))/(robot?3:1.35),0,1);
   const x=p.x+(game.player.x-p.x)*pull,z=p.z+(game.player.z-p.z)*pull;
   const base=floor+(pull?(game.floor(game.player)-floor)*pull:0);
   const y=base+1.2+Math.sin(t*2+p.z)*.22;
   o.position.set(x,y,z);o.rotation.set(0,t+i,0);o.scale.setScalar(1);
   o.updateMatrix();gems.current!.setMatrixAt(n,o.matrix);
   o.quaternion.copy(camera.quaternion);o.scale.setScalar(2.6+.2*Math.sin(t*2+i));
   o.updateMatrix();glow.current!.setMatrixAt(n,o.matrix);
   o.translateX(.26*Math.sin(t*2+i));o.translateY(.28);o.translateZ(.42);
   o.scale.setScalar(.23+.82*Math.max(0,Math.cos(t*3+i*2))**8);
   o.updateMatrix();spark.current!.setMatrixAt(n,o.matrix);
   o.position.set(x,base+.09,z);o.rotation.set(-Math.PI/2,0,0);o.scale.setScalar(1-pull);
   o.updateMatrix();rings.current!.setMatrixAt(n,o.matrix);
   n++;
  }
  for(const holder of [gems,glow,spark,rings]){
   const batch=holder.current!;batch.count=n;batch.visible=n>0;
   if(n){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();}
  }
 });
 return <>
  <instancedMesh ref={gems} args={[kit.stone,undefined,count]}><meshBasicMaterial vertexColors side={T.DoubleSide}/></instancedMesh>
  <instancedMesh ref={glow} args={[undefined,undefined,count]}><planeGeometry/><meshBasicMaterial map={kit.soft} color="#17dfff" transparent opacity={.45} blending={T.AdditiveBlending} depthWrite={false}/></instancedMesh>
  <instancedMesh ref={spark} args={[undefined,undefined,count]}><planeGeometry/><meshBasicMaterial map={kit.star} transparent blending={T.AdditiveBlending} depthWrite={false}/></instancedMesh>
  <instancedMesh ref={rings} args={[undefined,undefined,count]}><ringGeometry args={[.68,.735,28]}/><meshBasicMaterial color="#7bffff" transparent opacity={.72} depthWrite={false}/></instancedMesh>
 </>;
}
