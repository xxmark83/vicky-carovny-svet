import {REVISION} from 'three';
import type {WebGPURenderer} from 'three/webgpu';

// Three r180's NodeUniformBuffer inherits Buffer.update() === true even
// for immutable m×mat4 instance lists. Limit this adapter to the exact
// CPU-only binding path in r180, never storage, mapped or shared buffers.
type Binding={isUniformBuffer?:boolean;buffer:Float32Array};
type Destination={size:number;usage:number};
// Opt in only for batches owned by this game that mark every edit through
// instanceMatrix.needsUpdate. Never assume unrelated uniforms are immutable.
const tracked=new WeakMap<Float32Array,{readonly version:number}>();
export function trackMatrices(matrix:{array:ArrayBufferView;readonly version:number}){
 if(matrix.array instanceof Float32Array)tracked.set(matrix.array,matrix);
}
type CacheEntry={source:Float32Array;words:Uint32Array;copy:Uint32Array;version?:number};
export function uniformWrites<T extends Destination>(
 destination:(binding:Binding)=>T|undefined,full:(binding:Binding)=>void,
 write:(buffer:T,offset:number,words:Uint32Array,start:number,count:number)=>void,
 usage:number){
 const cache=new WeakMap<T,CacheEntry>();
 return (binding:Binding)=>{
  if(!binding.isUniformBuffer)return full(binding);
  const buffer=destination(binding);
  if(!buffer||buffer.usage!==usage)return full(binding);
  const source=binding.buffer;
  if(!(source instanceof Float32Array)||source.byteLength<256||
     source.byteLength!==buffer.size||!(source.buffer instanceof ArrayBuffer)){
   cache.delete(buffer);return full(binding);
  }
  const version=tracked.get(source)?.version;
  let entry=cache.get(buffer);
  if(!entry||entry.source!==source){
   full(binding);
   const words=new Uint32Array(source.buffer,source.byteOffset,source.length);
   entry={source,words,copy:words.slice(),version};
   cache.set(buffer,entry);return;
  }
  if(version!==undefined&&entry.version===version)return;
  entry.version=version;
  // Bit comparisons also distinguish signed zero and NaN payloads. Keep at
  // most one contiguous queue write, even if several instances moved.
  const {words,copy}=entry;
  let start=0,end=words.length;
  while(start<end&&words[start]===copy[start])start++;
  if(start===end)return;
  while(words[end-1]===copy[end-1])end--;
  write(buffer,start*4,words,start,end-start);
  copy.set(words.subarray(start,end),start);
 };
}

export function installUniformWrites(renderer:WebGPURenderer){
 const backend=renderer.backend as unknown as {
  isWebGPUBackend?:boolean;device:GPUDevice;get:(b:Binding)=>{buffer?:GPUBuffer};
  updateBinding:(b:Binding)=>void;
 };
 if(REVISION!=='180'||!backend.isWebGPUBackend||typeof GPUBufferUsage==='undefined'||
    typeof backend.get!=='function'||typeof backend.updateBinding!=='function')return;
 const original=backend.updateBinding;
 const queue=backend.device.queue;
 const update=uniformWrites<GPUBuffer>(b=>backend.get(b).buffer,b=>original.call(backend,b),
  (buffer,offset,words,start,count)=>queue.writeBuffer(buffer,offset,words as Uint32Array<ArrayBuffer>,start,count),
  GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST);
 backend.updateBinding=update;
 return ()=>{if(backend.updateBinding===update)backend.updateBinding=original;};
}
