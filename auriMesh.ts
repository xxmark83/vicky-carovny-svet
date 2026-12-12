import {bead,plume} from './finery';
import {BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,TubeGeometry,Vector3} from 'three';
import {assemble,sculpt} from './characterMesh';
import type {Coordinates} from './characterMesh';

const plum='#74558c', lavender='#b18dc9', cream='#f3cca9';
const pointed=(x:number,y:number,z:number):Coordinates=>[
 x*(.83-.51*y)+.24*y,y,z*(.95-.48*y)-y*.41,
];

export const auriBody=assemble(
 ...[-1,1].flatMap(side=>Array.from({length:8},(_,i)=>plume(
  [side*(.47-.019*Math.abs(3-i)),.246+.025*Math.cos(i),.726-i*.187],
  [.108,.207,.142],i%2?plum:'#8968ae',i%3?'#d89ed9':'#f6c68b',side*.48,.6))),

 sculpt([0,.035,.16],[.58,.59,1.29],plum,lavender),
 sculpt([0,-.325,.33],[.475,.34,.96],'#b98678',cream),
 sculpt([0,.31,1.05],[.427,.58,.68],plum,lavender),
 ...[0,1,2,3].map(i=>sculpt([0,-.487,i*.32-.11],[.329,.085,.206],'#c29381',cream)),
 ...[0,1,2,3].map(i=>sculpt([0,.564,i*.43-.92],[.167,.25,.23],'#7a527e','#d7a3d4',pointed)),
);

export const auriHead=assemble(
 ...[-1,1].flatMap(side=>[
  ...[0,1,2].map(i=>bead([side*(.46+.039*i),.192-.062*i,.426-i*.044],
   [.054,.054,.03],'#ce804d',0,0,'#ffe7a2')),
  plume([side*.321,.52,-.052],[.098,.213,.096],plum,'#f8daf2',-side*.69,.28)
 ]),
 bead([0,.486,.596],[.117,.143,.061],'#c47e49',0,0,'#ffe8a6'),
 bead([0,.495,.634],[.078,.096,.047],'#389ab9',0,0,'#98fff2'),

 sculpt([0,.205,.135],[.538,.484,.586],plum,'#c098d5'),
 sculpt([0,-.145,.53],[.395,.185,.381],'#a47b98',cream),
 sculpt([0,-.035,.617],[.428,.238,.417],'#a681b3','#c1a1d9'),
 ...[-1,1].flatMap(side=>[
  sculpt([side*.342,.474,-.02],[.143,.399,.177],'#c3977b','#f7e1be',
   (x,y,z)=>{const [nx,ny,nz]=pointed(x,y,z);return [nx+side*y*.32,ny,nz];}),
  sculpt([side*.44,.064,.376],[.159,.126,.218],'#a274ab','#d6a0cf'),
  sculpt([side*.159,.055,.974],[.061,.039,.025],'#533c60','#7f618b'),
  sculpt([side*.441,-.069,.673],[.036,.022,.104],'#674862','#a87691'),
 ]),
);

export const auriEye=assemble(
 sculpt([0,0,0],[.158,.187,.071],'#f4d0ab','#fff7db'),
 sculpt([0,0,.057],[.112,.139,.034],'#497775','#7ae7cf'),
 sculpt([0,.012,.082],[.06,.104,.026],'#3b2d49','#221c30'),
 sculpt([-.036,.07,.104],[.033,.036,.014],'#ffffff'),
 sculpt([.033,-.047,.098],[.015,.018,.011],'#c8f6df'),
);

export const auriLeg=assemble(
 sculpt([0,-.20,0],[.176,.298,.205],plum,lavender),
 sculpt([0,-.442,.112],[.183,.141,.32],plum,'#9475ad'),
 ...[-.104,0,.104].map(x=>sculpt([x,-.474,.355],[.047,.04,.063],'#bf9c8b',cream)),
);

export const auriTail=[
 sculpt([0,.025,-.4],[.374,.321,.66],plum,lavender),
 sculpt([0,.003,-.32],[.242,.225,.53],plum,lavender),
 assemble(
  sculpt([0,.023,-.34],[.151,.153,.53],plum,lavender),
  sculpt([0,.12,-.66],[.099,.213,.285],'#a6669b','#e2acc8',
   (x,y,z)=>[x,y-.45*z,z]),
 ),
];

function wing(){
 // Each finger supports a curved panel. Both surfaces share a continuous silhouette.
 const root=new Vector3(0,0,0);
 const tips=[
  new Vector3(.84,.24,1.19),new Vector3(2.07,.42,1.15),new Vector3(3.55,.18,.39),
  new Vector3(3.03,-.05,-1.07),new Vector3(1.95,-.14,-1.54),new Vector3(.93,-.2,-1.34),
  new Vector3(.20,-.13,-.79),
 ];
 const violet=new Color('#935591'),rose=new Color('#e7a5bc');
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const ribs=tips.map(tip=>{
  const curve=new CatmullRomCurve3([root,tip.clone().multiplyScalar(.50).add(new Vector3(0,.12,.08)),tip]);
  const tube=new TubeGeometry(curve,8,tip.x>2?.049:.038,5).toNonIndexed();
  const color=new Color('#9868aa'),buffer=new Float32Array(tube.attributes.position.count*3);
  for(let i=0;i<buffer.length;i+=3)color.toArray(buffer,i);
  tube.setAttribute('color',new Float32BufferAttribute(buffer,3));
  return tube;
 });
 const steps=10;
 for(let panel=0;panel<tips.length-1;panel++){
  const first=tips[panel],second=tips[panel+1],base=positions.length/3;
  for(let u=0;u<=steps;u++)for(let v=0;v<=steps;v++){
   const radius=u/steps,t=v/steps,arch=Math.sin(t*Math.PI);
   const p=first.clone().lerp(second,t);
   // Scallops pull the outer edge toward the wing root between the ribs.
   const pull=panel<2?.04:panel===2?.115:.24;
   p.multiplyScalar(radius*(1-pull*arch*radius**3));
   p.y+=Math.sin(Math.PI*radius)*(.12+arch*.09);
   p.z+=Math.sin(Math.PI*radius)*.08;
   positions.push(...p.toArray());
   const tone=.25+.45*radius+.23*arch;
   colors.push(...violet.clone().lerp(rose,tone).toArray());
   if(u===steps||v===steps)continue;
   const a=base+u*(steps+1)+v;
   indices.push(a,a+1,a+steps+2,a,a+steps+2,a+steps+1);
  }
 }
 const skin=new BufferGeometry();
 skin.setAttribute('position',new Float32BufferAttribute(positions,3));
 skin.setAttribute('color',new Float32BufferAttribute(colors,3));
 skin.setIndex(indices);skin.computeVertexNormals();
 return {skin,ribs:assemble(...ribs)};
}

export const auriWing=wing();
export const auriHeart=assemble(
 sculpt([-.088,0,.012],[.107,.11,.08],'#c77d51','#ffdb83'),
 sculpt([.088,0,.012],[.107,.11,.08],'#c77d51','#ffdb83'),
 sculpt([0,-.069,.016],[.149,.128,.081],'#c77d51','#ffdb83',
  (x,y,z)=>[x*(.58+.42*y),y,z]),
);
