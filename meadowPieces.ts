import {creatorGeometry} from './creatorGeometry';
import {parts} from './creatorCatalog';
import {BoxGeometry,Color,Float32BufferAttribute} from 'three';
import type {BufferGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BED,TABLE,DOOR,CROWN,SAPLING,WINDOW,FENCE,BEAM,PLANTER,LANTERN_KIND,ROOF_KIND,STAIR_KIND} from './building';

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
const frame=assemble([
 ...[-1,1].map(s=>pieceBox([.088,1.96,.21],[s*.46,.48,0],timber)),
 pieceBox([1,.15,.25],[0,1.39,0],gold)
]);
const bed=assemble([
 pieceBox([.93,.19,1],[0,-.32,0],timber),pieceBox([.9,.18,.98],[0,-.15,0],'#fff4d5'),
 pieceBox([.93,.16,.63],[0,-.018,.16],'#ed6792'),pieceBox([.65,.18,.27],[0,.002,-.31],'#fff6eb'),
 pieceBox([.93,.73,.11],[0,-.12,-.45],timber)
]);
const table=assemble([pieceBox([1,.16,1],[0,.38,0],'#cc8246'),
 ...[-1,1].flatMap(x=>[-1,1].map(z=>pieceBox([.14,.86,.14],[x*.36,-.07,z*.36],timber)))]);
const seed=assemble([pieceBox([.95,.31,.95],[0,-.344,0],'#8c4d2a'),pieceBox([.98,.16,.98],[0,-.117,0],'#82d550'),
 pieceBox([.18,.56,.18],[0,.17,0],'#567b30'),pieceBox([.42,.24,.31],[.15,.22,0],'#ace944')]);
const prize=assemble([pieceBox([.74,.19,.68],[0,-.399,0],timber),pieceBox([.29,.35,.29],[0,-.15,0],gold),
 pieceBox([.58,.44,.55],[0,.17,0],'#f4a32b'),pieceBox([.71,.1,.69],[0,.43,0],'#fff39f'),
 ...[-1,1].map(s=>pieceBox([.22,.25,.13],[s*.38,.24,0],gold))]);
export const meadowPieceGeometry:Partial<Record<number,BufferGeometry>>={
 [STAIR_KIND]:stairs,[ROOF_KIND]:roof,[LANTERN_KIND]:lantern,
 [BED]:bed,[TABLE]:table,[DOOR]:frame,[SAPLING]:seed,[CROWN]:prize,[WINDOW]:windowFrame,[FENCE]:fence,[BEAM]:beam,[PLANTER]:flowers,
};
// Make detailed shapes on first use. All placements of a part share one mesh.
for(const p of parts)Object.defineProperty(meadowPieceGeometry,p.kind,{configurable:true,get(){
 const shape=creatorGeometry(p);
 Object.defineProperty(meadowPieceGeometry,p.kind,{value:shape});
 return shape;
}});
