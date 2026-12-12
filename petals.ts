import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function bloomGeometry(){const parts:THREE.BufferGeometry[]=[],paint=(g:THREE.BufferGeometry,r:number,gr:number,b:number)=>{const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=r;c[i*3+1]=gr;c[i*3+2]=b;}g.setAttribute('color',new THREE.BufferAttribute(c,3));const plain=g.index?g.toNonIndexed():g;plain.deleteAttribute('uv');plain.deleteAttribute('normal');parts.push(plain);};
 const stem=new THREE.CylinderGeometry(.012,.018,.5,3,1,true);stem.translate(0,.25,0);paint(stem,0,0,.5);
 for(let i=0;i<5;i++){// A curved fan open underneath. The existing two-sided shader also
  // lights the backs, so no hidden lower hemisphere is submitted.
  const petal=new THREE.BufferGeometry();
  petal.setAttribute('position',new THREE.Float32BufferAttribute([
   0,0,.061, -.099,.011,.158, -.062,.021,.252,
   0,0,.061, -.062,.021,.252, 0,.039,.282,
   0,0,.061, 0,.039,.282, .062,.021,.252,
   0,0,.061, .062,.021,.252, .099,.011,.158
  ],3));petal.rotateX(-.3);petal.rotateY(i*Math.PI*2/5);petal.translate(0,.5,0);paint(petal,1,0,0);}
 const heart=new THREE.SphereGeometry(.075,4,2);heart.translate(0,.53,0);paint(heart,0,1,0);
 for(let i=0;i<3;i++){const a=i*2.1+.4,h=.3+i*.09,blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute([-.05,0,0,.05,0,0,.03,h,.12],3));blade.rotateY(a);blade.translate(Math.sin(a)*.13,0,Math.cos(a)*.13);paint(blade,0,0,.25+i*.3);}
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());g.computeVertexNormals();return g;}
