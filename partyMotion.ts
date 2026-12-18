import {beat,expression} from './acting';
import {articulation} from './dialogue';
import {blink} from './characterMotion';
import {listen} from './wolfSong';
import {MathUtils,Quaternion,Vector3} from 'three';
import type {Bone,Group} from 'three';
import type {PartyModel} from './partyModels';
import type {Game,Enemy} from './game';
import {heroPose} from './heroMotion';
import {pawCorrection} from './wolfMotion';
import {wolfResponse} from './lantern';

const ramp=MathUtils.smoothstep,clamp=MathUtils.clamp;
const tau=Math.PI*2;
type Actor=PartyModel;
// AnimationMixer skips writes when successive samples are identical. Restore
// the previous sample before applying the next procedural layer, even on pause.
const saved=new WeakMap<Bone,Quaternion>();
function sample(actor:Actor){
 for(const bone of Object.values(actor.bones)){
  const q=saved.get(bone);
  if(q)bone.quaternion.copy(q);
 }
 actor.mixer.update(0);
}
function base(bone:Bone){
 let q=saved.get(bone);
 if(!q){q=new Quaternion();saved.set(bone,q);}
 q.copy(bone.quaternion);
}
function locomotion(actor:Actor,phase:number,speed:number,rest:number,action:number){
 const {walk,run,idle}=actor.actions;
 const moving=ramp(speed,.06,1.35)*(1-action),fast=ramp(speed,1.7,3.55);
 walk.weight=moving*(1-fast);
 run.weight=moving*fast;
 walk.time=walk.getClip().duration*((phase/tau+.21)%1);
 run.time=run.getClip().duration*((phase/tau+.24)%1);
 if(idle){idle.time=rest%idle.getClip().duration;idle.weight=Math.max(0,1-moving-action);}
 return moving;
}
const from=new Vector3(),to=new Vector3(),delta=new Quaternion();
function aim(actor:Actor,joint:Bone,end:Bone,x:number,y:number,z:number,weight=1){
 const parent=joint.parent!;
 parent.worldToLocal(end.getWorldPosition(from)).sub(joint.position).normalize();
 parent.worldToLocal(actor.scene.localToWorld(to.set(x,y,z))).sub(joint.position).normalize();
 base(joint);
 delta.setFromUnitVectors(from,to);
 delta.multiply(joint.quaternion);
 joint.quaternion.slerp(delta,weight);
}
export function poseVicky(actor:Actor,game:Game,t:number,air:boolean,tool:Group,crown:Group,turn=0,drive=0){
 const {scene,bones:b,actions:a,shape}=actor;
 const h=heroPose(game),g=game.heroGait,cue=beat(game,'Vikoušek');
 const reply=game.lilies.shot?t-game.lilies.shot.at:-1;
 const answer=game.song.shot?listen(game,t).answer:reply>=0?ramp(reply,0,.61)*(1-ramp(reply,4.1,5.79)):0;
 const jumping=game.player.y>0&&!air&&!game.landing;
 const swing=game.attackTime>0?Math.sin((1-game.attackTime/game.attackDuration)*Math.PI):0;
 const ready=clamp(game.swordCharge*2,0,1),special=air||jumping||ready>0||swing>0;
 // Stow the prop for the entire interaction. The weighted hand pose
 // eases in later than the body turn and used to obscure the face.
 const petting=game.petTime>0&&!special&&!game.walking;
 const pet=petting?wolfResponse(t,game.petTime,false,0).rub:0;
 const joy=game.mode==='won'||(game.mode==='intro'&&t>=57)?1:
  game.heroReaction==='joy'&&!special&&!game.walking&&!pet?ramp(game.heroReactionTime,0,.28):0;
 const surprise=game.heroReaction==='surprise'?ramp(game.heroReactionTime,0,.45):0;
 // The imported clip contains several takes. Pick one complete hop for rewards.
 const boy=actor.role==='marek';
 if(a.joy){
 a.joy.weight=joy;
 a.joy.time=game.mode==='won'||game.mode==='intro'?t%a.joy.getClip().duration:
  4.25+(1-clamp(game.heroReactionTime/1.4,0,1))*1.28;
 }
 const pace=locomotion(actor,g,air?0:game.heroSpeed,t,joy);
 // The idle take looks over both shoulders. Blend toward the neutral stance
 // so facing and the direction of the next step stay readable from behind.
 if(a.idle)a.idle.weight*=.22;
 sample(actor);
 const lookOnly=(1-pace)*(1-joy);
 base(b.Hips);b.Hips.rotateY(lookOnly*.045);
 // Lead with the eyes and shoulders, bank into a turn and shift weight
 // forward on acceleration. Keep the gaze level as the torso leans.
 const lean=clamp(drive*.26,-.12,.15);
 base(b.Spine);b.Spine.rotateX(pet*.34-surprise*.16+ready*.05+lean);
 b.Spine.rotateZ(-.23*turn);
 b.Spine.rotateY(swing*.28-.11*cue.gesture+turn*.28);
 base(b.Head);b.Head.rotateY(h.look*.42+lookOnly*.015+.21*cue.turn+.38*turn);
 b.Head.rotateX(.14*cue.nod-.034*lookOnly-surprise*.21+.08*pet+.135*answer+(jumping?-.12:0)-lean*.72);
 b.Head.rotateZ(surprise*.15+.12*answer+Math.sin(t*1.6)*.024+.15*turn);
 if(air||jumping){
  base(b.RightUpLeg);base(b.LeftUpLeg);
  b.RightUpLeg.rotateX(air?.56:.4);
  b.LeftUpLeg.rotateX(air?.32:-.52);
  base(b.RightLeg);b.RightLeg.rotateX(.55);
 }
 // Marek has his own shorter armature. Use the same hand targets relative to his shoulders.
 const wave=game.mode==='menu'&&!game.calm?Math.max(0,Math.sin(Math.min(1,(t%8)/3.3)*Math.PI)):0;
 const celebrate=Math.max(wave,h.wave,h.salute,.73*cue.gesture,boy?joy:0),reach=Math.max(pet,celebrate,surprise,answer,air?1:0,jumping?.6:0);
 if(reach>0){
  aim(actor,b.RightArm,b.RightHand,pet?-.23:answer?-.47:-.68+.13*wave*Math.sin(t*7),
   pet?(boy?.81:1.13)+Math.sin(t*8)*.04:air?1.2:(boy?1.34:1.55)+wave*.25,
   pet?.56:answer?.52:.25,reach*(boy?1:1-joy));
 }
 if(boy){
  // The boy's baked clips contain locomotion only. Give him his own celebration.
  base(b.RightForeArm);b.RightForeArm.rotateZ((wave*Math.sin(8*t)*.35+joy*.24));
  b.Head.rotateZ(.055*wave+.1*joy);
  b.Spine.rotateY(.1*joy*Math.sin(5*t));
 }
 const riding=game.studio.ride;
 if(riding&&riding.type!=='bounce'){
  for(const side of ['Left','Right']){const leg=b[side+'UpLeg'],knee=b[side+'Leg'];if(leg&&knee){base(leg);base(knee);leg.rotateX(-1.28);knee.rotateX(1.05);}}
  b.Spine.rotateX(riding.type==='slide'?-.18:Math.sin(riding.age*3.1)*.08);
 }
 const grip=1-joy,slash=game.swingId%3===1;
 aim(actor,b.LeftArm,b.LeftForeArm,.35-.11*swing,(boy?.76:1)-.10*(1-ready)+swing*.1,.14+.21*swing,grip);
 aim(actor,b.LeftForeArm,b.LeftHand,.49-swing*(slash?.65:.28),(boy?.72:.92)+ready*.3+swing*.2,.36+swing*.32,grip);
 scene.worldToLocal(b.LeftHand.getWorldPosition(tool.position));
 tool.position.x+=.052;tool.position.y+=.045;tool.position.z+=.045;
 tool.rotation.set(.19+1.38*swing-.54*ready,slash?swing*1.3:turn*.22,-.34-.18*pace+.045*Math.sin(g-.74)*pace-.3*ready,'YXZ');
 tool.scale.setScalar(.7*(1-joy));tool.visible=!riding&&joy<.95&&!petting&&!game.song.shot&&!game.fair.visit&&!game.lilies.shot&&!game.dragon.shot&&!game.trail.shot&&!game.chimes.shot;
 crown.visible=game.secretFound;
 if(crown.visible){
  scene.worldToLocal(b.Head.getWorldPosition(crown.position));
  crown.position.y+=boy?.79:.49;
  if(boy)crown.position.z+=.105;
 }
 if(boy){
  shape[0]=articulation(game,'Vikoušek');
  if(actor.face){actor.face.close.value=1-blink(t,4.4);actor.face.joy.value=joy;}
  return;
 }
 shape[3]=articulation(game,'Vikoušek');
 shape[2]=Math.max(joy,pet*.81,answer,cue.smile);
 if(actor.face){
  actor.face.joy.value=shape[2];
  expression(actor,cue,surprise);
  actor.face.close.value=Math.max(1-blink(t,4.7),.98*answer*ramp(Math.sin(t*3.1),.68,.98));
 }
 const gust=air?.18*Math.sin(t*4.2)+.073*Math.sin(t*7.7):0;
 const follow=.5+.5*Math.sin(2*g-1.42);
 shape[0]=Math.sin(g-.65)*pace*.85+.18*Math.sin(t*2.7)+.33*swing+gust-.38*turn;
 shape[4]=air?.86+.12*Math.sin(4.2*t-1.15):
  .045+.026*Math.sin(2.7*t-.91)+pace*(.22+.23*follow)+.24*swing+.09*Math.abs(turn)+.065*Math.max(0,drive)+(jumping?.29:0);
 shape[1]=Math.sin(g+.46)*pace*.55+pace*.55+(air?.76+.115*Math.sin(t*4.2-.84):jumping?.65:0);
}

