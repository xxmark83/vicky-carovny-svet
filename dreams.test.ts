import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from './game.ts';
import {CreativeBuild,validateBuild} from './building.ts';
import {design,prepareMeadowPlan} from './plans.ts';
import {Field,WorldCraft} from './worldCraft.ts';
import {MagicBook,figure,validFigure} from './magicBook.ts';
import {wonderIds,needed,guardAt,guardLabel} from './dreamCatalog.ts';
import {CAVE} from './adventure.ts';

function storage(){
 const data=new Map<string,string>();
 return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,s:string)=>{data.set(k,s);return true;}};
}
test('Six new dig sites unlock six plans across worlds and a repeat yields nothing',()=>{
 const store=storage(),g=new Game();g.mode='playing';g.book=new MagicBook(store);
 const c=g.craft;assert.ok(c.begin(g));
 c.selectPlan(g,'loco');assert.notEqual(c.tool,'plan');
 assert.equal(wonderIds.filter(k=>!needed(k)).length,6);
 const sites=c.candidates(g).slice(0,6);assert.equal(sites.length,6);
 for(const [i,p] of sites.entries()){
  for(let k=0;k<3;k++)assert.ok(c.dig(g,p));
  assert.equal(g.book.count,i+1);assert.equal(needed(wonderIds[i+6]),i+1);
  assert.ok(c.dig(g,p,true));assert.ok(c.dig(g,p));assert.equal(g.book.count,i+1);
  assert.ok(c.flash?.dig);
 }
 const book=new MagicBook(store);assert.equal(book.count,6);assert.ok(book.open(1));assert.ok(book.open(2));
 assert.equal(book.current.sculpt,true);assert.ok(!book.open(2));
});
test('Every wonder previews, rotates, persists, protects its centre and can be removed or restored',()=>{
 for(const area of ['forest','desert','cave'] as const)for(const id of wonderIds){
  const g=new Game(undefined,area==='desert'?'desert':'forest');g.mode='playing';
  if(area==='cave'){g.inCave=true;Object.assign(g.player,CAVE.spawn);}
  const c=g.craft=new WorldCraft(storage());
  for(let i=0;i<6;i++)g.book.find(g,{x:i,z:0});
  assert.ok(c.begin(g));c.selectPlan(g,id);
  assert.ok(c.validPreview,area+' '+id);c.rotate(g);assert.ok(c.commit(g),area+' '+id);
  const f=c.field(g),p=f.cells.find(cell=>cell.wonder===id)!;
  assert.equal(p.facing,1);assert.equal(f.cells.length,9);assert.ok(f.solid(p));
  assert.deepEqual(new Field(area,f.save()).cells,f.cells);
  assert.ok(!c.canPlace(g,{x:p.x,z:p.z,y:p.y+1,kind:0}));
  c.undo(g);assert.equal(f.cells.length,0);c.undo(g,true);assert.equal(f.cells.length,9);
  c.erase=true;assert.ok(c.edit(g,p));assert.equal(f.cells.some(cell=>cell.wonder),false);
  c.undo(g);assert.ok(f.cells.some(cell=>cell.wonder===id));
 }
});
test('Saved child drawings survive upgrades, switching styles, hatching and reload',()=>{
 const store=storage(),book=new MagicBook(store),f=figure(0);f.hue=3;f.rows[0]='11.....11';
 assert.ok(book.awaken(f));const g=new Game();
 for(let i=0;i<4;i++)book.find(g,{x:i,z:3});
 assert.ok(book.open(2));assert.deepEqual(new MagicBook(store).current,f);
 assert.ok(book.awaken({...f,sculpt:true}));assert.deepEqual(new MagicBook(store).current.rows,f.rows);
 assert.equal(validFigure({...f,sculpt:1} as never),false);
});
test('A malformed sculpture cannot trigger an arbitrary model URL',()=>{
 const b=new CreativeBuild();prepareMeadowPlan(b,'well');assert.ok(b.stamp(b.preview));
 const cell=b.cells.find(v=>v.wonder)!;
 assert.equal(b.canPlace({x:cell.x,y:1,z:cell.z,kind:1}),false);
 for(const item of [{wonder:'../invalid'},{facing:-1},{facing:4},{facing:1.1},{kind:1},{nest:true}]){
  const cells=b.cells.map(c=>c===cell?{...c,...item}:c);
  assert.equal(validateBuild({version:1,cells}),false);
  assert.equal(new Field('forest',JSON.stringify({version:1,cells})).cells.length,0);
 }
 assert.equal(design('well',cell,0).length,9);
});
test('Wishing well restores at most one heart per cooldown and never while flying',()=>{
 const g=new Game(),c=g.craft;g.mode='playing';assert.ok(c.begin(g));c.selectPlan(g,'well');assert.ok(c.commit(g));
 const cell=c.field(g).cells.find(v=>v.wonder)!;c.finish(g);g.player.x=cell.x;g.player.z=cell.z+1.6;
 g.health=2;g.elapsed=1;g.flying=true;g.magic.tick(g,.02);assert.equal(g.health,2);
 g.flying=false;g.magic.tick(g,.02);assert.equal(g.health,3);g.elapsed=4;g.magic.tick(g,.02);assert.equal(g.health,3);
 g.elapsed=14;g.magic.tick(g,.02);assert.equal(g.health,4);
});
test('Each world keeps its familiar shield encounter, with localized guardian names for new models',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);assert.equal(guardAt(g.desert,4),null);
  for(const e of g.enemies){
   const label=guardLabel(g.desert,e.id);if(!label)continue;
   Object.assign(g.player,{x:e.x,z:e.z});assert.equal(g.target().label,label);
   g.detailedCast=false;assert.notEqual(g.target().label,label);g.detailedCast=true;
  }
 }
});
