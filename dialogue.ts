import type {Game} from './game';
import {voices,type Clip} from './voiceClips';

export function dialogue(g:Game){
 const scene=g.dragon.shot?g.dragon:g.chimes.shot?g.chimes:g.lilies.shot?g.lilies:g.trail.shot?g.trail:null;
 if(!scene?.shot)return null;
 const line=scene.line(g),clip=voices[line];
 if(!clip)return null;
 return {line,clip,age:g.elapsed-scene.shot.at-clip.start,shot:scene.shot};
}

// The lips follow the same clock as the subtitles, even with muted audio.
export function articulation(g:Game,role:'Míra'|'Vlk'|'Vikoušek'|'Cink'){
 const cue=dialogue(g);
 if(!cue||!cue.line.startsWith(role+':'))return 0;
 const {clip,age}=cue;
 if(age<0||age>=clip.seconds)return 0;
 const p=age*25,i=Math.floor(p),w=p-i;
 const a=parseInt(clip.envelope[i]??'0',16),b=parseInt(clip.envelope[i+1]??'0',16);
 const fade=Math.min(1,age*28,(clip.seconds-age)*18);
 return (a+(b-a)*w)*fade/15;
}

export const voiceURL=(clip:Clip)=>'/voices/'+clip.file+'.mp3';

// Decode a scene on demand. A late response cannot outlive its subtitle,
// survive a pause or supersede another character's line.
export class StoryPlayer{
 private cache=new Map<string,Promise<AudioBuffer>>();
 private clip?:Clip;
 private shot?:object;
 private source?:AudioBufferSourceNode;
 private revision=0;
 get talking(){return !!this.source;}
 private buffer(ctx:AudioContext,clip:Clip){
  const found=this.cache.get(clip.file);
  if(found)return found;
  const loading=fetch(voiceURL(clip)).then(r=>{
   if(!r.ok)throw Error('Missing local voice '+clip.file);
   return r.arrayBuffer();
  }).then(data=>ctx.decodeAudioData(data));
  this.cache.set(clip.file,loading);
  loading.catch(()=>this.cache.delete(clip.file));
  return loading;
 }
 stop(){
  this.revision++;
  this.source?.stop();this.source?.disconnect();
  this.source=undefined;this.shot=undefined;this.clip=undefined;
 }
 dispose(){this.stop();this.cache.clear();}
 update(g:Game,ctx:AudioContext,target:AudioNode,enabled:boolean){
  const cue=enabled&&g.mode==='playing'&&ctx.state==='running'?dialogue(g):null;
  if(!cue){if(this.clip)this.stop();return;}
  if(cue.clip===this.clip&&cue.shot===this.shot)return;
  this.stop();
  const ticket=this.revision,{clip,shot}=cue;
  this.clip=clip;this.shot=shot;
  this.buffer(ctx,clip).then(buffer=>{
   const live=dialogue(g);
   if(ticket!==this.revision||live?.clip!==clip||live.shot!==shot||
     g.mode!=='playing'||ctx.state!=='running'||document.hidden)return;
   const offset=Math.max(0,live.age-.045);
   if(offset>=buffer.duration-.035)return;
   const source=ctx.createBufferSource();
   source.buffer=buffer;source.connect(target);
   source.onended=()=>{source.disconnect();if(this.source===source)this.source=undefined;};
   source.start(0,offset);this.source=source;
  }).catch(()=>{/* Subtitles remain available if the device cannot decode audio. */});
  // The next two cues share the same small group of files.
  const group=clip.file.slice(0,-1);
  for(const next of Object.values(voices))if(next.file.startsWith(group)&&next.start>clip.start)
   void this.buffer(ctx,next).catch(()=>{});
 }
}