export function poseWolf(actor:Actor,game:Game,t:number,turn:number,resting:boolean,response:ReturnType<typeof wolfResponse>,song=listen(game,t),curve=0,eager=game.wolfMood==='happy'?1:response.rub){
 const {bones:b,actions:a}=actor;
 const mood=game.wolfMood;
 const pet=response.rub;
 a.pet.time=clamp((2.2-game.petTime)*1.25,0,3);
 a.pet.weight=pet;
 const calm=1.35-1.24*Math.cos(t*1.05);
 const moving=locomotion(actor,game.wolfGait,game.wolfSpeed,calm,pet);
 sample(actor);
 // Paw heights differ between the stationary quadruped and running takes.
 actor.scene.position.set(.103,.14*pet+(.129-.08*ramp(calm,.64,2.52))*a.idle.weight+.026*moving,
  .12*(1-moving)-.13*moving);
 actor.scene.position.y+=pawCorrection(game.wolfGait,a.walk.weight,a.run.weight);
 // Anticipate a corner with the neck and let the tail counterbalance.
 // Keep the planted feet on the imported tracks.
 base(b.neck1);b.neck1.rotateY(curve*.22);b.neck1.rotateZ(-curve*.10);
 base(b.head);b.head.rotateY(turn*.75);
 b.head.rotateX(resting?.45:mood==='sniff'?.29:mood==='protect'?-.21:mood==='wait'?-.25:-.085-.12*pet-.64*song.howl-.11*song.answer);
 // A waiting guide turns one ear back towards the child. His breathing
 // and tail settle independently of the captured locomotion tracks.
 const waiting=game.butterflies.active||game.dragon.active&&game.dragon.waiting||game.chimes.active&&game.chimes.waiting;
 const listenBack=waiting&&!resting?(1-moving)*(1-pet):0;
 const speak=articulation(game,'Vlk'),cue=beat(game,'Vlk');
 b.head.rotateY(.24*cue.turn);b.head.rotateX(.16*cue.nod);
 const sniff=mood==='sniff'&&!resting?(1-moving)*Math.pow(Math.max(0,Math.sin(t*2.7)),3):0;
 b.head.rotateZ(response.tilt+song.tip+listenBack*.24*Math.sin(t*1.63));
 b.head.rotateX(sniff*.117*Math.sin(16*t)-.066*speak+.016*Math.sin(t*2.6)*(1-moving));
 actor.shape[1]=Math.max(speak,pet*.29,moving*.27*(.6+.4*Math.sin(t*7)));

 actor.shape[0]=Math.max(pet,mood==='happy'?1:0,song.answer,cue.smile);
 if(actor.face){
  actor.face.joy.value=actor.shape[0];
  expression(actor,cue);
  actor.face.close.value=Math.max(1-blink(t,4.7,1.3),pet*.99,resting?.98:0,song.howl);
 }
 // Crossfade the wag rhythms instead of changing frequency mid-swing.
 const wag=MathUtils.lerp(Math.sin(t*4.7),Math.sin(t*10),eager);
 const sway=1-.55*moving;
 base(b.tail1);b.tail1.rotateY(wag*(resting?.08:.24*sway+eager*.46+.34*song.answer)+.35*curve);
 b.tail1.rotateX(.25*listenBack-.18*pet-.13*song.answer);
 base(b.tail2);b.tail2.rotateY(MathUtils.lerp(Math.sin(t*4.7-.76),Math.sin(t*10-.76),eager)*(.21*sway+.18*eager)+.19*curve);
 b.tail2.rotateX(.055*Math.sin(t*3.4-.54)+song.answer*.16+.12*eager*Math.sin(t*10-1.42)+.08*moving*Math.cos(game.heroGait-.45));
 base(b.earL);base(b.earR);
 // A short, asymmetric double flick between longer listening poses.
 const flick=Math.max(0,Math.sin(t*1.17))**54;
 b.earR.rotateZ(flick*.26*sway);
 b.earL.rotateX(.18*song.answer-.23*song.howl+.056*Math.sin(2.4*t));
 b.earR.rotateX(.16*song.answer-.22*song.howl+.063*Math.sin(2.4*t-.73));
 b.earL.rotateY(-.49*listenBack-.36*Math.max(0,turn)+.17*sniff-.31*cue.lift);
 b.earR.rotateY(.36*Math.max(0,-turn));
 b.earR.rotateX(.33*listenBack-.12*speak-.22*cue.gesture);
 b.earL.rotateZ(response.twitch-.35*song.ears+.26*pet+(resting?.14:0));
 b.earR.rotateZ(-.35*pet+.27*song.ears-Math.sin(t*4)*.04);
}


