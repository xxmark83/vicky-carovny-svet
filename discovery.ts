import {discoveries} from './outdoors';
import {collection,journeys,validJourney} from './expeditions';
import {validGoal} from './buildPuzzles';
import {topicValid} from './nature';
import type {LevelId} from './levelConfig';

// This slot belongs to the device, independent of the hero, story and building saves.
export const discoveryKey='vikousek-discovery-v1';
const backupKey=discoveryKey+'-backup';
type Store={readonly temporary?:boolean;getItem(key:string):string|null;setItem(key:string,value:string):boolean};
export type Tier=0|1|2;
export type Skill='count'|'pattern';
export const levels=['6–7 let','8 let','9–10 let'] as const;
export const skillFor=(world:LevelId):Skill=>world==='forest'?'count':'pattern';
export const charms=[
 {stars:3,name:'Měsíček',tint:'#5ae8ff',shape:0},
 {stars:6,name:'Sluníčko',tint:'#ffd159',shape:1},
 {stars:12,name:'Kouzelná tlapka',tint:'#ff91c9',shape:3},
] as const;
export const charmFor=(stars:number)=>charms.filter(item=>item.stars<=stars).length;
type Track={
 tier:Tier; streak:number; solved:number; independent:number;
 // Keep unfinished rounds across reloads. A hint cannot be undone by closing.
 sequence:number; hint:boolean; missed:number[];
};
// The extra nature subrecord is optional in phase-one saves. A distinct id
// for each question makes replays free without duplicating stars.
type NatureTrack={tier:Tier;streak:number;done:number[];helped:number[];hints:number[];offers:boolean};
const emptyNature=():NatureTrack=>({tier:0,streak:0,done:[],helped:[],hints:[],offers:true});
type DesignTrack={active:number|null;done:number[]};
const emptyDesign=():DesignTrack=>({active:null,done:[]});
type Trips={done:number[];helped:number[];hints:number[];applied:number[]};
const freshTrips=():Trips=>({done:[],helped:[],hints:[],applied:[]});
function validTrips(t:Trips){
 return t&&[t.done,t.helped,t.hints,t.applied].every(ids=>Array.isArray(ids)&&ids.every(validJourney)&&new Set(ids).size===ids.length)
  &&t.helped.every(id=>t.done.includes(id))&&t.hints.every(id=>!t.done.includes(id))
  &&t.applied.every(id=>t.done.includes(id)&&!t.helped.includes(id));
}
type RecordV1={observed:number[];trips:Trips;design:DesignTrack;version:1;auto:boolean;wear:boolean;count:Track;pattern:Track;nature:NatureTrack};
function validNature(n:NatureTrack){
 const validIds=(ids:number[])=>Array.isArray(ids)&&ids.every(id=>Number.isSafeInteger(id)&&topicValid(Math.floor(id/3)))&&new Set(ids).size===ids.length;
 return n&&within(n.tier,0,2)&&within(n.streak,-1,2)&&typeof n.offers==='boolean'&&
  validIds(n.done)&&validIds(n.hints)&&validIds(n.helped)&&
  n.helped.every(id=>n.done.includes(id))&&n.hints.every(id=>!n.done.includes(id));
}
const emptyTrack=():Track=>({tier:0,streak:0,solved:0,independent:0,sequence:0,hint:false,missed:[]});
function fresh():RecordV1{return {version:1,observed:[],auto:true,wear:true,trips:freshTrips(),design:emptyDesign(),count:emptyTrack(),pattern:emptyTrack(),nature:emptyNature()};}
const within=(n:unknown,min:number,max:number)=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
function validTrack(t:Track){
 return t&&within(t.tier,0,2)&&within(t.streak,-1,2)&&within(t.solved,0,1e9)
  &&within(t.sequence,t.solved,1e9)&&within(t.independent,0,t.solved)
  &&typeof t.hint==='boolean'&&Array.isArray(t.missed)&&t.missed.length<=2
  &&new Set(t.missed).size===t.missed.length&&t.missed.every(i=>within(i,0,2));
}
function read(raw:string|null):RecordV1|'newer'|null{
 if(!raw)return null;
 try{
  const v=JSON.parse(raw);
  if(Number.isInteger(v?.version)&&v.version>1)return 'newer';
  if(v?.version!==1||typeof v.auto!=='boolean'||typeof v.wear!=='boolean')return null;
  for(const s of ['count','pattern'] as const){
   const t=v[s];
   if(!validTrack(t))return null;
   const q=makePuzzle(s,t.tier,t.sequence);
   if((t.missed.length&&!t.hint)||t.missed.includes(q.options.indexOf(q.answer)))return null;
  }
  if(v.observed===undefined)v.observed=[];
  if(!Array.isArray(v.observed)||v.observed.some((id:number)=>!discoveries.some(n=>n===id))||
   new Set(v.observed).size!==v.observed.length)return null;
  if(v.nature===undefined)v.nature=emptyNature();
  if(!validNature(v.nature))return null;
  if(v.trips===undefined)v.trips=freshTrips();
  if(!validTrips(v.trips))return null;
  if(v.design===undefined)v.design=emptyDesign();
  const {active,done}=v.design;
  if((active!==null&&!validGoal(active))||!Array.isArray(done)||!done.every(validGoal)||new Set(done).size!==done.length)return null;
  return v;
 }catch{return null;}
}

