// Some browsers deny localStorage on file: URLs. A blocked save must not
// prevent the portable game from starting. Keep failed writes for this tab.
export function makeGameStorage(getStorage:()=>Pick<Storage,'getItem'|'setItem'|'removeItem'>){
 const memory=new Map<string,string|null>();
 let temporary=false;
 function write(key:string,value:string|null){
  try{
   if(value===null)getStorage().removeItem(key);
   else getStorage().setItem(key,value);
   memory.delete(key);
   return true;
  }catch{
   temporary=true;
   memory.set(key,value);
   return false;
  }
 }
 return {
  get temporary(){return temporary;},
  getItem(key:string){
   if(memory.has(key))return memory.get(key)??null;
   try{return getStorage().getItem(key);}catch{temporary=true;return null;}
  },
  setItem:write,
  removeItem:(key:string)=>write(key,null)
 };
}
export const gameStorage=makeGameStorage(()=>window.localStorage);
