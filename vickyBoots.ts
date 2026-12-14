import {MathUtils,Vector3} from 'three';
import type {Bone,Group} from 'three';
import type {Game} from './game';
import type {PartyModel} from './partyModels';
import {surfacePlane} from './walkSurface';

// vicky-v1.glb heel and toe contact pads in their own bone frames. One
// triangle sample per boot, plus its slope, covers both ends of a sole.
const heel=new Vector3(),toe=new Vector3(),centre=new Vector3();
function support(game:Game,low:boolean,foot:Bone,tip:Bone,left:boolean,floor:number){
 tip.updateWorldMatrix(true,false);
 if(left){
  heel.set(-.12,.046,.11);toe.set(.032,.077,-.064);
 }else{
  heel.set(.122,.039,.107);toe.set(-.032,.081,-.064);
 }
 heel.applyMatrix4(foot.matrixWorld);
 toe.applyMatrix4(tip.matrixWorld);
 centre.lerpVectors(heel,toe,.5);
 const plane=surfacePlane(game,centre,low);
 const rise=MathUtils.clamp((toe.x-centre.x)*plane.dx+(toe.z-centre.z)*plane.dz,-.08,.08);
 // Account for the rounded tread and half-width of the shoe on a cross slope.
 const edge=.006+Math.min(.022,.035*Math.hypot(plane.dx,plane.dz));

 return MathUtils.clamp(plane.y-floor,-.14,.14)+floor+edge-Math.min(heel.y+rise,toe.y-rise);
}

// Correct the whole imported rig after the mixer. Keep the upward flight
// of a running stride and never reach down from a ledge into the river.
export function settleBoots(root:Group,actor:PartyModel,game:Game,low:boolean){
 const b=actor.bones;
 const floor=surfacePlane(game,game.player,low).y;
 root.position.y=floor;
 const left=support(game,low,b.LeftFoot,b.LeftToeBase,true,floor);
 const leftSole=Math.min(heel.y,toe.y);
 const right=support(game,low,b.RightFoot,b.RightToeBase,false,floor);
 const lowest=Math.min(leftSole,heel.y,toe.y);
 const flight=MathUtils.smoothstep(game.heroSpeed,1.8,3.55);
 const lift=MathUtils.clamp(lowest-floor-.024,0,.10)*flight;
 root.position.y+=MathUtils.clamp(Math.max(left,right)+lift,-.12,.15);
}
