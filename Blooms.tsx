import {halo} from './glowTextures';
import {MeshLambertNodeMaterial} from 'three/webgpu';
import {abs,attribute,cos,length,mix,normalize,positionLocal,sin,smoothstep,step,uniform,vec2,vec3,vertexColor} from 'three/tsl';
import {memo,useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Game} from './game';
import {bloomLayout,lanternLights,BLOOM_COLORS} from './bloomLayout';
import type {Bloom} from './bloomLayout';
import {weatherForWorld,atmosphereForWorld} from './weather';
// 3.7.0 forest decoration. One small flower with three grass blades, instanced by the thousand and culled by distance.
// Vertex colour is a mask, not a paint: r = petal (takes the instance colour), g = golden heart, b = shade of green.
function bloomGeometry(){const parts:THREE.BufferGeometry[]=[],paint=(g:THREE.BufferGeometry,r:number,gr:number,b:number)=>{const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=r;c[i*3+1]=gr;c[i*3+2]=b;}g.setAttribute('color',new THREE.BufferAttribute(c,3));const plain=g.index?g.toNonIndexed():g;plain.deleteAttribute('uv');parts.push(plain);};
 const stem=new THREE.CylinderGeometry(.012,.018,.5,3,1,true);stem.translate(0,.25,0);paint(stem,0,0,.5);
 for(let i=0;i<5;i++){const petal=new THREE.SphereGeometry(.5,4,2);petal.scale(.2,.05,.22);petal.translate(0,0,.17);petal.rotateX(-.3);petal.rotateY(i*Math.PI*2/5);petal.translate(0,.5,0);paint(petal,1,0,0);}
 const heart=new THREE.SphereGeometry(.075,4,2);heart.translate(0,.53,0);paint(heart,0,1,0);
 for(let i=0;i<3;i++){const a=i*2.1+.4,h=.3+i*.09,blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute([-.05,0,0,.05,0,0,.03,h,.12],3));blade.computeVertexNormals();blade.rotateY(a);blade.translate(Math.sin(a)*.13,0,Math.cos(a)*.13);paint(blade,0,0,.25+i*.3);}
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());g.computeVertexNormals();return g;}
const Cell=memo(function Cell({blooms,geometry,material,meshRef}:{blooms:Bloom[];geometry:THREE.BufferGeometry;material:THREE.Material;meshRef:(m:THREE.InstancedMesh|null)=>void}){
 const ref=useRef<THREE.InstancedMesh>(null);
 const cell=useMemo(()=>{
  const g=new THREE.BufferGeometry(),anchors=new Float32Array(blooms.length*4),colors=new Float32Array(blooms.length*3);
  for(const [name,source] of Object.entries(geometry.attributes)){
   const attr=source as THREE.BufferAttribute;
   // Own the GPU binding per cell while sharing the immutable source data.
   g.setAttribute(name,new THREE.BufferAttribute(attr.array,attr.itemSize,attr.normalized));
  }
  const c=new THREE.Color();
  blooms.forEach((b,i)=>{
   anchors.set([b.x,b.y-.02,b.z,b.yaw],i*4);
   c.set(BLOOM_COLORS[b.color]).toArray(colors,i*3);
  });
  g.setAttribute('bloomAnchor',new THREE.InstancedBufferAttribute(anchors,4));
  g.setAttribute('bloomTint',new THREE.InstancedBufferAttribute(colors,3));
  return g;
 },[blooms,geometry]);
 useEffect(()=>()=>cell.dispose(),[cell]);
 useLayoutEffect(()=>{const m=ref.current!,o=new THREE.Object3D();blooms.forEach((b,i)=>{o.position.set(b.x,b.y-.02,b.z);o.rotation.set(0,b.yaw,0);o.scale.set(b.size*1.35,b.size*(b.tall?1.45:1.1),b.size*1.35);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();},[blooms,cell]);
 return <instancedMesh ref={m=>{ref.current=m;meshRef(m);}} args={[cell,material,blooms.length]} receiveShadow/>;
});
export function Blooms({game,low}:{game:Game;low:boolean}){
 const cells=useMemo(()=>bloomLayout(low),[low]),geometry=useMemo(bloomGeometry,[]),meshes=useRef<(THREE.InstancedMesh|null)[]>([]),sway=useMemo(()=>uniform(0),[]),heroAt=useMemo(()=>uniform(new THREE.Vector3(0,-999,0)),[]);
 const material=useMemo(()=>{
  const m=new MeshLambertNodeMaterial({side:THREE.DoubleSide});
  const anchor=attribute('bloomAnchor','vec4'),tint=attribute('bloomTint','vec3'),mask=vertexColor();
  m.colorNode=mix(mix(vec3(.16,.36,.10).mul(mask.b.add(.7)),tint.mul(1.25),mask.r),vec3(1,.78,.22),mask.g);
  const phase=sway.add(anchor.x.mul(.7)).add(anchor.z.mul(.5));
  const away=anchor.xz.sub(heroAt.xz);
  const near=smoothstep(.35,1.9,length(away)).oneMinus().mul(step(abs(anchor.y.sub(heroAt.y)),2.5));
  const push=normalize(away.add(vec2(.0001))).mul(near).mul(positionLocal.y).mul(1.5);
  const turn=vec2(cos(anchor.w).mul(push.x).sub(sin(anchor.w).mul(push.y)),sin(anchor.w).mul(push.x).add(cos(anchor.w).mul(push.y)));
  m.positionNode=vec3(positionLocal.x.add(sin(phase).mul(.09).mul(positionLocal.y)).add(turn.x),
   positionLocal.y.mul(near.mul(.45).oneMinus()),
   positionLocal.z.add(cos(phase.mul(.8)).mul(.06).mul(positionLocal.y)).add(turn.y));
  return m;
 },[sway,heroAt]);
 useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);
 // Blossoms this small vanish in the distance anyway, so far cells are simply not drawn.
 useFrame(({camera},dt)=>{if(game.mode==='playing'&&!game.flying&&!game.landing)heroAt.value.set(game.player.x,game.floor(game.player)+game.player.y,game.player.z);else heroAt.value.y=-999;if(game.mode!=='paused')sway.value+=Math.min(dt,.1)*(1.1+atmosphereForWorld(game).rain*1.2);const reach=low?70:game.flying||game.mode==='intro'?150:105;cells.forEach((c,i)=>{const m=meshes.current[i];if(m)m.visible=Math.hypot(c.x-camera.position.x,c.z-camera.position.z)<reach;});});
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
   if(o.position.distanceToSquared(camera.position)>90**2)continue;
   o.translateZ(.37);
   o.scale.setScalar(2.4+dark*.7);
   o.updateMatrix();m.setMatrixAt(n++,o.matrix);
  }
  m.count=n;m.instanceMatrix.needsUpdate=true;
 });
 return <instancedMesh ref={mesh} args={[undefined,material,lights.length]} frustumCulled={false}><planeGeometry/></instancedMesh>;
}
