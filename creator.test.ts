import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {Game} from './game.ts';
import {WorldCraft} from './worldCraft.ts';
import {parts,part,partKind,firstPart,families,isTrack} from './creatorCatalog.ts';
import {BUILD_KINDS,BUILD_LOT,CreativeBuild,validateBuild} from './building.ts';
import {capture,loadAlbum,stampCopy} from './blueprints.ts';
import {adventureClips} from './adventureClips.ts';
import {stalls} from './lanternFair.ts';
import {ENCOUNTERS} from './adventure.ts';
import {FRIEND_CAST} from './friends.ts';
import {FRIEND_GIFTS} from './building.ts';
import {soundLayers} from './soundDesign.ts';
import {resumeGreeting} from './creatorVoice.ts';
import {guideClips} from './guideClips.ts';
import {alternateClips} from './alternateClips.ts';
import {voices} from './voiceClips.ts';
import {guideCue,speakPart,heroCue} from './creatorVoice.ts';
import {GuidePlayer,dialogue} from './dialogue.ts';
import {trainPath} from './creatorRun.ts';
import {design,prepareMeadowPlan} from './plans.ts';
import {batchKey} from './paintMaterial.ts';

const idle=()=>({x:0,z:0,jump:false,interact:false,magic:false,attack:false});
const origin={x:8,z:8,y:0,kind:0};
const kits=['villa','railway','ranch','playpark'] as const;
function newGame(){
 const d=new Map<string,string>();
 const store={getItem:(k:string)=>d.get(k)??null,setItem:(k:string,v:string)=>{d.set(k,v);return true;}};
 const g=new Game();g.mode='playing';g.craft=new WorldCraft(store);return {g,store};
}
test('The seven shelves preserve the IDs of all legacy materials and paint batches',()=>{
 assert.deepEqual(families.map((_,i)=>parts.filter(p=>p.family===i).length),[12,12,15,12,10,12,12]);
 assert.equal(firstPart,36);assert.equal(BUILD_KINDS.length,121);
 assert.equal(new Set(parts.map(p=>p.name)).size,85);
 for(const p of parts){
  assert.equal(part(p.kind),p);assert.equal(new CreativeBuild().unlocked(p.kind),true);
  assert.ok(batchKey({...origin,kind:p.kind,finish:0})>120);
  assert.ok(guideClips[p.hint]&&guideClips[p.done]);
 }
});
test('Every kit can be turned, stamped, saved and restored on the meadow',()=>{
 for(const id of kits)for(let turn=0;turn<4;turn++){
  const b=new CreativeBuild();prepareMeadowPlan(b,id);
  const cells=design(id,b.planCenter,turn);assert.ok(b.stamp(cells),id);
  assert.deepEqual(new CreativeBuild(b.save()).cells,cells);
  const copy=capture(cells,b.planCenter);
  assert.equal(copy.length,cells.length);
  assert.ok(validateBuild({version:1,cells:stampCopy(copy,origin,turn)}));
 }
});
test('Four kits have valid placement on both starting paths, with undo and a three-item album',()=>{
 for(const level of ['forest','desert'] as const){
  const {store}=newGame();
  for(const id of kits){
   const g=new Game(undefined,level);g.mode='playing';const c=g.craft=new WorldCraft(store);
   assert.ok(c.begin(g));c.selectPlan(g,id);
   assert.ok(c.validPreview,id);assert.ok(c.commit(g));assert.ok(c.rememberDesign(g));
   const previous=c.field(g).cells.length;assert.equal(previous,c.album[0].length);
   c.undo(g);assert.equal(c.field(g).cells.length,0);
   c.selectPlan(g,'cottage',c.album[0]);assert.ok(c.commit(g));assert.equal(c.field(g).cells.length,previous);
   c.undo(g);c.finish(g);
  }
  assert.equal(new WorldCraft(store).album.length,3);
 }
 assert.deepEqual(loadAlbum('not json'),[]);
 for(const c of [[origin,origin],[{...origin,x:9}],[{...origin,kind:999}],[{...origin,y:2}]]){
  assert.deepEqual(loadAlbum(JSON.stringify([c])),[]);
 }
});
test('Doorway and gate stay passable while walls block the hero',()=>{
 const {g}=newGame(),f=g.craft.field(g);
 for(const name of ['villa','ranch'] as const){
  const cells=design(name,origin,0);f.replace(cells);
  assert.equal(f.solid({x:8,z:10}),false);assert.equal(f.solid({x:9,z:10}),true);
  g.build.cells=cells;
  assert.equal(g.build.blocksWalking({x:8.5+BUILD_LOT.x,z:10.5+BUILD_LOT.z}),false);
 }
});
test('Rails connect only to matching ports. Curves and reversed lines return to the start',()=>{
 for(let turn=0;turn<4;turn++){
  const track=design('railway',origin,turn).filter(c=>isTrack(part(c.kind)?.shape)).map(c=>({...c,original:c}));
  const route=trainPath(track,track[2]);assert.equal(route.length,13);
  assert.equal(route.at(-1),route[0]);assert.equal(new Set(route).size,12);
 }
 const line=[0,1,2].map(z=>({...origin,kind:partKind('track'),z,turn:0,original:origin}));
 assert.deepEqual(trainPath(line,line[1]).map(p=>p.z),[1,0,1,2,1]);line[1].turn=1;
 assert.equal(trainPath(line,line[0]).length,1);
});
test('Train motion is continuous, saves a safe exit and accepts a tap to stop',()=>{
 const {g}=newGame();g.craft.begin(g);g.craft.selectPlan(g,'railway');g.craft.commit(g);g.craft.finish(g);
 const p=g.craft.field(g).cells[0];Object.assign(g.player,{x:p.x,z:p.z});g.interact();
 assert.equal(g.studio.ride?.type,'train');
 for(let i=0;i<220;i++){
  const {x,z}=g.player;g.update(.04,idle());assert.ok(Math.hypot(x-g.player.x,z-g.player.z)<.17);
 }
 assert.deepEqual(g.save().player,{x:p.x,z:p.z});g.update(.03,{...idle(),interact:true});
 assert.equal(g.studio.ride,null);assert.equal(g.player.y,0);assert.equal(g.player.z,p.z);
});
test('Swing, horse, bed, chair, slide and trampoline can be used and left',()=>{
 for(const s of ['swing','rock','bed','seat','slide','bounce']){
  const {g}=newGame();g.craft.field(g).replace([{x:0,y:0,z:11,kind:partKind(s)}]);
  Object.assign(g.player,{x:0,z:12});g.interact();
  assert.equal(g.studio.ride?.type,s);
  for(let i=0;i<9;i++)g.update(.04,idle());
  assert.ok(Number.isFinite(g.player.y));
  if(s==='slide'||s==='bounce')for(let i=0;i<76&&g.studio.ride;i++)g.update(.05,idle());
  else g.update(.04,{...idle(),x:1});
  assert.equal(g.studio.ride,null);assert.equal(g.player.y,0);
 }
});
test('Lamps switch independently and a fenced feeder attracts a visitor',()=>{
 const {g}=newGame(),f=g.craft.field(g);
 const p={x:0,z:11,kind:partKind('lamp'),y:0};Object.assign(g.player,{x:0,z:12});
 f.replace([p]);g.interact();assert.ok(g.studio.lit.has(p));g.interact();assert.ok(!g.studio.lit.has(p));
 const feed={...p,kind:partKind('feed')};f.replace([feed]);g.interact();assert.equal(g.studio.visitor,null);
 f.replace([feed,...[-1,1].map(x=>({...p,x,kind:partKind('fence')}))]);g.interact();
 assert.equal(g.studio.visitor?.original,feed);f.replace([]);g.studio.offer(g);assert.equal(g.studio.visitor,null);
});
test('609 offline recordings cover prompts, intros and all three playable story voices',()=>{
 const clips=Object.values(adventureClips);
 assert.equal(clips.length,323);
 for(const [file,actor,envelope] of clips){
  assert.ok(actor&&/^[a-f0-9]+$/.test(envelope)&&/[4-9a-f]/.test(envelope),file);
  assert.ok(Math.abs(statSync('public/voices/'+file+'.mp3').size/12000-envelope.length/25)<.2,file);
 }
 const files=[...clips.map(([file])=>file),...Object.values(guideClips).map(([file])=>file),...Object.values({...voices,...alternateClips}).map(c=>c.file)];
 assert.equal(new Set(files).size,609);
 for(const file of files)assert.ok(statSync('public/voices/'+file+'.mp3').size>2000,file);
 for(const level of ['forest','desert'] as const)for(const who of ['vicky','marek','chicken'] as const){
  const g=new Game(undefined,level);g.character=who;g.mode='intro';
  for(let i=0;i<60;i++){g.introTime=i;assert.ok(guideCue(g),who+' '+level+' '+i);}
  g.mode='playing';for(let i=0;i<9;i++){heroCue(g,i);assert.equal(guideCue(g)?.entry[1],who);}
  g.dragon.shot={at:0,ending:true,yaw:0,released:true};g.elapsed=2.24;
  assert.equal(dialogue(g)?.clip.file,(g.desert?'star4':'star5')+(who==='vicky'?'':'-'+who));
 }
});
test('Old workshop hints cannot override a new goal or finish decoding into a paused scene',async t=>{
 const {g}=newGame();g.mode='craft';speakPart(g,parts[0].hint);
 const voice=new GuidePlayer();let starts=0;
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}));
 const ctx={state:'running',currentTime:1,decodeAudioData:async()=>({duration:2}),createBufferSource(){starts++;}} as unknown as AudioContext;
 voice.update(g,ctx,{} as AudioNode,true);g.mode='paused';voice.update(g,ctx,{} as AudioNode,false);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(starts,0);
 g.mode='playing';speakPart(g,parts[0].hint);g.voiceHint='Rozbij tři svítící kořeny mečem.';g.voiceHintId++;
 assert.equal(guideCue(g)?.entry[1],'wolf');voice.dispose();
});

