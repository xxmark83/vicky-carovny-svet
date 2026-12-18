import type {Game,Input} from './game';
import {BUILD_LOT,cellKey,inBuildLot,type BuildCell} from './building';
import {directions2,isLight,isMagic,isTrack,part} from './creatorCatalog';
import {heroCue} from './creatorVoice';
type Site=BuildCell&{original:BuildCell};
type Ride={type:string;site:Site;age:number;start:{x:number;z:number;yaw:number};route:Site[]};
const names:Record<string,string>={swing:'Zhoupat se',slide:'Sklouznout se',seat:'Posadit se',rock:'Nasednout',bounce:'Vyskočit',feed:'Přivolat zvířátko',track:'Jet vlakem',curve:'Jet vlakem',bed:'Odpočinout si'};
export const passable=(kind:number)=>['door','gate','arch','portal','track','curve','rug','bridge','bounce'].includes(part(kind)?.shape??'');
const ports=(c:Site)=>[c.turn??0,((c.turn??0)+(part(c.kind)?.shape==='curve'?1:2))%4];
export function trainPath(cells:Site[],start:Site){
 const map=new Map(cells.filter(c=>isTrack(part(c.kind)?.shape)).map(c=>[cellKey(c),c]));
 function walk(dir:number){
  const chain=[start],seen=new Set([start]);
  while(chain.length<=map.size){
   const prev=chain.at(-1)!,[dx,dz]=directions2[dir];
   const p=map.get(cellKey({x:prev.x+dx,y:prev.y,z:prev.z+dz}));
   if(!p||!ports(p).includes((dir+2)%4))break;
   if(p===start){chain.push(p);break}
   if(seen.has(p))break;
   seen.add(p);chain.push(p);dir=ports(p).find(x=>x!==(dir+2)%4)!;
  }
  return chain;
 }
 const [a,b]=ports(start).map(walk);
 if(a.length>1&&a.at(-1)===start)return a;
 const route=[...a.reverse().slice(0,-1),...b];
 if(route.length<2)return route;
 const loop=[...route,...route.slice(1,-1).reverse()],k=loop.indexOf(start);
 return [...loop.slice(k),...loop.slice(0,k),start];
}
export class CreatorRun{
 line='';lineMode='';lineId=0;voiceId=0;mouth=0;speaker='';
 ride:Ride|null=null;
 visitor:Site|null=null;arrival=0;
 lit=new WeakSet<BuildCell>();
 private cached?:BuildCell[];private meadow=false;private sites:Site[]=[];
 private current(g:Game){
  const meadow=!g.desert&&!g.inCave&&inBuildLot(g.player,2.4);
  const cells=meadow?g.build.cells:g.craft.field(g).cells;
  if(this.cached!==cells||this.meadow!==meadow){
   this.cached=cells;this.meadow=meadow;
   this.sites=cells.filter(c=>part(c.kind)).map(c=>({...c,original:c,x:c.x+(meadow?BUILD_LOT.x+.5:0),z:c.z+(meadow?BUILD_LOT.z+.5:0)}));
   if(this.visitor&&!cells.includes(this.visitor.original))this.visitor=null;
  }
  return this.sites;
 }
 nearby(g:Game){
  if(g.mode!=='playing'||g.flying||g.landing||g.inDialog||g.player.y>0)return;
  let best:Site|undefined,d=2.55;
  const h=g.standing(g.player);
  for(const p of this.current(g)){
   const s=part(p.kind)!.shape;
   if(!names[s]&&!isLight(s)&&!isMagic(s)||Math.abs(h-p.y)>1.75)continue;
   const distance=Math.hypot(p.x-g.player.x,p.z-g.player.z,p.y-h);
   if(distance<d){best=p;d=distance;}
  }
  return best;
 }
 offer(g:Game){
  if(this.ride)return this.ride.type==='train'?'Vystoupit':this.ride.type==='swing'||this.ride.type==='rock'?'Sesednout':'Vstát';
  const p=this.nearby(g);if(!p)return '';
  const shape=part(p.kind)!.shape;
  return isLight(shape)?this.lit.has(p.original)?'Zhasnout':'Rozsvítit':names[shape]??'Zkusit kouzlo';
 }
 start(g:Game){
  if(this.ride){this.stop(g);return true;}
  const p=this.nearby(g);if(!p)return false;
  const s=part(p.kind)!.shape;
  if(isLight(s)){
   if(this.lit.has(p.original)){this.lit.delete(p.original);g.emitSound('chime');}
   else{this.lit.add(p.original);heroCue(g,5);g.emitSound('magic');g.burst(p,'#ffde70',13);}
   return true;
  }
  if(isMagic(s)){heroCue(g,7);g.burst(p,part(p.kind)!.color,24);g.emitSound('treasure');g.react('joy',1.2);return true;}
  if(s==='feed'){
   const fence=this.current(g).filter(c=>['fence','gate','hedge'].includes(part(c.kind)!.shape)&&Math.hypot(c.x-p.x,c.z-p.z)<4.2);
   if(fence.length<2){g.say(fence.length?'Přidej ke krmítku ještě jeden díl plotu.':'Přidej ke krmítku dva díly plotu.');return true;}
   this.visitor=p;this.arrival=g.elapsed;heroCue(g,6);g.emitSound('wolf');g.burst(p,'#ffdc8a',16);return true;
  }
  const route=isTrack(s)?trainPath(this.current(g),p):[];
  if(isTrack(s)&&route.length<3){g.say('Připoj další kolej, nebo vyber hotovou trať.');return true;}
  const type=isTrack(s)?'train':s;
  g.cancelSword();g.velocity={x:0,z:0};g.walking=false;g.heroSpeed=0;
  this.ride={type,site:p,age:0,start:{x:g.player.x,z:g.player.z,yaw:g.player.yaw},route};
  heroCue(g,type==='train'?3:s==='bounce'?4:s==='slide'?1:s==='seat'||s==='bed'?2:0);
  g.emitSound(type==='train'?'chime':'jump');g.burst(p,'#72f6ff',12);return true;
 }
 stop(g:Game){
  const ride=this.ride;if(!ride)return;
  Object.assign(g.player,ride.start,{y:0,vy:0});g.wolfPath=[];g.wolfPlanAt=0;this.ride=null;g.invulnerable=Math.max(g.invulnerable,.8);
 }
 tick(g:Game,dt:number,input:Input){
  const ride=this.ride;if(!ride)return false;
  if(input.interact||input.jump||input.jumpTap||input.attack||Math.hypot(input.x,input.z)>.22||g.flying||g.landing){
   input.interact=false;input.jumpTap=false;this.stop(g);return true;
  }
  g.elapsed+=dt;ride.age+=dt;g.cameraYaw+=(input.turn||0)*dt*1.6*g.cameraSensitivity;
  const {age:t,type,site:p,route}=ride,theta=(p.turn??0)*Math.PI/2;
  let x=p.x,z=p.z,y=p.y,angle=theta;
  if(type==='train'){
   // The centre of a bend is half a tile away from both rail ends.
   const n=route.length-1,u=(t*2.35+.5)%n,i=Math.floor(u),f=u-i;
   const a=route[(i+n-1)%n],b=route[i],c=route[i+1];
   const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-b.x,ez=c.z-b.z;
   if(dx*ex+dz*ez===0){
    const phi=Math.PI*f/2,cs=Math.cos(phi),sn=Math.sin(phi);
    x=b.x+.5*(dx*(sn-1)+ex*(1-cs));z=b.z+.5*(dz*(sn-1)+ez*(1-cs));
    angle=Math.atan2(dx*cs+ex*sn,dz*cs+ez*sn);
   }else{
    const reverse=dx!==ex||dz!==ez,d=reverse?-Math.abs(f-.5):f-.5;
    x=b.x+dx*d;z=b.z+dz*d;angle=Math.atan2(dx,dz)+(reverse&&f>=.5?Math.PI:0);
   }
   y+=.72;
   if(Math.floor(t*4)!==Math.floor((t-dt)*4))g.soundQueue.emit('step');
  }else if(type==='slide'){
   const u=Math.min(1,t/1.4),f=u*u;const d=1.94*f-.82;
   x+=d*Math.sin(theta);z+=d*Math.cos(theta);y+=1.36*(1-f)+.07;
   if(t>1.55){this.stop(g);if(g.canMove({x,z})){g.player.x=x;g.player.z=z;}g.burst(g.player,'#ffd680',12);return true;}
  }else if(type==='bounce'){
   const f=t%1;y+=.35+4*f*(1-f)*2.65;
   if(t>=3){this.stop(g);return true;}
   if(f<dt)g.emitSound('jump');
  }else if(type==='swing'||type==='rock'){
   const a=Math.sin(t*3.1)*(type==='swing'?(g.calm?.25:.65):.16),d=Math.sin(a)*1.44;
   x+=d*Math.sin(theta);z+=d*Math.cos(theta);y+=(type==='swing'?.12:.06)+1.44*(1-Math.cos(a));
  }else y+=.02;
  Object.assign(g.player,{x,z,yaw:angle,y:y-g.standing({x,z}),vy:0});
  return true;
 }
}
