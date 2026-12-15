import {meetMira} from './dragon';
import {ease} from './wolfSong';
import type {Vec} from './map';

// The ring and interaction target stay at the authored point. As the
// player passes beneath Mira, she banks away from the view down the path.
// Smoothly trade lateral clearance for height when changing sides.
export function passByMira(p:Vec,yaw:number,calm:boolean){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const dx=meetMira.x-p.x,dz=meetMira.z-p.z;
 const depth=s*dx+c*dz,side=c*dx-s*dz;
 const near=ease((depth+1.25)/1.65)*ease((5.5-depth)/2);
 const weight=near*ease((2.3-Math.abs(side))/1.55);
 const direction=2*ease((side+1.15)/1.2)-1;
 const travel=direction*weight*1.36;
 const rise=weight*((calm?.12:.29)+1.72*(1-direction*direction));
 return {x:meetMira.x+c*travel,z:meetMira.z-s*travel,rise,bank:calm?0:travel*.11};
}
