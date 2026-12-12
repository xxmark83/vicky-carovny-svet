// Per-frame timestamp pairs, never a wall-clock substitute. One outstanding
// map at most. No waiting on the queue or overwriting another profiler's queries.
export type Timings={total:number;passes:{label:string;ms:number}[]};
export function gpuTimer(device:GPUDevice|undefined,onSample:(result:Timings)=>void){
 if(!device?.features.has('timestamp-query'))return;
 const count=128;
 const queries=device.createQuerySet({type:'timestamp',count});
 const resolve=device.createBuffer({size:count*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});
 const mapped=device.createBuffer({size:count*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
 let busy=false,active=false,closed=false,failed=false,overflow=false;
 const labels:string[]=[];
 function dispose(){
  closed=true;active=false;
  queries.destroy();resolve.destroy();mapped.destroy();
 }
 function begin(){
  active=!closed&&!failed&&!busy;
  if(active){labels.length=0;overflow=false;}
  return active;
 }
 function writes(label:string,occupied:boolean){
  if(!active)return;
  if(occupied||labels.length*2>=count){overflow=true;return;}
  const index=labels.length*2;
  labels.push(label);
  return {querySet:queries,beginningOfPassWriteIndex:index,endOfPassWriteIndex:index+1};
 }
 function end(){
  if(!active)return;
  active=false;
  if(!labels.length||overflow)return;
  const n=labels.length*2;
  const encoder=device!.createCommandEncoder({label:'Profiler timestamps'});
  encoder.resolveQuerySet(queries,0,n,resolve,0);
  encoder.copyBufferToBuffer(resolve,0,mapped,0,n*8);
  device!.queue.submit([encoder.finish()]);
  busy=true;
  void mapped.mapAsync(GPUMapMode.READ,0,n*8).then(()=>{
   if(closed)return;
   const times=new BigUint64Array(mapped.getMappedRange(0,n*8));
   const passes=labels.map((label,i)=>({label,ms:Number(times[2*i+1]-times[2*i])/1e6}));
   mapped.unmap();
   if(passes.every(p=>p.ms>=0))onSample({passes,total:passes.reduce((sum,p)=>sum+p.ms,0)});
  }).catch(()=>{failed=true;}).finally(()=>{busy=false;});
 }
 return {dispose,begin,writes,end};
}
