import {riverTile} from './riverLight';
import {pondWake} from './pondWake';
import {rainRipples} from './rainSurface';
import {weatherForWorld,atmosphereForWorld} from './weather';
import type {Game} from './game';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {attribute,cameraPosition,cameraViewMatrix,vec4,uv,dot,mix,normalView,normalize,positionViewDirection,positionWorld,sin,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl';
import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {waterGeometry,type WaterPatch} from './waterGeometry';
export type {WaterPatch} from './waterGeometry';
// One animated material and one merged mesh per body of water, including its cascades.
export function Water({patches,storybook=false,game,low=false,cove=false}:{cove?:boolean;patches:WaterPatch[];storybook?:boolean;game?:Game;low?:boolean}){
 const contact=useMemo(()=>uniform(new THREE.Vector4()),[]);
 const direction=useMemo(()=>uniform(new THREE.Vector4()),[]);
 const rain=useMemo(()=>uniform(0),[]),skyLight=useMemo(()=>uniform(1),[]);
 const time=useMemo(()=>uniform(0),[]),geometry=useMemo(()=>waterGeometry(patches),[patches]);
 const tile=useMemo(()=>storybook&&game?riverTile():null,[storybook,game]);
 useEffect(()=>()=>tile?.dispose(),[tile]);
 const wake=useMemo(()=>cove?pondWake(time):null,[cove,time]);
 const material=useMemo(()=>{
  const m=new MeshStandardNodeMaterial({metalness:storybook?.12:.22,roughness:storybook?.19:.25,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  const {x,y,z}=positionWorld;
  if(storybook){
   const flow=attribute('waterFlow','vec4'),falling=flow.x,local=uv();
   const drift=sin(x.mul(.76).add(z.mul(.56)).sub(time.mul(.72)));
   const current=sin(z.mul(2.6).add(drift.mul(1.7)).add(x.mul(.82)).sub(time.mul(1.42)));
   const wave=sin(z.mul(5.2).add(x.mul(1.41)).add(current.mul(2.2)).sub(time.mul(2.15)));
   const fleck=sin(x.mul(4.7).sub(z.mul(1.7)).add(drift.mul(2)).add(time.mul(1.55)));
   const caustic=wave.mul(.55).add(current.mul(.28)).add(fleck.mul(.17));
   // Reflections of the sky on the ripples. Keep long, broken highlights.
   const ripple=game&&!low?rainRipples(time).mul(rain):rain.mul(0);
   const rippled=caustic.mul(.087).add(ripple.mul(.18)).mul(rain.mul(.5).add(1));
   const relative=positionWorld.xz.sub(contact.xy);
   const downstream=dot(relative,direction.xy);
   const span=dot(relative,vec2(direction.y,direction.x.negate())).abs();
   const chevron=span.sub(downstream.mul(.47)).sub(.67).add(current.mul(.12));
   const spray=smoothstep(.04,.47,chevron.abs()).oneMinus().mul(smoothstep(-.4,.8,downstream))
    .mul(smoothstep(1,7,downstream).oneMinus()).mul(contact.w);
   const rippleAt=(d:typeof relative)=>{
    const radius=d.length();
    return sin(radius.mul(10).sub(time.mul(5.1))).mul(smoothstep(.3,2.4,radius).oneMinus());
   };
   const touch=smoothstep(.95,1.9,contact.z.sub(y).abs()).oneMinus();
   const feet=rippleAt(relative).add(rippleAt(positionWorld.xz.sub(direction.zw)).mul(.58)).mul(touch);
   const drag=game&&!low?spray.add(feet.mul(.52)):spray;
   const surface=(wake?rippled.add(wake.value.mul(.189)):rippled).add(drag.mul(.178));
   // Anchor slopes in world space so turning the camera does not rotate
   // the wave normals. A direction (w=0) ignores the camera translation.
   const slope=game?cameraViewMatrix.mul(vec4(fleck.mul(.046),0,surface,0)).xyz:vec3(fleck.mul(.061),surface,0);
   const normal=normalize(normalView.add(slope.mul(falling.oneMinus())));
   const fresnel=dot(normal,positionViewDirection).clamp(0,1).oneMinus().pow(3);
   const glint=smoothstep(.76,.97,caustic).mul(smoothstep(-.4,.7,sin(z.mul(17).add(fleck.mul(3)))));
   const cell=tile?texture(tile,vec2(x.mul(.156).add(current.mul(.021)).add(time.mul(.012)),
     mix(z.mul(.174).sub(time.mul(.032)),y.mul(.061).add(time.mul(.27)),falling).add(fleck.mul(.014)))).r:null;
   const glimmer=cell&&tile&&!low?cell.mul(texture(tile,positionWorld.zx.mul(.128)
     .add(vec2(time.mul(.018),wave.mul(.019)))).r.mul(.68).add(.56)):cell;
   const sunlight=skyLight.mul(rain.mul(.82).oneMinus());
   const shore=flow.z.sub(local.x.abs()).add(drift.mul(.48)).add(wave.mul(.23));
   const channel=flow.w.negate().clamp();
   const shallows=smoothstep(.16,3.8,shore).oneMinus().mul(flow.y.max(channel));
   const depthTint=mix(vec3(.003,.031,.087),vec3(.004,.218,.268),drift.mul(.19).add(current.mul(.08)).add(.43));
   const water=mix(depthTint,vec3(.061,.59,.403),shallows);
   const lace=cell??smoothstep(.8,.98,sin(x.mul(3.55).add(drift.mul(1.64)).add(wave.mul(.76)))
    .mul(sin(z.mul(4.5).sub(current.mul(2.16))).abs()));
   const margin=smoothstep(.035,.52,shore).oneMinus().mul(flow.y.max(channel.mul(.65)));
   // The broken foam front follows a curved impact line. Use the same
   // filtered cell ridges for eddies and the bubbles falling into them.
   const arc=local.y.add(local.x.mul(local.x).div(flow.z).mul(.42)).add(caustic.mul(.43));
   const ring=sin(arc.mul(4.2).sub(time.mul(5.6))).max(0).pow(9).mul(smoothstep(1,7,arc).oneMinus());
   const front=cell?smoothstep(.15,2.1,arc.sub(cell.mul(.94))).oneMinus():smoothstep(.16,1.58,arc).oneMinus();
   const surf=front.add(ring.mul(.68)).mul(flow.y).min(1);
   const pool=mix(water.add(vec3(.092,.21,.165).mul(lace.mul(shallows))),
    vec3(.71,.95,.94),surf.max(margin.mul(.64)));
   // Positive vertical phase moves down the curtain, gathering into
   // turbulent white water at the foot of the falls.
   const sweep=x.add(sin(y.mul(.7).add(time.mul(1.8)).add(x.mul(1.5))).mul(.092));
   const stream=sin(sweep.mul(4.5).add(sin(x.mul(1.72)).mul(2.35))).mul(.5).add(.5);
   const line=sin(sweep.mul(12.4).add(x.cos().mul(4))).max(0).pow(5);
   const streak=sin(y.mul(1.9).add(time.mul(8.7)).add(sweep.mul(3.1))).max(0).pow(4).mul(stream);
   const ribbons=sin(sweep.mul(1.14).add(sin(y.mul(.37).add(time.mul(1.86))).mul(.36))).mul(.5).add(.5);
   const veil=stream.mul(.48).add(line.mul(.4)).add(streak.mul(.32)).mul(ribbons.mul(.57).add(.58));
   const foot=smoothstep(.3,2.1,local.y.add(fleck.mul(.58))).oneMinus();
   const edge=smoothstep(.015,.42,flow.z.sub(local.x.abs())).oneMinus();
   const foam=cell?foot.max(veil.add(edge.mul(stream).mul(.34))).min(1):foot.max(edge).max(veil);
   const curtain=mix(cell?vec3(.003,.128,.21):vec3(.016,.16,.29),vec3(.76,.98,1),foam);
   const crest=wake?wake.value.max(0).pow(4).min(1):null;
   const tint=mix(pool,vec3(.089,.49,.59),lace.mul(.137));
   const base=crest?mix(tint,vec3(.62,.95,.93),crest.mul(.61)):tint;
   const clear=surf.max(margin).oneMinus().clamp();
   const whitewater=glimmer?mix(curtain.mul(mix(vec3(.32,.68,.83),vec3(1),ribbons)),vec3(.76,1,1),
     glimmer.mul(foot.mul(.73).add(.16)).mul(stream)):curtain;
   const shallow=glimmer?base.add(vec3(.11,.38,.28).mul(glimmer).mul(clear)
     .mul(shallows.add(.24)).mul(sunlight)):base;
   // Fine threads falling at different speeds break up the large
   // sheets. The same ripples refract a narrow band of reflected sky.
   const filament=sin(sweep.mul(29).add(sin(y.mul(1.51).add(time.mul(6.7))).mul(.63)))
    .mul(.5).add(.5).pow(6).mul(stream);
   const falls=low?whitewater:mix(whitewater.mul(vec3(.51,.83,1.03)),vec3(.91,1,1),
    filament.mul(.55).add(foot.mul(.29)).add(line.mul(.14)));
   // Sunlit wavelets focus into a moving network in shallow water.
   const cellEdge=wave.mul(fleck).add(current.mul(.52)).abs();
   const caustics=smoothstep(.015,.126,cellEdge).oneMinus().mul(shallows)
    .mul(sunlight).mul(surf.oneMinus()).mul(.38);
   const breakers=smoothstep(.39,.75,surf.add(margin.mul(.71))).mul(lace.mul(.72).add(.24));
   const clearPool=low?shallow:mix(shallow.add(vec3(.38,.81,.62).mul(caustics)),vec3(.73,.97,1),breakers);
   // Sky reflection narrows in the channel under the trees. The wing
   // wake brightens only the actual water surface under the dragon.
   const reflectedBank=smoothstep(.52,.98,drift.add(wave.mul(.22))).mul(channel.mul(.28).add(.12));
   m.colorNode=mix(mix(clearPool,vec3(.006,.076,.085),reflectedBank),falls,falling);
   m.opacityNode=mix(flow.y.mul(clear).mul(-.14).add(.965),foam.mul(.23).add(.77),falling);
   m.normalNode=normal;
   // A low-cost broken sky reflection also runs on the two lighter profiles.
   const sky=mix(vec3(.045,.16,.19),vec3(.34,.55,.72),current.mul(.17).add(drift.mul(.16)).add(.52));
   const sparkle=glint.mul(smoothstep(.12,.7,drift)).mul(sunlight);
   const light=vec3(.96,.96,.82).mul(glint.mul(.95).add(surf.mul(.2)).add(ripple.mul(.74)))
    .add(vec3(2.4,1.89,1.22).mul(sparkle)).add(sky.mul(fresnel.mul(.84)));
   // On profiles without a mirror pass project the view ray onto the
   // upstream curtain. Its broken reflection stays below the falls when
   // walking along the bank, even when viewed from an angle.
   let bounce=light;
   if(low&&game){
    const toward=cameraPosition.z.sub(z);
    const ratio=local.y.div(toward.max(.1));
    const across=local.x.add(x.sub(cameraPosition.x).mul(ratio));
    const elevation=cameraPosition.y.sub(y).mul(ratio);
    const inside=smoothstep(0,.35,elevation).mul(smoothstep(0,1.3,flow.w.sub(elevation)));
    const width=flow.z.sub(cove?.75:3.5);
    const mask=smoothstep(-.6,.6,width.sub(across.add(caustic.mul(1.24)).abs()))
     .mul(inside).mul(smoothstep(0,2,toward)).mul(clear);
    const reflection=fresnel.mul(.52).add(.18).mul(wave.mul(.48).add(.58)).mul(mask);
    bounce=light.add(vec3(.48,.78,.9).mul(reflection));
   }
   const streaks=smoothstep(.58,.93,fleck.add(wave.mul(.17)).add(surface.mul(.6)))
    .mul(fresnel.mul(.73).add(.22)).mul(sunlight);
   const foamLight=drag.max(0).mul(lace.mul(.72).add(.48));
   const reflected=(low?bounce:bounce.add(vec3(1.17,.92,.59).mul(streaks.mul(.76))))
    .add(vec3(.72,1.34,1.45).mul(foamLight));
   m.emissiveNode=mix(crest?reflected.add(vec3(.26,.64,.59).mul(crest)):reflected,
    vec3(.14,.31,.38).mul(foam.add(.09)),falling).mul(skyLight);
  }else{
   const ripple=sin(x.mul(2.1).add(z.mul(1.6)).add(time.mul(1.4))).mul(sin(z.mul(3.2).sub(time.mul(1.8))));
   const foam=sin(x.mul(5).add(y.mul(1.5)).add(z.mul(2.5)).sub(time.mul(3))).max(0).pow(18).mul(.33);
   m.colorNode=mix(vec3(.014,.31,.52),vec3(.34,.8,.79),ripple.mul(.12).add(.1).add(foam));
   m.opacity=.9;
  }
  return m;
 },[time,storybook,game,low,rain,skyLight,wake,tile,cove,contact,direction]);
 useFrame(({clock})=>{
  if(!game){time.value=clock.elapsedTime;return;}
  time.value=game.mode==='menu'?clock.elapsedTime:game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  wake?.update(game);
  const p=game.player,h=game.flying?game.flightY:game.floor(p)+p.y;
  const sweep=game.riverRide.active&&!game.calm?1-THREE.MathUtils.smoothstep(p.y,3,6.1):0;
  contact.value.set(p.x,p.z,h,sweep);
  direction.value.set(Math.sin(game.cameraYaw),Math.cos(game.cameraYaw),game.wolf.x,game.wolf.z);
  rain.value=atmosphereForWorld(game).rain;
  skyLight.value=.28+.73*weatherForWorld(game).daylight-.13*rain.value;
 });
 useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);return <mesh geometry={geometry} material={material} receiveShadow/>;
}
