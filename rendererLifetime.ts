import {REVISION} from 'three';

type Listener=(...args:never[])=>void;
type Owner={
 _listeners?:{dispose?:Listener[]};
 removeEventListener:(type:'dispose',callback:Listener)=>void;
};
type Item={
 material:Owner;geometry:Owner;
 onMaterialDispose:Listener;onGeometryDispose:Listener;
};
type Textures={
 updateTexture:(texture:Owner,options?:unknown)=>void;
 updateRenderTarget:(target:Owner,level?:number)=>void;
};
type Managers={
 _textures:Textures;
 _objects:{createRenderObject:(...args:unknown[])=>Item};
 _geometries:{initGeometry:(item:Item)=>void};
};
type Attachment=[WeakRef<Owner>,WeakRef<Listener>];

// r180 drops its chain maps at renderer shutdown, but shared geometries (e.g.
// the full-screen quad) can keep old render objects and their scenes alive.
// Observe only this renderer's registrations. Never dispose a resource still
// used by a different canvas or patch Three's global EventDispatcher.
export function trackRendererLifetime(renderer:{dispose:()=>void}){
 if(REVISION!=='180'||typeof WeakRef==='undefined')return;
 const {_objects:objects,_geometries:geometries,_textures:textures}=renderer as unknown as Managers;
 if(!objects?.createRenderObject||!geometries?.initGeometry)return;
 let attachments:Attachment[]=[];
 let sweepAt=4096;
 const remember=(owner:Owner,fn:Listener)=>{
  if(attachments.length>=sweepAt){
   attachments=attachments.filter(([object,callback])=>object.deref()&&callback.deref());
   sweepAt=attachments.length+4096;
  }
  attachments.push([new WeakRef(owner),new WeakRef(fn)]);
 };
 const create=objects.createRenderObject;
 objects.createRenderObject=function(...args){
  const item=create.apply(this,args);
  remember(item.geometry,item.onGeometryDispose);
  remember(item.material,item.onMaterialDispose);
  return item;
 };
 const init=geometries.initGeometry;
 geometries.initGeometry=function(item){
  const g=item.geometry;
  const before=g._listeners?.dispose?.length??0;
  init.call(this,item);
  const added=g._listeners?.dispose?.[before];
  if(added)remember(g,added);
 };
 // A cached GLB texture can be shared across levels. Its renderer callback
 // holds the old backend even when the previous GPUDevice was destroyed.
 if(textures?.updateTexture){
  const upload=textures.updateTexture;
  textures.updateTexture=function(texture,options){
   const before=texture._listeners?.dispose?.length??0;
   upload.call(this,texture,options);
   const added=texture._listeners?.dispose?.[before];
   if(added)remember(texture,added);
  };
  const update=textures.updateRenderTarget;
  textures.updateRenderTarget=function(target,level){
   const before=target._listeners?.dispose?.length??0;
   update.call(this,target,level);
   const added=target._listeners?.dispose?.[before];
   if(added)remember(target,added);
  };
 }
 const release=renderer.dispose.bind(renderer);
 renderer.dispose=()=>{
  try{release();}finally{
   for(const [object,callback] of attachments){
    const owner=object.deref(),fn=callback.deref();
    if(owner&&fn)owner.removeEventListener('dispose',fn);
   }
   attachments.length=0;
  }
 };
}
