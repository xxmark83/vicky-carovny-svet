import {alternateClips} from './alternateClips';
import {guideCue} from './creatorVoice';
import type {Game} from './game';
import {voices,type Clip} from './voiceClips';

export function dialogue(g:Game){
 const scene=g.dragon.shot?g.dragon:g.chimes.shot?g.chimes:g.lilies.shot?g.lilies:g.trail.shot?g.trail:null;
 if(!scene?.shot)return null;
 const line=scene.line(g),base=voices[line];
 const clip=base&&alternateClips[base.file+'-'+g.character]||base;
 if(!clip)return null;
 return {line,clip,age:g.elapsed-scene.shot.at-clip.start,shot:scene.shot};
}

// The lips follow the same clock as the subtitles, even with muted audio.
export function articulation(g:Game,role:'Míra'|'Vlk'|'Vikoušek'|'Cink'){
 const cue=dialogue(g);
 if(!cue)return (role==='Vikoušek'&&g.studio.speaker===g.character||role==='Vlk'&&g.studio.speaker==='wolf')?g.studio.mouth:0;
 if(!cue.line.startsWith(role+':'))return 0;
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
class LocalPlayer{
 private cache=new Map<string,Promise<AudioBuffer>>();
 protected clip?:Clip;
 protected shot?:object;
 protected source?:AudioBufferSourceNode;
 protected revision=0;
 private fade?:GainNode;
 protected connectVoice(ctx:AudioContext,source:AudioBufferSourceNode,target:AudioNode){
  const level=this.fade=ctx.createGain();
  level.gain.setValueAtTime(0,ctx.currentTime);
  level.gain.linearRampToValueAtTime(1,ctx.currentTime+.008);
  source.connect(level);level.connect(target);
  source.addEventListener('ended',()=>level.disconnect(),{once:true});
 }
 get talking(){return !!this.source;}
 protected buffer(ctx:AudioContext,clip:Clip){
  const found=this.cache.get(clip.file);
  if(found)return found;
  const loading=fetch(voiceURL(clip)).then(r=>{
   if(!r.ok)throw Error('Missing local voice '+clip.file);
   return r.arrayBuffer();
  }).then(data=>ctx.decodeAudioData(data));
  if(this.cache.size>=12)this.cache.delete(this.cache.keys().next().value!);
  this.cache.set(clip.file,loading);
  loading.catch(()=>this.cache.delete(clip.file));
  return loading;
 }
 stop(){
  this.revision++;
  if(this.source&&this.fade){
   const t=this.fade.context.currentTime;
   this.fade.gain.cancelScheduledValues(t);
   this.fade.gain.setValueAtTime(this.fade.gain.value,t);
   this.fade.gain.linearRampToValueAtTime(0,t+.024);
   this.source.stop(t+.026);
  }
  this.fade=undefined;
  this.source=undefined;this.shot=undefined;this.clip=undefined;
 }
 dispose(){this.stop();this.cache.clear();}
}
export class StoryPlayer extends LocalPlayer{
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
   source.buffer=buffer;this.connectVoice(ctx,source,target);
   source.onended=()=>{source.disconnect();if(this.source===source)this.source=undefined;};
   source.start(0,offset);this.source=source;
  }).catch(()=>{/* Subtitles remain available if the device cannot decode audio. */});
  // The next two cues share the same small group of files.
  const group=clip.file.slice(0,-1);
  for(const next of Object.values(voices))if(next.file.startsWith(group)&&next.start>clip.start)
   void this.buffer(ctx,next).catch(()=>{});
 }
}

// Transient hints use the audio clock. Ignore stale loads, also after
// changing character, starting a story, switching worlds or pausing.
export class GuidePlayer extends LocalPlayer{
 private game?:Game;
 private id='';
 private started=0;
 private lastHint=-1;
 private lastFile='';
 private lastAt=-Infinity;
 override stop(){
  super.stop();
  if(this.game){this.game.studio.mouth=0;this.game.studio.speaker='';}
 }
 override dispose(){super.dispose();this.game=undefined;this.id='';}
 update(g:Game,ctx:AudioContext,target:AudioNode,enabled:boolean){
  if(g!==this.game){this.stop();this.game=g;this.id=this.lastFile='';this.lastHint=-1;}
  const story=dialogue(g);
  const cue=enabled&&ctx.state==='running'&&!story?guideCue(g):null;
  // A hint underneath a scene or puzzle is no longer relevant on return.
  if(story||g.inDialog||cue&&cue.id[0]!=='v')this.lastHint=g.voiceHintId;
  if(!cue){
   if(this.clip)this.stop();
   if(this.id[0]==='s'||this.id[0]==='r')this.id='';
   return;
  }
  const {id,entry:[file,speaker,envelope]}=cue;
  if(id[0]==='v'&&this.lastHint===g.voiceHintId&&this.id!==id){
   if(this.clip)this.stop();
   this.id='';return;
  }
  this.lastHint=g.voiceHintId;
  if(id===this.id){
   if(this.source){
    const t=(ctx.currentTime-this.started)*25,i=Math.floor(t),u=t-i;
    g.studio.mouth=(parseInt(envelope[i]??'0',16)*(1-u)+parseInt(envelope[i+1]??'0',16)*u)/15;
   }
   return;
  }
  this.id=id;
  this.stop();
  if(id[0]==='v'&&this.lastFile===file&&ctx.currentTime-this.lastAt<4)return;
  const ticket=this.revision;
  this.clip={file,start:0,envelope,seconds:envelope.length/25};
  this.buffer(ctx,this.clip).then(buffer=>{
   if(ticket!==this.revision||ctx.state!=='running'||document.hidden||dialogue(g)||guideCue(g)?.id!==id)return;
   const source=ctx.createBufferSource();
   source.buffer=buffer;this.connectVoice(ctx,source,target);
   source.onended=()=>{source.disconnect();if(this.source===source){this.source=undefined;g.studio.mouth=0;g.studio.speaker='';}};
   this.started=this.lastAt=ctx.currentTime;this.lastFile=file;
   source.start();this.source=source;g.studio.speaker=speaker;
  }).catch(()=>{/* Keep the visible Czech cue if decoding fails. */});
 }
}
