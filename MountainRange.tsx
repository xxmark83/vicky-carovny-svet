import {MeshStandardNodeMaterial} from 'three/webgpu';
import {abs,cross,dFdx,dFdy,dot,floor,fract,mix,normalize,positionWorld,sin,smoothstep,step,vec3,vertexColor} from 'three/tsl';
import {useEffect,useMemo} from 'react';
import * as THREE from 'three';
import {mountainMeshData,mountainHeight} from './mountains';
import {WORLD_BOUNDS,random} from './map';
import type {Block} from './world';
import {Cubes} from './Voxel';
export function MountainRange(){const trees=useMemo(()=>{const b:Block[]=[],r=random(1794),w=WORLD_BOUNDS;for(let i=0;i<3500;i++){const x=w.minX-50+r()*(w.maxX-w.minX+100),z=w.minZ-50+r()*(w.maxZ-w.minZ+100),d=Math.max(w.minX-x,x-w.maxX,w.minZ-z,z-w.maxZ);if(d<5||d>48)continue;const y=mountainHeight(x,z),h=4+r()*4;b.push({p:[x,y+h*.3,z],s:[.35,h*.6,.35],c:'#6b5439'});for(let j=0;j<4;j++)b.push({p:[x,y+h*(.42+j*.16),z],s:[3.4-j*.75,h*.26,3.4-j*.75],c:j%2?'#456c3f':'#365c37'});}return b;},[]);const material=useMemo(()=>{
 const m=new MeshStandardNodeMaterial({roughness:1});
 const grain=fract(sin(dot(floor(positionWorld.mul(1.8)),vec3(12.9,78.2,31.4))).mul(43758.5));
 const normal=normalize(cross(dFdx(positionWorld),dFdy(positionWorld)));
 const cliff=smoothstep(.42,.8,abs(normal.y)).oneMinus();
 const band=step(.82,fract(positionWorld.y.mul(.13).add(sin(positionWorld.x.mul(.09)).mul(.12))));
 m.colorNode=mix(vertexColor().rgb.mul(grain.mul(.18).add(.89)),vec3(.29,.32,.31),cliff.mul(.7)).mul(band.mul(cliff).mul(.18).oneMinus());
 return m;
},[]);const geometry=useMemo(()=>{const data=mountainMeshData(),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;},[]);useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);return <><mesh geometry={geometry} material={material} receiveShadow/><Cubes blocks={trees} castShadow={false}/></>;}
