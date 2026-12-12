// node --import tsx qa/sky-sim.mjs
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {stepGame} from '../controls.ts';
const idle=()=>({x:0,z:0,jump:false,attack:false,magic:false,interact:false});
const routes=[];
let corners=0,steps=0;
for(const level of ['forest','desert'])for(const difficulty of ['story','adventure']){
 for(const fps of [15,30,60,0]){
  let g=new Game(undefined,level);g.mode='playing';g.difficulty=difficulty;
  const dt=()=>fps?1/fps:[.14,.033,.016,.011,.09,.071][steps%6];
  g.cameraYaw=2.08;
  g.toggleFlight();
  const order=[];
  let t=0;
  for(let i=0;i<3;i++){
   const k=g.sky.next(g);
   assert.ok(k>=0&&!g.flightRings.has(k));order.push(k);
   stepGame(g,1/30,{...idle(),interact:true});
   while(g.sky.course>=0&&t<75){
    const delta=dt();t+=delta;steps++;
    stepGame(g,delta,idle());
   }
   assert.equal(g.mode,'playing');
   assert.ok(g.flightRings.has(k)&&g.sky.course<0,JSON.stringify({level,difficulty,fps,k,t,hp:g.health}));
   const save=g.save();assert.ok(validateSave(save));
   if(i===1){
    g=new Game(save);g.mode='playing';g.difficulty=difficulty;
    assert.equal(g.sky.course,-1);
   }
  }
  assert.equal(g.gems.size,0);assert.equal(g.flightRings.size,3);
  assert.equal(g.sky.offer(g),'');
  routes.push({level,difficulty,fps:fps||'jitter',order,hp:g.health,time:+t.toFixed(2)});
 }
 // 48 short approaches per level/difficulty including near misses,
 // manual interruptions, different headings and a saved partial quest.
 for(let i=0;i<48;i++){
  const g=new Game(undefined,level);g.mode='playing';g.difficulty=difficulty;g.toggleFlight();
  const k=i%3,p=g.layout.rings[k],a=(i+1)*2.399963;
  g.flightRings=new Set([0,1,2].filter(n=>n!==k));
  g.player.x=p.x+Math.sin(a)*5.7;g.player.z=p.z+Math.cos(a)*5.7;
  g.flightY=g.flightPlane;g.player.y=g.flightY-g.floor(g.player);g.cameraYaw=a+(i%7-3)*.42;
  stepGame(g,.05,{...idle(),interact:true});
  assert.equal(g.sky.course,k);
  const delta=[.15,.011,.04,.079][i%4];
  if(i%2===0){
   stepGame(g,delta,{...idle(),...[{x:1},{turn:-1},{interact:true},{attackTap:true}][(i/2)%4]});
   assert.equal(g.sky.course,-1);assert.equal(g.flightRings.size,2);
  }else{
   for(let j=0;j*delta<3.6&&g.sky.course>=0;j++){stepGame(g,delta,idle());steps++;}
   assert.equal(g.sky.course,-1);assert.equal(g.flightRings.size,3);
  }
  assert.ok(validateSave(g.save()));corners++;
 }
}
console.log(JSON.stringify({routes,corners,steps},null,2));
