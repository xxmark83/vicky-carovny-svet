import {BoxGeometry,Color,Float32BufferAttribute} from 'three';
import type {BufferGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {WINDOW,FENCE,BEAM,PLANTER,LANTERN_KIND,ROOF_KIND,STAIR_KIND} from './building';

type Vec3=[number,number,number];

function pieceBox(size:Vec3,offset:Vec3,hex:string){
 const box=new BoxGeometry(...size).translate(...offset);
 const color=new Color(hex),count=box.attributes.position.count;
 const paint=new Float32Array(count*3);
 for(let i=0;i<count;i++)color.toArray(paint,i*3);
 box.setAttribute('color',new Float32BufferAttribute(paint,3));
 return box;
}

function assemble(parts:BufferGeometry[]){
 const geometry=mergeGeometries(parts)!;
 parts.forEach(part=>part.dispose());
 return geometry;
}

const stairs=assemble(Array.from({length:3},(_,i)=>{
 const height=(i+1)/3;
 return pieceBox([1,height,1/3],[0,(height-1)/2,1/3-i/3],['#bc8b5a','#ce9e63','#deac72'][i]);
}));

// Stepped shingles show the pitch and its direction at the meadow's normal zoom.
const roof=assemble(Array.from({length:4},(_,i)=>{
 const height=.30+(i+1)*.1725,z=.375-i*.25;
 const tile=pieceBox([1,height,.25],[0,(height-1)/2,z],['#ad555f','#bb6470','#a85265','#c9787c'][i]);
 const edge=pieceBox([.992,.048,.045],[0,height-.492,z+.10],'#833c4b');
 return [tile,edge];
}).flat());
const lantern=assemble([
 pieceBox([.48,.105,.48],[0,-.445,0],'#614441'),
 pieceBox([.36,.51,.36],[0,-.14,0],'#ffc568'),
 pieceBox([.48,.11,.48],[0,.17,0],'#755343'),
 pieceBox([.21,.085,.21],[0,.266,0],'#96664a'),
 ...[-1,1].flatMap(x=>[-1,1].map(z=>pieceBox([.061,.52,.061],[x*.175,-.14,z*.175],'#644236'))),
]);

const timber='#874630',gold='#ffd07e';
const windowFrame=assemble([
 ...[-1,1].flatMap(d=>[pieceBox([.104,1,.22],[.446*d,0,0],timber),pieceBox([.8,.1,.22],[0,.45*d,0],timber)]),
 pieceBox([.065,.8,.125],[0,0,0],gold),pieceBox([.8,.06,.12],[0,0,0],gold),
 pieceBox([1,.074,.36],[0,-.46,0],'#ecb96a'),
]);
const fence=assemble([
 ...[-1,1].flatMap(s=>[pieceBox([.12,.91,.14],[s*.42,-.045,0],timber),
 pieceBox([.17,.08,.19],[s*.42,.414,0],gold),
 pieceBox([1,.14,.12],[0,s*.225,0],'#d7954c')])
]);
const beam=assemble([pieceBox([.975,1,.975],[0,0,0],'#915337'),
 ...[-1,1].map(s=>pieceBox([1,.08,1],[0,.39*s,0],'#603525'))]);
const flowers=assemble([pieceBox([.83,.32,.49],[0,-.34,0],'#af4932'),pieceBox([.96,.11,.58],[0,-.15,0],'#ec8e53'),
 ...[-1,0,1].flatMap(i=>[pieceBox([.045,.39,.045],[i*.29,.065,0],'#3d8b41'),pieceBox([.235,.11,.19],[i*.29,.23-i*i*.08,0],['#ff699e','#fff4ba','#ffc647'][i+1]),pieceBox([.12,.215,.12],[i*.29,.23-i*i*.08,0],['#ff699e','#fff4ba','#ffc647'][i+1])])]);
export const meadowPieceGeometry:Partial<Record<number,BufferGeometry>>={
 [STAIR_KIND]:stairs,[ROOF_KIND]:roof,[LANTERN_KIND]:lantern,
 [WINDOW]:windowFrame,[FENCE]:fence,[BEAM]:beam,[PLANTER]:flowers,
};
