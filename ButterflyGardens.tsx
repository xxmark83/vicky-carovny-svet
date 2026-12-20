import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {StoryMesh} from './storybookMesh';
import {distance} from './map';
import {bloomTime,gardens} from './butterflies';
import type {Game} from './game';

const tau=2*Math.PI;
function craft(desert:boolean){
 const base=new StoryMesh(),petal=new StoryMesh(),wing=new StoryMesh();
 const gold='#ffd676',ink=desert?'#862648':'#213776',tip=desert?'#ff8141':'#5afff2';
 for(let i=0;i<12;i++){
  const a=tau*i/12;
  base.piece('stone',[Math.cos(a)*1.13,.09,Math.sin(a)*1.13],[.355,.23,.35],
   i%2?desert?'#b66a55':'#446776':desert?'#f7b76b':'#7998a4',0,-a);
  base.leaf([0,.16,0],a,1.33,.18+.14*(i%3),.31,i%2?'#218a70':'#8aca6f',.36);
  if(i%2===0)base.piece('gem',[Math.cos(a)*1.16,.41,Math.sin(a)*1.16],[.09,.22,.09],gold);
 }
 base.piece('rod',[0,.47,0],[.15,1,.15],'#288965');
 base.piece('round',[0,.99,0],[.29,.21,.29],gold);
 petal.leaf([0,0,0],0,1.05,.15,.415,tip,.06);
 petal.leaf([.02,.04,0],0,.7,.2,.24,desert?'#ffe196':'#efffff',.04);
 petal.piece('gem',[.79,.205,0],[.19,.06,.085],gold);
 // Bake both lobes, the vein and the eyespot of a single hinged wing.
 for(const upper of [false,true]){
  const y=upper?.235:-.106,s=upper?1:.73;
  wing.piece('stone',[.39*s,y,0],[.445*s,.26*s,.052],ink,0,0,upper?.64:-.53);
  wing.piece('stone',[.38*s,y,.005],[.37*s,.21*s,.065],tip,0,0,upper?.64:-.53);
  wing.piece('gem',[.49*s,y+(upper?.1:-.035),0],[.107,.11,.08],gold);
  wing.beam([.012,0,.052],[.51*s,y,.052],.017,ink);
 }
 wing.piece('gem',[0,.065,0],[.05,.28,.05],ink);
 wing.beam([0,.25,0],[.122,.41,0],.014,gold);
 return {base:base.finish(),petal:petal.finish(),wing:wing.finish(),o:new T.Object3D()};
}

