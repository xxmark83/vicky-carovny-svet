// Optional capture for headless Chromium where 2D drawImage returns a blank
// swapchain. Install only on a disposable QA tab, before loading the lab.
// Three r180 already configures the swapchain with COPY_SRC. No extra pass.
export async function installReadback(cdp){
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'('+setup.toString()+')()'});
}
function setup(){
 const configure=GPUCanvasContext.prototype.configure;
 GPUCanvasContext.prototype.configure=function(config){
  window.labDevice=config.device;
  return configure.call(this,config);
 };
 window.readFrame=async canvas=>{
  const device=window.labDevice;
  const source=canvas.getContext('webgpu').getCurrentTexture();
  const {width,height,format}=source;
  if(!['bgra8unorm','rgba8unorm'].includes(format))throw Error(format);
  const bytesPerRow=Math.ceil(width/64)*256;
  const buffer=device.createBuffer({size:bytesPerRow*height,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
  try{
   const encoder=device.createCommandEncoder();
   encoder.copyTextureToBuffer({texture:source},{buffer,bytesPerRow},[width,height]);
   device.queue.submit([encoder.finish()]);
   await buffer.mapAsync(GPUMapMode.READ);
   const mapped=new Uint8Array(buffer.getMappedRange());
   const pixels=new ImageData(width,height);
   for(let y=0;y<height;y++)pixels.data.set(mapped.subarray(y*bytesPerRow,y*bytesPerRow+width*4),y*width*4);
   if(format==='bgra8unorm'){
    const a=pixels.data;
    for(let i=0;i<a.length;i+=4){const b=a[i];a[i]=a[i+2];a[i+2]=b;}
   }
   const out=document.createElement('canvas');
   out.width=width;out.height=height;
   out.getContext('2d').putImageData(pixels,0,0);
   return out.toDataURL().split(',')[1];
  }finally{buffer.destroy();}
 };
}

// Diagnostic only. Defer each animation callback until earlier submissions
// have finished so a slow software GPU cannot hide its queue backlog inside
// the next frame's CPU submission. These intervals are NOT gameplay FPS.
export async function serializeFrames(cdp){
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'('+pace.toString()+')()'});
}
function pace(){
 const request=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=callback=>request(async()=>{
  if(window.labDevice)await window.labDevice.queue.onSubmittedWorkDone();
  callback(performance.now());
 });
}