test('Both worlds welcome each player back using a local voice and enough subtitle time',()=>{
 for(const level of ['forest','desert'] as const)for(const who of ['vicky','marek','chicken'] as const){
  const g=new Game(undefined,level);g.character=who;g.startAdventure();
  const check=(actor?:string)=>{
   const cue=guideCue(g);assert.ok(cue,g.message);
   if(actor)assert.equal(cue.entry[1],actor);
   assert.ok(g.messageUntil-g.elapsed>=cue.entry[2].length/25,g.message);
  };
  check(g.desert?'auri':who);
  g.say(resumeGreeting(g),'story');check(who);
  if(!g.desert)assert.equal(guideCue(g)?.entry[0],'vyprava-resume-'+who);
  for(const text of [...g.layout.stories,...ENCOUNTERS.map(e=>e.text)]){g.say(text,'story');check();}
  g.shrines=new Set([0,1,2]);g.say(resumeGreeting(g),'story');check(who);
  g.freePlay=true;g.say(resumeGreeting(g),'story');check('guide');
  g.flying=true;g.say(resumeGreeting(g),'story');check(g.desert?'phoenix':'owl');
  g.flightRings=new Set([0,1,2]);g.say(resumeGreeting(g),'story');check(g.desert?'phoenix':'owl');
 }
});
test('Every friend, gift and paused riddle has a Czech clip, unknown text is silent',()=>{
 const g=new Game();g.mode='playing';
 for(const f of FRIEND_CAST)for(const gift of [-1,...FRIEND_GIFTS.map(p=>p.kind)]){
  g.voiceHint='Nový kamarád! '+f.name+'.'+(gift<0?'':' Přinesl ti novou stavební kostku: '+BUILD_KINDS[gift].name+'.');
  assert.ok(guideCue(g),g.voiceHint);
 }
 g.voiceHint='Text bez nahrávky';assert.equal(guideCue(g),null);
 g.mode='paused';
 for(let i=0;i<stalls.length;i++){
  g.fair.active=i;g.fair.missed=-1;assert.ok(guideCue(g),g.fair.question);
  g.fair.missed=0;assert.ok(guideCue(g),g.fair.spoken);
 }
 g.fair.close(g);g.mode='paused';g.lilies.active=0;
 for(const pattern of [[0,2,1],[1,0,2],[2,1,0,1],[0,2,1,2,0]]){
  g.lilies.pattern=pattern;g.lilies.help=false;assert.ok(guideCue(g),g.lilies.spoken);
  g.lilies.help=true;assert.equal(guideCue(g)?.entry[1],'wolf');
 }
});
test('Atmosphere uses varied soft transients for all four surfaces and magic',()=>{
 for(const surface of ['grass','sand','wood','stone'] as const){
  const event={kind:'step' as const,surface};
  const layers=soundLayers(event,0);
  assert.notDeepEqual(layers,soundLayers(event,1));assert.ok(layers.some(n=>n.voice==='noise'));
  assert.ok(layers.every(n=>n.gain<.08&&n.at+n.length<.28));
 }
 for(const kind of ['shot','chargedShot','swing','impact','dig','unbuild'] as const)
  assert.ok(soundLayers({kind}).every(n=>n.gain<=.16&&n.at+n.length<.6));
});
test('A puzzle consumes the previous voice hint, and a new hint can still play',async t=>{
 const player=new GuidePlayer(),g=new Game();g.mode='playing';g.say(resumeGreeting(g),'story');
 let starts=0,stops=0;
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}));
 const doc=Object.getOwnPropertyDescriptor(globalThis,'document'); Object.defineProperty(globalThis,'document',{value:{hidden:false},configurable:true});t.after(()=>{if(doc)Object.defineProperty(globalThis,'document',doc);else Reflect.deleteProperty(globalThis,'document');});
 const ctx={state:'running',currentTime:1,decodeAudioData:async()=>({duration:2}),
  createGain:()=>({context:ctx,gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}},connect(){},disconnect(){}}),
  createBufferSource:()=>({addEventListener(){},connect(){},disconnect(){},start(){starts++;},stop(){stops++;}})};
 const tick=async()=>{player.update(g,ctx as unknown as AudioContext,{} as AudioNode,true);await new Promise(r=>setImmediate(r));};
 await tick();await tick();assert.equal(starts,1);
 g.mode='paused';g.fair.active=0;await tick();assert.equal(starts,2);assert.equal(stops,1);
 ctx.currentTime=9;g.fair.close(g);await tick();await tick();assert.equal(starts,2);
 g.say(resumeGreeting(g),'story');await tick();assert.equal(starts,3);player.dispose();
});
