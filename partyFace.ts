import type {MeshStandardMaterial} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {materialColor,mix,normalView,positionViewDirection,sin,positionGeometry,smoothstep,uniform,vec2,vec3} from 'three/tsl';

// The eyelids are drawn on the existing skin in bind coordinates. They move
// with the head, even when the clip, scale and orientation all change at once.
// Measurements below are specific to the local v1 meshes (the wolf is offset).
export function partyFace(original:MeshStandardMaterial,wolf:boolean,fox=false,dragon=false,auri=false,boy=false){
 const close=uniform(0),joy=uniform(0),turn=uniform(0),lift=uniform(0);
 const material=new MeshStandardNodeMaterial({
  map:original.map,roughness:original.roughness,metalness:original.metalness,
  color:original.color,side:original.side
 });
 const p=positionGeometry;
 const side=smoothstep(wolf?-.13:-.02,wolf?-.09:.02,p.x);
 const cx=auri?side.mul(.144).sub(.083):boy?side.mul(.305).sub(.153):dragon?side.mul(.186).sub(.099):fox?side.mul(.121).sub(.072):wolf?side.mul(.3425).sub(.29):side.mul(.26).sub(.14);
 const cy=auri?side.mul(.011).add(.159):boy?side.mul(.02).add(1.235):dragon?side.mul(.005).add(.265):fox?side.mul(.012).add(.157):wolf?side.mul(.004).add(.858):side.mul(.014).add(1.422);
 const x=p.x.sub(cx).div(auri?.032:boy?.092:dragon?.049:fox?.034:wolf?.098:.072),y=p.y.sub(cy).div(auri?.040:boy?.10:dragon?.053:fox?.031:wolf?.088:.066);
 const front=auri?smoothstep(.10,.145,p.z):boy?smoothstep(.10,.18,p.z):dragon?smoothstep(.25,.292,p.z).mul(smoothstep(.384,.411,p.z).oneMinus()):fox?smoothstep(.243,.269,p.z).mul(smoothstep(.31,.336,p.z).oneMinus()):wolf?smoothstep(.34,.376,p.z).mul(smoothstep(.442,.481,p.z).oneMinus()):smoothstep(.216,.255,p.z);
 const oval=x.mul(x).add(y.mul(y));
 const mask=smoothstep(.92,1.43,oval).oneMinus().mul(front);
 const arc=x.mul(x).mul(joy.mul(-.19).add(.13)).add(joy.mul(.17)).sub(.16);
 const lid=arc.add(close.oneMinus().mul(1.39));
 const cover=smoothstep(-.075,.075,y.sub(lid)).max(smoothstep(.56,.96,close));
 const lining=smoothstep(.042,.116,y.sub(lid).abs()).oneMinus().mul(smoothstep(.72,1.01,x.abs()).oneMinus());
 const shade=auri?mix(vec3(.33,.086,.51),vec3(.132,.043,.36),smoothstep(-.8,1,y)):dragon?mix(vec3(.33,.86,.92),vec3(.039,.49,.59),smoothstep(-.8,1,y)):fox?mix(vec3(.99,.74,.38),vec3(.87,.41,.13),smoothstep(-.86,.97,y)):wolf?mix(vec3(.74,.67,.54),vec3(.22,.27,.325),smoothstep(-.84,.85,y)):
  mix(vec3(1,.606,.44),vec3(.91,.423,.305),smoothstep(-.55,1,y));
 const lidColor=mix(shade,vec3(.039,.015,.022),lining);
 // Both highlights follow the same small glance. The bottom lid rises
 // with a smile while a lifted brow opens the eye on an accented word.
 const gaze=x.sub(turn.mul(.24)),up=y.sub(lift.mul(.12));
 const glint=vec2(gaze.add(.27),up.sub(.21)).length();
 const light=smoothstep(.07,.16,glint).oneMinus().mul(mask).mul(close.oneMinus()).mul(dragon?1.28:fox?1.82:wolf?1.13:.35);
 // An iris reflection plus the soft light scattered through skin and fur.
 const rim=uniform(.14);
 const fresnel=normalView.dot(positionViewDirection).abs().oneMinus().clamp().pow(3);
 const speck=smoothstep(.03,.094,vec2(gaze.sub(.19),up.add(.23)).length()).oneMinus().mul(mask).mul(close.oneMinus());
 const lustre=vec3(.84,.95,1).mul(light.mul(1.38).add(speck.mul(.7)));
 const cheek=smoothstep(.5,1.08,vec2(x.abs().sub(.59),y.add(1.26)).length()).oneMinus().mul(front);
 const skin=mix(materialColor.rgb,dragon?vec3(.99,.48,.31):vec3(1,.25,.16),
  cheek.mul(joy.mul(wolf?.085:.19).add(wolf||fox||dragon||auri?0:.19)));
 // A scalloped thread and tiny two-tone diamonds follow the moving
 // hem in bind coordinates, including when the dress flares on landing.
 let base=skin;
 if(fox){
  const iris=smoothstep(.014,.081,skin.r.sub(skin.g)).mul(mask);
  base=mix(skin,vec3(skin.r.mul(.56),skin.r.mul(.29),skin.r.mul(.064)),iris);
 }else if(!wolf&&!dragon&&!auri&&!boy){
  const fabric=smoothstep(.49,.54,p.y).mul(smoothstep(.68,.76,p.y).oneMinus())
   .mul(smoothstep(.08,.26,materialColor.r.sub(materialColor.g)));
  const thread=sin(p.x.mul(41).add(p.z.mul(18)));
  const curve=p.y.sub(.611).sub(thread.mul(.018));
  const seam=smoothstep(.004,.011,curve.abs()).oneMinus();
  const drops=smoothstep(.011,.024,curve.sub(.051).abs().add(thread.abs().mul(.047))).oneMinus();
  base=mix(skin,vec3(1,.62,.129),fabric.mul(seam.max(drops)));
 }
 const lower=y.add(x.mul(x).mul(.17)).add(1.2).sub(joy.mul(.56)).add(lift.mul(.23));
 const smileLid=smoothstep(-.085,.07,lower).oneMinus().mul(joy).mul(close.oneMinus());
 const wink=cover.max(lining).mul(smoothstep(0,.15,close));
 const color=mix(base,lidColor,mask.mul(wink.max(smileLid)));
 material.colorNode=color;
 material.roughnessNode=mask.mul(close.oneMinus()).mul(-.51).add(wolf?.86:.72);
 material.emissiveNode=color.mul(vec3(.215,.188,.196)).add(lustre)
  .add(vec3(1,.68,.335).mul(fresnel.mul(rim).mul(1.25)));
 return {material,close,joy,rim,turn,lift};
}
