import {Bone,BufferAttribute,MathUtils,Mesh,Skeleton,SkinnedMesh,type Object3D} from 'three';

// The small guardians share a unit-height rest pose. Blend every vertex with
// the trunk, keeping the colour texture, face morphs and original mesh intact.
export function rigGuard(root:Object3D){
 const meshes:Mesh[]=[];
 root.traverse(m=>{if(m instanceof Mesh&&!(m instanceof SkinnedMesh))meshes.push(m);});
 for(const old of meshes){
  const skin=new SkinnedMesh(old.geometry,old.material),parent=old.parent!;
  skin.position.copy(old.position);skin.quaternion.copy(old.quaternion);skin.scale.copy(old.scale);
  skin.name=old.name;skin.castShadow=skin.receiveShadow=true;skin.frustumCulled=false;
  const trunk=new Bone();trunk.name='Trunk';
  function joint(name:string,x:number,y:number){
   const b=new Bone();b.name=name;b.position.set(x,y,0);trunk.add(b);return b;
  }
  const bones=[trunk,joint('Look',0,.54),joint('PawL',.21,.43),joint('PawR',-.21,.43),
   joint('StepL',.1,.22),joint('StepR',-.1,.22)];
  const geo=skin.geometry,p=geo.attributes.position;
  const ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
  const ramp=MathUtils.smoothstep;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),j=i*4,side=Number(x<0);
   const head=ramp(y,.45,.68),leg=(1-ramp(y,.07,.29))*ramp(Math.abs(x),.008,.065);
   const arm=ramp(Math.abs(x),.15,.32)*ramp(y,.12,.3)*(1-ramp(y,.42,.61))*(1-head-leg);
   ids.set([0,1,2+side,4+side],j);
   weights.set([Math.max(0,1-head-leg-arm),head,arm,leg],j);
  }
  geo.setAttribute('skinIndex',new BufferAttribute(ids,4));
  geo.setAttribute('skinWeight',new BufferAttribute(weights,4));
  parent.remove(old);parent.add(skin);skin.add(trunk);skin.updateWorldMatrix(true,true);
  skin.bind(new Skeleton(bones));
 }
}
