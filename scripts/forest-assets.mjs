import {treeGeometry} from './tree-crowns.mjs';
// Original stylized scenery. Metres, Y up, origin at the ground; no external assets.
import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
export function sceneryGeometry(kind=0,lod=false){
 if(kind!==3)return treeGeometry(kind,lod);
 const parts=[],color=new T.Color();
 const add=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.getAttribute('position').count;g.deleteAttribute('uv');color.set(c);const colors=new Float32Array(n*3);for(let i=0;i<n;i++)colors.set([color.r,color.g,color.b],i*3);g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);};
 const blob=(p,s,c,seed)=>{const g=new T.IcosahedronGeometry(1,lod?0:1),v=g.getAttribute('position');for(let i=0;i<v.count;i++){const f=1+.12*Math.sin(v.getX(i)*4+v.getY(i)*3+seed);v.setXYZ(i,v.getX(i)*f,v.getY(i)*f,v.getZ(i)*f);}g.computeVertexNormals();g.scale(...s);g.rotateY(seed);g.translate(...p);add(g,c);};
 if(kind===3){blob([0,.45,0],[1.3,.85,1.05],'#88968b',1);blob([-.55,.75,.1],[.7,.16,.8],'#7c9a4e',3);}
 const merged=mergeGeometries(parts,false);merged.deleteAttribute('normal');const indexed=mergeVertices(merged,1e-4);indexed.computeVertexNormals();parts.forEach(g=>g.dispose());merged.dispose();indexed.computeBoundingBox();indexed.computeBoundingSphere();return indexed;
}
