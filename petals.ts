import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Use the same 37 triangles for the whole rosette, with a tighter five-petal
// cup above five arching leaves. The blade tips are lighter than the roots.
export function bloomGeometry(){
 const parts:THREE.BufferGeometry[]=[];
 function paint(g:THREE.BufferGeometry,r:number,gr:number,b:number){
  const plain=g.index?g.toNonIndexed():g,points=plain.attributes.position;
  const colors=new Float32Array(points.count*3);
  for(let i=0;i<points.count;i++){
   colors[i*3]=r;colors[i*3+1]=gr;
   colors[i*3+2]=b*(.28+points.getY(i)*1.6);
  }
  plain.setAttribute('color',new THREE.BufferAttribute(colors,3));
  plain.deleteAttribute('uv');plain.deleteAttribute('normal');parts.push(plain);
 }
 const stem=new THREE.CylinderGeometry(.008,.015,.52,3,1,true);
 stem.translate(0,.24,0);paint(stem,0,0,.4);
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5;
  const petal=new THREE.BufferGeometry();
  petal.setAttribute('position',new THREE.Float32BufferAttribute([
   0,0,.016, -.062,.011,.1, -.034,.033,.162,
   0,0,.016, -.034,.033,.162, .039,.029,.161,
   0,0,.016, .039,.029,.161, .062,.011,.1
  ],3));
  petal.rotateX(-.2+.16*Math.cos(a));petal.rotateY(a);petal.translate(0,.5,0);
  paint(petal,1,0,0);
  const blade=new THREE.BufferGeometry(),h=.21+.14*Math.sin(i*2.39),d=.24+.09*Math.cos(i*2.39);
  blade.setAttribute('position',new THREE.Float32BufferAttribute([
   0,-.045,0, -.046,h,d*.53, .046,h+.02,d*.46,
   -.046,h,d*.53, 0,h*1.23,d, .046,h+.02,d*.46
  ],3));
  blade.rotateY(a+.41);paint(blade,0,0,.55+i*.19);
 }
 const heart=new THREE.ConeGeometry(.053,.038,6,1,true);
 heart.translate(0,.522,0);paint(heart,0,1,0);
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());g.computeVertexNormals();return g;
}
