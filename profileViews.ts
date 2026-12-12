import {AdditiveBlending,Color,DoubleSide,Matrix4,MeshBasicMaterial,Sphere,Vector3} from 'three';
import type {Camera,Scene,Material,Mesh,InstancedMesh} from 'three';

export const views=['Frame time','Pass inspection','Wireframe','Overdraw','Shadow casters','Culling','Material complexity','Work heatmap'] as const;
export type View=typeof views[number];
export const hints:Record<View,string>={
 'Frame time':'60 Hz · červená nad 16,67 ms',
 'Pass inspection':'CPU = odeslání · GPU = vzorek z časových dotazů',
 'Wireframe':'Hrany geometrie · diagnostické materiály',
 'Overdraw':'Aditivní vrstvy bez hloubkového testu · světlé = více překrytí',
 'Shadow casters':'Průměty mezí objektů z pohledu slunce',
 'Culling':'Shora · zelená odesláno · šedá vynecháno · modrá kamera',
 'Material complexity':'Odhad podle délky fragmentového shaderu · meze objektů',
 'Work heatmap':'Odhad trojúhelníků na oblast · červená = vyšší zátěž'
};

export function viewsFor(scene:Scene){
 const wire=new MeshBasicMaterial({wireframe:true,color:0x81edc2,fog:false,toneMapped:false});
 const layers=new MeshBasicMaterial({color:new Color(.055,.016,.004),fog:false,toneMapped:false,
  transparent:true,blending:AdditiveBlending,depthTest:false,depthWrite:false,side:DoubleSide,forceSinglePass:true});
 const black=new Color(0x030917);
 let old:Material|null=null,background=scene.background,applied=false;
 const visible=new Set<number>(),areas=new Float32Array(96*54);
 const point=new Vector3(),sphere=new Sphere(),matrix=new Matrix4(),world=new Matrix4();
 let mode:View='Frame time';
 function start(view:View){
  mode=view;visible.clear();areas.fill(0);
  if(view!=='Wireframe'&&view!=='Overdraw')return;
  old=scene.overrideMaterial;background=scene.background;
  scene.background=black;scene.overrideMaterial=view==='Wireframe'?wire:layers;applied=true;
 }
 function restore(){
  if(!applied)return;
  scene.overrideMaterial=old;scene.background=background;applied=false;
 }
 function visit(mesh:Mesh,kind:string,camera:Camera,_material:Material,ro:any){
  if(mode==='Culling'&&kind==='main')visible.add(mesh.id);
  if(mode==='Shadow casters'?kind!=='shadow':kind!=='main'||(mode!=='Work heatmap'&&mode!=='Material complexity'))return;
  const g=mesh.geometry;
  if(!g?.attributes.position)return;
  if(!g.boundingSphere)g.computeBoundingSphere();
  if(!g.boundingSphere)return;
  const batch=mesh as InstancedMesh;
  const count=batch.isInstancedMesh?batch.count:1;
  const weight=mode==='Material complexity'?(ro.getNodeBuilderState?.()?.fragmentShader?.length||1):
   mode==='Work heatmap'?ro.getDrawParameters().vertexCount/3:1;
  for(let i=0;i<count;i++){
   if(batch.isInstancedMesh){batch.getMatrixAt(i,matrix);world.multiplyMatrices(mesh.matrixWorld,matrix);}
   else world.copy(mesh.matrixWorld);
   sphere.copy(g.boundingSphere).applyMatrix4(world);
   point.copy(sphere.center).applyMatrix4(camera.matrixWorldInverse);
   const perspective=camera.projectionMatrix.elements[15]===0;
   if(perspective&&point.z>=0)continue;
   const scale=perspective?1/Math.max(.1,-point.z):1;
   point.applyMatrix4(camera.projectionMatrix);
   const x=(point.x+1)*48,y=(1-point.y)*27;
   const r=Math.min(96,Math.abs(camera.projectionMatrix.elements[5])*sphere.radius*scale*27);
   const left=Math.max(0,Math.floor(x-r)),right=Math.min(95,Math.floor(x+r));
   const top=Math.max(0,Math.floor(y-r)),bottom=Math.min(53,Math.floor(y+r));
   const density=weight/Math.max(1,(right-left+1)*(bottom-top+1));
   for(let v=top;v<=bottom;v++)for(let u=left;u<=right;u++)areas[v*96+u]+=density;
  }
 }
 function paint(ctx:CanvasRenderingContext2D,camera:Camera){
  ctx.fillStyle='#061d24';ctx.fillRect(0,0,288,162);
  if(mode==='Culling'){
   scene.traverse(o=>{
    const mesh=o as Mesh;
    if(!mesh.isMesh||!mesh.geometry?.boundingSphere)return;
    const batch=mesh as InstancedMesh;
    const b=batch.isInstancedMesh?batch.boundingSphere:mesh.geometry.boundingSphere;
    if(!b)return;
    point.copy(b.center).applyMatrix4(mesh.matrixWorld).sub(camera.position);
    ctx.fillStyle=visible.has(o.id)?'#96ecb3':'#47555a';
    ctx.fillRect(144+point.x*.8,104+point.z*.8,3,3);
   });
   ctx.fillStyle='#44c9ff';ctx.fillRect(141,101,6,6);return;
  }
  let max=1;
  for(const a of areas)max=Math.max(max,a);
  for(let i=0;i<areas.length;i++){
   if(!areas[i])continue;
   const t=Math.log1p(areas[i])/Math.log1p(max);
   ctx.fillStyle='hsl('+Math.round(188-183*t)+' 82% '+Math.round(18+43*t)+'%)';
   ctx.fillRect(i%96*3,Math.floor(i/96)*3,3,3);
  }
 }
 return {start,restore,visit,paint,dispose(){restore();wire.dispose();layers.dispose();}};
}
