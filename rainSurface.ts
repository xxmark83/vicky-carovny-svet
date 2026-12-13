import type {CanopyLight} from './canopyLight';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {dot,floor,fract,materialColor,normalView,positionView,positionViewDirection,positionWorld,
 float,sin,smoothstep,uniform,vec2,vec3} from 'three/tsl';
import type {Node} from 'three/webgpu';
import {surfaceDetail} from './surfaceDetail';

// World-anchored ripple cells. The ring dies out before touching a cell border.
// Both the horizontal pools and the damp paving use the same metre/second clock.
export function rainRipples(clock:Node){
 const p=positionWorld.xz.mul(1.48);
 const id=floor(p);
 const seed=fract(sin(dot(id,vec2(23.41,51.57))).mul(4357.43));
 const life=fract(seed.mul(6.23).add(float(clock).mul(seed.mul(.83).add(1.08))));
 const origin=vec2(seed,fract(seed.mul(17.16))).sub(.5).mul(.29);
 const r=fract(p).sub(.5).sub(origin).length();
 const front=r.sub(life.mul(.33)).abs();
 return smoothstep(.003,.035,front).oneMinus().mul(life.oneMinus())
  .mul(smoothstep(.04,.21,life)).mul(smoothstep(12,27,positionView.z.negate()).oneMinus());
}

// A shallow film collects between raised stones. Sky colour is approximated;
// the expensive mirrored view is reserved for the nearest visible pond.
export function wetStone(low:boolean,canopyLight:CanopyLight){
 const grain=surfaceDetail('stone');
 const wet=uniform(0),time=uniform(0),light=uniform(1);
 const src=grain.material;
 const material=new MeshStandardNodeMaterial({
  vertexColors:true,map:src.map,normalMap:src.normalMap,normalScale:src.normalScale,roughnessMap:src.roughnessMap
 });
 const {x,z}=positionWorld;
 const depression=sin(x.mul(1.57).add(z.mul(.67))).add(sin(z.mul(2.48).sub(x.mul(.64))))
  .add(sin(x.mul(6.91).add(z.mul(4.39))).mul(.28));
 const pool=smoothstep(.14,.81,depression).mul(wet);
 const grazing=dot(normalView,positionViewDirection).abs().oneMinus().max(0).pow(2);
 const rim=grazing.mul(.54).add(.11).mul(pool);
 const gleam=low?rim:rim.add(rainRipples(time).mul(.85).mul(pool));
 material.colorNode=materialColor.rgb.mul(pool.mul(.44).oneMinus()).mul(canopyLight.shade);
 material.roughnessNode=pool.mul(.35).add(wet.mul(.47)).oneMinus().mul(.95);
 material.emissiveNode=vec3(.39,.65,.85).mul(gleam).mul(light);
 return {material,wet,time,light,dispose(){material.dispose();grain.dispose();}};
}
