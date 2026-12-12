import type {MeshStandardMaterial} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {materialColor,mix,positionGeometry,smoothstep,uniform,vec2,vec3} from 'three/tsl';

// The eyelids are drawn on the existing skin in bind coordinates. They move
// with the head, even when the clip, scale and orientation all change at once.
// Measurements below are specific to the local v1 meshes (the wolf is offset).
export function partyFace(original:MeshStandardMaterial,wolf:boolean){
 const close=uniform(0),joy=uniform(0);
 const material=new MeshStandardNodeMaterial({
  map:original.map,roughness:original.roughness,metalness:original.metalness,
  color:original.color,side:original.side
 });
 const p=positionGeometry;
 const side=smoothstep(wolf?-.13:-.02,wolf?-.09:.02,p.x);
 const cx=wolf?side.mul(.3425).sub(.29):side.mul(.26).sub(.14);
 const cy=wolf?side.mul(.004).add(.858):side.mul(.014).add(1.422);
 const x=p.x.sub(cx).div(wolf?.098:.072),y=p.y.sub(cy).div(wolf?.088:.066);
 const front=wolf?smoothstep(.34,.376,p.z).mul(smoothstep(.442,.481,p.z).oneMinus()):smoothstep(.216,.255,p.z);
 const oval=x.mul(x).add(y.mul(y));
 const mask=smoothstep(.92,1.43,oval).oneMinus().mul(front);
 const arc=x.mul(x).mul(joy.mul(-.19).add(.13)).add(joy.mul(.17)).sub(.16);
 const lid=arc.add(close.oneMinus().mul(1.39));
 const cover=smoothstep(-.075,.075,y.sub(lid)).max(smoothstep(.56,.96,close));
 const lining=smoothstep(.042,.116,y.sub(lid).abs()).oneMinus().mul(smoothstep(.72,1.01,x.abs()).oneMinus());
 const shade=wolf?mix(vec3(.74,.67,.54),vec3(.22,.27,.325),smoothstep(-.84,.85,y)):
  mix(vec3(1,.606,.44),vec3(.91,.423,.305),smoothstep(-.55,1,y));
 const lidColor=mix(shade,vec3(.039,.015,.022),lining);
 const glint=vec2(x.add(.27),y.sub(.21)).length();
 const light=smoothstep(.07,.16,glint).oneMinus().mul(mask).mul(close.oneMinus()).mul(wolf?1.13:.35);
 const skin=materialColor.rgb.add(vec3(light));
 const color=mix(skin,lidColor,mask.mul(cover.max(lining)).mul(smoothstep(0,.15,close)));
 material.colorNode=color;
 material.emissiveNode=color.mul(vec3(.19,.17,.16));
 return {material,close,joy};
}
