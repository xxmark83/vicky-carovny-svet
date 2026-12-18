// The factory creates a dedicated device per Canvas. In r180 the common
// renderer disposes managers but its WebGPU backend does not destroy that
// device. Close it once on teardown, including a failed mount. Never call
// this for an externally supplied or shared GPUDevice.
export function ownDevice(renderer:{dispose:()=>void},device:{destroy:()=>void}){
 const release=renderer.dispose.bind(renderer);
 let closed=false;
 renderer.dispose=()=>{
  if(closed)return;
  closed=true;
  try{release();}finally{device.destroy();}
 };
 return ()=>closed;
}