export function poseAuri(actor:Actor,t:number,flap:number,planted:number){
 const shape=actor.shape;
 shape[0]=flap*(1-planted)+planted*(.16+.023*Math.sin(t*2.3));
 shape[1]=planted*.88+flap*flap*.6;
 shape[2]=.52+Math.sin(t*2.4)*.45;
 shape[3]=Math.sin(t*2.7)*.36+planted*.68;
}

export function poseGuardian(actor:Actor,e:Enemy,time:number){
 const t=time+e.id,freed=e.hp<=0;
 const wind=e.windup>0?1-e.windup/e.windupMax:0;
 const flinch=freed?0:Math.sin(Math.PI*clamp(e.hit/.3,0,1));
 if(actor.role==='sprig'){
  const walk=actor.actions.walk;
  walk.time=walk.getClip().duration*((e.gait/tau+.04)%1);
  walk.weight=1;sample(actor);
  const {Head,LeftArm,RightArm}=actor.bones;
  base(Head);Head.rotateZ(Math.sin(t*1.9)*.055);Head.rotateX(-wind*.17+.31*flinch);
  Head.rotateY(Math.sin(t*2.7)*.14*(freed?1:1-wind));
  for(const arm of [LeftArm,RightArm]){
   base(arm);arm.rotateX(-wind*.95+.37*flinch-(freed?1.85+Math.sin(t*6)*.25:0));
  }
 }else{
  actor.shape[0]=freed?.8+.35*Math.sin(t*6):wind+.15*Math.sin(t*3);
  actor.shape[1]=Math.sin(e.gait);
  actor.shape[2]=Math.sin(t*1.85)*.65;
  actor.scene.scale.y=1+.016*Math.sin(t*3)-wind*.12-flinch*.09;
 }
 actor.material.emissive.setRGB(freed?.62:.25+wind,freed?.63:.13,freed?.25:.49+wind);
 actor.material.color.setRGB(1,freed?1:.73,freed?1:.94);
}

// Two points down the centre seam on the wolf-v1 neckerchief. Follow the
// skinned scarf instead of the head, which pitches independently during a howl.
export function scarfPin(actor:PartyModel,position:Vector3){
 const mesh=actor.surface;
 actor.scene.parent!.updateWorldMatrix(true,false);
 actor.scene.updateMatrixWorld(true);
 mesh.getVertexPosition(10172,position);
 mesh.getVertexPosition(1459,from);
 position.lerp(from,.48);
 mesh.localToWorld(position);
 actor.scene.parent!.worldToLocal(position);
 position.z+=.021;
}
