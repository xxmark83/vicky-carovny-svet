import test from 'node:test';
import assert from 'node:assert/strict';
import {Discovery,charmFor,discoveryKey,makePuzzle,skillFor,type Skill} from './discovery.ts';
import {makeGameStorage} from './gameStorage.ts';
import {storySaveKey} from './levelConfig.ts';

function fixture(){
 const data=new Map<string,string>();
 const store=makeGameStorage(()=>({
  getItem:key=>data.get(key)??null,
  setItem:(key,value)=>{data.set(key,value);},
  removeItem:key=>{data.delete(key);}
 }));
 return {data,store,d:new Discovery(store)};
}
function solve(d:Discovery,s:Skill='count',assist=false){
 const q=d.puzzle(s);
 if(assist)d.hint(q);
 const result=d.answer(q,q.options.indexOf(q.answer));
 assert.ok(result);
 assert.equal(assist,result.assisted);
 return result;
}
test('Both worlds have three tiers of deterministic puzzles, each with a single valid choice',()=>{
 assert.equal(skillFor('forest'),'count');assert.equal(skillFor('desert'),'pattern');
 for(const skill of ['count','pattern'] as const)for(const tier of [0,1,2] as const){
  const indices=new Set<number>(),answers=new Set<number>();
  for(let i=0;i<250;i++){
   const q=makePuzzle(skill,tier,i);
   assert.deepEqual(makePuzzle(skill,tier,i),q);
   assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);
   assert.ok(q.options.includes(q.answer));
   indices.add(q.options.indexOf(q.answer));answers.add(q.answer);
   if(skill==='count'){
    assert.equal(q.answer,q.groups.reduce((a,b)=>a+b,0));
    assert.ok(q.options.every(n=>n>0));
    assert.ok(q.groups.every(n=>n>=2&&n<=8));
    if(tier===2){assert.ok([3,4].includes(q.groups.length));assert.equal(new Set(q.groups).size,1);}
    else assert.equal(q.groups.length,tier+1);
   }else{
    assert.equal(q.motif.length,2*(2+tier));
    const half=q.motif.length/2;
    assert.deepEqual(q.motif.slice(0,half),q.motif.slice(half));
    assert.equal(q.motif[(q.gap+half)%q.motif.length],q.answer);
    assert.deepEqual([...q.options].sort(),[0,1,2]);
   }
  }
  assert.equal(indices.size,3);assert.ok(answers.size>=3);
 }
});
test('A fixed-position tap never answers three consecutive puzzles correctly',()=>{
 for(const skill of ['count','pattern'] as const)for(const tier of [0,1,2] as const){
  const slots:number[]=[];
  for(let i=0;i<180;i++){
   const q=makePuzzle(skill,tier,i);slots.push(q.options.indexOf(q.answer));
   if(slots.length>=3)assert.ok(new Set(slots.slice(-3)).size>1);
  }
  for(const slot of [0,1,2])assert.equal(slots.filter(n=>n===slot).length,60);
 }
});
test('Three independent solves promote only that skill, two assisted solves ease it, within bounds',()=>{
 const {d,store}=fixture();
 for(let i=1;i<=9;i++){
  const result=solve(d,'pattern');
  assert.equal(result.next,Math.min(2,Math.floor(i/3)));
  assert.equal(d.track('count').tier,0);
 }
 const restored=new Discovery(store);
 for(let i=1;i<=6;i++){
  const result=solve(restored,'pattern',true);
  assert.equal(result.next,Math.max(0,2-Math.floor(i/2)));
  assert.equal(result.stars,i+9);
 }
 assert.equal(restored.track('pattern').independent,9);
 assert.equal(restored.stars,15);
});
test('A miss persists on reload, offers help and awards exactly one star on success',()=>{
 const {d,store}=fixture(),q=d.puzzle('count');
 const i=q.options.indexOf(q.answer),bad=(i+1)%3;
 assert.equal(d.answer(q,bad),null);assert.equal(d.answer(q,bad),null);
 assert.deepEqual(d.track('count').missed,[bad]);assert.equal(d.stars,0);
 const restored=new Discovery(store);
 assert.deepEqual(restored.puzzle('count'),q);assert.ok(restored.track('count').hint);
 assert.equal(restored.answer(q,i)?.assisted,true);
 assert.equal(restored.answer(q,i),null);
 restored.hint(q);restored.skip(q);
 assert.equal(restored.track('count').sequence,1);assert.equal(restored.stars,1);
 assert.equal(restored.track('count').independent,0);
 assert.equal(restored.track('count').hint,false);assert.deepEqual(restored.track('count').missed,[]);
});
test('A hint survives closing and skipping never changes the streak or awards a star',()=>{
 const {d,store}=fixture();
 solve(d);solve(d);
 const q=d.puzzle('count');d.hint(q);
 const restored=new Discovery(store);assert.ok(restored.track('count').hint);
 restored.skip(q);
 assert.notEqual(q.id,restored.puzzle('count').id);
 assert.equal(restored.track('count').streak,2);assert.equal(restored.stars,2);
 assert.equal(solve(restored).next,1);
 assert.equal(solve(restored,'count',true).next,1);
 assert.equal(solve(restored).next,1);
 assert.equal(solve(restored,'count',true).next,1);
});
test('Choosing difficulty resets just the affected puzzle and manual mode stays fixed',()=>{
 const {d,store}=fixture(),q=d.puzzle('count'),other=d.puzzle('pattern');
 d.hint(other);d.configure('count',2,false);
 assert.equal(d.answer(q,q.options.indexOf(q.answer)),null);
 for(let i=0;i<4;i++){solve(d,'count',true);assert.equal(d.track('count').tier,2);}
 const r=new Discovery(store);
 assert.equal(r.auto,false);assert.deepEqual(r.puzzle('pattern'),other);assert.ok(r.track('pattern').hint);
 assert.equal(r.track('count').tier,2);
 r.configure('pattern',0,true);assert.equal(r.track('count').streak,0);
 assert.equal(r.track('pattern').tier,0);
});
test('Shared stars unlock cosmetics across both worlds. Wearing one is optional',()=>{
 const {d,store}=fixture();
 for(let i=1;i<=14;i++){
  const outcome=solve(d,i%2?'count':'pattern',i%3===0);
  assert.equal(outcome.unlocked,[3,6,12].indexOf(i)+1);
  assert.equal(d.charm,charmFor(i));
 }
 d.setWear(false);const r=new Discovery(store);assert.equal(r.stars,14);
 assert.equal(r.charm,0);r.setWear(true);assert.equal(r.charm,3);
});
test('Invalid and stale button presses cannot award stars or replace the answer',()=>{
 const {d}=fixture(),q=d.puzzle('pattern');
 for(const i of [-1,3,NaN,1.2])assert.equal(d.answer(q,i),null);
 assert.equal(d.answer({...q,answer:q.options[0],options:[-1,-1,-1]},(q.options.indexOf(q.answer)+1)%3),null);
 assert.equal(d.stars,0);assert.equal(d.track('pattern').sequence,0);
});
test('Corrupt or unwinnable saves recover from last good slot. Unknown future versions are preserved',()=>{
 const {d,data,store}=fixture();solve(d);solve(d);const raw=data.get(discoveryKey)!;
 const broken=JSON.parse(raw);broken.count.tier=42;
 const unplayable=JSON.parse(raw),q=d.puzzle('count');
 unplayable.count.missed=[q.options.indexOf(q.answer)];unplayable.count.hint=true;
 for(const invalid of ['{',JSON.stringify(broken),JSON.stringify(unplayable)]){
  data.set(discoveryKey,invalid);assert.equal(new Discovery(store).stars,1);
 }
 const future=JSON.stringify({version:2,secret:'preserve'});data.set(discoveryKey,future);
 const r=new Discovery(store);assert.ok(r.temporary);solve(r);assert.equal(data.get(discoveryKey),future);
});
test('Storage denial leaves the activity playable and shows a temporary-save warning',()=>{
 const blocked=makeGameStorage(()=>{throw Error('Storage disabled');});
 const d=new Discovery(blocked);assert.equal(d.temporary,true);
 solve(d);assert.equal(d.stars,1);assert.equal(d.temporary,true);
 const session=new Discovery(blocked);assert.equal(session.stars,1);assert.equal(session.temporary,true);
});
test('A complete reward run writes only the discovery slots, preserving builds and both stories',()=>{
 const {d,data}=fixture();
 const keys=[storySaveKey('forest'),storySaveKey('desert'),'vikousek-workshop-v1-forest','vikousek-workshop-v1-desert'];
 for(const key of keys)data.set(key,'keep-'+key);
 for(let i=0;i<12;i++)solve(d,i%2?'count':'pattern');
 assert.deepEqual([...data.keys()].sort(),[...keys,discoveryKey,discoveryKey+'-backup'].sort());
 for(const key of keys)assert.equal(data.get(key),'keep-'+key);
});
