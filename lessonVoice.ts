// One short, user-initiated clip. Pausing an adventure mutes its mix, so
// these clips use a separate gain on the same unlocked Web Audio context.
export class LessonVoice{
 private pending?:AbortController;
 private source?:AudioBufferSourceNode;
 private gain?:GainNode;
 private finish?:(failed:boolean)=>void;
 get talking(){return !!this.pending;}
 private hide=()=>{if(document.hidden)this.stop();};
 stop(failed=false){
  document.removeEventListener('visibilitychange',this.hide);
  this.pending?.abort();this.pending=undefined;
  if(this.source){this.source.onended=null;this.source.stop();this.source.disconnect();}
  this.source=undefined;this.gain?.disconnect();this.gain=undefined;
  const notify=this.finish;this.finish=undefined;notify?.(failed);
 }
 async play(ctx:AudioContext,volume:number,id:string,finish:(failed:boolean)=>void){
  this.stop();
  this.finish=finish;
  const task=this.pending=new AbortController();
  document.addEventListener('visibilitychange',this.hide);
  try{
   const path='/voices/uceni-'+id+'.mp3';
   const response=await fetch(path,{signal:task.signal});
   if(!response.ok)throw Error('Missing clip');
   const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
   if(task.signal.aborted)return;
   const source=this.source=ctx.createBufferSource(),gain=this.gain=ctx.createGain();
   source.buffer=buffer;gain.gain.value=volume;
   source.connect(gain);gain.connect(ctx.destination);
   source.onended=()=>{if(this.pending===task)this.stop();};
   source.start();
  }catch{if(this.pending===task)this.stop(true);}
 }
}
