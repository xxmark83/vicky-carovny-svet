import type {Game,Input,Saved} from './game';
import {shortest} from './wolfSong';

// Seconds, x, saddle height, z. Rise before each lip, leave the middle
// stretches low for the wing wash, clear the footbridges and turn west.
const stops=[
 [0,100,16,-87],[1,100,14,-99],[2.5,100,28,-116],
 [4,105,30,-136],[5,108.4,29,-149],[6.5,114.6,26.4,-170],
 [8,120,25.9,-188],[9.4,125.3,26.6,-206],[11,131.2,28,-226],
 [12.4,136,30,-241],[14,136,51,-264],[15.4,140,52,-281],
 [16.6,144,51,-298],[17.7,150,50,-311],[19.4,151,77,-336],
 [21,146,78,-357],[22.6,144,76,-378],[24,140,73,-397],
 [25.2,138,73.4,-412],[26.2,136,80,-424],[27.6,134,105,-443],[28.2,132,109,-450],
 [30,110,124,-465],[32,78,129,-474],[34,47,121,-482],[35.8,27,112,-489]
];
export const rideDuration=stops[stops.length-1][0];
export const riverArches=[[119,23,-185],[140,70,-397]];
export function riverPoint(time:number){
 let i=0;
 while(i<stops.length-2&&time>stops[i+1][0])i++;
 const a=stops[i],b=stops[i+1],pre=stops[Math.max(0,i-1)],post=stops[Math.min(stops.length-1,i+2)];
 const dt=b[0]-a[0],t=Math.min(1,Math.max(0,(time-a[0])/dt));
 const at=(k:number)=>{
  const m0=(b[k]-pre[k])*dt/(b[0]-pre[0]),m1=(post[k]-a[k])*dt/(post[0]-a[0]);
  return a[k]+(b[k]-a[k])*t*t*(3-2*t)+t*(1-t)*((1-t)*m0-t*m1);
 };
 return {x:at(1),y:at(2),z:at(3)};
}
function bearing(t:number){
 const a=riverPoint(t-.28),b=riverPoint(t+.54);
 return Math.atan2(a.x-b.x,a.z-b.z);
}

// A reversible interlude. Physics, encounters, story clocks and rewards
// remain at the launch point. Saving mid-ride always saves the real flight.
export class RiverRide{
 time=0;
 pitch=0;
 private origin?:{save:Saved;player:Game['player'];velocity:Game['velocity'];walking:boolean;yaw:number;bank:number};
 get active(){return !!this.origin;}
 get saved(){return this.origin?.save;}
 toggle(g:Game){
  if(g.mode!=='playing')return;
  if(this.active){this.end(g);return;}
  if(g.desert||!g.flying||g.landing||g.inCave||g.living.rolling)return;
  g.sky.stop();g.cancelSword();
  this.origin={save:g.save(),player:{...g.player},velocity:{...g.velocity},walking:g.walking,
   yaw:g.living.yaw,bank:g.living.bankAngle};
  this.time=0;g.walking=false;
  this.place(g);g.emitSound('takeoff');
 }
 end(g:Game){
  const origin=this.origin;if(!origin)return;
  const {save,player,velocity,walking,bank,yaw}=origin;
  this.origin=undefined;
  Object.assign(g.player,player);Object.assign(g.velocity,velocity);
  g.cameraYaw=save.flight!.yaw;g.cameraPitch=save.flight!.pitch;g.flightY=save.flight!.y;
  g.elapsed=save.elapsed;g.walking=walking;
  g.living.yaw=yaw;g.living.bankAngle=bank;this.time=this.pitch=0;
 }
 private place(g:Game){
  const t=this.time,p=riverPoint(t),a=bearing(t),ahead=riverPoint(t+.55);
  g.elapsed=this.origin!.save.elapsed+t;
  g.flightY=p.y;g.cameraYaw=a;
  Object.assign(g.player,{x:p.x,z:p.z,y:p.y-g.floor(p),yaw:a+Math.PI,vy:0});
  g.living.yaw=g.player.yaw;
  g.living.bankAngle=g.calm?0:Math.max(-.24,Math.min(.24,-shortest(bearing(t+.6)-a)*.79));
  this.pitch=g.calm?0:Math.atan2(ahead.y-p.y,Math.max(5,Math.hypot(ahead.x-p.x,ahead.z-p.z)))*.32;
 }
 tick(g:Game,dt:number,input:Input){
  if(!this.active)return false;
  this.time+=dt;
  if(this.time>=rideDuration||Math.hypot(input.x,input.z)>.17||input.attack||input.attackTap||
    input.magic||input.magicTap||input.interact||input.jumpTap||Math.abs(input.turn||0)>.16){
   this.end(g);
   input.interact=input.attackTap=input.jumpTap=input.magicTap=false;
  }else this.place(g);
  return true;
 }
}
