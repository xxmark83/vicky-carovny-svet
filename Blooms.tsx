import {renderedGroundHeight} from './Ground';
import {halo} from './glowTextures';
import {MeshLambertNodeMaterial} from 'three/webgpu';
import {abs,attribute,cameraPosition,cos,length,mix,normalize,positionLocal,sin,smoothstep,step,uniform,vec2,vec3,vertexColor} from 'three/tsl';
import {memo,useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {bloomGeometry} from './petals';
import type {Game} from './game';
import {bloomLayout,lanternLights,BLOOM_COLORS} from './bloomLayout';
import type {Bloom} from './bloomLayout';
import {weatherForWorld,atmosphereForWorld} from './weather';
// 3.7.0 forest decoration. One small flower with a rosette of leaves, instanced by the thousand and culled by distance.
// Vertex colour is a mask, not a paint: r = petal (takes the instance colour), g = golden heart, b = shade of green.
const Cell=memo(function Cell({blooms,geometry,material,meshRef}:{blooms:Bloom[];geometry:THREE.BufferGeometry;material:THREE.Material;meshRef:(m:THREE.InstancedMesh|null)=>void}){
 const ref=useRef<THREE.InstancedMesh>(null);
 // Three r180 bakes matrix capacity into the shader. Matching capacities
 // share programs while mesh.count still excludes every unused slot.
 const native=useThree(state=>state.gl.domElement.dataset.renderer==='WebGPU');
 const capacity=native?Math.ceil(blooms.length/128)*128:blooms.length;
 const cell=useMemo(()=>{
  const g=new THREE.BufferGeometry(),anchors=new Float32Array(blooms.length*4),colors=new Float32Array(blooms.length*3);
  for(const [name,source] of Object.entries(geometry.attributes)){
   const attr=source as THREE.BufferAttribute;
   // Own the GPU binding per cell while sharing the immutable source data.
   g.setAttribute(name,new THREE.BufferAttribute(attr.array,attr.itemSize,attr.normalized));
  }
  const c=new THREE.Color();
  blooms.forEach((b,i)=>{
   anchors.set([b.x,renderedGroundHeight(b)-.02,b.z,b.yaw],i*4);
   // Group the prominent blossoms in drifts with dark gaps between them.
   const patch=.5+.5*Math.sin(b.z*.73+.47*b.x+Math.sin(b.x*1.3));
   c.set(BLOOM_COLORS[b.color]).multiplyScalar(.62+.52*patch).toArray(colors,i*3);
  });
  g.setAttribute('bloomAnchor',new THREE.InstancedBufferAttribute(anchors,4));
  g.setAttribute('bloomTint',new THREE.InstancedBufferAttribute(colors,3));
  return g;
 },[blooms,geometry]);
 useEffect(()=>()=>cell.dispose(),[cell]);
 useLayoutEffect(()=>{const m=ref.current!,o=new THREE.Object3D();blooms.forEach((b,i)=>{o.position.fromArray(cell.attributes.bloomAnchor.array,i*4);o.rotation.set(0,b.yaw,0);o.scale.set(b.size*1.17,b.size*(b.tall?1.24:.88),b.size*1.17);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.count=blooms.length;m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();},[blooms,cell]);
 return <instancedMesh ref={m=>{ref.current=m;meshRef(m);}} args={[cell,material,capacity]} receiveShadow/>;
});
export function Blooms({game,low}:{game:Game;low:boolean}){
 const cells=useMemo(()=>bloomLayout(low),[low]),geometry=useMemo(bloomGeometry,[]),meshes=useRef<(THREE.InstancedMesh|null)[]>([]),sway=useMemo(()=>uniform(0),[]),closeUp=useMemo(()=>uniform(0),[]),heroAt=useMemo(()=>uniform(new THREE.Vector3(0,-999,0)),[]);
 const material=useMemo(()=>{
  const m=new MeshLambertNodeMaterial({side:THREE.DoubleSide});
  const anchor=attribute('bloomAnchor','vec4'),tint=attribute('bloomTint','vec3'),mask=vertexColor();
  m.colorNode=mix(mix(vec3(.075,.21,.062).mul(mask.b.add(.33)),tint,mask.r),vec3(.86,.48,.12),mask.g);
  const phase=sway.add(anchor.x.mul(.7)).add(anchor.z.mul(.5));
  const away=anchor.xz.sub(heroAt.xz);
  const near=smoothstep(.35,1.9,length(away)).oneMinus().mul(step(abs(anchor.y.sub(heroAt.y)),2.5));
  const push=normalize(away.add(vec2(.0001))).mul(near).mul(positionLocal.y).mul(1.5);
  const turn=vec2(cos(anchor.w).mul(push.x).sub(sin(anchor.w).mul(push.y)),sin(anchor.w).mul(push.x).add(cos(anchor.w).mul(push.y)));
  // Bend tall blossoms below the lens during a close-up. The original
  // stems recover when the camera returns to the player.
  const part=smoothstep(.55,3.8,length(anchor.xz.sub(cameraPosition.xz))).oneMinus().mul(closeUp);
  m.positionNode=vec3(positionLocal.x.add(sin(phase).mul(.09).mul(positionLocal.y)).add(turn.x),
   positionLocal.y.mul(near.mul(.45).oneMinus()).mul(part.mul(.93).oneMinus()),
   positionLocal.z.add(cos(phase.mul(.8)).mul(.06).mul(positionLocal.y)).add(turn.y));
  return m;
 },[sway,heroAt,closeUp]);
 useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);
 // Blossoms this small vanish in the distance anyway, so far cells are simply not drawn.
 useFrame(({camera},dt)=>{
  closeUp.value=THREE.MathUtils.damp(closeUp.value,game.dragon.shot||game.chimes.shot||game.dragon.playingStones?1:0,9,Math.min(dt,.1));
  if(game.mode==='playing'&&!game.flying&&!game.landing)heroAt.value.set(game.player.x,game.floor(game.player)+game.player.y,game.player.z);else heroAt.value.y=-999;if(game.mode!=='paused')sway.value+=Math.min(dt,.1)*(1.1+atmosphereForWorld(game).rain*1.2);const reach=low?70:game.mode==='intro'?150:105;
  cells.forEach((c,i)=>{
   const m=meshes.current[i];if(!m)return;
   const b=m.boundingSphere;
   // At cruising altitude the flowers are subpixel. Keep raised gardens
   // near the castle and all visible beds during takeoff and landing.
   m.visible=Math.hypot(c.x-camera.position.x,c.z-camera.position.z)<reach&&
    (!game.flying||!b||camera.position.y-b.center.y<70+b.radius);
  });
 });
 return <>{cells.map((c,i)=><Cell key={c.key} blooms={c.blooms} geometry={geometry} material={material} meshRef={m=>{meshes.current[i]=m;}}/>)}</>;
}
// A warm halo around each trail lantern: faint by day, generous at dusk and under heavy cloud.
export function LanternGlow({game}:{game:Game}){
 const lights=useMemo(lanternLights,[]),mesh=useRef<THREE.InstancedMesh>(null);
 const o=useMemo(()=>new THREE.Object3D(),[]);
 const material=useMemo(()=>new THREE.MeshBasicMaterial({map:halo(),color:'#ffad4a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),[]);
 useEffect(()=>()=>{material.map?.dispose();material.dispose();},[material]);
 useFrame(({camera})=>{
  const w=weatherForWorld(game),dark=Math.max(atmosphereForWorld(game).glow,w.overcast*.6);
  material.opacity=(.28+dark*.23)*(.95+Math.sin(game.elapsed*2.3)*.05);
  const m=mesh.current!;
  let n=0;
  o.quaternion.copy(camera.quaternion);
  for(const l of lights){
   o.position.set(l.x,l.y,l.z);
   const distance2=o.position.distanceToSquared(camera.position);
   if(distance2>90**2||distance2<2.2**2)continue;
   o.translateZ(.37);
   // Contain the halo as a nearby lantern passes in front of the cast.
   o.scale.setScalar((2.4+dark*.7)*(.60+.40*THREE.MathUtils.smoothstep(distance2,4,81)));
   o.updateMatrix();m.setMatrixAt(n++,o.matrix);
  }
  m.count=n;m.instanceMatrix.needsUpdate=true;
 });
 return <instancedMesh ref={mesh} args={[undefined,material,lights.length]} frustumCulled={false}><planeGeometry/></instancedMesh>;
}
