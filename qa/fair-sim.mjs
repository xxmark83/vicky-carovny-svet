// node --import tsx qa/fair-sim.mjs
// Each run starts on a walkable approach to a different stall. No GPU is required.
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {stalls} from '../lanternFair.ts';
import {stepGame} from '../controls.ts';

const idle={x:0,z:0,magic:false,attack:false,jump:false,interact:false};
const report={attempts:0,blockedStarts:0,approaches:0,restored:0,hints:0,finales:0,visits:0,skips:0,byStall:[0,0,0,0]};
const initial=Math.random;
let seed=329;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
try{
 for(const [i,p] of stalls.entries())for(const difficulty of ['story','adventure'])
 for(const fps of [15,30,60,120])for(const offset of [-1.4,-.7,0,.7,1.4])
 for(let mask=0;mask<8;mask++){
  report.attempts++;
  const g=new Game();
  g.mode='playing';g.difficulty=difficulty;g.elapsed=mask*35+1;
  g.fair.stars=new Set([0,1,2,3].filter(id=>id!==i).filter((_,bit)=>mask&(1<<bit)));
  Object.assign(g.player,{x:p.x+offset,z:p.z+4.3,yaw:Math.PI});
  Object.assign(g.wolf,{x:p.x+offset-1,z:p.z+5.25});
  if(!g.canMove(g.player)){report.blockedStarts++;continue;}
  for(let f=0;f<fps&&g.fair.near(g)<0;f++)stepGame(g,1/fps,{...idle,z:-1});
  assert.equal(g.fair.near(g),i,JSON.stringify({i,offset,fps,mask}));
  report.approaches++;
  stepGame(g,1/fps,{...idle,interact:true});
  assert.equal(g.fair.active,i);
  const old=g.save();
  for(let j=0;j<3;j++)if(j!==p.answer){
   g.fair.choose(g,j);
   assert.equal(g.fair.spoken,p.hint);assert.deepEqual(g.save(),old);report.hints++;
  }
  g.fair.choose(g,p.answer);
  assert.equal(g.mode,'playing');assert.equal(g.fair.complete,mask===7);
  const saved=JSON.parse(JSON.stringify(g.save()));
  assert.ok(validateSave(saved));
  const loaded=new Game(saved);
  assert.ok(loaded.fair.stars.has(i));
  assert.equal(loaded.fair.visit,null);
  assert.equal(g.fair.visit?.index,i);
  report.visits++;
  // Alternate a touch, gamepad/keyboard interaction, a movement and turning.
  if(mask%4===0)g.interact();
  else stepGame(g,1/fps,{...idle,interact:mask%4===1,x:mask%4===2?1:0,turn:mask%4===3?.2:0});
  assert.equal(g.fair.visit,null);
  assert.equal(g.mode,'playing');assert.equal(g.fair.active,-1);
  assert.deepEqual([...g.fair.stars],[...loaded.fair.stars]);
  report.skips++;assert.equal(loaded.fair.complete,mask===7);
  assert.equal(loaded.fair.stars.size,g.fair.stars.size);
  assert.equal(loaded.fair.active,-1);assert.equal(loaded.fair.release,null);
  report.restored++;report.byStall[i]++;
  if(loaded.fair.complete)report.finales++;
 }
 assert.ok(report.byStall.every(n=>n>=192));
 console.log(JSON.stringify(report,null,2));
}finally{Math.random=initial;}
