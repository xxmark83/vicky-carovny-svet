import {pondWake} from './pondWake';
import {atmosphereForWorld} from './weather';
import {reflectionLayer} from './MirrorSource';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Frustum,Matrix4,Mesh,Object3D} from 'three';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {dot,normalView,positionViewDirection,positionWorld,reflector,screenUV,sin,smoothstep,uniform,uv,vec2} from 'three/tsl';
import {activePond,mirrors} from './pondLight';
import type {Game} from './game';
import type {Profile} from './graphics';

// Only the nearest visible horizontal pool gets a second view. The whole
// vertical curtain remains in the source scene and can reflect in its pool.
function Mirror({game,scale}:{game:Game;scale:number}){
 const surface=useRef<Mesh>(null);
 const state=useMemo(()=>{
  const plane=new Object3D();
  plane.rotation.x=-Math.PI/2;
  const image=reflector({target:plane,resolutionScale:scale,bounces:false});
  const time=uniform(0),storm=uniform(0),strength=uniform(0),{x,z}=positionWorld;
  const swell=sin(z.mul(3.2).add(x.mul(1.64)).sub(time.mul(1.27)));
  const chop=sin(z.mul(11.9).sub(x.mul(.76)).add(swell.mul(2.4)).sub(time.mul(2.7)));
  const streak=sin(x.mul(4.6).add(z.mul(.87)).add(time.mul(.93)));
  const wake=pondWake(time);
  const offset=vec2(streak.mul(.0021),chop.mul(.005).add(swell.mul(.0035)).add(wake.value.mul(.019))).mul(storm.mul(.94).add(1));
  image.uvNode=screenUV.flipX().add(offset).clamp(.002,.998);
  const material=new MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false});
  const fresnel=dot(normalView,positionViewDirection).abs().clamp(0,1).oneMinus().pow(3);
  const edge=uv().oneMinus().min(uv());
  const mask=smoothstep(0,.045,edge.x).mul(smoothstep(0,.085,edge.y));
  material.colorNode=image.rgb;
  material.opacityNode=mask.mul(strength).mul(fresnel.mul(.58).add(.31).add(chop.mul(.03)));
  return {material,image,plane,time,storm,wake,strength,frustum:new Frustum(),matrix:new Matrix4()};
 },[scale]);
 useEffect(()=>()=>{state.material.dispose();state.image.dispose();},[state]);
 useFrame(({camera})=>{
  const mesh=surface.current!;
  if(game.mode==='menu'||game.mode==='building'||game.flying){mesh.visible=false;return;}
  state.image.reflector.getVirtualCamera(camera).layers.set(reflectionLayer);
  state.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  state.frustum.setFromProjectionMatrix(state.matrix,camera.coordinateSystem);
  const {selected,weight}=activePond(camera.position,state.frustum);
  mesh.visible=selected>=0;
  if(!mesh.visible)return;
  const p=mirrors[selected];
  state.time.value=game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  state.wake.update(game);
  state.storm.value=atmosphereForWorld(game).rain;
  state.strength.value=weight*(1-state.storm.value*.27);
  state.plane.position.set(p.x,p.y,p.z);
  state.plane.updateMatrixWorld();
  mesh.position.set(p.x,p.y+.008,p.z);
  mesh.scale.set(p.w,p.d,1);
 });
 return <>
  <hemisphereLight layers-mask={1<<reflectionLayer} args={['#fff6dd','#a9c5e1',2.55]}/>
  <mesh ref={surface} rotation-x={-Math.PI/2} visible={false} renderOrder={1} material={state.material}><planeGeometry/></mesh></>;
}
export function PondMirror({game,profile}:{game:Game;profile:Profile}){
 const native=useThree(s=>s.gl.domElement.dataset.renderer==='WebGPU');
 const scale=profile==='cinematic'?.65:profile==='ultra'?.42:profile==='high'?.3:0;
 return native&&scale>0?<Mirror game={game} scale={scale}/>:null;
}
