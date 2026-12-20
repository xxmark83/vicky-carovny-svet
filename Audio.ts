import {LessonVoice} from './lessonVoice';
import {GuidePlayer,StoryPlayer} from './dialogue';
import {foxPhrase,hearBell,phraseStep,ringAt} from './chimeScore';
import {coalesceSounds} from './soundDesign';
import type {SoundEvent,SoundKind} from './soundDesign';
import {synthesizeEffect} from './effectSynth';
import type {Game} from './game';
import {waterMix} from './soundscape';
import {atmosphereForWorld} from './weather';
import {MUSIC_STEP_SECONDS,scoreStep} from './soundtrack';
export class Sounds {
 ctx:AudioContext|null=null;enabled=true;music=true;volume=.5;
 private master:GainNode|null=null;private effects:GainNode|null=null;private band:GainNode|null=null;private wind:GainNode|null=null;private stream:GainNode|null=null;private rain:GainNode|null=null;private noise:AudioBuffer|null=null;
 private waterPosition:PannerNode|null=null;
 private waterFilter:BiquadFilterNode|null=null;
 private echo:GainNode|null=null;
 private waterUpdate=0;
 private nextDrop=0;
 private finaleAt=-1;
 private rescueBeat=-1;
 private phrase=-1;
 private pingAt=0;
 private lastBell=0;
 private nextBird=0;private nextWing=0;private nextNote=0;private note=0;private wasActive=false;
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
 private tone(f:number,delay:number,duration:number,level:number,type:OscillatorType='sine',end?:number,music=false,output?:AudioNode){if(!this.ctx||!this.master)return;const c=this.ctx,t=c.currentTime+Math.max(0,delay),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,level),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(output??(music?this.band:this.effects)!);o.start(t);o.stop(t+duration+.03);o.onended=()=>{o.disconnect();g.disconnect();};}
 private percussion(delay:number,hat:boolean,accent=false){if(!this.ctx||!this.noise||!this.band)return;const c=this.ctx,t=c.currentTime+Math.max(0,delay),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='highpass';f.frequency.value=hat?6500:1400;g.gain.setValueAtTime(hat?.012:accent?.06:.04,t);g.gain.exponentialRampToValueAtTime(.0001,t+(hat?.045:.12));s.connect(f);f.connect(g);g.connect(this.band);s.start(t);s.stop(t+.16);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 readonly lessons=new LessonVoice();
 voice=true;private dialogue=new StoryPlayer();private narration=new GuidePlayer();
 private focusUntil=0;private variation=0;private effectAt=new Map<SoundKind,number>();
 lilyNote(index:number){
  if(!this.enabled||!this.ctx||!this.effects||document.hidden||this.ctx.state!=='running')return;
  const f=[392,493.88,587.33][index];
  if(!f)return;
  this.master?.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.018);
  this.tone(f,0,.71,.18);this.tone(f*2,.011,.33,.047);this.tone(f*3,.012,.16,.019);
 }
 play(kind:SoundKind,animal?:number){this.playEvents([{kind,animal}]);}
 playEvents(events:SoundEvent[]){if(!this.enabled||!this.ctx||!this.effects||!this.noise||this.ctx.state!=='running')return;
  const now=this.ctx.currentTime;if(events.some(e=>e.kind!=='step'))this.focusUntil=now+.25;
  for(const event of coalesceSounds(events)){const previous=this.effectAt.get(event.kind)??-Infinity;if(now-previous<.065)continue;this.effectAt.set(event.kind,now);synthesizeEffect(this.ctx,this.effects,this.noise,event,this.variation++);}
 }

 tick(g:Game){if(!this.ctx||!this.master)return;const now=this.ctx.currentTime,active=!document.hidden&&(g.inDialog||['menu','intro','playing','won','building','craft','lost'].includes(g.mode));this.dialogue.update(g,this.ctx,this.master,this.voice&&!this.lessons.talking&&active&&this.volume>0);
 this.narration.update(g,this.ctx,this.master,this.voice&&!this.lessons.talking&&active&&this.volume>0&&(g.mode!=='intro'||this.enabled));
 const talking=this.dialogue.talking||this.narration.talking||this.lessons.talking;
 this.master.gain.setTargetAtTime(active?this.volume:0,now,.075);
 // Leave space for consonants, then ease the scene back up after a line.
 this.effects!.gain.setTargetAtTime(this.enabled?(talking?.55:1.04):0,now,talking?.035:.22);
 this.band!.gain.setTargetAtTime(this.music?(talking?.17:now<this.focusUntil?.42:g.mode==='building'?.46:.62):0,now,talking?.035:.32);
 this.rain?.gain.setTargetAtTime(atmosphereForWorld(g).rain*.018,now,.8);this.wind?.gain.setTargetAtTime(g.inCave?.012:g.flying?.025:.012,now,.5);
 if(now>=this.waterUpdate&&this.waterPosition&&this.waterFilter){
  this.waterUpdate=now+.10;
  const water=waterMix(g);
  this.stream?.gain.setTargetAtTime(water.gain,now,.45);
  this.waterPosition.positionX.setTargetAtTime(water.x,now,.12);
  this.waterPosition.positionZ.setTargetAtTime(water.z,now,.12);
  this.waterFilter.frequency.setTargetAtTime(water.cutoff,now,.18);
  if(active&&this.enabled&&g.mode==='playing'&&water.gain>.012&&now>this.nextDrop){
   this.nextDrop=now+.65+Math.random()*1.9;
   const f=340+Math.random()*340;
   this.tone(f,0,.136,water.gain*.39,'sine',f*1.72,false,this.waterPosition);
   this.tone(f*.83,.067+Math.random()*.09,.093,water.gain*.21,'sine',f*1.33,false,this.waterPosition);
  }
  this.echo?.gain.setTargetAtTime(g.inCave?.27:g.desert?.025:.075,now,.35);
 }
 if(!g.chimes.shot)this.phrase=-1;
 if(g.chimes.shot&&g.mode==='playing'){
  const s=g.chimes.shot,beat=Math.floor((g.elapsed-s.at)/phraseStep);
  if(active&&this.music&&beat!==this.phrase){
   foxPhrase(this.ctx,this.band!,g.desert,s.returning,beat);
   this.phrase=beat;
  }
  this.wasActive=false;return;
 }
 if(this.lastBell!==g.chimes.step){
  this.lastBell=g.chimes.step;this.pingAt=now+.9;
 }
 if(active&&this.enabled&&g.chimes.active&&now>=this.pingAt){
  const cue=hearBell(g);this.pingAt=now+(cue?.interval??.33);
  if(cue)ringAt(this.ctx,this.effects!,cue);
 }
 if(g.mode!=='won')this.finaleAt=-1;
 if(g.mode==='won'&&g.portalTime<7){
  // Use the simulation beat. A suspended tab never queues a backlog of notes.
  const beat=Math.floor(g.portalTime/.36);
  if(active&&this.music&&beat!==this.finaleAt){
   this.finaleAt=beat;
   const score=g.desert?[62,69,74,78,81,78,74,69,71,76,79,83,81,78,76,69,74]:
    [67,71,74,79,83,81,79,74,72,76,79,84,83,81,74,71,79];
   if(beat<score.length){
    const freq=440*2**((score[beat]-69)/12);
    this.tone(freq,0,beat===16?1.24:.58,.109,'sine',undefined,true);
    this.tone(freq*2,.028,.43,.024,'sine',undefined,true);
    if(beat%4===0)this.tone(freq/4,0,1.24,.088,'triangle',undefined,true);
   }
  }
  this.wasActive=false;return;
 }
 if(g.living.crossing&&active&&this.music&&g.mode==='playing'){
  const beat=Math.floor(g.living.age/.32);
  if(this.rescueBeat!==beat){
   this.rescueBeat=beat;
   const note=[64,67,71,76,74,71,67,69,72,76,79,81,79,76,74,71,72,84][beat];
   if(note){
    const freq=440*2**((note-69)/12);
    this.tone(freq,0,.62,.082,'sine',undefined,true);
    this.tone(freq*2,.03,.32,.022,'sine',undefined,true);
    if(beat%4===0)this.tone(freq/4,0,1.02,.08,'triangle',undefined,true);
   }
  }
  this.wasActive=false;return;
 }
 this.rescueBeat=-1;
 if(!active||g.inDialog||g.mode==='lost'||!this.music){this.nextNote=now;this.wasActive=false;}else{if(!this.wasActive||this.nextNote<now-.3){this.nextNote=now+.025;}this.wasActive=true;
 const action=g.mode==='playing'&&(g.flying||g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-g.player.x,e.z-g.player.z)<12)||g.crowdAttacks.length>0);
 while(this.nextNote<now+.22){const delay=this.nextNote-now,s=scoreStep(this.note++,action);for(const n of s.notes){const f=440*2**((n.midi+(g.desert?2:0)-69)/12);this.tone(f,delay,n.length,n.gain,n.voice==='bass'||n.voice==='flute'?'triangle':'sine',undefined,true);if(n.voice==='bell')this.tone(f*2,delay,n.length*.4,n.gain*.18,'sine',undefined,true);}if(s.kick)this.tone(110,delay,.15,.095,'sine',48,true);if(s.snare)this.percussion(delay,false);if(s.hat)this.percussion(delay,true);if(s.accent)this.percussion(delay,false,true);if(g.magic.wind>.1&&g.mode==='playing')this.tone(g.desert?98:87,delay,.21,.067,'triangle',49,true);
 this.nextNote+=MUSIC_STEP_SECONDS*(g.magic.wind>.1?.88:1);}}
 if(!this.enabled||!active||g.mode!=='playing')return;
 if(!g.inCave&&!talking&&now>this.nextBird){
  this.nextBird=now+5+Math.random()*9;
  const f=(g.desert?1300:1570)+Math.random()*470,gap=.128+Math.random()*.13;
  this.tone(f,0,.118,.018,'sine',f*1.43);
  this.tone(f*1.35,gap,.157,.016,'sine',f*.91);
  if(Math.random()<.48)this.tone(f*.92,gap+.157,.102,.012,'sine',f*1.23);
 }
 if(g.flying&&now>this.nextWing){
  this.nextWing=now+1.6+Math.random()*1.8;
  this.tone(88,0,.31,.011,'triangle',54);this.tone(98,.36,.33,.008,'triangle',60);
 }
 }
 dispose(){this.lessons.stop();this.dialogue.dispose();this.narration.dispose();void this.ctx?.close();this.ctx=null;this.wasActive=false;}
}
