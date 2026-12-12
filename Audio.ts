import {coalesceSounds} from './soundDesign';
import type {SoundEvent,SoundKind} from './soundDesign';
import {synthesizeEffect} from './effectSynth';
import type {Game} from './game';
import {surfaceAt,waterMix} from './soundscape';
import {atmosphereForWorld} from './weather';
import {MUSIC_STEP_SECONDS,scoreStep} from './soundtrack';
export class Sounds {
 ctx:AudioContext|null=null;enabled=true;music=true;volume=.5;
 private master:GainNode|null=null;private effects:GainNode|null=null;private band:GainNode|null=null;private wind:GainNode|null=null;private stream:GainNode|null=null;private rain:GainNode|null=null;private noise:AudioBuffer|null=null;
 private waterPosition:PannerNode|null=null;
 private waterFilter:BiquadFilterNode|null=null;
 private echo:GainNode|null=null;
 private waterUpdate=0;
 private nextStep=0;private nextBird=0;private nextWing=0;private nextNote=0;private note=0;private wasActive=false;
 unlock(){if(!this.ctx){const ctx=this.ctx=new AudioContext();const master=this.master=ctx.createGain(),effects=this.effects=ctx.createGain(),band=this.band=ctx.createGain(),limiter=ctx.createDynamicsCompressor();master.gain.value=0;limiter.threshold.value=-14;limiter.knee.value=18;limiter.ratio.value=4;master.connect(limiter);limiter.connect(ctx.destination);effects.connect(master);band.connect(master);
 const reflection=ctx.createDelay(.3),decay=ctx.createGain(),damping=ctx.createBiquadFilter();
 reflection.delayTime.value=.117;decay.gain.value=.29;
 damping.type='lowpass';damping.frequency.value=2700;
 this.echo=ctx.createGain();this.echo.gain.value=0;
 effects.connect(reflection);reflection.connect(damping);damping.connect(decay);
 decay.connect(reflection);damping.connect(this.echo);this.echo.connect(master);
 const buffer=this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 for(const [kind,hz] of [['wind',650],['stream',2400],['rain',5200]] as const){const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();noise.buffer=buffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=hz;gain.gain.value=0;noise.connect(filter);filter.connect(gain);if(kind==='stream'){
  this.stream=gain;this.waterFilter=filter;
  const pan=this.waterPosition=ctx.createPanner();
  pan.panningModel='equalpower';pan.rolloffFactor=0;
  gain.connect(pan);pan.connect(effects);
 }else{
  gain.connect(effects);
  if(kind==='wind')this.wind=gain;else this.rain=gain;
 }
 noise.start();}}
 if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});}
 private tone(f:number,delay:number,duration:number,level:number,type:OscillatorType='sine',end?:number,music=false){if(!this.ctx||!this.master)return;const c=this.ctx,t=c.currentTime+Math.max(0,delay),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,level),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect((music?this.band:this.effects)!);o.start(t);o.stop(t+duration+.03);o.onended=()=>{o.disconnect();g.disconnect();};}
 private percussion(delay:number,hat:boolean,accent=false){if(!this.ctx||!this.noise||!this.band)return;const c=this.ctx,t=c.currentTime+Math.max(0,delay),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='highpass';f.frequency.value=hat?6500:1400;g.gain.setValueAtTime(hat?.012:accent?.06:.04,t);g.gain.exponentialRampToValueAtTime(.0001,t+(hat?.045:.12));s.connect(f);f.connect(g);g.connect(this.band);s.start(t);s.stop(t+.16);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 speaking=false;private focusUntil=0;private variation=0;private effectAt=new Map<SoundKind,number>();
 play(kind:SoundKind,animal?:number){this.playEvents([{kind,animal}]);}
 playEvents(events:SoundEvent[]){if(!this.enabled||!this.ctx||!this.effects||!this.noise||this.ctx.state!=='running')return;
  const now=this.ctx.currentTime;if(events.length)this.focusUntil=now+.25;
  for(const event of coalesceSounds(events)){const previous=this.effectAt.get(event.kind)??-Infinity;if(now-previous<.065)continue;this.effectAt.set(event.kind,now);synthesizeEffect(this.ctx,this.effects,this.noise,event,this.variation++);}
 }

 tick(g:Game){if(!this.ctx||!this.master)return;const now=this.ctx.currentTime,active=!document.hidden&&['menu','intro','playing','won','building'].includes(g.mode);this.master.gain.setTargetAtTime(active?this.volume:0,now,.1);this.effects!.gain.setTargetAtTime(this.enabled?1.3:0,now,.04);this.band!.gain.setTargetAtTime(this.music?(this.speaking?.20:now<this.focusUntil?.48:g.mode==='building'?.55:.75):0,now,.08);
 this.rain?.gain.setTargetAtTime(atmosphereForWorld(g).rain*.018,now,.8);this.wind?.gain.setTargetAtTime(g.inCave?.012:g.flying?.025:.012,now,.5);
 if(now>=this.waterUpdate&&this.waterPosition&&this.waterFilter){
  this.waterUpdate=now+.10;
  const water=waterMix(g);
  this.stream?.gain.setTargetAtTime(water.gain,now,.45);
  this.waterPosition.positionX.setTargetAtTime(water.x,now,.12);
  this.waterPosition.positionZ.setTargetAtTime(water.z,now,.12);
  this.waterFilter.frequency.setTargetAtTime(water.cutoff,now,.18);
  this.echo?.gain.setTargetAtTime(g.inCave?.27:g.desert?.025:.075,now,.35);
 }
 if(!active||!this.music){this.nextNote=now;this.wasActive=false;}else{if(!this.wasActive||this.nextNote<now-.3){this.nextNote=now+.025;}this.wasActive=true;
 const action=g.mode==='intro'||g.flying||g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-g.player.x,e.z-g.player.z)<12)||g.crowdAttacks.length>0;
 while(this.nextNote<now+.22){const delay=this.nextNote-now,s=scoreStep(this.note++,action);for(const n of s.notes){const f=440*2**((n.midi+(g.desert?2:0)-69)/12);this.tone(f,delay,n.length,n.gain,n.voice==='bass'||n.voice==='flute'?'triangle':'sine',undefined,true);if(n.voice==='bell')this.tone(f*2,delay,n.length*.4,n.gain*.18,'sine',undefined,true);}if(s.kick)this.tone(110,delay,.15,.095,'sine',48,true);if(s.snare)this.percussion(delay,false);if(s.hat)this.percussion(delay,true);if(s.accent)this.percussion(delay,false,true);this.nextNote+=MUSIC_STEP_SECONDS;}}
 if(!this.enabled||!active||g.mode!=='playing')return;
 if(g.walking&&!g.flying&&!g.landing&&g.player.y<.1&&now>this.nextStep){this.nextStep=now+.3;
  const surface=surfaceAt(g);
  const wood=surface==='wood',stone=surface==='stone';
  this.tone(wood?126:stone?315:174,0,.074,wood?.077:.036,'triangle',wood?63:96);
  if(wood)this.tone(245,.018,.104,.029,'sine',129);
  else if(stone)this.tone(720,.008,.032,.014,'triangle',350);
  else if(this.noise&&this.effects){
   const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();
   source.buffer=this.noise;filter.type='bandpass';filter.frequency.value=surface==='sand'?3200:1220;
   gain.gain.setValueAtTime(.052,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.115);
   source.connect(filter);filter.connect(gain);gain.connect(this.effects);
   source.start(now,Math.random());source.stop(now+.12);
   source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  }
 }
 if(!g.inCave&&now>this.nextBird){this.nextBird=now+6+Math.random()*8;this.tone(1600,0,.16,.025,'sine',2300);this.tone(2100,.24,.2,.02,'sine',1400);}
 if(!g.inCave&&now>this.nextWing){this.nextWing=now+2.8;this.tone(85,0,.35,.012,'triangle',55);this.tone(95,.45,.35,.01,'triangle',60);}}
 dispose(){void this.ctx?.close();this.ctx=null;this.wasActive=false;}
}
