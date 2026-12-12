import type {Game,Input} from './game';
import {distance,type Vec} from './map';
import {ease,pulse,shortest} from './wolfSong';

// The lantern star already identifies each fish. Only the visit is transient.
export const koiColors=['#ff7041','#38e6ee','#ffce46','#ff62a9'];
export const koiNames=['Jiskřička','Kapka','Sluníčko','Mašlička'];
export const visitLength=5.3;
export type Visit={index:number;at:number;yaw:number;place:Vec;answered:boolean;dived:boolean};

export function beginVisit(g:Game,index:number,place:Vec):Visit|null{
 if(distance(g.wolf,g.player)>5.2||distance(g.wolf,place)>8||g.trail.shot||g.song.shot||g.lantern.shot)return null;
 g.walking=false;g.heroSpeed=g.wolfSpeed=0;
 g.velocity={x:0,z:0};g.guide.until=0;g.guide.path=[];g.friendIdle=0;
 return {index,place,at:g.elapsed,yaw:g.cameraYaw,answered:false,dived:false};
}

export function tickVisit(g:Game,input:Input){
 const s=g.fair.visit;
 if(!s)return;
 const t=g.elapsed-s.at;
 if(t>=visitLength||g.inCave||g.desert||g.flying||g.landing||g.hurtFlash>0||g.attackTime>0||
    Math.hypot(input.x,input.z)>=.12||input.turn||Math.abs(shortest(g.cameraYaw-s.yaw))>.035||
    input.jump||input.magic||input.attack||input.jumpTap||input.magicTap||input.attackTap||input.interact){
  input.interact=false;g.fair.visit=null;return;
 }
 if(!s.answered&&t>=2.12){
  s.answered=true;g.emitSound('peep');g.wolfMood='sniff';g.wolfMoodTime=1.48;
  g.react('surprise',.95);
 }
 if(!s.dived&&t>=3.51){
  s.dived=true;g.emitSound('chime',s.index);
  g.wolfMood='happy';g.wolfMoodTime=1.48;g.react('joy',1.45);
 }
}

export function visitLine(g:Game){
 const s=g.fair.visit;
 if(!s)return '';
 const age=g.elapsed-s.at;
 if(age<1.96)return 'Vikoušek: Vlku, z lampionu vyletěla rybka!';
 if(age<3.51)return 'Vlk: Haf! Lechtá mě na čumáčku!';
 return g.fair.complete?'Vikoušek: Všechny čtyři! Pojďme k vodopádu.':`Vikoušek: To je ${koiNames[s.index]}! Bydlí pod vodopádem.`;
}

// A continuous world-space trajectory, equally valid with a stationary camera.
export function visitor(g:Game){
 const s=g.fair.visit;
 if(!s)return null;
 const t=g.elapsed-s.at,p=s.place,w=g.wolf;
 const r=Math.hypot(p.x-w.x,p.z-w.z);
 const dx=r>.2?(p.x-w.x)/r:0,dz=r>.2?(p.z-w.z)/r:-1;
 const side=((g.player.x-w.x)*dz-(g.player.z-w.z)*dx)>0?-1:1;
 const yaw=Math.atan2(dx,dz);
 const travel=ease((t-.52)/1.82),up=ease((t-3.41)/1.37);
 const lateral=side*(.68*Math.sin(travel*Math.PI)+.24+up*1.14);
 const along=(1-travel)*r+travel*(.917+.061*Math.cos(t*4.73)+up*1.67);
 const floor=g.standing(w);
 const y=floor+(g.standing(p)-floor)*(1-travel)+1.318+(1-travel)*.82+
  1.01*Math.sin(travel*Math.PI)+.1*Math.sin(t*5)+up*2.52;
 return {x:w.x+dx*along+dz*lateral,y,z:w.z+dz*along-dx*lateral,
  dx,dz,side,yaw:yaw+Math.PI+side*(.37+up*2.48),pitch:.31*Math.cos(travel*Math.PI)+up*.97,
  size:pulse(t,.17,4.76,.49)*(.86+.1*Math.sin(t*4)),age:t};
}

export function visitCamera(g:Game,portrait:boolean){
 const fish=visitor(g);
 if(!fish)return null;
 const {dx,dz,side,age:t}=fish,w=g.wolf;
 const close=t>=1.94;
 const a=close?2.74:Math.min(distance(g.fair.visit!.place,w)*.55,3.8);
 const across=close?(portrait?4.13:2.86)+ease((t-3.2)/1.2)*1.32:portrait?8.7:5.86;
 const x=close?w.x+dx*(a-.6)+side*dz*across:
  w.x+dx*a+side*dz*across*.68-dx*across*.55;
 const z=close?w.z+dz*(a-.6)-side*dx*across:
  w.z+dz*a-side*dx*across*.68-dz*across*.55;
 const h=g.standing(w),lift=ease((t-3.45)/1.36);
 return {x,z,y:Math.max(g.floor({x,z})+1.24,h+(close?1.54+lift*.77:3.37)),
  lookX:w.x+dx*(close?.45+.92*lift:a),lookZ:w.z+dz*(close?.45+.92*lift:a),lookY:h+(close?1.16+lift*1.61:1.55),
  close,mix:pulse(t,0,visitLength,.85)};
}
