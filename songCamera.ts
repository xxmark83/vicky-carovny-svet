import type {Game} from './game';
import {bearing,glades,pulse,shortest,songLength} from './wolfSong';

// First a stag/wolf two-shot, then cut across to the two friends. Leave
// screen space above the heads for the line of dialogue on narrow displays.
export function songCamera(g:Game,portrait:boolean){
 const s=g.song.shot;
 if(!s)return null;
 const t=g.elapsed-s.at,w=g.wolf,h=g.player,p=glades[s.index];
 const close=t>=3.28;
 const target=close?h:p;
 const middle={x:(w.x+target.x)/2,z:(w.z+target.z)/2};
 const dx=target.x-w.x,dz=target.z-w.z,d=Math.hypot(dx,dz);
 const away=bearing(target,w);
 const side=shortest(s.yaw-bearing(target,s.origin))<0?-1:1;
 // Choose the lane once. A wolf settling into formation must never flip
 // the lens to the opposite side halfway through the shot.
 const start=s.origin,ax=bearing(target,start)+side*.91;
 const across=(h.x-start.x)*Math.cos(ax)-(h.z-start.z)*Math.sin(ax);
 const along=(h.x-start.x)*Math.sin(ax)+(h.z-start.z)*Math.cos(ax);
 const overlap=!close&&!portrait&&along>0&&Math.abs(across)<1.29;
 const spin=close?Math.PI*.5+(t-3.28)*.083:(portrait?.25:overlap?.49:.84)+t*.045;
 const a=away+side*spin;
 const range=close?Math.max(2.37,portrait?d*2.35+.8:d*.8+1.26):
  Math.max(4.5,d*(portrait?1.26:.81)+1.62)+(overlap?1.22:0);
 const x=middle.x+Math.sin(a)*range,z=middle.z+Math.cos(a)*range;
 const height=(g.standing(w)+g.standing(target))*.5;
 const y=Math.max(g.floor({x,z})+1.14,height+(close?1.22+t*.052:2.2+range*.1));
 return {x,y,z,lookX:middle.x,lookZ:middle.z,lookY:height+(close?1.13:1.55),
  mix:pulse(t,0,songLength,.78),close};
}
