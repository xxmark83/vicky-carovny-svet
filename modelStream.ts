// Keep large background downloads and their GLTF parsers off the critical
// path. A failure releases its slot too. Foreground characters bypass this.
export function modelStream(limit:number){
 const waiting:Array<()=>void>=[];
 let available=limit;
 return async function stream<T>(fetchModel:()=>Promise<T>){
  if(available>0)available--;
  else await new Promise<void>(resume=>waiting.push(resume));
  try{return await fetchModel();}
  finally{
   const next=waiting.shift();
   if(next)next();else available++;
  }
 };
}
export const streamModel=modelStream(3);
