import type {Vec} from './map';

// The inlay's tip is local -Z after the plane is laid flat.
export function compassMark(player:Vec,target:Vec){
 const dx=target.x-player.x,dz=target.z-player.z;
 const distance=Math.hypot(dx,dz);
 if(distance<=6)return null;
 return {x:player.x+dx*3.35/distance,z:player.z+dz*3.35/distance,yaw:Math.atan2(-dx,-dz)};
}
