import {pondWake} from './pondWake';
import {atmosphereForWorld} from './weather';
import {reflectionLayer} from './MirrorSource';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Frustum,Matrix4,Mesh,Object3D} from 'three';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {dot,normalView,positionViewDirection,positionWorld,reflector,screenUV,sin,smoothstep,uniform,uv,vec2,vec3} from 'three/tsl';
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
  // Foreshortening compresses the reflected ripples at grazing angles.
  // Leave the far bank readable and break up the surface under the ducks.
  const facing=dot(normalView,positionViewDirection).abs().clamp(0,1);
  const amplitude=storm.mul(.91).add(.67).mul(facing.mul(.79).add(.58));
  const cross=sin(x.mul(7.23).add(z.mul(2.07)).sub(time.mul(1.64)).add(streak));
  const offset=vec2(streak.mul(.0017).add(cross.mul(.0012)).add(wake.value.mul(.008)),
   chop.mul(.0041).add(swell.mul(.003)).add(cross.mul(.0012)).add(wake.value.mul(.022))).mul(amplitude);
  image.uvNode=screenUV.flipX().add(offset).clamp(.002,.998);
  const material=new MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false});
  const fresnel=facing.oneMinus().pow(3);
  const edge=uv().oneMinus().min(uv());
  const mask=smoothstep(0,.045,edge.x).mul(smoothstep(0,.085,edge.y));
  material.colorNode=image.rgb.mul(vec3(.86,.99,1.04));
  material.opacityNode=mask.mul(strength).mul(fresnel.mul(.52).add(.39).add(chop.mul(.042)).min(.95));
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
