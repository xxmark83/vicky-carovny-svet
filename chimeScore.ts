import type {Game} from './game';
import {clearApproach} from './perception';
import {distance} from './map';

export const phraseStep=.355;
// Cink's call and the wolf's answer. The caravan answers a fourth higher
// and in a different mode. Zero is a rest, not a held note.
const wood=[76,79,83,0,81,79,74,0,72,76,79,84,83,79,76,72];
const sands=[81,82,86,0,88,86,82,0,77,81,84,88,86,82,81,74];
const waves=new WeakMap<BaseAudioContext,PeriodicWave>();

export function foxPhrase(ctx:BaseAudioContext,music:AudioNode,desert:boolean,reply:boolean,beat:number,offset=0){
 if(beat<0||beat>=16)return;
 const t=ctx.currentTime+offset;
 let string=waves.get(ctx);
 if(!string){
  string=ctx.createPeriodicWave(new Float32Array(10),Float32Array.of(0,1,.46,.34,.23,.112,.076,.037,.021,.011));
  waves.set(ctx,string);
 }
 function play(note:number,duration:number,level:number,bow:boolean,detune=0){
  const voice=ctx.createOscillator(),env=ctx.createGain(),vol=env.gain;
  if(bow)voice.setPeriodicWave(string!);
  else voice.type='sine';
  voice.frequency.value=440*2**((note-69)/12);
  const end=t+duration;
  voice.detune.setValueAtTime(detune-5,t);
  voice.detune.linearRampToValueAtTime(detune,t+.065);
  for(let i=1;i<duration*10;i++)
   voice.detune.linearRampToValueAtTime(detune+(i%2===0?1:-1)*(bow?6:3),t+i*.1);
  vol.setValueAtTime(.0001,t);
  vol.linearRampToValueAtTime(level,t+(bow?.18:.047));
  vol.linearRampToValueAtTime(level*.72,t+duration*.57);
  vol.exponentialRampToValueAtTime(.0001,end);
  voice.connect(env);env.connect(music);voice.start(t);voice.stop(end+.016);
  voice.onended=()=>{voice.disconnect();env.disconnect();};
 }
 const note=(desert?sands:wood)[beat],root=(desert?[50,46,53,50]:[48,43,45,48])[beat>>2];
 if(beat%4===0){
  play(root,1.51,.062,true,-4);play(root+7,1.47,.033,true,4);
  if(reply)play(root+12,1.39,.037,true);
 }
 if(note){
  play(note,beat===15?.47:.42,.073,false);
  play(note+12,.28,.009,false);
  if(reply&&beat>6)play(note-12,.52,.034,true,4);
 }
}

export function hearBell(g:Game){
 if(!g.chimes.active||g.chimes.shot||g.mode!=='playing'||g.flying||g.inCave||g.landing)return null;
 const p=g.chimes.target(g),r=distance(g.player,p);
 if(r>19||r<1.6)return null;
 const dx=p.x-g.player.x,dz=p.z-g.player.z;
 const blocked=!clearApproach(g,g.player,p);
 const c=Math.cos(g.cameraYaw),s=Math.sin(g.cameraYaw);
 return {pan:(dx*c-dz*s)/r,volume:(1-r/21)*(blocked?.028:.076),muted:blocked,
  interval:1.75+r*.15,frequency:[659.25,783.99,987.77,523.25][g.chimes.step-1]*(g.desert?1.12246:1)};
}

// A brief three-partial location cue. The dry chime is an effect and is
// independent of the music slider. Solid cover attenuates upper partials.
export function ringAt(ctx:BaseAudioContext,out:AudioNode,cue:NonNullable<ReturnType<typeof hearBell>>,offset=0){
 const pan=ctx.createStereoPanner(),t=ctx.currentTime+offset;
 pan.pan.value=Math.min(.96,Math.max(-.96,cue.pan));pan.connect(out);
 for(const [i,ratio] of [1,2.01,3.98].entries()){
  const osc=ctx.createOscillator(),env=ctx.createGain(),peak=cue.volume*(i?cue.muted?.013:.19:1);
  osc.frequency.value=cue.frequency*ratio;
  env.gain.setValueAtTime(.00001,t);env.gain.exponentialRampToValueAtTime(peak,t+.018);
  env.gain.exponentialRampToValueAtTime(.00001,t+.96/(1+i));
  osc.connect(env);env.connect(pan);osc.start(t);osc.stop(t+.99/(1+i));
  osc.onended=()=>{osc.disconnect();env.disconnect();if(!i)pan.disconnect();};
 }
}
