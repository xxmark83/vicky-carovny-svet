import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {random} from './map';
import {DESERT_PATH,desertDune,desertPathDistance,DESERT_OBSTACLES} from './desert';
import type {Game} from './game';

// Folded agave leaves, coral flower spikes, sandstone chips and a contact
// patch share one instance. All roots sit on the same dune as the player.
function rosette(variant:number){
 const pos:number[]=[],col:number[]=[],r=random(47+variant);
 const radial=(a:number,d:number,h:number)=>[Math.cos(a)*d,h,Math.sin(a)*d];
 const tri=(a:number[],b:number[],c:number[],color:string,light=1)=>{
  pos.push(...a,...b,...c);
  const rgb=new T.Color(color).multiplyScalar(light).toArray();
  col.push(...rgb,...rgb,...rgb);
 };
 for(let i=0;i<17;i++){
  const a=i*2.39996,u=i/17,l=.41+r()*.29-u*.29,h=.1+.46*u+r()*.11;
  const base=radial(a,.02,-.09),tip=radial(a,l,h),left=radial(a-.32,l*.57,h*.65),right=radial(a+.32,l*.57,h*.65);
  const spine=radial(a,l*.57,h*.65+.073);
  const tint=(variant?['#2c927b','#52b297','#96ce7c']:['#428487','#5db795','#9fd47d'])[i%3];
  tri(base,left,spine,tint,.49);tri(base,spine,right,tint,.68);
  tri(left,tip,spine,tint,1.22);tri(spine,tip,right,tint);
 }
 for(let i=0;i<11;i++){
  const a=i*2.4,h=.39+i*.038,d=.21-i*.011;
  const root=radial(a,0,h),top=radial(a,d,h+.19);
  const c=(variant?['#ff4924','#ff8634','#ffdf61']:['#bb337a','#ff6f77','#ffdb84'])[Math.floor(i/4)];
  for(let k=0;k<4;k++){
   const petal=(j:number)=>radial(a+.66*Math.cos(j*1.57),d*.58,h+.077+.063*Math.sin(j*1.57));
   tri(root,petal(k),petal(k+1),c,.86);tri(top,petal(k),petal(k+1),c,1.45);
  }
 }
 for(let i=0;i<6;i++){
  const a=r()*6.28,d=.39+r()*.33,s=.06+r()*.12;
  const tip=radial(a,d,s*.69);
  const base=(j:number)=>radial(a+Math.cos(j*1.57)*s*1.7,d+s*Math.sin(j*1.57),-.026);
  for(let j=0;j<4;j++)tri(base(j),base(j+1),tip,'#b76747',.8+j*.14);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 return g;
}

export function SunGarden({game,low}:{game:Game;low:boolean}){
 const groups=useMemo(()=>{
  const r=random(71),o=new T.Object3D();
  const result=[0,1].map(i=>({g:rosette(i),plants:[] as {x:number;z:number;matrix:T.Matrix4}[]}));
  const plant=(x:number,z:number,size:number)=>{
   if(desertPathDistance({x,z})<2.8||Math.abs(x)<2.7&&z>3)return;
   o.position.set(x,desertDune({x,z})-.015,z);o.rotation.set(0,r()*6,0);o.scale.setScalar(size);
   o.updateMatrix();result[r()<.54?1:0].plants.push({x,z,matrix:o.matrix.clone()});
  };
  for(let i=1;i<DESERT_PATH.length;i++){
   const a=DESERT_PATH[i-1],b=DESERT_PATH[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
   for(let j=0;j<l;j+=1.8+r()*4.6){
    const d=(r()<.5?-1:1)*(3.48+r()*5.6);
    const x=a.x+(dx*j-dz*d)/l,z=a.z+(dz*j+dx*d)/l;
    plant(x,z,.85+r()*.66);plant(x+.81,z+.42,.47+r()*.27);plant(x-.71,z+.3,.34+r()*.31);
   }
  }
  for(const p of DESERT_OBSTACLES)if(r()<.59)plant(p.x+.79,p.z+.59,.69+r()*.75);
  for(const side of [-1,1])for(let i=0;i<10;i++)plant(side*(3.25+r()*2.2),14-i*.96,.56+r()*.72);
  return result;
 },[]);
 const refs=useRef<T.InstancedMesh[]>([]),last=useRef({x:Infinity,z:Infinity,rev:-1,low});
 useEffect(()=>()=>groups.forEach(g=>g.g.dispose()),[groups]);
 useFrame(({camera})=>{
  const {x,z}=camera.position,rev=game.craft.revision;
  if((x-last.current.x)**2+(z-last.current.z)**2<4&&last.current.rev===rev&&last.current.low===low)return;
  last.current={x,z,rev,low};
  const field=game.craft.field(game);
  groups.forEach(({plants},i)=>{
   const m=refs.current[i];let n=0;
   for(const p of plants){
    const d=(p.x-x)**2+(p.z-z)**2;
    if(d>(low?38:68)**2)continue;
    const cell={x:Math.round(p.x),z:Math.round(p.z)};
    if(field.pit(cell)||field.column(cell)?.length)continue;
    m.setMatrixAt(n++,p.matrix);
   }
   m.visible=n>0;m.count=n;
   if(n){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();}
  });
 });
 return <>{groups.map(({g,plants},i)=><instancedMesh key={i} ref={m=>{refs.current[i]=m!;}} args={[g,undefined,plants.length]} castShadow={!low} receiveShadow>
  <meshStandardMaterial side={T.DoubleSide} vertexColors roughness={.81}/>
 </instancedMesh>)}</>;
}