export function ButterflyGardens({game:g,calm,low}:{game:Game;calm:boolean;low:boolean}){
 const root=useRef<T.Group>(null),base=useRef<T.InstancedMesh>(null),petals=useRef<T.InstancedMesh>(null);
 const wings=useRef<T.InstancedMesh>(null),lights=useRef<T.InstancedMesh>(null);
 const kit=useMemo(()=>craft(g.desert),[g.desert]);
 useEffect(()=>()=>{kit.base.dispose();kit.petal.dispose();kit.wing.dispose();},[kit]);
 useFrame(({camera})=>{
  const q=g.butterflies,sites=gardens(g),t=g.elapsed,age=t-q.at;
  const i=sites.findIndex(({bud})=>distance(g.player,bud)<29);
  const show=i!==-1;
  const companion=q.complete&&!g.flying&&!g.landing&&!g.dragon.shot&&!g.chimes.shot&&!g.lilies.shot&&!g.trail.shot;
  root.current!.visible=!g.inCave&&(show||companion);
  if(!root.current!.visible)return;
  base.current!.visible=petals.current!.visible=show;
  const {o}=kit;
  let w=0,l=0;
  function sparkle(x:number,y:number,z:number,r:number){
   o.position.set(x,y,z);o.scale.set(r,r*2,r);o.rotation.set(0,t,0);o.updateMatrix();
   lights.current!.setMatrixAt(l++,o.matrix);
  }
  function butterfly(x:number,y:number,z:number,s:number,phase:number){
   const angle=Math.atan2(camera.position.x-x,camera.position.z-z);
   const fold=.49+.47*Math.sin(phase*(calm?2:11));
   o.position.set(x,y,z);o.scale.setScalar(s);
   for(const side of [-1,1]){
    o.rotation.set(.08,angle+(side<0?Math.PI-fold:fold),side*.16*Math.sin(phase*3),'YXZ');
    o.updateMatrix();wings.current!.setMatrixAt(w++,o.matrix);
   }
  }
  if(show){
   const {start,bud}=sites[i],y=g.standing(bud),ground=g.standing(start);
   const open=!!(q.found&(1<<i)),dancing=open&&q.opened===i&&age<bloomTime;
   const mix=!open?0:dancing?T.MathUtils.smoothstep(age,0,.86):1;
   const blooms=open?4:1;
   base.current!.count=blooms;petals.current!.count=14*blooms;
   for(let flower=0;flower<blooms;flower++){
    const angle=flower*tau/3+.22;
    const x=bud.x+(flower?1.94*Math.cos(angle):0),z=bud.z+(flower?1.94*Math.sin(angle):0);
    const floor=flower?g.standing({x,z}):y;
    const size=flower?.48*(dancing?T.MathUtils.smoothstep(age-.45*flower,.58,1.41):1):1;
    o.position.set(x,floor,z);o.rotation.set(0,0,0);o.scale.setScalar(size);o.updateMatrix();
    base.current!.setMatrixAt(flower,o.matrix);
   for(let j=0;j<14;j++){
    const a=j*tau/7+(j<7?0:.45);
    o.position.set(x,floor+size*(.89+(j<7?0:.05)),z);
    const lift=j<7?.06:.51;
    o.rotation.set(0,a,1.35+(lift-1.35)*mix+(calm?0:.045*Math.sin(t*2+a)),'YXZ');
    o.scale.setScalar(size*(j<7?1.18:.82));
    o.updateMatrix();petals.current!.setMatrixAt(flower*14+j,o.matrix);
   }
   }
   base.current!.instanceMatrix.needsUpdate=true;petals.current!.instanceMatrix.needsUpdate=true;
   const guiding=q.guiding===i;
   if(!open){
    const u=guiding?T.MathUtils.smoothstep(t-q.started,0,3.8):0;
    const x=T.MathUtils.lerp(start.x,bud.x,u),z=T.MathUtils.lerp(start.z,bud.z,u);
    const h=T.MathUtils.lerp(ground,y,u)+1.92+.48*u;
    const flight=calm?0:Math.sin(t*2.7)*.21;
    butterfly(x+flight,h+flight,z,.68,t);
    for(let k=0;k<4;k++){
     const a=k*tau/4+t;
     sparkle(x+flight+.115*Math.sin(a),h+flight-.06,z+.115*Math.cos(a),.067);
    }
    for(let k=0;k<(guiding?12:6);k++){
     const a=t*1.65+k*2.4,f=guiding?(k/12+t*.31)%1:0;
     const xx=T.MathUtils.lerp(start.x,bud.x,f),zz=T.MathUtils.lerp(start.z,bud.z,f);
     sparkle(xx+.4*Math.sin(a),T.MathUtils.lerp(ground,y,f)+.65+.54*Math.cos(a),zz+.4*Math.cos(a),.046);
    }
   }else{
    const n=dancing&&!calm?(low?5:9):2;
    for(let j=0;j<n;j++){
     const a=t*(calm?.45:1.75)+j*tau/n;
     const flight=dancing?Math.sin(Math.PI*age/bloomTime):0;
     const r=(.74+(calm?0:flight*1.7))*mix;
     butterfly(bud.x+r*Math.sin(a),y+1+mix*(.87+.28*Math.sin(2*a)+flight*(calm?.35:1.38)),bud.z+r*Math.cos(a),.34*mix,t+j*.57);
    }
    if(dancing&&age<1)for(let k=0;k<4;k++){
     const a=k*tau/4+t;
     sparkle(bud.x+.14*Math.sin(a),y+2.35-1.34*age,bud.z+.14*Math.cos(a),.079);
    }
    for(let j=0;j<12;j++){
     const f=(t*.49+j*.369)%1,a=j*4+t;
     sparkle(bud.x+Math.sin(a),y+.5+f*2.15,bud.z+Math.cos(a),Math.sin(Math.PI*f)*.047);
    }
   }
  }
  if(companion){
   butterfly(g.wolf.x+.62*Math.cos(t*2),g.floor(g.wolf)+1.64+.12*Math.sin(t*3),g.wolf.z+.47*Math.sin(t*2),.255,t);
  }
  wings.current!.count=w;lights.current!.count=l;
  if(w)wings.current!.instanceMatrix.needsUpdate=true;
  if(l)lights.current!.instanceMatrix.needsUpdate=true;
 });
 return <group ref={root} visible={false}>
  <instancedMesh ref={base} args={[kit.base,undefined,4]} frustumCulled={false} receiveShadow><meshStandardMaterial side={T.DoubleSide} vertexColors roughness={.84}/></instancedMesh>
  <instancedMesh ref={petals} args={[kit.petal,undefined,56]} frustumCulled={false}>
   <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.6} emissive={g.desert?'#682816':'#114463'}/>
  </instancedMesh>
  <instancedMesh ref={wings} args={[kit.wing,undefined,20]} frustumCulled={false}>
   <meshBasicMaterial vertexColors side={T.DoubleSide} toneMapped={false}/>
  </instancedMesh>
  <instancedMesh ref={lights} args={[undefined,undefined,16]} frustumCulled={false}>
   <octahedronGeometry/><meshBasicMaterial color="#ffe884" toneMapped={false}/>
  </instancedMesh>
 </group>;
}
