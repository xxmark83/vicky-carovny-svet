import type {Profile} from './graphics';
import type {Game} from './game';
import {atmosphereForWorld,weatherForWorld} from './weather';
import {random} from './map';

export function sampleCount(profile:Profile,native:boolean,forest:boolean){
 if(!native||!forest)return 0;
 return profile==='cinematic'?12:profile==='ultra'?8:profile==='high'?5:0;
}
export function breezeAt(t:number){
 return .69+.21*Math.sin(t*.47)+.25*Math.sin(t*.13+1.3)+.33*Math.sin(t*.95)**8;
}
export function lightWeather(g:Game){
 const w=weatherForWorld(g),{rain}=atmosphereForWorld(g);
 const dark=1-w.daylight;
 const open=!g.desert&&!g.inCave&&g.mode!=='building'&&g.mode!=='menu';
 return {rain,open,
  falloff:open&&!g.flying?(.008+.005*dark+.018*rain):0,
  sunlight:(1-w.overcast*.84)*(.26+w.daylight*.74),
  shadowSoftness:1+.45*w.overcast+.26*rain,
  lamp:Math.min(1,.17+dark**2*1.35+.32*rain)};
}

// Periodic value noise. Both the scattering and the density use this one small texture.
export function noiseTile(){
 const rng=random(9141),size=128,field=new Float32Array(size*size);
 const ease=(v:number)=>v*v*(3-2*v);
 for(const [grid,weight] of [[4,.52],[8,.29],[16,.14],[32,.05]]){
  const values=Array.from({length:grid*grid},()=>rng());
  const get=(x:number,y:number)=>values[(y%grid)*grid+x%grid];
  for(let i=0;i<field.length;i++){
   const x=(i%size)*grid/size,y=Math.floor(i/size)*grid/size;
   const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);
   const row=(j:number)=>get(a,j)*(1-u)+get(a+1,j)*u;
   field[i]+=weight*(row(b)*(1-v)+row(b+1)*v);
  }
 }
 return Uint8Array.from(field,x=>Math.round(x*255));
}
