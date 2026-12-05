import {BufferAttribute,Color,SphereGeometry} from 'three';
import type {BufferGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

type Coordinates=[number,number,number];

function sculpt(
 position:Coordinates,radii:Coordinates,base:string,tip=base,
 shape?:(x:number,y:number,z:number)=>Coordinates,
 colorAt=(_x:number,y:number,_z:number)=>(y+1)*.5,
){
 const mesh=new SphereGeometry(1,16,10);
 const vertices=mesh.getAttribute('position');
 const shade=new Color(base),accent=new Color(tip),color=new Color();
 const colors=new Float32Array(vertices.count*3);
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
  color.copy(shade).lerp(accent,colorAt(x,y,z)).toArray(colors,i*3);
  const point=shape?.(x,y,z)??[x,y,z];
  vertices.setXYZ(i,
   position[0]+point[0]*radii[0],
   position[1]+point[1]*radii[1],
   position[2]+point[2]*radii[2],
  );
 }
 mesh.setAttribute('color',new BufferAttribute(colors,3));
 mesh.computeVertexNormals();
 return mesh;
}

function assemble(...sections:BufferGeometry[]){
 const mesh=mergeGeometries(sections);
 for(const section of sections)section.dispose();
 return mesh;
}

const slate='#748b99', silver='#b6c8c8', cream='#f3e7d0', dark='#392d34';

export const wolfBody=assemble(
 sculpt([0,.73,-.08],[.34,.32,.61],silver,slate),
 sculpt([0,.76,.27],[.36,.36,.33],cream,silver),
 sculpt([0,.97,.29],[.245,.23,.25],silver,slate),
 sculpt([0,.92,.4],[.245,.065,.185],'#bb546d','#e68b9e'),
 sculpt([0,.875,.576],[.064,.071,.032],'#bd8041','#ffd690'),
);

export const wolfLeg=assemble(
 sculpt([0,-.17,-.017],[.122,.226,.138],silver,slate),
 sculpt([0,-.351,.014],[.081,.175,.094],cream,silver),
 sculpt([0,-.493,.082],[.123,.086,.173],cream,'#fff5dc'),
);

export const wolfHead=assemble(
 sculpt([0,.116,.173],[.321,.303,.331],silver,slate),
 sculpt([0,-.105,.451],[.224,.119,.237],'#b48f84',cream),
 sculpt([0,-.084,.51],[.207,.035,.15],'#714950'),
 sculpt([0,-.048,.527],[.235,.118,.232],cream),
 sculpt([0,.002,.724],[.125,.079,.077],dark,'#5e4d59'),
 ...[-1,1].flatMap(side=>[
  sculpt([side*.219,-.026,.344],[.148,.154,.219],cream,silver),
  sculpt([side*.182,.213,.374],[.118,.038,.113],slate,silver),
  sculpt([side*.29,-.075,.228],[.103,.091,.157],cream,silver,(x,y,z)=>[x+side*(1-z)*.3,y+(z-1)*.26,z]),
 ]),
);

const pointed=(x:number,y:number,z:number):Coordinates=>[
 x*(.82-y*.46)+y*.22,y,z*(.86-y*.28),
];
export const wolfEar=assemble(
 sculpt([0,.162,0],[.177,.245,.097],slate,silver,pointed),
 sculpt([.016,.181,.064],[.103,.169,.049],'#9c6578','#e7afb1',pointed),
);

export const wolfEye=assemble(
 sculpt([0,0,0],[.095,.105,.044],'#c9b197',cream),
 sculpt([0,0,.033],[.066,.082,.035],'#612f30','#a96735'),
 sculpt([0,.007,.06],[.044,.062,.025],dark,'#251e29'),
 sculpt([-.022,.04,.078],[.018,.021,.012],'#fff4df'),
 sculpt([.025,-.03,.08],[.009,.01,.006],'#e1ba91'),
);

export const wolfTail=assemble(
 sculpt([0,.105,-.395],[.19,.175,.46],slate,cream,(x,y,z)=>[
  x*(.9+z*.20),y*(.95+z*.15)+.37*z*z-.3*z,z,
 ],(_x,_y,z)=>Math.max(0,Math.min(1,(-z-.42)*2.1))),
);
