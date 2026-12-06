import {groundHeight} from './terrain';
import {BRIDGE,valleyElevation} from './valleyLayout';
import type {Block} from './world';

const deckY=valleyElevation(BRIDGE.z);
const wood=['#cda36c','#b48655','#ddb77d','#b98e61'];
const stone=['#6c827e','#829691','#9aa79a'];

export function forestBridgeLayout(){
 const boards:Block[]=[],masonry:Block[]=[],lanterns:Block[]=[];
 for(let row=0;row<26;row++){
  const z=BRIDGE.z-10+row*.8;
  const left=BRIDGE.x-5.25,right=BRIDGE.x+5.25;
  const seams=[left,BRIDGE.x-1.6+(row%3-1)*.52,BRIDGE.x+1.6+(row%4-1.5)*.24,right];
  for(let col=0;col<3;col++){
   const from=seams[col],to=seams[col+1];
   boards.push({p:[(from+to)/2,deckY+.1,z],s:[to-from-.035,.35,.76],c:wood[(row+col*2)%wood.length]});
  }
 }
 for(const side of [-1,1]){
  const railX=BRIDGE.x+side*4.9;
  for(let post=0;post<6;post++){
   const z=BRIDGE.z-10+post*4;
   boards.push({p:[railX,deckY+1.2,z],s:[.35,2.3,.35],c:'#89643f'});
   boards.push({p:[railX,deckY+2.35,z],s:[.48,.21,.48],c:'#c59a63'});
  }
  for(const height of [.85,1.9]){
   boards.push({p:[railX,deckY+height,BRIDGE.z],s:[.20,.17,21],c:'#d7b781'});
  }
  const pierX=BRIDGE.x+side*4.6;
  for(const end of [-1,1]){
   const z=BRIDGE.z+end*8;
   for(let layer=0;layer<5;layer++){
    const width=layer===4?1.6:1.75+(4-layer)*.19;
    masonry.push({p:[pierX+(layer%2?.1:-.1),deckY-11.7+layer*2.6,z],
     s:[width,2.59,2+(4-layer)*.22],c:stone[layer%stone.length]});
   }
   const lampZ=BRIDGE.z+end*10;
   boards.push({p:[railX,deckY+2.54,lampZ],s:[.45,.12,.45],c:'#6d523b'});
   boards.push({p:[railX,deckY+3.03,lampZ],s:[.43,.11,.43],c:'#6d523b'});
   lanterns.push({p:[railX,deckY+2.78,lampZ],s:[.33,.4,.33],c:'#ffe6a1'});
  }
 }
 return {boards,masonry,lanterns};
}

// The terraces sit inside the ravine, below the walking approaches and outside the deck.
export function ravineStrata():Block[]{
 const layers:Block[]=[];
 for(const side of [-1,1])for(const bank of [-1,1])for(let i=0;i<13;i++){
  const x=BRIDGE.x+side*(8.1+i*3),z=BRIDGE.z;
  const bed=groundHeight({x,z:z+bank*4.6})-.45;
  const lip=groundHeight({x,z:z+bank*9.4});
  const rise=Math.max(0,lip-bed)*(1-i*.035);
  if(rise<.4)continue;
  const rows=[{center:5.25,depth:3.3},{center:5.78,depth:2.24},{center:6.25,depth:1.3}];
  for(let n=0;n<rows.length;n++){
   const {center,depth}=rows[n],height=rise/3;
   layers.push({p:[x,bed+height*(n+.5),z+bank*center],s:[2.98,height+.014,depth],c:stone[(n+i%2)%stone.length]});
  }
  layers.push({p:[x,bed+rise+.045,z+bank*6.37],s:[2.98,.12,1.05],c:i%3===0?'#889750':'#73864f'});
 }
 return layers;
}
