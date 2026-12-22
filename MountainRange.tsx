import {MeshStandardNodeMaterial} from 'three/webgpu';
import {abs,cross,dFdx,dFdy,dot,fract,mix,normalize,positionWorld,sin,smoothstep,vec3,vertexColor} from 'three/tsl';
import {useEffect,useMemo} from 'react';
import * as THREE from 'three';
import {mountainMeshData,mountainSurface} from './mountains';
import {WORLD_BOUNDS,random} from './map';
import type {Block} from './world';
import {Cubes} from './Voxel';
export function MountainRange(){const trees=useMemo(()=>{const b:Block[]=[],r=random(1794),w=WORLD_BOUNDS;for(let i=0;i<3500;i++){const x=w.minX-50+r()*(w.maxX-w.minX+100),z=w.minZ-50+r()*(w.maxZ-w.minZ+100),d=Math.max(w.minX-x,x-w.maxX,w.minZ-z,z-w.maxZ);if(d<5||d>48)continue;const y=mountainSurface(x,z),h=4+r()*4;b.push({p:[x,y+h*.3-.68,z],s:[.35,h*.6+1.36,.35],c:'#6b5439'});for(let j=0;j<4;j++)b.push({p:[x,y+h*(.42+j*.16),z],s:[3.4-j*.75,h*.26,3.4-j*.75],c:j%2?'#2a6555':'#214844'});}return b;},[]);const material=useMemo(()=>{
 const m=new MeshStandardNodeMaterial({roughness:1});
 const p=positionWorld;
 const n=normalize(cross(dFdx(p),dFdy(p)));
 const slope=smoothstep(.18,.62,abs(n.y));
 const flutes=sin(p.x.mul(.39).add(p.z.mul(.29)).add(p.y.mul(.067)).add(sin(p.z.mul(.21))));
 const detail=fract(sin(dot(p,vec3(12.9,78.2,31.4))).mul(43758.5));
 const snow=smoothstep(180,204,p.y.add(flutes.mul(9)).add(slope.mul(21))).mul(slope);
 const stone=vertexColor().rgb.mul(flutes.mul(.069).add(.96).add(detail.mul(.06)));
 m.colorNode=mix(stone,vec3(.87,.935,1),snow.mul(.83));
 m.emissiveNode=vec3(.027,.051,.098).mul(smoothstep(50,165,p.y));
 return m;
},[]);const geometry=useMemo(()=>{const data=mountainMeshData(),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;},[]);useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);return <><mesh geometry={geometry} material={material} receiveShadow/><Cubes blocks={trees} castShadow={false}/></>;}
