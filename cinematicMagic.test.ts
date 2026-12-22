import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,OBSTACLES,SEEDED_OBSTACLES,flightBlocked,groundHeight,validateSave} from './game.ts';
import {distance,random} from './map.ts';
import {riverPoint,rideDuration,riverArches} from './riverRide.ts';
import {castleShelf,highCourt,riverReach} from './valleyArt.ts';
import {waterGeometry} from './waterGeometry.ts';
import {openViews} from './vistaLayout.ts';

const idle=()=>({x:0,z:0,attack:false,jump:false,magic:false,interact:false});
function inFlight(){
 const g=new Game();
 g.mode='playing';g.toggleFlight();
 for(let i=0;i<70;i++)g.update(.05,idle());
 return g;
}

test('the 92 targeted openings affect visuals, landing and collision together',()=>{
 const g=new Game(),live=new Set(OBSTACLES);
 assert.equal(g.layout.obstacles,OBSTACLES);
 const removed=SEEDED_OBSTACLES.filter(o=>!live.has(o));
 assert.equal(removed.length,92);
 assert.equal(OBSTACLES.filter(o=>o.kind==='tree').length,3141);
 assert.deepEqual(openViews(SEEDED_OBSTACLES),OBSTACLES);
 for(const p of removed){
  assert.equal(p.kind,'tree');
  assert.ok(g.canMove(p));
 }
});

test('river flight clears the terrain and both arch openings without teleporting between knots',()=>{
 const points=Array.from({length:Math.round(rideDuration*60)+1},(_,i)=>riverPoint(i/60));
 points.forEach((p,i)=>{
  assert.ok(p.y-groundHeight(p)>3);
  assert.ok(p.x>0&&p.x<200&&p.z>=-520&&p.z<0);
  if(i)assert.ok(Math.hypot(distance(p,points[i-1]),p.y-points[i-1].y)<.5);
 });
 for(const [x,y,z] of riverArches){
  const pos=points.find(p=>p.z<=z)!;
  assert.ok(Math.abs(pos.x-x)<1.2&&pos.y-y<5.5);
 }
});

test('Auri returns to the same flight with progress intact, also on pause, reload or cancellation',()=>{
 const g=inFlight();
 assert.equal(g.flightY,g.flightPlane);
 g.gems.add(2);g.shrines.add(1);g.flightRings.add(1);
 const save=structuredClone(g.save()),before={...g.player};
 g.riverRide.toggle(g);
 assert.ok(g.riverRide.active);
 for(let i=0;i<120;i++)g.update(.05,idle());
 assert.ok(distance(before,g.player)>100);
 assert.deepEqual(g.save(),save);
 assert.ok(validateSave(g.save()));
 const reload=new Game(g.save());
 assert.ok(!reload.riverRide.active&&reload.flying);
 assert.equal(distance(reload.player,save.player),0);
 const t=g.riverRide.time;
 g.mode='paused';g.update(.05,idle());assert.equal(g.riverRide.time,t);
 g.mode='playing';g.update(.02,{...idle(),x:1});
 assert.deepEqual(g.player,before);assert.deepEqual(g.save(),save);
 g.riverRide.toggle(g);
 for(let i=0;i<800&&g.riverRide.active;i++)g.update(.05,idle());
 assert.ok(!g.riverRide.active);assert.deepEqual(g.save(),save);
 g.riverRide.toggle(g);g.toggleFlight();
 assert.ok(g.landing&&!g.riverRide.active&&distance(g.player,before)<.01);
});

test('river tour is forest-only and cannot interrupt story, building or a roll',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.mode='playing';
  g.riverRide.toggle(g);assert.ok(!g.riverRide.active);
  g.mode='craft';g.riverRide.toggle(g);assert.ok(!g.riverRide.active);
  g.mode='playing';g.flying=true;g.flightY=g.flightPlane;
  if(level==='forest')g.living.trick(g);
  g.riverRide.toggle(g);assert.ok(!g.riverRide.active);
 }
});

test('flight collision broad phase matches an exhaustive query in both worlds',()=>{
 const r=random(1248);
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level),list=g.layout.obstacles;
  for(let i=0;i<1000;i++){
   const h=list[Math.floor(r()*list.length)];
   const p={x:h.x+(r()-.5)*8,z:h.z+(r()-.5)*8};
   g.flightY=g.floor(h)+r()*24;
   assert.equal(flightBlocked(g,p),list.some(o=>distance(p,o)<o.radius+.5&&g.flightY<g.floor(o)+o.height+4));
  }
 }
});

test('each river reach has one continuous surface and bounded scenery',()=>{
 const water=waterGeometry([{p:[24,10,-54],w:8,h:28,driftX:12,channel:true}]);
 const {position,waterFlow,normal}=water.attributes;
 assert.equal(position.count,6);
 for(let i=0;i<6;i++){
  const center=position.getZ(i)===-68?18:30;
  assert.equal(Math.abs(position.getX(i)-center),4);
  assert.equal(waterFlow.getW(i),-1);
  assert.equal(normal.getY(i),1);
 }
 water.dispose();
 for(const low of [true,false]){
  for(const geo of [castleShelf(),highCourt(),...[0,1,2].map(i=>riverReach(i,low))]){
   assert.ok(geo.boundingSphere&&geo.boundingSphere.radius>0);
   assert.ok(geo.index&&geo.index.count<45000);
   for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite));
   geo.dispose();
  }
 }
});

import {BoxGeometry,InstancedMesh,PerspectiveCamera} from 'three';
import {forestBatch} from './forestBatch.ts';
test('hazy crowns use the skyline and fully obscured trees retire as fog changes, even with a still camera',()=>{
 const shape=new BoxGeometry(2,8,2).translate(0,4,0);
 const batch=forestBatch([{p:[0,0,-205],s:[1,1,1],c:'#ffffff'}],shape);
 const layers=Array.from({length:3},()=>new InstancedMesh(shape,undefined,1));
 const cam=new PerspectiveCamera(65,1.77,.1,1000);
 cam.position.y=4;cam.updateMatrixWorld();
 function draw(fog:number){
  batch(cam,layers[0],layers[1],false,false,undefined,layers[2],fog);
  return layers.map(m=>m.count);
 }
 assert.deepEqual(draw(330),[0,1,0]);
 assert.deepEqual(draw(253),[0,0,1]);
 assert.deepEqual(draw(202),[0,0,1]);
 assert.deepEqual(draw(180),[0,0,0]);
 assert.deepEqual(draw(330),[0,1,0]);
 layers.forEach(m=>m.dispose());shape.dispose();
});
