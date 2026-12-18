import {NodeIO} from '@gltf-transform/core';
import {prune,weld,unweld} from '@gltf-transform/functions';
const io=new NodeIO();
const [source,dest]=process.argv.slice(2);
if(!source||!dest||source===dest)throw Error('Use separate input and output directories.');
for(const number of [12,13,14,15,17,18,23,61,62]){
 const id='toy'+number+'-v1.glb',doc=await io.read(source+'/'+id)
 const p=doc.getRoot().listMeshes()[0].listPrimitives()[0],pos=p.getAttribute('POSITION'),idx=p.getIndices()
 const xyz=[],q=[]
 for(let i=0;i<pos.getCount();i++)xyz.push(pos.getElement(i,[]))
 const picked=[]
 for(let i=0;i<idx.getCount();i+=3){
  const tri=[i,i+1,i+2].map(j=>idx.getScalar(j))
  const [x,y,z]=[0,1,2].map(k=>tri.reduce((a,j)=>a+xyz[j][k],0)/3)
  let keep=true
  if(number===62)keep=x<0.24&&z<.24
  else if(number===61)keep=tri.every(j=>xyz[j][2]>.37&&Math.abs(xyz[j][0])<.31&&xyz[j][1]<.19)
  else if(number<16)keep=x>=0&&y>.36&&y+Math.abs(x)>.84;
  else keep=y>({17:.74,18:.46,23:.59})[number]
  if(keep){q.push(...tri);for(const j of tri)picked.push(xyz[j])}
 }
 if(!q.length)throw Error(id)
 const dim=[0,1,2].map(k=>[Math.min(...picked.map(v=>v[k])),Math.max(...picked.map(v=>v[k]))])
 for(let i=0;i<xyz.length;i++){
  const [x,y,z]=xyz[i];
  const [u,v,w]=xyz[i].map((val,k)=>(val-dim[k][0])/(dim[k][1]-dim[k][0]))
  if(number===62){
   const angle=Math.max(0,Math.min(Math.PI/2,Math.atan2(-z,-x)));
   const r=.5+Math.max(-.4,Math.min(.4,(Math.hypot(x,z)-5.9)*.285));
   pos.setElement(i,[.5-r*Math.cos(angle),v*.12,.5-r*Math.sin(angle)]);
  }else if(number===61)pos.setElement(i,[u-.5,v*.105,w-.5]);
  else if(number<16){
   // Fold both slopes into a single, stackable tile. Trim the cabin below it.
   pos.setElement(i,[w-.5,.16+.60*v,u-.5]);
  }else pos.setElement(i,[u-.5,v,w-.5])
 }
 p.getMaterial().setDoubleSided(true); idx.setArray(new Uint16Array(q));await doc.transform(unweld(),weld(),prune());
 console.log(number,q.length/3,dim.map(v=>v.map(n=>n.toFixed(2))));
 await io.write(dest+'/'+id,doc)
}
