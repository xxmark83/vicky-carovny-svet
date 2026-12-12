import {MathUtils} from 'three';
import type {Game} from './game';
import type {Vec} from './map';
import {legAngles} from './characterMotion';
import {footBase,footSide,rigs,stride,type Walker} from './footsteps';
import {localSlope,offset,surfacePlane} from './walkSurface';

const clamp=MathUtils.clamp;
type Leg={z:number;down:number;pitch:number;roll:number;hip:number;bend:number;stretch:number};

// Sample each ankle separately. Lower the pelvis only enough to keep the longest
// supporting limb in reach, then solve the joints in the body's pitched frame.
export function groundPose(game:Game,low:boolean,walker:Walker,center:Vec,yaw:number,phase:number,weight:number){
 const r=rigs[walker],wolf=walker==='wolf',legs:Leg[]=[];
 const floor=surfacePlane(game,center,low);
 const pitch=wolf?clamp(localSlope(floor,yaw).pitch,-.38,.38):0;
 const c=Math.cos(pitch),s=Math.sin(pitch);
 let drop=0;
 for(let i=0;i<(wolf?4:2);i++){
  const arc=stride(walker,i,phase,weight);
  const base=footBase(walker,i),forward=base+arc.z;
  const ankle=offset(center,yaw,footSide(walker,i)*r.scale,forward*r.scale);
  const plane=surfacePlane(game,ankle,low),slope=localSlope(plane,yaw);
  const sole=r.sole*Math.min(1.2,Math.hypot(1,plane.dx,plane.dz));
  // A ledge or the riverbed below a bridge must never pull the whole character down.
  const height=clamp((plane.y-floor.y)/r.scale,-.25,.25)+sole+arc.lift;
  const z=forward*c-height*s-base,down=r.hip-height*c-forward*s;
  const reach=r.upper+r.lower-.001;
  drop=Math.max(drop,down-Math.sqrt(Math.max(0,reach*reach-z*z)));
  legs.push({z,down,pitch:clamp(slope.pitch,-.55,.55),roll:clamp(slope.roll,-.46,.46),hip:0,bend:0,stretch:1});
 }
 drop=Math.min(.155,drop);
 for(let i=0;i<legs.length;i++){
  const leg=legs[i];
  leg.down=Math.max(.16,leg.down-drop*c);
  leg.z-=drop*s;
  if(walker==='chicken'){
   leg.hip=Math.atan2(-leg.z,leg.down);
   leg.stretch=clamp(Math.hypot(leg.z,leg.down)/r.upper,.64,1.08);
  }else{
   const pose=legAngles(leg.z,leg.down,r.upper,r.lower,wolf&&i%2===0?-1:1);
   leg.hip=pose.hip;leg.bend=pose.bend;
  }
 }
 return {y:floor.y-r.scale*drop,pitch,legs};
}
