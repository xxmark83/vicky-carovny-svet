import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,RepeatWrapping,Vector3} from 'three';
import {mix,positionWorld,sin,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl';
import {random} from './map';
import type {Game} from './game';
import {weatherForWorld,atmosphereForWorld} from './weather';

// A seamless penumbra tile with families of broad compound leaves. Generate
// once per valley. The ground and the stone path share one texture sample.
export function leafShadows(){
 const size=256,r=random(3163),light=new Uint8Array(size*size).fill(255);
 function patch(x:number,y:number,a:number,w:number,h:number,opacity:number){
  const c=Math.cos(a),s=Math.sin(a),radius=Math.ceil(Math.max(w,h));
  for(let j=Math.floor(y)-radius;j<=y+radius;j++)for(let i=Math.floor(x)-radius;i<=x+radius;i++){
   const u=((i-x)*c+(j-y)*s)/w,v=((j-y)*c-(i-x)*s)/h;
   const d=u*u+v*v;
   if(d<1){
    const idx=(i&255)+size*(j&255);
    light[idx]*=1-Math.min(1,(1-d)*2.1)*opacity;
   }
  }
 }
 // Layer soft distant crowns with sharper pairs of leaflets near gaps.
 // Bake into the same repeating mask so the path and its banks agree.
 // Keep the original crown positions and sunlit gaps along the path.
 for(let i=0;i<36;i++){
  const a=r()*6.28,x=r()*size,y=r()*size;
  patch(x,y,a,33,19,.49);
  for(let j=0;j<20;j++){
   const t=a+j*2.39,b=j*1.89,c=Math.cos(t),s=Math.sin(t);
   const length=7+8*r(),width=3+4*r(),alpha=.4+.4*r();
   const px=x+c*b,py=y+s*b;
   patch(px,py,t+.49,length,width,alpha*.67);
   for(const side of [-1,1]){
    patch(px-side*s*width*.7,py+side*c*width*.7,t+side*.82,length*.72,width*.57,alpha*.82);
   }
  }
 }
 return light;
}
export function sunWindow(day:number,cloud:number,rain:number){
 return Math.max(0,Math.min(1,(day-.18)*1.46))*(1-cloud*.92)*(1-rain);
}

export function canopyLight(){
 const tile=new DataTexture(leafShadows(),256,256,RedFormat);
 tile.wrapS=tile.wrapT=RepeatWrapping;tile.generateMipmaps=true;
 tile.minFilter=LinearMipmapLinearFilter;tile.magFilter=LinearFilter;tile.needsUpdate=true;
 const frame=uniform(new Vector3());
 const sway=sin(positionWorld.z.mul(1.44).add(frame.z)).mul(.005);
 const uv=positionWorld.xz.mul(.057).add(frame.xy).add(vec2(sway,sway.mul(-.53)));
 const beam=smoothstep(.04,.88,texture(tile,uv).r);
 const sun=uniform(0);
 const shade=mix(vec3(1),mix(vec3(.36,.53,.80),vec3(1.37,1.17,.92),beam),sun);
 return {shade,update(game:Game,calm:boolean){
  const w=weatherForWorld(game),air=atmosphereForWorld(game);
  const t=game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  const offset=calm?0:Math.sin(t*.92)*.004;
  frame.value.set(.31*w.sunX/w.sunY+offset,.31*(w.sunZ+10)/w.sunY,calm?0:t*1.48);
  sun.value=game.flying?0:sunWindow(w.daylight,w.overcast,air.rain);
 },dispose(){tile.dispose();}};
}
export type CanopyLight=ReturnType<typeof canopyLight>;
