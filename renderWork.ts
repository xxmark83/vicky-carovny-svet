import type {Scene} from 'three';

// The shadow and reflection cameras have their own transforms. The scene
// itself does not move between these synchronous passes in Three r180.
export function renderSceneOnce(scene:Scene,submit:()=>void){
 if(!scene.matrixWorldAutoUpdate){submit();return;}
 scene.updateMatrixWorld();
 scene.matrixWorldAutoUpdate=false;
 try{submit();}finally{scene.matrixWorldAutoUpdate=true;}
}

// Snapshot is local to the renderer. Resuming, replacing the world, changing
// quality and resizing must all render a fresh frame, even inside a modal.
export function pausedFrame(){
 let previous:object|undefined,w=0,h=0;
 return (paused:boolean,view:object,width:number,height:number)=>{
  const reuse=paused&&view===previous&&w===width&&h===height;
  previous=paused?view:undefined;w=width;h=height;
  return reuse;
 };
}
