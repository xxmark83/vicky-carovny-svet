import {advanceFeet} from './footsteps';
import {BRIDGE,VALLEY_FOOTBRIDGES} from './valleyLayout';
import {pool} from './crystalBridge';
import {DESERT_SECRET} from './desert';
import type {Game} from './game';
import {CAVE} from './adventure';
import {attackRadius,distance} from './map';
import type {Vec} from './map';
import {findRoute} from './navigation';
export function updateWolf(g:Game,dt:number){
 const before={x:g.wolf.x,z:g.wolf.z};
 follow(g,dt);
 advanceFeet(g,'wolf',before,dt,g.wolfMood!=='roll'&&g.wolfMood!=='happy');
}

// Stay beside the player in open terrain, then tuck inside the rails at crossings.
export function followPoint(g:Game):Vec{
 const c=Math.cos(g.wolfHeading),s=Math.sin(g.wolfHeading);
 const p={x:g.player.x+c*1.65-s*.42,z:g.player.z-s*1.65-c*.42};
 const inside=(v:number,center:number,width:number)=>Math.max(center-width,Math.min(center+width,v));
 if(g.inCave){
  if(Math.abs(g.player.x-pool.x)<pool.halfWidth&&p.z>=pool.far-1&&p.z<=pool.near+1)
   p.x=inside(p.x,pool.x,pool.halfWidth-.55);
 }else if(!g.desert){
  if(Math.abs(p.z-BRIDGE.z)<12&&Math.abs(g.player.x-BRIDGE.x)<5.3)
   p.x=inside(p.x,BRIDGE.x,4.2);
  for(const b of VALLEY_FOOTBRIDGES)
   if(Math.abs(p.x-b.x)<14.5&&Math.abs(g.player.z-b.z)<2.8)
    p.z=inside(p.z,b.z,2);
 }
 return p;
}
function follow(g:Game,dt:number){
 const motion=Math.hypot(g.velocity.x,g.velocity.z);if(motion>.3){const a=Math.atan2(g.velocity.x,g.velocity.z);g.wolfHeading+=Math.atan2(Math.sin(a-g.wolfHeading),Math.cos(a-g.wolfHeading))*Math.min(1,dt*4);}
 let goal=followPoint(g);
 const formation=goal;
 const wings=g.butterflies.lead(g);
 const dragon=wings?undefined:g.dragon.lead(g);
 const lead=wings||dragon?undefined:g.trail.goal(g);
 const bell=wings||lead||dragon?undefined:g.chimes.lead(g);
 const scent=g.living.scent(g);
 const boss=g.enemies[12];g.wolfSafe=null;
 if(g.wolfMood==='roll'||g.wolfMood==='play')return;if(g.petTime>0){g.wolfMood='pet';g.wolf.yaw=Math.atan2(g.player.x-g.wolf.x,g.player.z-g.wolf.z);return;}
 if(!g.inCave&&boss.hp>0&&boss.windup>0&&distance(g.player,boss)<13){const a=Math.atan2(g.player.x-boss.x,g.player.z-boss.z);const radius=attackRadius(boss)+2;goal={x:boss.x+Math.sin(a)*radius,z:boss.z+Math.cos(a)*radius};g.wolfSafe=goal;g.wolfMood='protect';}
 else if(wings){goal=wings;g.wolfMood='sniff';}
 else if(dragon){goal=dragon;g.wolfMood='sniff';}
 else if(bell){goal=bell;g.wolfMood='sniff';}
 else if(lead){goal=lead;g.wolfMood='sniff';}
 else if(scent){goal={x:scent.x-1.1,z:scent.z+.45};g.wolfMood='sniff';}
 else if(g.desert&&!g.secretFound&&!g.flying&&distance(g.player,DESERT_SECRET)<18){goal={x:DESERT_SECRET.x+2,z:DESERT_SECRET.z+2};g.wolfMood='sniff';if(!g.wolfClue){g.wolfClue=true;g.say('Vlk: Haf! V písku je něco zlatého…','wolf');}}else if(!g.desert&&!g.inCave&&!g.passageOpen&&!g.flying&&distance(g.player,CAVE.entry)<22){goal={x:CAVE.entry.x-2,z:CAVE.entry.z+3};g.wolfMood='sniff';if(!g.wolfClue){g.wolfClue=true;g.say('Vlk: Haf! Za vodopádem cítím něco kouzelného…','wolf');}}
 else if(!g.flying&&g.guide.until>g.elapsed&&g.guide.path.length){goal=g.guide.path.find(p=>distance(p,g.player)>3)||g.guide.path.at(-1)!;g.wolfMood='sniff';}
 else if(g.flying&&distance(g.player,g.wolf)>30){g.wolfMood='wait';return;}
 else if(g.flying)g.wolfMood='wait';
 if(!g.canMove(goal)){let free:Vec|undefined;for(let radius=1;radius<=4&&!free;radius++)for(let i=0;i<12;i++){const p={x:goal.x+Math.sin(i*Math.PI/6)*radius,z:goal.z+Math.cos(i*Math.PI/6)*radius};if(g.canMove(p)){free=p;break;}}if(!free)return;goal=free;}
 const following=goal===formation&&!g.flying;
 const d=distance(g.wolf,goal);if(d<(following?.32:.8)){if(g.wolfMood==='sniff'){const p=wings?(distance(g.player,g.butterflies.target(g))>5?g.player:g.butterflies.target(g)):dragon||bell?g.player:lead?g.trail.point:scent??(g.guide.until>g.elapsed?g.target():g.desert?DESERT_SECRET:CAVE.entry);g.wolf.yaw=Math.atan2(p.x-g.wolf.x,p.z-g.wolf.z);}return;}
 const clear=(a:Vec,b:Vec)=>{const len=distance(a,b);for(let t=1;t<=Math.ceil(len/.65);t++){const f=Math.min(1,t*.65/len);if(!g.canMove({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f}))return false;}return true;};
 if(clear(g.wolf,goal)){g.wolfPath=[];}
 else if(g.elapsed>=g.wolfPlanAt&&(distance(goal,g.wolfGoal)>3||!g.wolfPath.length)){g.wolfPath=findRoute(g.wolf,goal,p=>g.canMove(p),8000,!g.desert);g.wolfPlanAt=g.elapsed+1.2;g.wolfGoal={...goal};}
 while(g.wolfPath.length&&distance(g.wolf,g.wolfPath[0])<.35)g.wolfPath.shift();const next=g.wolfPath[0]||goal;const a=Math.atan2(next.x-g.wolf.x,next.z-g.wolf.z);g.wolf.yaw+=Math.atan2(Math.sin(a-g.wolf.yaw),Math.cos(a-g.wolf.yaw))*Math.min(1,dt*8);const speed=Math.min(distance(g.wolf,next),dt*Math.min(g.flying?6:7,Math.max(.3,following?(d-.18)*6:(d-.6)*3)));g.move(g.wolf,Math.sin(a)*speed,Math.cos(a)*speed);
}