// A deterministic seed makes an unfinished puzzle reproducible without storing UI or timestamps.
export type Puzzle={
 id:string; skill:Skill; tier:Tier; groups:number[]; motif:number[]; gap:number;
 options:number[]; answer:number;
};
export function makePuzzle(skill:Skill,tier:Tier,sequence:number):Puzzle{
 // Shuffle each trio of answer slots separately. Repeatedly tapping one
 // position cannot earn a three-answer promotion, even across trio boundaries.
 const salt=tier*631+(skill==='pattern'?887:0);
 function pick(round:number,n:number){
  let x=(round+salt+101)>>>0;
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)%n;
 }
 function choices(answer:number,others:number[]){
  const ordering=pick(Math.floor(sequence/3),6);
  const slot=(ordering+sequence%3*(ordering<3?1:2))%3;
  const pair=others.slice(0,2);
  if(pick(sequence+7,2))pair.reverse();
  pair.splice(slot,0,answer);
  return pair;
 }
 const id=skill+'-'+tier+'-'+sequence;
 if(skill==='count'){
  const groups=tier===0?[2+(sequence*5+Math.floor(sequence/7)+2)%7]:
   tier===1?[3+(sequence*5+Math.floor(sequence/6))%6,3+(sequence*2+Math.floor(sequence/6)+1)%6]:
   Array(3+Math.floor(sequence/4)%2).fill(3+(sequence*3+1)%4);
  const answer=groups.reduce((a,b)=>a+b,0);
  const delta=tier===2?groups[0]:1;
  const near=[...new Set([answer-1,answer+1,answer+delta+1,answer-delta].filter(n=>n>0))];
  const start=pick(sequence+17,near.length);
  const options=choices(answer,[near[start],near[(start+1)%near.length]]);
  return {skill,tier,id,groups,answer,options,motif:[],gap:-1};
 }
 // Show two repetitions. The matching position of the missing tile always exists.
 const first=sequence%3,second=(first+1+Math.floor(sequence/3)%2)%3;
 const icons=[first,second,3-first-second];
 const cycles=[[[0,1]],[ [0,1,2],[0,0,1],[0,1,1] ],
  [ [0,1,0,2],[0,1,2,1],[0,0,1,2],[0,1,2,2] ]][tier];
 const cycle=cycles[(sequence+Math.floor(sequence/6))%cycles.length].map(i=>icons[i]);
 const motif=cycle.concat(cycle);
 const gap=tier===0?motif.length-1:tier===1?cycle.length+pick(sequence+13,cycle.length):pick(sequence+13,motif.length);
 return {skill,tier,id,groups:[],answer:motif[gap],options:choices(motif[gap],icons.filter(icon=>icon!==motif[gap])),motif,gap};
}

