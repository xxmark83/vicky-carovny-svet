import {Color,DataTexture,LinearFilter,MathUtils,RedFormat,RepeatWrapping,Vector3} from 'three';
import type {Camera} from 'three';
import {dot,exp,float,mix,screenUV,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl';
import type {ShaderNodeObject} from 'three/tsl';
import type {Node} from 'three/webgpu';
import type {Game} from './game';
import {noiseTile,lightWeather} from './mist';
import {sandForWorld,weatherForWorld} from './weather';

// March from the eye to the opaque depth (in view space) and integrate
// extinction and single scattering. A moving canopy mask approximates sun
// visibility. The sun and wind share world axes with the directional light.
export function volumeLight(samples:number){
 const tile=new DataTexture(noiseTile(),128,128,RedFormat);
 tile.wrapS=tile.wrapT=RepeatWrapping;
 tile.magFilter=tile.minFilter=LinearFilter;tile.needsUpdate=true;
 const noise=texture(tile);
 const axis=()=>uniform(new Vector3());
 const origin=axis(),right=axis(),up=axis(),forward=axis(),sun=axis();
 const drift=uniform(0),extinction=uniform(0),lit=uniform(0),sunPatch=uniform(0);
 const tint=uniform(new Color()),beam=uniform(new Color());
 function composite(color:Node,depth:Node){
  const limit=float(depth).min(62);
  const ray=forward.add(right.mul(screenUV.x.mul(2).sub(1))).add(up.mul(screenUV.y.mul(-2).add(1)));
  const forwardScatter=dot(ray.normalize(),sun).max(0).pow(5).mul(1.45).add(.45);
  const length=limit.div(samples).mul(ray.length());
  const breeze=vec2(drift,drift.mul(.29));
  let trans:ShaderNodeObject<Node>=float(1),glow:ShaderNodeObject<Node>=float(0);
  for(let i=0;i<samples;i++){
   const range=limit.mul((i+.5)/samples);
   const p=origin.add(ray.mul(range));
   const bank=noise.sample(p.xz.add(p.y.mul(.35)).mul(.028).add(breeze)).r;
   const roof=p.xz.add(sun.xz.mul(float(11).sub(p.y).div(sun.y.max(.26))));
   const gap=smoothstep(.50,.659,noise.sample(roof.mul(.071).add(breeze.mul(.46))).r);
   // A low layer of valley haze drifts through the trunks. Reuse
   // the bank noise for a thinner upper layer and a denser floor.
   const altitude=p.y.sub(bank.mul(2.6));
   const skirt=smoothstep(-1.3,1.1,altitude).oneMinus().mul(.66);
   const density=smoothstep(-1,8,altitude).oneMinus().add(skirt)
    .mul(bank.mul(1.43).add(.066)).mul(smoothstep(4,16,range));
   const attenuation=exp(density.mul(length).mul(extinction).negate());
   glow=glow.add(trans.mul(attenuation.oneMinus()).mul(gap));
   trans=trans.mul(attenuation);
  }
  // Project the same canopy along the light direction onto the depth
  // surface. Limit the effect to the valley, fading before the far plane.
  const at=origin.add(ray.mul(limit));
  const roof=at.xz.add(sun.xz.mul(float(11).sub(at.y).div(sun.y.max(.26))));
  const field=noise.sample(roof.mul(.071).add(breeze.mul(.46))).r;
  const leaves=noise.sample(roof.mul(.38).sub(breeze.mul(.16))).r.sub(.5);
  const gap=smoothstep(.485,.665,field.add(leaves.mul(.4)));
  const weight=sunPatch.mul(smoothstep(4,10,limit))
   .mul(smoothstep(35,59,limit).oneMinus()).mul(smoothstep(3,10,at.y).oneMinus());
  const patch=mix(vec3(.51,.68,.94),vec3(1.49,1.26,1.065),gap);
  const shaded=vec3(color).mul(mix(vec3(1),patch,weight));
  return mix(tint,shaded,trans).add(beam.mul(glow).mul(lit).mul(forwardScatter));
 }
 function update(game:Game,camera:Camera,dt:number){
  const w=weatherForWorld(game),air=lightWeather(game);
  const inverse=camera.projectionMatrixInverse.elements;
  camera.updateMatrixWorld();
  const basis=camera.matrixWorld;
  origin.value.copy(camera.position);
  // Local ground reference keeps the fog bank at the feet of a climbing player.
  origin.value.y-=game.standing(game.player);
  right.value.setFromMatrixColumn(basis,0).multiplyScalar(inverse[0]);
  up.value.setFromMatrixColumn(basis,1).multiplyScalar(inverse[5]);
  forward.value.setFromMatrixColumn(basis,2).negate();
  sun.value.set(w.sunX,w.sunY,w.sunZ+10).normalize();
  drift.value=(game.mode==='intro'?game.introTime:game.elapsed+game.portalTime)*.009;
  // In the desert the same depth march sees suspended sand, with no
  // canopy colour projected onto the dunes. Keep the sky clear in flight.
  const dusty=game.desert&&!game.flying&&(game.mode==='playing'||game.mode==='paused'||game.mode==='won');
  const sand=sandForWorld(game);
  extinction.value=MathUtils.damp(extinction.value,dusty?.0028+sand*.013:air.falloff,3,Math.min(dt,.1));
  lit.value=air.sunlight*2.28;
  sunPatch.value=air.open&&!game.flying?air.sunlight*(1-air.rain):0;
  tint.value.setRGB(.115+w.daylight*.29,.16+w.daylight*.425,.31+w.daylight*.38);
  tint.value.multiplyScalar(1-.17*air.rain);
  if(game.desert)tint.value.setRGB(.63,.351,.193).multiplyScalar(.26+.74*w.daylight);
  beam.value.set(w.sun).lerp(new Color('#ffc076'),game.desert?.72:.46);
 }
 return {composite,update,dispose:()=>tile.dispose()};
}