export type Outcome={assisted:boolean;stars:number;unlocked:number;previous:Tier;next:Tier};
export class Discovery {
 private state=fresh();
 private previousTopics=new Set<number>();
 private lastGood:string|null=null;
 private readOnly=false;
 temporary=false;
 constructor(private store:Store){
  try{
   for(const key of [discoveryKey,backupKey]){
    const raw=store.getItem(key),data=read(raw);
    if(data==='newer'){this.readOnly=true;this.temporary=true;break;}
    if(data){this.previousTopics=new Set(data.nature.done.map(id=>Math.floor(id/3)));this.state=data;this.lastGood=raw;break;}
   }
   if(store.temporary)this.temporary=true;
  }catch{this.temporary=true;}
 }
 private save(){
  if(this.readOnly)return;
  try{
   const next=JSON.stringify(this.state);
   if(this.lastGood)this.store.setItem(backupKey,this.lastGood);
   this.temporary=!this.store.setItem(discoveryKey,next);
   if(!this.temporary)this.lastGood=next;
  }catch{this.temporary=true;}
 }
 get observed():readonly number[]{return this.state.observed;}
 observe(id:number){
  if(!this.nature.offers||!discoveries.some(n=>n===id)||this.observed.includes(id))return;
  this.state.observed.push(id);this.save();
 }
 get stars(){return this.state.count.solved+this.state.pattern.solved+this.state.nature.done.length+this.state.design.done.length+this.state.trips.done.length;}
 get trips(){return this.state.trips as Readonly<Trips>;}
 get cards(){return collection(this.trips.done);}
 tripHint(id:number){
  if(!validJourney(id)||this.trips.done.includes(id)||this.trips.hints.includes(id))return;
  this.state.trips.hints.push(id);this.save();
 }
 finishTrip(id:number){
  if(!validJourney(id)||this.trips.done.includes(id))return false;
  const t=this.state.trips;
  t.done.push(id);
  if(t.hints.includes(id)){t.helped.push(id);t.hints=t.hints.filter(k=>k!==id);}
  else if(this.previousTopics.has(journeys[id][0]))t.applied.push(id);
  this.save();return true;
 }
 get design(){return this.state.design as Readonly<DesignTrack>;}
 selectDesign(id:number|null){
  if(id!==null&&!validGoal(id))return;
  this.state.design.active=id;this.save();
 }
 finishDesign(id:number){
  if(!validGoal(id)||this.design.active!==id)return false;
  const first=!this.design.done.includes(id);
  if(first)this.state.design.done.push(id);
  this.selectDesign(null);
  return first;
 }
 get nature(){return this.state.nature as Readonly<NatureTrack>;}
 setOffers(offers:boolean){this.state.nature.offers=offers;this.save();}
 studied(topic:number){return this.nature.done.some(id=>Math.floor(id/3)===topic);}
 natureHint(topic:number,tier:Tier){
  if(!topicValid(topic)||tier!==this.nature.tier)return;
  const id=topic*3+tier;
  if(this.nature.done.includes(id)||this.nature.hints.includes(id))return;
  this.state.nature.hints.push(id);this.save();
 }
 // Called only by the matching puzzle on a correct answer. Replaying a
 // completed card never changes difficulty or the independent score.
 finishNature(topic:number,tier:Tier):Outcome|null{
  const t=this.state.nature,id=topic*3+tier;
  if(!topicValid(topic)||tier!==t.tier||t.done.includes(id))return null;
  const old=charmFor(this.stars),assisted=t.hints.includes(id);
  t.done.push(id);
  if(assisted){t.helped.push(id);t.hints=t.hints.filter(i=>i!==id);}
  this.adapt(t,assisted);this.save();
  return this.reward(old,assisted,tier,t.tier);
 }
 get auto(){return this.state.auto;}
 get wear(){return this.state.wear;}
 get charm(){return this.wear?charmFor(this.stars):0;}
 track(skill:Skill):Readonly<Track>{return this.state[skill];}
 puzzle(skill:Skill){
  const t=this.state[skill];return makePuzzle(skill,t.tier,t.sequence);
 }
 setWear(value:boolean){this.state.wear=value;this.save();}
 configure(skill:Skill|'nature',tier:Tier,automatic:boolean){
  if(!within(tier,0,2))return;
  const t=this.state[skill];
  if(tier!==t.tier){
   if(skill!=='nature')this.advance(this.state[skill]);
   t.tier=tier;t.streak=0;
  }
  if(automatic!==this.auto)this.state.count.streak=this.state.pattern.streak=this.state.nature.streak=0;
  this.state.auto=automatic;this.save();
 }
 private advance(t:Track){t.sequence++;t.hint=false;t.missed=[];}
 private current(q:Puzzle){
  const t=this.state[q.skill];
  return this.puzzle(q.skill).id===q.id?t:null;
 }
 skip(q:Puzzle){
  const t=this.current(q);if(!t)return;
  this.advance(t);this.save();
 }
 hint(q:Puzzle){
  const t=this.current(q);if(!t||t.hint)return;
  t.hint=true;this.save();
 }
 answer(q:Puzzle,index:number):Outcome|null{
  const t=this.current(q);
  if(!t||!within(index,0,2)||t.missed.includes(index))return null;
  const actual=this.puzzle(q.skill);
  if(actual.options[index]!==actual.answer){
   t.missed.push(index);t.hint=true;this.save();return null;
  }
  const assisted=t.hint||t.missed.length>0,previous=t.tier,old=charmFor(this.stars);
  t.solved++;
  if(!assisted)t.independent++;
  this.adapt(t,assisted);
  this.advance(t);this.save();
  return this.reward(old,assisted,previous,t.tier);
 }
 private adapt(t:Pick<Track,'tier'|'streak'>,assisted:boolean){
  if(this.auto){
   t.streak=assisted?Math.min(0,t.streak)-1:Math.max(0,t.streak)+1;
   if(t.streak===3){t.tier=Math.min(2,t.tier+1) as Tier;t.streak=0;}
   if(t.streak===-2){t.tier=Math.max(0,t.tier-1) as Tier;t.streak=0;}
  }
 }
 private reward(old:number,assisted:boolean,previous:Tier,next:Tier){
  const unlocked=charmFor(this.stars);
  return {assisted,stars:this.stars,unlocked:unlocked>old?unlocked:0,previous,next};
 }
}
