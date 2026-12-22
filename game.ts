import {RiverRide} from './riverRide';
import {shapeForest} from './forestGlades';
import {openViews} from './vistaLayout';
import {Outdoors} from './outdoors';
import {NatureOffers} from './nature';
import {LivingWorld} from './livingWorld';
import {collisionCells} from './collisionCells';
import {CreatorRun} from './creatorRun';
import {part} from './creatorCatalog';
import {Journey} from './journey';
import {prepareMeadowPlan} from './plans';
import {MagicBook,MagicRun} from './magicBook';
import {musical,noteCode,finishColor} from './paint';
import {WorldCraft} from './worldCraft';
import {SkyTrail} from './skyTrail';
import {DragonQuest} from './dragon';
import {Chimes} from './chimes';
import {LilySong} from './lilies';
import {tickVisit} from './koiStory';
import {FeatherTrail,validFeather} from './featherTrail';
import {LanternFair,stalls} from './lanternFair';
import {WolfSong,glades} from './wolfSong';
import {LanternStory,type LanternStage} from './lantern';
import {advanceFeet,type Contact} from './footsteps';
import type {Difficulty} from './controls';
import {caveWalkable,withinReach,panelCenter,spans} from './crystalBridge';
import {MeadowWolf} from './meadowWolf';
import {CHILD_COMBAT} from './combatBudget';
import type {CharacterKind} from './characters';
import {forestPoint,DESERT_BOUNDS,DESERT_FLIGHT_Y,BRIDGE,VALLEY_REVISION,valleyWaterSurface,onValleyFootbridge,VALLEY_FOOTBRIDGES,castleBlocked,valleyCliffBlocked,CASTLE,CASCADES} from './valleyLayout';
import {CHERRY_TREES,cottageBlocked,forestTreeClearing,nearbyGarden,FOREST_GARDENS} from './forestPlaces';
import {SoundQueue} from './soundDesign';
import type {SoundKind} from './soundDesign';
import {milestoneSpeech} from './speech';
import {adventureEntry} from './creatorVoice';
import {updatePersonality} from './personality';
import {levelInfo} from './levelConfig';
import type {LevelId} from './levelConfig';
import {standingHeight} from './terrain';
import {DESERT_PATH,DESERT_GEMS,DESERT_SHRINES,DESERT_CHEST,DESERT_HOMES,DESERT_HEALS,DESERT_ROOTS,DESERT_RINGS,DESERT_SCENES,DESERT_STORIES,DESERT_ZONES,DESERT_SECRET,DESERT_OBSTACLES,desertHeight,desertBlocked} from './desert';
import {BUILD_LOT,DOOR,CreativeBuild,meadowSanctuary,giftAt,BUILD_KINDS} from './building';
import {SHARED_FRIENDS,FRIEND_CAST,friendId} from './friends';
import type {Friends} from './friends';
import {CREATIVE_MEADOW} from './map';
import {newGuide,updateGuidance} from './guidance';
import {updateMoments,revealPassage,releaseCurse,momentSanctuary} from './moments';
import type {LandingMoment} from './moments';
import {updateSword} from './swordCombat';
import {createCrowd,updateCrowd,attackCrowd} from './population';
import type {Roamer,SwordBall} from './population';
import {guardLabel} from './dreamCatalog';
import {CAVE,FLIGHT_RINGS,ROOTS,SCENES,ENCOUNTERS,enemyKind,ENEMY_NAMES} from './adventure';
import {updateCombat} from './combat';
import {Butterflies} from './butterflies';
import {updateWolf} from './companion';
import {PATH,GEMS,SHRINES,SHRINE_STORIES,CHEST,HEALS,ENEMY_HOMES,MEADOWS,WORLD_BOUNDS,NEW_GLADES,FLIGHT_Y,INTRO_SECONDS,WALK_SPEED,FLIGHT_SPEED,distance,pathDistance,segmentDistance,random,zoneIndex} from './map';
import type {Vec} from './map';
import {groundHeight,legacyGroundHeight} from './terrain';
export * from './map';
export {groundHeight} from './terrain';
export const SHAKE:Partial<Record<SoundKind,number>>={impact:.1,gem:.12,chargedShot:.2,charged:.22,land:.25,root:.3,defeat:.35,shrine:.4,win:.5,boss:.6};
export type Mode = 'menu'|'intro'|'playing'|'paused'|'lost'|'won'|'building'|'craft';
export type Input = { x: number; z: number; attack: boolean; jump: boolean; magic: boolean; interact: boolean; attackTap?:boolean; attackCancel?:boolean; jumpTap?:boolean; magicTap?:boolean; rise?:boolean; fall?:boolean; turn?:number; tilt?:number };
export type Enemy = Vec & { id:number; home:Vec; hp:number; maxHp:number; type:number; gait:number; cooldown:number; windup:number; windupMax:number; attackKind:'strike'|'wave'|'charge'|'bolt'; aim:Vec;charge:number;guard:number;stunned:number; cycle:number; impact:number; hit:number; freed:number; yaw:number };
export type Particle = Vec & { y:number; vx:number; vy:number; vz:number; life:number; max:number; color:string; size:number;gravity?:number };
export type Obstacle = Vec & { radius:number; height:number; kind:'tree'|'rock'; variant:number };
const rng=random(1978);
export const SEEDED_OBSTACLES:Obstacle[]=[];
// Each new tree can only touch its own cell or one of its eight neighbours.
// Index the accepted points in seed order, before clearing the authored meadows.
const spacing=2.8;
const planted=new Map<string,Vec[]>();
function tooCloseToPlant(p:Vec){
 const x=Math.floor(p.x/spacing),z=Math.floor(p.z/spacing);
 for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
  const group=planted.get(i+':'+j);
  if(group)for(const other of group)if(distance(p,other)<spacing)return true;
 }
 const key=x+':'+z;
 const group=planted.get(key);
 if(group)group.push(p);else planted.set(key,[p]);
 return false;
}
function addTree(p:Vec,nearPath=false){if(segmentDistance(p,{x:10,z:-18},{x:25,z:-18})<3||Math.abs(legacyGroundHeight({x:p.x+1,z:p.z})-legacyGroundHeight({x:p.x-1,z:p.z}))>2||Math.abs(legacyGroundHeight({x:p.x,z:p.z+1})-legacyGroundHeight({x:p.x,z:p.z-1}))>2||p.z>-90&&Math.abs(p.x)<10||CASCADES.some(c=>distance(p,c)<34)||distance(p,CASTLE)<42||valleyCliffBlocked(p)||valleyWaterSurface(p)!==undefined||VALLEY_FOOTBRIDGES.some(b=>Math.abs(p.x-b.x)<18&&Math.abs(p.z-b.z)<6)||distance(p,CREATIVE_MEADOW)<CREATIVE_MEADOW.r+3||distance(p,{x:0,z:12})<9||distance(p,{x:0,z:-23})<9.5||distance(p,forestPoint({x:17,z:-44}))<10||(p.z<-8&&p.z>-52&&segmentDistance(p,{x:0,z:-10},forestPoint({x:17,z:-44}))<4.2)||pathDistance(p)<4.8||GEMS.some(g=>distance(p,g)<3.3)||ENEMY_HOMES.some(g=>distance(p,g)<3.1)||SHRINES.some(g=>distance(p,g)<5.8)||distance(p,CHEST)<10||(Math.abs(p.z-BRIDGE.z)<12)||tooCloseToPlant(p))return;const kind=nearPath||rng()>.13?'tree':'rock';SEEDED_OBSTACLES.push({...p,kind,radius:kind==='tree'?.7:1.35,height:kind==='tree'?8+rng()*7:1+rng()*2,variant:Math.floor(rng()*5)});}
for(let i=0;i<6500;i++)addTree({x:WORLD_BOUNDS.minX+rng()*(WORLD_BOUNDS.maxX-WORLD_BOUNDS.minX),z:WORLD_BOUNDS.maxZ-rng()*(WORLD_BOUNDS.maxZ-WORLD_BOUNDS.minZ)});
// Deliberate tree lines frame the playable trail, including the entrance.
for(let i=1;i<PATH.length;i++){const a=PATH[i-1],b=PATH[i],len=distance(a,b),nx=(b.z-a.z)/len,nz=-(b.x-a.x)/len;for(let d=0;d<len;d+=5)for(const side of [-1,1])for(const offset of [6.8,12.8])addTree({x:a.x+(b.x-a.x)*d/len+nx*side*offset,z:a.z+(b.z-a.z)*d/len+nz*side*offset},true);}
planted.clear();
for(let i=SEEDED_OBSTACLES.length-1;i>=0;i--)if(distance(SEEDED_OBSTACLES[i],CHEST)<17||distance(SEEDED_OBSTACLES[i],{x:0,z:-321})<21)SEEDED_OBSTACLES.splice(i,1);
// Open meadows and lateral passages make the bounded forest traversable away from the trail.
for(let i=SEEDED_OBSTACLES.length-1;i>=0;i--){const p=SEEDED_OBSTACLES[i];if([...MEADOWS,...NEW_GLADES].some(m=>distance(p,m)<m.r)||[-32,-70,-110,-184,-215,-270].some(z=>Math.abs(p.z-z)<2.3))SEEDED_OBSTACLES.splice(i,1);}
// Clear authored cottage plots and side trails before the collision index is built.
for(let i=SEEDED_OBSTACLES.length-1;i>=0;i--)if(forestTreeClearing(SEEDED_OBSTACLES[i],1)||CHERRY_TREES.some(t=>distance(t,SEEDED_OBSTACLES[i])<2.7))SEEDED_OBSTACLES.splice(i,1);
for(const [i,p] of CHERRY_TREES.entries())SEEDED_OBSTACLES.push({...p,kind:'tree',radius:.65,height:8+i%4,variant:3});
// Scenic waterfall backing, outside the cave doorway and required routes.
SEEDED_OBSTACLES.push({...forestPoint({x:17,z:-52}),kind:'rock',radius:5.4,height:18,variant:0});
export const {obstacles:OBSTACLES,fringes:FOREST_FRINGES,artIndices:FOREST_ART_INDICES}=
 shapeForest(openViews(SEEDED_OBSTACLES));
function obstacleIndex(obstacles:Obstacle[]){
 const cells=new Map<string,Obstacle[]>(),slide=new Map<string,Obstacle[]>();
 let radius=0;
 for(const o of obstacles){
  const key=Math.floor(o.x/8)+':'+Math.floor(o.z/8);
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key)!.push(o);
  radius=Math.max(radius,o.radius);
  // Insert into every cell touched by the padded trunk. Preserve insertion
  // order, including for overlapping crowns, to keep the exact slide choice.
  if(o.kind==='tree'){
   const r=o.radius+.381;
   for(let x=Math.floor((o.x-r)/8);x<=Math.floor((o.x+r)/8);x++)
    for(let z=Math.floor((o.z-r)/8);z<=Math.floor((o.z+r)/8);z++){
     const id=x+':'+z;
     if(!slide.has(id))slide.set(id,[]);
     slide.get(id)!.push(o);
    }
  }
 }
 return {cells,radius,slide};
}
const forestGrid=obstacleIndex(OBSTACLES),desertGrid=obstacleIndex(DESERT_OBSTACLES);
const obstacleCells=collisionCells(OBSTACLES,8);
const noTrees:Obstacle[]=[];
export function slideTrees(desert:boolean,p:Vec){
 return (desert?desertGrid:forestGrid).slide.get(Math.floor(p.x/8)+':'+Math.floor(p.z/8))??noTrees;
}

// Broad phase only. Keep the original segment projection, height and padding.
// The largest rock in the desert spans several cells.
export function cameraFraction(game:Game,vx:number,vz:number,back:number,shoulder:number,h:number,up:number,foliageFloor=.4){
 const {x,z}=game.player,{cells,radius}=game.desert?desertGrid:forestGrid;
 const pad=radius+.65,denom=back*back+shoulder*shoulder;
 const x0=Math.floor((x+Math.min(0,vx)-pad)/8),x1=Math.floor((x+Math.max(0,vx)+pad)/8);
 const z0=Math.floor((z+Math.min(0,vz)-pad)/8),z1=Math.floor((z+Math.max(0,vz)+pad)/8);
 let fraction=1;
 for(let ix=x0;ix<=x1;ix++)for(let iz=z0;iz<=z1;iz++){
  const list=cells.get(ix+':'+iz);
  if(!list)continue;
  for(const o of list){
   const t=((o.x-x)*vx+(o.z-z)*vz)/denom;
   if(t<=0||t>1)continue;
   if(Math.hypot(o.x-x-vx*t,o.z-z-vz*t)<o.radius+.65&&h+up*t<game.floor(o)+o.height)
    fraction=Math.min(fraction,Math.max(o.kind==='tree'?foliageFloor:.4,t-.8/back));
  }
 }
 const field=game.craft?.field(game);
 if(field?.cells.length){
  for(let i=1;i<=14;i++){
   const t=i/14,stack=field.column({x:x+vx*t,z:z+vz*t});
   if(stack&&stack[stack.length-1].y+1>h+.7+up*t){
    fraction=Math.min(fraction,Math.max(.24,t-.14));break;
   }
  }
 }
 return fraction;
}
// Reuse the static broad phase on every flight step. Desert cliffs
// use their own radii and keep the original narrow phase.
export function flightBlocked(game:Game,p:Vec){
 const items=game.desert?DESERT_OBSTACLES:obstacleCells(p);
 for(const o of items){
  const limit=o.radius+.5;
  if(Math.abs(p.x-o.x)<limit&&Math.abs(p.z-o.z)<limit&&
   distance(p,o)<limit&&game.flightY<game.floor(o)+o.height+4)return true;
 }
 return false;
}
export function obstacleBlocked(p:Vec,padding=.38){
 if(valleyCliffBlocked(p)||castleBlocked(p,padding)||cottageBlocked(p,padding))return true;
 for(const o of obstacleCells(p)){
  const r=o.radius+padding;
  if(Math.abs(p.x-o.x)<r&&Math.abs(p.z-o.z)<r&&distance(p,o)<r)return true;
 }
 return false;
}
export type Projectile=Vec&{y:number;vx:number;vz:number;life:number;kind:'bolt'|'wave';radius:number;previousRadius:number;hit:boolean};
export type Saved = {version:1;freePlay?:true;butterflies?:number;dragon?:number;chimes?:number;lilies?:number[];feather?:number;stalls?:number[];notes?:number[];lantern?:LanternStage;level?:LevelId;landscape?:number;player:Vec;gems:number[];dead:number[];shrines:number[];heals:number[];elapsed:number;checkpoint:Vec;flight?:{y:number;yaw:number;pitch:number};adventure?:{cave:boolean;secret:boolean;rings:number[];scenes:number[];encounters:number[]};guardian?:{hp:number;phase:1|2;roots:number[]};roamDead?:number[];moments?:{passage:boolean;auri:boolean;boards?:number}};
const desertLayout={path:DESERT_PATH,gems:DESERT_GEMS,shrines:DESERT_SHRINES,chest:DESERT_CHEST,homes:DESERT_HOMES,heals:DESERT_HEALS,roots:DESERT_ROOTS,rings:DESERT_RINGS,scenes:DESERT_SCENES,stories:DESERT_STORIES,zones:DESERT_ZONES,obstacles:DESERT_OBSTACLES};
const forestLayout={path:PATH,gems:GEMS,shrines:SHRINES,chest:CHEST,homes:ENEMY_HOMES,heals:HEALS,roots:ROOTS,rings:FLIGHT_RINGS,scenes:SCENES,stories:SHRINE_STORIES,zones:['Světlušková mýtina','Háje starých dubů','Stříbrný potok','Šeptající les','Zahrada pokladů'],obstacles:OBSTACLES};
export class Game {
 living=new LivingWorld();
 readonly outdoors=new Outdoors();
 journey=new Journey();
 book=new MagicBook();
 magic=new MagicRun();studio=new CreatorRun();
 freePlay=false;calm=false;
 // Derived from the independent discovery slot, never part of a story save.
 discoveryCharm=0;
 readonly nature=new NatureOffers();
 visitHome(){
  if(this.desert||this.inCave||this.mode!=='playing')return;
  const door=this.build.cells.find(c=>(c.kind===DOOR||part(c.kind)?.shape==='door')&&c.y===0);
  let home={x:-17,z:12},yaw=Math.PI/2;
  if(door){
   const angle=(door.turn??0)*Math.PI/2;
   for(const d of [4.3,3.2,2.1,1.1]){
    const q={x:BUILD_LOT.x+door.x+.5+Math.sin(angle)*d,z:BUILD_LOT.z+door.z+.5+Math.cos(angle)*d};
    if(this.canMove(q)){home=q;yaw=angle;break;}
   }
  }
  Object.assign(this.player,{...home,y:0,vy:0,yaw:yaw-Math.PI});
  Object.assign(this.wolf,{x:home.x-1.6*Math.cos(yaw),z:home.z+1.6*Math.sin(yaw)});this.cameraYaw=yaw;this.wolfPath=[];
  this.velocity={x:0,z:0};this.invulnerable=4;this.ensureBuildExit();
  this.say(door?'Vítej doma! Dveře se otevřou, když k nim přijdeš.':'Vítej na své louce!','chorus');
 }
 explore(){
  if(this.mode!=='won')return;
  this.mode='playing';this.freePlay=true;this.portalTime=0;this.invulnerable=4;
  this.finaleBloom=1;this.magic.stormWarning=0;this.projectiles=[];this.crowdAttacks=[];
  this.ensureBuildExit();this.say('Svět je tvůj! Stav, létej a hledej tajemství.','chorus');
 }
 trail=new FeatherTrail();
 fair=new LanternFair();
 riverRide=new RiverRide();
 sky=new SkyTrail();
 dragon=new DragonQuest();
 butterflies=new Butterflies();
 chimes=new Chimes();
 lilies=new LilySong();
 get inDialog(){return this.lilies.active>=0||this.fair.active>=0;}
 closeDialog(){this.lilies.close(this);this.fair.close(this);}
 song=new WolfSong();
 lantern=new LanternStory();
 character:CharacterKind='vicky';
 readonly level:LevelId;
 get info(){return levelInfo(this.level);}
 get desert(){return this.level==='desert';}
 get bounds(){return this.desert?DESERT_BOUNDS:WORLD_BOUNDS;}
 get flightPlane(){return this.desert?DESERT_FLIGHT_Y:FLIGHT_Y;}
 get layout(){return this.desert?desertLayout:forestLayout;}
 standing(p:Vec){
  const f=this.craft.field(this);
  return this.magic.deck(p,this.inCave?'cave':this.level)??f.deck(p)??((this.inCave?0:this.desert?desertHeight(p):standingHeight(p))-f.drop(p)-(!this.inCave&&!this.desert?this.build.drop(p):0));
 }

 friends:Friends=SHARED_FRIENDS;newFriend:{id:number;until:number;gift:number}|null=null;
 // A freed animal joins the lasting collection; only the first of its kind is announced.
 befriend(kind:number){const id=friendId(kind,this.desert);if(!this.friends.add(id))return false;const gift=giftAt(this.friends.size);this.nature.notice(this,id);this.newFriend={id,until:this.elapsed+(gift<0?6:8),gift};this.voiceHint=`Nový kamarád! ${FRIEND_CAST[id].name}.${gift<0?'':` Přinesl ti novou stavební kostku: ${BUILD_KINDS[gift].name}.`}`;this.voiceHintId++;this.revision++;return true;}
 craft=new WorldCraft();
 private lastMusicKey:import('./building').BuildCell|undefined;
 playStep(grounded:boolean){
  const field=this.craft.field(this);
  const column=grounded&&field.cells.length?field.column(this.player):undefined;
  const tile=column?.[0];
  const key=tile&&musical(tile)&&field.deck(this.player)===tile.y+1?tile:undefined;
  if(key===this.lastMusicKey)return;
  this.lastMusicKey=key;
  if(key){
   this.soundQueue.emit('construct',noteCode(key.finish!));
   this.burst(key,finishColor(key.finish!),9);
  }
 }
 build=new CreativeBuild();buildReturn:{mode:Mode;player:Game['player'];wolf:Game['wolf'];yaw:number;pitch:number}|null=null;
 enterBuild(){
  const fromWorkshop=this.mode==='craft'&&!this.desert&&!this.inCave&&!this.flying&&!this.landing;
  if(this.desert||!fromWorkshop&&this.mode!=='menu'&&(this.mode!=='playing'||this.flying||this.landing||this.inCave||distance(this.player,CREATIVE_MEADOW)>20))return false;
  this.studio.stop(this);if(fromWorkshop)this.craft.finish(this);
  this.dragon.stop();this.chimes.shot=null;this.lilies.shot=null;this.fair.visit=null;this.song.stop();this.buildReturn={mode:this.mode,player:{...this.player},wolf:{...this.wolf},yaw:this.cameraYaw,pitch:this.cameraPitch};this.cancelSword();this.attackTime=0;this.velocity={x:0,z:0};this.walking=false;this.player={...this.player,x:-17,z:14,y:0,vy:0,yaw:-Math.PI/2};this.wolf={x:-17,z:17,yaw:-Math.PI/2};this.cameraYaw=0;this.mode='building';this.meadowWolf=new MeadowWolf();this.build.hover=null;this.build.plan=null;this.build.erase=false;this.build.fill=false;this.build.flash=null;this.build.notice=this.build.pits.length?'Zasyp jámu, nebo stav vedle ní.':'Ťukni na políčko a postav kostku!';this.build.paint=null;this.build.music.stop();this.build.brush='block';this.build.origin=null;this.build.preview=[];
  if(this.sky.newNest&&this.book.skyBadges){prepareMeadowPlan(this.build,'nest');this.sky.newNest=false;}
  return true;
 }
 leaveBuild(){this.build.music.stop();const back=this.buildReturn;if(!back)return;this.mode=back.mode;this.player=back.player;this.wolf=back.wolf;this.cameraYaw=back.yaw;this.cameraPitch=back.pitch;this.build.hover=null;this.buildReturn=null;this.ensureBuildExit();}
 ensureBuildExit(){if(this.flying)return;
  if(this.craft.field(this).solid(this.player)||!this.desert&&!this.inCave&&this.build.blocksWalking(this.player)){const from={x:this.player.x,z:this.player.z};let free:Vec|undefined;for(let r=1;r<=26&&!free;r++)for(let a=0;a<24;a++){const p={x:from.x+Math.sin(a*Math.PI/12)*r,z:from.z+Math.cos(a*Math.PI/12)*r};if(this.canMove(p)){free=p;break;}}Object.assign(this.player,free||(this.inCave?CAVE.spawn:this.checkpoint));}
  if(!this.canMove(this.wolf)){let free:Vec|undefined;for(let r=1.5;r<=5&&!free;r+=.5)for(let a=0;a<24;a++){const p={x:this.player.x+Math.sin(a*Math.PI/12)*r,z:this.player.z+Math.cos(a*Math.PI/12)*r};if(this.canMove(p)){free=p;break;}}Object.assign(this.wolf,free||{x:this.player.x,z:this.player.z});this.wolfPath=[];}
 }

 meadowWolf=new MeadowWolf();meadowTime=0;friendIdle=0;guide=newGuide();voiceHint='';voiceHintId=0;heroGesture:'none'|'gem'|'shrine'='none';heroGestureTime=0;finaleBloom=0;
 lightPulse={x:0,y:0,z:0,power:0,color:'#fff',start:-1};
 difficulty:Difficulty='adventure';
 jumpBuffer=0;
 caveBoards=0;
 boardGlow=0;
 get canBuildPanel(){
  return this.inCave&&!this.flying&&!this.landing&&withinReach(this.player,this.caveBoards);
 }
 private buildPanel(){
  const target=panelCenter(this.caveBoards);
  this.caveBoards++;
  this.boardGlow=1;
  this.heroGesture='shrine';this.heroGestureTime=.55;
  this.wolfMood='happy';this.wolfMoodTime=1.5;
  this.burst(target,'#74fbe8',16);
  if(this.caveBoards===spans){
   this.health=5;this.magicCooldown=0;
   this.say('Auri: Most svítí! Máš plná srdíčka a kouzlo je připravené.','shrine');
  }else this.say('Vlk: Haf! Pojď o kousek dál a polož další díl.','ring');
 }
 passageOpen=false;passageReveal=0;shrinePulse=[0,0,0];auriMet=false;auriLanding:LandingMoment|null=null;
 tracks:Contact[]=[];
 detailedCast=true;
 heroReaction:'calm'|'joy'|'surprise'|'determined'='calm'; heroReactionTime=0; swordCharge=0; swordHeld=false; swordBuffer=0; attackPower=1; attackDuration=.32; crowdAttacks:import('./population').CrowdAttack[]=[]; heroGait=0;heroSpeed=0; mode:Mode='menu'; introTime=0; crowd:Roamer[]=[]; swordBalls:SwordBall[]=[]; wolfGait=0; wolfSpeed=0; wolfHeading=Math.PI; landingGoal:Vec|null=null; inCave=false; secretFound=false; visitedScenes=new Set<number>(); encounters=new Set<number>(); flightRings=new Set<number>(); projectiles:Projectile[]=[]; bossPhase:1|2=1; roots=ROOTS.map(p=>({...p,hp:0,maxHp:2})); petTime=0; landingTime=0; trailAt=0; cameraSensitivity=1; wolfPath:Vec[]=[];wolfPlanAt=0;wolfGoal:Vec={x:0,z:12};wolfSafe:Vec|null=null;wolfClue=false; flying=false; landing=false; flightY=0; flightTargetY=24; cameraYaw=0; cameraPitch=.48; player={x:0,z:12,y:0,vy:0,yaw:Math.PI}; wolf={x:-1.5,z:14,yaw:Math.PI}; health=5; elapsed=0; gems=new Set<number>(); shrines=new Set<number>(); heals=new Set<number>(); enemies:Enemy[]=[]; particles:Particle[]=[]; checkpoint:Vec={x:0,z:12}; attackTime=0; attackCooldown=0; magicCooldown=0; invulnerable=0; wolfCooldown=0; walking=false; message='Les čeká na svou hrdinku.'; messageUntil=0; eventId=0; soundEvent=''; revision=0; portalTime=0; velocity={x:0,z:0}; hurtFlash=0; swingId=0; wolfMood:'follow'|'alert'|'happy'|'protect'|'sniff'|'wait'|'pet'|'roll'|'play'='follow'; wolfMoodTime=0; zoneSeen=new Set<number>(); zoneBanner=0; currentZone=0; bossMet=false;
 constructor(saved?:Saved,level:LevelId=saved?.level??'forest'){this.level=level;if(saved&&!this.desert&&!saved.landscape){saved={...saved,player:saved.adventure?.cave?saved.player:forestPoint(saved.player),checkpoint:forestPoint(saved.checkpoint),landscape:VALLEY_REVISION};}if(saved&&(saved.level??'forest')!==level)saved=undefined;this.roots=this.layout.roots.map(p=>({...p,hp:0,maxHp:2}));const homes=this.layout.homes;this.enemies=homes.map((p,id)=>({...p,id,home:{...p},hp:id===12?12:id%9===4?4:3,maxHp:id===12?12:id%9===4?4:3,type:id===12?2:id%2,gait:0,cooldown:1+id%3,windup:0,windupMax:.8,attackKind:'strike',aim:{x:0,z:1},charge:0,guard:0,stunned:0,cycle:0,impact:0,hit:0,freed:0,yaw:0}));if(saved){this.freePlay=saved.freePlay===true&&saved.dead.length===13&&saved.gems.length===10&&saved.shrines.length===3;this.butterflies.found=saved.butterflies??0;this.dragon.stage=saved.dragon??0;this.chimes.step=saved.chimes??0;this.lilies.solved=new Set(saved.lilies);if(!this.desert&&saved.feather!==undefined&&validFeather(saved.feather))this.trail.step=saved.feather;if(!this.desert)this.fair.stars=new Set(saved.stalls);if(!this.desert)this.song.notes=new Set(saved.notes);this.lantern.stage=this.desert?0:saved.lantern??0;this.caveBoards=this.desert?0:saved.moments?.boards??0;this.passageOpen=saved.moments?.passage??saved.adventure?.secret??false;this.auriMet=saved.moments?.auri??saved.dead.includes(12);if(saved.adventure){this.inCave=saved.adventure.cave;this.secretFound=saved.adventure.secret;this.flightRings=new Set(saved.adventure.rings);this.visitedScenes=new Set(saved.adventure.scenes);this.encounters=new Set(saved.adventure.encounters);}if(saved.guardian){this.bossPhase=saved.guardian.phase;this.enemies[12].hp=saved.guardian.hp;this.roots.forEach((r,i)=>r.hp=saved.guardian!.roots[i]);}this.player.x=saved.player.x;this.player.z=saved.player.z;this.wolf.x=saved.player.x-2;this.wolf.z=saved.player.z+2;this.gems=new Set(saved.gems);this.shrines=new Set(saved.shrines);this.heals=new Set(saved.heals);this.elapsed=saved.elapsed;this.checkpoint={...saved.checkpoint};this.enemies.forEach(e=>{if(saved.dead.includes(e.id))e.hp=0;});if(saved.flight&&!this.inCave){this.flying=true;this.flightY=this.flightPlane;this.flightTargetY=this.flightY;this.cameraYaw=saved.flight.yaw;this.cameraPitch=saved.flight.pitch;this.player.y=this.flightY-this.floor(this.player);}if(!this.flying&&!this.canMove(this.player)){const from={x:this.player.x,z:this.player.z};let free:Vec|undefined;for(let r=1;r<14&&!free;r++)for(let a=0;a<24;a++){const p={x:from.x+Math.sin(a*Math.PI/12)*r,z:from.z+Math.cos(a*Math.PI/12)*r};if(this.canMove(p)){free=p;break;}}Object.assign(this.player,free||this.checkpoint);this.wolf.x=this.player.x-1.5;this.wolf.z=this.player.z+1.5;}}if(!this.canMove(this.wolf)){for(let i=0;i<24;i++){const p={x:this.player.x+Math.sin(i*Math.PI/12)*1.7,z:this.player.z+Math.cos(i*Math.PI/12)*1.7};if(this.canMove(p)){Object.assign(this.wolf,p);break;}}}this.initCrowd();if(saved?.roamDead)this.crowd.forEach(e=>{if(saved.roamDead!.includes(e.id))e.hp=0;});}
 initCrowd(){const cave=this.inCave;this.inCave=false;this.crowd=createCrowd(p=>this.canMove(p),this.bounds);this.inCave=cave;}
 react(mood:Game['heroReaction'],seconds=1.5){this.heroReaction=mood;this.heroReactionTime=seconds;}
 cancelSword(){this.swordCharge=0;this.swordHeld=false;this.swordBuffer=0;}
 beginIntro(){this.mode='intro';this.introTime=0;}
 playIntro(){if(this.introTime>=INTRO_SECONDS)this.startAdventure();}
 startAdventure(){
  this.mode='playing';
  this.guide.opening=!this.desert;
  this.say(this.desert?'Auri: Poušť ztratila vodu! Vikoušku, probuď tři oázy a najdi Sluneční srdce.':'Vikoušek: Slyšíš to, vlku? To je Auri! Pojď, najdeme jeho první světlo.','story');
 }
 floor(p:Vec){return this.inCave?0:this.desert?desertHeight(p):groundHeight(p);}
 get canLand(){return this.flying&&this.canMove(this.player)&&!this.craft.field(this).column(this.player)&&(this.desert||!this.build.blocksColumn(this.player));}
 get rootsActive(){return this.bossPhase===2&&this.roots.some(r=>r.hp>0);}
 gardenBloom:{index:number;until:number}|null=null;
 get gardenAction(){if(this.desert||this.inCave||this.flying||this.landing)return -1;const i=nearbyGarden(this.player);if(i<0||this.gardenBloom?.index===i&&this.gardenBloom.until-this.elapsed>16||this.enemies.some(e=>e.hp>0&&distance(e,this.player)<7)||this.crowd.some(e=>e.hp>0&&!e.air&&distance(e,this.player)<5))return -1;return i;}
 get nearbyScene(){return this.layout.scenes.findIndex(p=>distance(p,this.player)<p.r);}
 get nearbyAction(){if(this.flying)return this.sky.offer(this);if(this.dragon.shot||this.chimes.shot||this.lilies.shot||this.fair.visit)return 'Přeskočit příběh';if(this.trail.shot)return this.trail.offer(this);const living=this.living.offer(this);if(living)return living;const snack=this.outdoors.offer(this);if(snack)return snack;const toy=this.studio.offer(this);if(toy)return toy;if(this.canBuildPanel)return `Položit díl mostu · ${this.caveBoards+1}/${spans}`;if(this.flying||this.landing)return '';if(this.desert&&!this.secretFound&&distance(this.player,DESERT_SECRET)<3)return 'Odkrýt sluneční medailon';if(this.inCave)return distance(this.player,CAVE.exit)<3?'Zpátky do lesa':!this.secretFound&&distance(this.player,CAVE.treasure)<3?'Objevit lesní věneček':'';if(!this.desert&&distance(this.player,CREATIVE_MEADOW)<20)return 'Stavět na louce';if(!this.desert&&distance(this.player,CAVE.entry)<3)return 'Vstoupit za vodopád';if(this.gardenAction>=0)return 'Zalít zahrádku';if(this.chimes.step===4&&this.chimes.offer(this))return this.chimes.offer(this);const offer=this.lantern.action(this);if(offer)return offer;const fair=this.fair.offer(this);if(fair)return fair;const song=this.lilies.offer(this);if(song)return song;const bird=this.trail.offer(this);if(bird)return bird;const fox=this.chimes.offer(this);if(fox)return fox;const dragon=this.dragon.offer(this);if(dragon)return dragon;const butterfly=this.butterflies.offer(this);if(butterfly)return butterfly;if(distance(this.player,this.wolf)<3&&!this.enemies.some(e=>e.hp>0&&distance(e,this.player)<6)&&!this.crowd.some(e=>e.hp>0&&!e.air&&distance(e,this.player)<4))return 'Pohladit vlka';return '';}
 get story(){if(this.desert)return this.shrines.size===0?'Auri objevil vyschlou poušť. Osvoboď strážce, vrať vodu třem oázám a získej Sluneční srdce.':this.shrines.size===3?'Oázy zase žijí. Sluneční chrám čeká na svou hrdinku.':DESERT_STORIES[[...this.shrines].at(-1)!];return this.shrines.size===0?'Tři spící svatyně střeží kouzlo lesa. Pomoz nám je probudit.':this.shrines.size===3?'Les je probuzený. Zlatý poklad čeká na svou hrdinku.':SHRINE_STORIES[[...this.shrines].at(-1)!];}
 get defeated(){return this.enemies.filter(e=>e.hp<=0).length;}
 get ready(){return this.gems.size===10 && this.shrines.size===3 && this.defeated===13;}
 soundQueue=new SoundQueue();
 shake=0;
 // Camera kick strength for the moments that should be felt, not only heard.
 emitSound(kind:SoundKind,animal?:number){this.shake=Math.max(this.shake,SHAKE[kind]??0);this.soundEvent=kind;this.eventId++;this.soundQueue.emit(kind,animal);}
 say(message:string,sound:SoundKind|''=''){
  this.message=message;this.messageUntil=this.elapsed+4;
  if(sound)this.emitSound(sound);
  const clip=adventureEntry(this.character,message);
  if(milestoneSpeech(sound,this.gems.size)||clip){
   this.studio.line='';this.voiceHint=message;this.voiceHintId++;
   if(clip)this.messageUntil=this.elapsed+Math.max(4,clip[2].length/25+.45);
  }
  this.revision++;
 }
 burst(p:Vec,color:string,count=18){
  const floor=this.floor(p);
  const power=Math.min(2.4,count/14),now=this.elapsed+this.portalTime;
  if(now-this.lightPulse.start>.12||power>=this.lightPulse.power){
   this.lightPulse={x:p.x,z:p.z,y:this.flying?this.flightY:floor,power,color,start:now};
  }
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*3,life=.6+Math.random()*.6;this.particles.push({...p,y:floor+.5,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:2+Math.random()*4,life,max:life,color,size:.08+Math.random()*.15});}if(this.particles.length>160)this.particles.splice(0,this.particles.length-160);}
 canMove(p:Vec){return this.terrainOpen(p)&&!this.craft.field(this).solid(p);}
 terrainOpen(p:Vec){if(this.inCave)return caveWalkable(p,this.caveBoards);if(this.magic.bridge(this,p))return true;if(p.x<this.bounds.minX||p.x>this.bounds.maxX||p.z>this.bounds.maxZ||p.z<this.bounds.minZ)return false;if(!this.desert&&Math.abs(p.z-BRIDGE.z)<7&&Math.abs(p.x-BRIDGE.x)>5.3)return false;return (this.desert||valleyWaterSurface(p)===undefined||!!onValleyFootbridge(p))&&!(this.desert?desertBlocked(p):obstacleBlocked(p))&&(this.desert||!this.build.blocksWalking(p));}
 move(p:Vec,dx:number,dz:number){const accessible=(q:Vec)=>p===this.player&&this.craft.field(this).cells.length
    ?this.terrainOpen(q)&&this.craft.field(this).canStep(p,q):this.canMove(q);
  const wanted={x:p.x+dx,z:p.z+dz};if(accessible(wanted)){Object.assign(p,wanted);return;}if(Math.hypot(dx,dz)>0){for(const o of slideTrees(this.desert,wanted)){const d=distance(wanted,o),r=o.radius+.381;if(d>=r||d<.001)continue;const slide={x:o.x+(wanted.x-o.x)/d*r,z:o.z+(wanted.z-o.z)/d*r};if(distance(p,slide)<=Math.hypot(dx,dz)+.03&&accessible(slide)){Object.assign(p,slide);return;}}}if(accessible({x:p.x+dx,z:p.z}))p.x+=dx;if(accessible({x:p.x,z:p.z+dz}))p.z+=dz;}
 hitEnemy(e:Enemy,amount:number,source:'sword'|'magic'|'wolf'|'charged'='sword'){
  if(e.hp<=0)return;if(e.type===2&&this.rootsActive){this.emitSound('shield');if(this.messageUntil<this.elapsed)this.say(this.desert?'Vikoušek: Štít ještě drží! Nejdřív rozbiju všechny tři sluneční pečeti.':'Vikoušek: Štít drží tři kořeny. Nejdřív je rozbiju mečem!');return;}
  if(enemyKind(e)==='panda'&&source==='sword'){const a=Math.atan2(this.player.x-e.x,this.player.z-e.z),front=Math.cos(a-e.yaw);if(front>.35){amount*=.3;e.guard=.4;if(this.messageUntil<this.elapsed)this.say('Panda má štít vpředu. Obejdi ji a zasáhni záda.');}else if(front<-.25){amount*=2;this.burst(e,'#ffe7a1',8);}}
  this.emitSound(e.guard>0?'shield':'impact');
  e.hp=Math.max(e.type===2&&this.bossPhase===1?e.maxHp/2:0,e.hp-amount);e.hit=.3;if(e.type!==2||e.hp===0){e.windup=0;e.cooldown=1.2;}if(e.type!==2){const a=Math.atan2(e.x-this.player.x,e.z-this.player.z);this.move(e,Math.sin(a)*.35,Math.cos(a)*.35);}
  if(e.type===2&&e.hp>0&&e.hp<=e.maxHp/2&&this.bossPhase===1){this.bossPhase=2;this.roots.forEach(r=>r.hp=2);e.windup=0;e.cooldown=2;this.say(this.desert?'Auri: Tři sluneční pečeti drží štít! Rozbij je zlatým mečem.':'Auri: Strážce se ukryl za kořeny! Rozbij všechny tři zlatým mečem. Vlk ti ukáže bezpečné místo.','boss');this.messageUntil=this.elapsed+8;}
  this.burst(e,e.type===2?'#f5cf71':'#c4a5ff',e.hp===0?22:8);if(e.hp===0){this.magic.slow=e.id===12?.32:.105;e.guard=0;e.charge=0;e.impact=0;e.freed=5;releaseCurse(this,e,e.id<12&&e.id%3===1?Math.floor(e.id/3)%3:undefined);this.react('joy',1.6);this.wolfMood='happy';this.wolfMoodTime=1.6;this.say(e.type===2?'Strážce pokladu je svobodný!':'Vikoušek: Kouzlo se rozpadlo! Strážce je opět svobodný.','defeat');this.emitSound('animal',e.id<12&&e.id%3===1?Math.floor(e.id/3)%3+(this.desert?7:0):2);if(e.id<12&&e.id%3===1)this.befriend(Math.floor(e.id/3)%3);this.health=Math.min(5,this.health+.25);}
 }
 hitRoot(index:number,amount=1){const r=this.roots[index];if(!r||r.hp<=0)return;r.hp=Math.max(0,r.hp-amount);this.emitSound('root');this.burst(r,'#ffdb8a',14);if(!this.rootsActive){const boss=this.enemies[12];boss.stunned=2.8;boss.cooldown=1.8;boss.windup=0;boss.impact=0;this.say('Vikoušek: Štít zmizel! Teď mávni mečem!','shrine');}}

 damage(air=false){if(this.mode==='craft'||this.mode==='building'||(!this.desert&&meadowSanctuary(this.player))||this.landing||this.invulnerable>0||momentSanctuary(this)||(air?!this.flying:this.flying||this.player.y>.8))return;if(this.magic.guard(this))return;this.health=Math.max(0,this.health-1);this.invulnerable=this.difficulty==='story'?3.6:CHILD_COMBAT.hurtGrace;this.hurtFlash=.45;this.wolfMood='protect';this.wolfMoodTime=2;this.say(air?'Vikoušek: Kousek odleť a zkus zlatý meč!':'Vikoušek: Odskoč z kruhu a mávni mečem!','hurt');this.burst(this.player,'#ffa79e',10);if(this.health<=0){this.cancelSword();this.attackTime=0;this.mode='lost';this.say('Vlk tě hlídá. Zkus to od svatyně znova.');}}
 target():Vec & {label:string}{const bird=this.trail.direction(this);if(bird)return bird;const p=this.player;if(this.inCave)return this.secretFound?{...CAVE.exit,label:'Zpátky k vodopádu'}:{...CAVE.treasure,label:'Tajemný lesní věneček'};if(this.rootsActive&&distance(p,this.enemies[12])<22){const r=this.roots.filter(r=>r.hp>0).sort((a,b)=>distance(p,a)-distance(p,b))[0];return {...r,label:this.desert?'Rozbij sluneční pečeť':'Rozbij kouzelný kořen'};}const nearby=this.enemies.filter(e=>e.hp>0&&distance(p,e)<9).sort((a,b)=>distance(p,a)-distance(p,b))[0];if(nearby)return {...nearby,label:(this.detailedCast?guardLabel(this.desert,nearby.id):undefined)??(this.desert?({'cow':'Zakletý velbloud','panda':'Pouštní liška','blue':'Kouzelný skarabeus','green':'Písečný skřítek','skeleton':'Strážce ruin','guardian':'Sluneční strážce'}[enemyKind(nearby)]):ENEMY_NAMES[enemyKind(nearby)])}; const choices:(Vec & {label:string})[]=[...this.layout.gems.filter((_,i)=>!this.gems.has(i)).map(v=>({...v,label:'Diamant'})),...this.layout.shrines.filter((_,i)=>!this.shrines.has(i)).map(v=>({...v,label:this.desert?'Probuď oázu':'Probuď svatyni'}))]; if(!choices.length){const e=this.enemies.filter(e=>e.hp>0).sort((a,b)=>distance(p,a)-distance(p,b))[0];if(e)return {...e,label:'Poslední zakletý strážce'};return {...this.layout.chest,label:'Zlatá truhlice'};}return choices.sort((a,b)=>distance(p,a)-distance(p,b))[0];}
 interact(){if(this.riverRide.active){this.riverRide.end(this);return;}if(this.dragon.shot){this.dragon.stop();return;}if(this.flying&&this.sky.toggle(this))return;if(this.chimes.shot){this.chimes.shot=null;return;}if(this.lilies.shot){this.lilies.shot=null;return;}if(this.fair.visit){this.fair.visit=null;return;}if(this.trail.shot){this.trail.stop();return;}if(this.inDialog)return;this.song.stop();if(this.mode==='building')return;if(this.living.act(this)||this.outdoors.feed(this)||this.studio.start(this))return;if(this.canBuildPanel){this.buildPanel();return;}if(!this.desert&&!this.inCave&&!this.flying&&!this.landing&&distance(this.player,CREATIVE_MEADOW)<20){this.enterBuild();return;}if(this.flying||this.landing){this.say('Nejdřív přistaň na volném místě.');return;}if(this.desert&&!this.secretFound&&distance(this.player,DESERT_SECRET)<3){this.secretFound=true;this.react('surprise',2);this.burst(DESERT_SECRET,'#ffda78',28);this.say('Vikoušek: Vlk našel sluneční medailon! Toto tajemství je naše.','secret');return;}if(this.inCave){if(!this.secretFound&&distance(this.player,CAVE.treasure)<3){this.secretFound=true;this.react('surprise',2.2);this.petTime=1.5;this.burst(this.player,'#edb3ee',35);this.say('Vikoušek: Lesní věneček! Vlku, našel jsi naše první tajemství.','secret');return;}if(distance(this.player,CAVE.exit)<3){this.tracks.length=0;this.inCave=false;Object.assign(this.player,{...CAVE.entry,z:CAVE.entry.z+2,y:0,vy:0});Object.assign(this.wolf,{x:this.player.x-1.7,z:this.player.z+1.7});this.cameraYaw=0;this.wolfPath=[];this.say(this.secretFound?'Auri: Věneček je tvůj!':'Vikoušek: Do jeskyně se můžeme vrátit.');}return;}if(!this.desert&&distance(this.player,CAVE.entry)<3){revealPassage(this);this.nature.notice(this,'Cesta kapky');this.cancelSword();this.react('surprise',2);this.tracks.length=0;this.inCave=true;this.projectiles=[];this.wolfPath=[];Object.assign(this.player,{...CAVE.spawn,y:0,vy:0,yaw:Math.PI});Object.assign(this.wolf,{x:15,z:-47});this.cameraYaw=0;this.say(this.caveBoards===spans?'Vikoušek: Náš most pořád září!':'Auri: Dojdi k jezírku a polož tři díly mostu.','secret');return;}for(let i=0;i<this.layout.shrines.length;i++)if(!this.shrines.has(i)&&distance(this.player,this.layout.shrines[i])<4){if(this.enemies.some(e=>e.hp>0&&distance(e.home,this.layout.shrines[i])<15)){this.say('Vikoušek: Nejdřív osvobodíme strážce. Potom se světlo vrátí!');return;}this.shrines.add(i);this.nature.notice(this,this.desert?'Život v oáze':'Výlet do hor');this.shrinePulse[i]=8;this.heroGesture='shrine';this.heroGestureTime=2.4;this.react('joy',2.4);this.checkpoint={...this.layout.shrines[i]};this.health=5;this.magicCooldown=0;this.burst(this.layout.shrines[i],'#9affd8',35);this.wolfMood='happy';this.wolfMoodTime=3;this.say(this.layout.stories[i],'shrine');this.messageUntil=Math.max(this.messageUntil,this.elapsed+7);return;}
 if(this.gardenAction>=0){const i=this.gardenAction,p=FOREST_GARDENS[i];this.nature.notice(this,'Žíznivé kořeny');this.gardenBloom={index:i,until:this.elapsed+20};this.heroGesture='shrine';this.heroGestureTime=1.5;this.react('joy',1.5);this.wolfMood='happy';this.wolfMoodTime=2;this.burst(p,'#9cdef1',22);if(this.outdoors.explain(this,5))this.emitSound('magic');else this.say('Vikoušek: Trochu vody a zahrádka zase krásně kvete!','magic');return;}
 if(this.chimes.step===4&&this.chimes.open(this))return;
 if(this.lantern.talk(this)||this.fair.open(this)||this.lilies.open(this)||this.trail.interact(this)||this.chimes.open(this)||this.dragon.open(this)||this.butterflies.interact(this))return;
 if(distance(this.player,this.wolf)<3&&distance(this.player,this.layout.chest)>=4&&!this.enemies.some(e=>e.hp>0&&distance(e,this.player)<6)&&!this.crowd.some(e=>e.hp>0&&!e.air&&distance(e,this.player)<4)){this.nature.notice(this,'Vlčí stopa');this.petTime=2.2;this.wolfMood='pet';this.wolfMoodTime=3;this.say('Vikoušek: Jsi můj nejlepší kamarád. Děkuji, že mě hlídáš.','wolf');if(this.song.complete)this.emitSound('chorus');return;}if(distance(this.player,this.layout.chest)<4){if(this.freePlay){this.burst(this.layout.chest,'#ffd957',32);this.say('Poklad je tvůj! Zkus teď postavit svůj domov.','treasure');return;}if(this.ready){this.cancelSword();this.attackTime=0;this.mode='won';this.living.kingdom.earn(this.desert?6:5);this.magic.wind=this.magic.stormWarning=0;if(!this.desert)this.build.starUnlocked=true;else this.build.sunUnlocked=true;this.player.x=this.layout.chest.x-1.8;this.player.z=this.layout.chest.z+2.6;this.player.y=0;this.player.vy=0;this.player.yaw=0;this.portalTime=0;this.wolfMood='happy';this.velocity={x:0,z:0};this.burst(this.layout.chest,'#ffdd7e',65);this.say(this.desert?'Dokázali jsme to! Oázy žijí a Sluneční srdce je svobodné.':'Dokázali jsme to, Vikoušku! Les znovu září.','win');}else this.say(`Truhlice čeká: ${this.gems.size}/10 diamantů · ${this.defeated}/13 stínů · ${this.shrines.size}/3 ${this.desert?'oáz':'svatyní'}.`);}}
 update(dt:number,input:Input){if(this.mode==='craft')return;if(this.mode==='intro'){this.introTime=Math.min(INTRO_SECONDS,this.introTime+Math.min(.1,Math.max(0,dt)));return;}dt=Math.min(dt,.05);if(this.mode==='won'){const before=this.portalTime;this.portalTime+=dt;this.finaleBloom=Math.min(1,this.portalTime/3);this.wolf.x=this.layout.chest.x+Math.sin(this.portalTime*1.4)*2.7;this.wolf.z=this.layout.chest.z+2.8+Math.cos(this.portalTime*1.4)*1.3;this.wolf.yaw=-this.portalTime*1.4; if(Math.floor(before*3)!==Math.floor(this.portalTime*3)&&this.portalTime<9)this.burst({x:this.layout.chest.x+Math.sin(this.portalTime*4)*3,z:this.layout.chest.z},'#ffe8a0',12);this.animateParticles(dt);return;}if(this.mode==='building'){updatePersonality(this,dt);return;}if(this.mode!=='playing'){this.cancelSword();return;}if(this.riverRide.tick(this,dt,input))return;if(this.living.busy){this.living.scene(this,dt,input);return;}if(this.studio.tick(this,dt,input)){this.animateParticles(dt);return;}const steering=this.sky.steer(this,input,dt);const attackTap=!!input.attackTap,magic=input.magic||input.magicTap;this.jumpBuffer=input.jumpTap&&!this.flying&&!this.landing?.14:Math.max(0,this.jumpBuffer-dt);
 this.dragon.tick(this,input);
 this.chimes.tick(this,input);
 tickVisit(this,input);
 this.lilies.tick(this,input,dt);
 this.song.tick(this,input);
 this.lantern.tick(this,input);
 this.trail.tick(this,dt,input);
 // Let the water and the actors play their reunion. Advancing enemies while
 // the action is off camera would penalise children for watching the story.
 if(this.dragon.shot||this.chimes.shot||this.trail.shot||this.fair.visit||this.lilies.shot){
  this.elapsed+=dt;this.animateParticles(dt);
  this.wolfMoodTime=Math.max(0,this.wolfMoodTime-dt);
  if(!this.wolfMoodTime)this.wolfMood='follow';
  this.heroGestureTime=Math.max(0,this.heroGestureTime-dt);
  this.heroReactionTime=Math.max(0,this.heroReactionTime-dt);
  if(!this.heroGestureTime)this.heroGesture='none';
  if(!this.heroReactionTime)this.heroReaction='calm';
  return;
 }
 this.living.tick(this,dt,input);
 const jump=input.jump||this.jumpBuffer>0;
 input.attackTap=false;input.jumpTap=false;input.magicTap=false;this.elapsed+=dt;this.journey.remaining=Math.max(0,this.journey.remaining-dt);this.boardGlow=Math.max(0,this.boardGlow-dt);this.heroGestureTime=Math.max(0,this.heroGestureTime-dt);if(!this.heroGestureTime)this.heroGesture='none';this.heroReactionTime=Math.max(0,this.heroReactionTime-dt);if(!this.heroReactionTime)this.heroReaction='calm';this.enemies.forEach(e=>e.freed=Math.max(0,e.freed-dt));this.petTime=Math.max(0,this.petTime-dt);this.landingTime=Math.max(0,this.landingTime-dt);this.attackCooldown=Math.max(0,this.attackCooldown-dt);this.attackTime=Math.max(0,this.attackTime-dt);this.magicCooldown=Math.max(0,this.magicCooldown-dt);this.invulnerable=Math.max(0,this.invulnerable-dt);this.wolfCooldown=Math.max(0,this.wolfCooldown-dt);this.hurtFlash=Math.max(0,this.hurtFlash-dt);this.wolfMoodTime=Math.max(0,this.wolfMoodTime-dt);this.zoneBanner=Math.max(0,this.zoneBanner-dt);const zone=this.desert?(this.player.z>-55?0:this.player.z>-110?1:this.player.z>-180?2:this.player.z>-250?3:4):zoneIndex(this.player.z);this.currentZone=zone;if(!this.inCave&&!this.zoneSeen.has(zone)){this.zoneSeen.add(zone);this.zoneBanner=4.5;}if(this.wolfMoodTime===0)this.wolfMood=this.enemies.some(e=>e.hp>0&&distance(e,this.player)<7)?'alert':'follow';
 this.cameraYaw+=(input.turn||0)*dt*1.6*this.cameraSensitivity;this.cameraPitch=.48;
 let dx=input.x,dz=steering?-1:input.z;const len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len;}if(len<.12){dx=0;dz=0;}const c=Math.cos(this.cameraYaw),sn=Math.sin(this.cameraYaw),rx=dx*c+dz*sn,rz=dz*c-dx*sn;
 const speed=this.flying?FLIGHT_SPEED:WALK_SPEED*this.magic.speed(this),easing=1-Math.exp(-dt*18);this.velocity.x+=((this.landing?0:rx*speed)-this.velocity.x)*easing;this.velocity.z+=((this.landing?0:rz*speed)-this.velocity.z)*easing;this.walking=Math.hypot(this.velocity.x,this.velocity.z)>.12;
 const beforeMove={x:this.player.x,z:this.player.z};if(this.walking){if(this.attackTime===0)this.player.yaw=Math.atan2(this.velocity.x,this.velocity.z);if(this.flying){const p={x:this.player.x+this.velocity.x*dt,z:this.player.z+this.velocity.z*dt};p.x=Math.max(this.bounds.minX,Math.min(this.bounds.maxX,p.x));p.z=Math.max(this.bounds.minZ,Math.min(this.bounds.maxZ,p.z));if(!flightBlocked(this,p))Object.assign(this.player,p);}else if(!this.landing)this.move(this.player,this.velocity.x*dt,this.velocity.z*dt);}
 const h=this.floor(this.player);
 if(this.flying){this.flightTargetY=this.flightPlane;this.flightY=Math.min(this.flightPlane,this.flightY+dt*48);this.player.y=this.flightY-h;this.player.vy=0;}
 else if(this.landing){if(this.landingGoal){const d=distance(this.player,this.landingGoal),f=Math.min(1,dt*8/Math.max(d,.001));this.player.x+=(this.landingGoal.x-this.player.x)*f;this.player.z+=(this.landingGoal.z-this.player.z)*f;if(d<.15)this.landingGoal=null;else{this.player.y=this.flightY-h;updateWolf(this,dt);return;}}this.flightY=Math.max(h,this.flightY-dt*45);this.player.y=this.flightY-h;if(this.player.y===0){this.landing=false;this.landingTime=.45;this.invulnerable=1.5;this.burst(this.player,'#ead8a9',15);this.wolfMood='happy';this.wolfMoodTime=1.2;this.react('joy',1.2);this.say(this.sky.newNest?'Klepni na Hnízdo a vyber místo pro Auriho!':this.desert?'Vikoušek: Jsme dole! Pojďme prozkoumat poušť.':'Vikoušek: Jsme dole! Pojďme prozkoumat les.','land');}}
 else{const wasAirborne=this.player.y>0;if(jump&&this.player.y===0){this.jumpBuffer=0;this.player.vy=5.8;this.emitSound('jump');}this.player.vy-=17*dt;this.player.y=Math.max(0,this.player.y+this.player.vy*dt);if(this.player.y===0){this.player.vy=0;if(wasAirborne){this.landingTime=.32;this.burst(this.player,this.inCave?'#96f1ff':this.desert?'#ffcd79':'#e8d8a8',7);this.emitSound('land');}}}
 const grounded=!this.flying&&!this.landing;
 this.magic.tick(this,dt);if(this.health<=0)return;
 this.playStep(grounded&&this.player.y===0);
 advanceFeet(this,this.character==='marek'?'vicky':this.character,beforeMove,dt,grounded&&this.player.y===0&&this.landingTime<.25);

 updateSword(this,dt,input,attackTap);
 if(grounded&&magic&&this.magicCooldown===0){this.magicCooldown=12;this.invulnerable=2.5;attackCrowd(this,9,2);this.enemies.filter(e=>e.hp>0&&distance(e,this.player)<9).forEach(e=>this.hitEnemy(e,2,'magic'));this.roots.forEach((r,i)=>{if(r.hp>0&&distance(r,this.player)<9)this.hitRoot(i);});this.projectiles=this.projectiles.filter(p=>distance(p,this.player)>9);this.burst(this.player,'#ffe29a',40);this.say('Zlaté kouzlo! Vlk je s tebou.','magic');}
 if(input.interact){this.interact();input.interact=false;if(this.living.busy||this.studio.ride||this.buildReturn||this.inDialog||this.trail.shot||this.chimes.shot||this.dragon.shot)return;}this.layout.gems.forEach((p,i)=>{if(!this.inCave&&grounded&&this.player.y<1&&!this.gems.has(i)&&distance(p,this.player)<(this.book.active===2?7.2:1.65)){this.gems.add(i);if(this.gems.size===1)this.nature.notice(this,this.desert?'Písečné kopce':'Výlet do hor');this.heroGesture='gem';this.heroGestureTime=1.4;this.react('joy',1.4);this.wolfMood='happy';this.wolfMoodTime=2;this.burst(p,'#49ddff',25);this.say(this.gems.size===10?'Vikoušek: Všech deset! Auri, tvůj poklad už je blízko.':this.gems.size===1?'Vikoušek: První diamant! Vlku, společně to zvládneme.':`Vikoušek: Jupí! Diamant ${this.gems.size} z 10.`, 'gem');}});this.layout.heals.forEach((p,i)=>{if(!this.inCave&&grounded&&!this.heals.has(i)&&this.health<5&&distance(p,this.player)<1.5){this.heals.add(i);this.health=Math.min(5,this.health+2);this.burst(p,'#fbbcc6',15);this.say(this.desert?'Kouzelný lektvar doplnil srdíčka.':'Kouzelná jahoda doplnila srdíčka.','heal');}});
 this.chimes.collect(this);
 this.dragon.advance(this);if(this.dragon.shot)return;
 this.butterflies.tick(this);this.outdoors.tick(this);
 updateWolf(this,dt);if(!this.desert)updateMoments(this,dt);else{this.shrinePulse=this.shrinePulse.map(t=>Math.max(0,t-dt));if(this.shrines.size===3&&!this.auriMet){this.auriMet=true;this.say('Auri: Voda se vrátila! V chrámu rozbij tři sluneční pečeti a osvoboď strážce.','story');}}updateCombat(this,dt,grounded);updateCrowd(this,dt);updateGuidance(this,dt);updatePersonality(this,dt);
 if(!this.inCave){const scene=this.nearbyScene;if(grounded&&scene>=0&&!this.visitedScenes.has(scene)){this.visitedScenes.add(scene);this.react('surprise',1.5);if(this.messageUntil<this.elapsed)this.say(`Vikoušek: ${this.layout.scenes[scene].name}! Tady stojí za to odbočit z cesty.`);}
 for(let i=0;!this.desert&&i<ENCOUNTERS.length;i++)if(grounded&&!this.encounters.has(i)&&distance(this.player,ENCOUNTERS[i])<ENCOUNTERS[i].r&&!this.enemies.some(e=>e.hp>0&&distance(e,this.player)<8)&&this.messageUntil<this.elapsed){this.encounters.add(i);this.say(ENCOUNTERS[i].text,'story');this.messageUntil=this.elapsed+8;break;}
 if(this.flying){if(this.elapsed>this.trailAt){this.trailAt=this.elapsed+.07;const life=.8;this.particles.push({x:this.player.x,z:this.player.z,y:this.flightY+.4,vx:0,vz:0,vy:.2,life,max:life,color:this.flightRings.size===3?'#fff2b4':'#ffcf62',size:.13,gravity:.4});if(this.particles.length>160)this.particles.shift();}
 this.layout.rings.forEach((r,i)=>{if(!this.flightRings.has(i)&&Math.hypot(this.player.x-r.x,this.player.z-r.z,this.flightY+1-r.y)<3){this.flightRings.add(i);this.sky.cross(this,i);this.say(this.flightRings.size===3?'Tři zlatá pírka! Po přistání postav Auriho hnízdo.':`Zlaté pírko ${this.flightRings.size} ze 3! ${this.desert?'Chrám':'Zámek'} se rozzářil.`);this.emitSound('ring',this.flightRings.size);}});}}
 if(this.song.shot)this.song.tick(this,input);
 this.animateParticles(dt);
 }
 animateParticles(dt:number){this.shake=Math.max(0,this.shake-dt*2.4);for(const p of this.particles){p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;const gravity=p.gravity??7;
 p.y+=p.vy*dt-gravity*dt*dt*.5;p.vy-=gravity*dt;}this.particles=this.particles.filter(p=>p.life>0);}
 continue(){this.nature.dismiss();this.magic=new MagicRun();this.butterflies.guiding=-1;this.sky.reset();this.dragon.stop();this.chimes.shot=null;this.lilies.shot=null;this.fair.visit=null;this.trail.stop();this.song.stop();this.tracks.length=0;this.heroSpeed=this.wolfSpeed=this.heroGait=this.wolfGait=0;this.jumpBuffer=0;this.lightPulse.start=-1;this.guide=newGuide();this.auriLanding=null;this.passageReveal=0;this.shrinePulse=[0,0,0];this.cancelSword();this.attackTime=0;this.attackCooldown=0;this.crowdAttacks=[];this.inCave=false;this.projectiles=[];this.swordBalls=[];this.landingGoal=null;this.wolfPath=[];this.flying=false;this.landing=false;this.health=5;this.velocity={x:0,z:0};this.hurtFlash=0;this.player={...this.player,...this.checkpoint,y:0,vy:0};this.wolf.x=this.player.x-2;this.wolf.z=this.player.z+2;this.invulnerable=3;this.enemies.forEach(e=>{if(e.hp>0){e.x=e.home.x;e.z=e.home.z;e.windup=0;e.impact=0;e.cycle=0;e.cooldown=2;e.charge=0;e.stunned=0;e.guard=0;e.hit=0;}});this.ensureBuildExit();this.heroSpeed=0;this.mode='playing';this.say('Vlk tě hlídá. Diamanty i oslabená kouzla zůstaly!','heal');}
 toggleFlight(){if(this.riverRide.active)this.riverRide.end(this);if(this.mode!=='playing'||this.landing||this.living.busy)return;this.living.resetFlight(this);this.studio.stop(this);this.butterflies.guiding=-1;this.sky.reset();this.dragon.stop();this.chimes.shot=null;this.lilies.shot=null;this.fair.visit=null;this.trail.stop();this.song.stop();this.lantern.stop(this);if(this.inCave){this.say('Nejdřív vyjdeme z jeskyně.');return;}this.cancelSword();this.crowdAttacks=[];this.swordBalls=[];if(this.flying){let goal:Vec={x:this.player.x,z:this.player.z};if(!this.canMove(goal)||this.craft.field(this).column(goal)||!this.desert&&this.build.blocksColumn(goal)){let free:Vec|undefined;for(let r=.5;r<=12&&!free;r+=.5)for(let a=0;a<24;a++){const p={x:goal.x+Math.sin(a*Math.PI/12)*r,z:goal.z+Math.cos(a*Math.PI/12)*r};if(this.canMove(p)&&!this.craft.field(this).column(p)&&(this.desert||!this.build.blocksColumn(p))){free=p;break;}}if(!free){this.say('Popoleťme kousek dál nad mýtinu.');return;}goal=free;}this.landingGoal=goal;this.flying=false;this.landing=true;this.velocity={x:0,z:0};this.say('Vikoušek: Vlku, už jdu!');}else{this.flying=true;this.landing=false;this.flightY=this.standing(this.player)+this.player.y;this.flightTargetY=this.flightPlane;this.invulnerable=3;this.say('Vikoušek: Letíme! Meč teď střílí zlaté koule.','takeoff');}}

 save():Saved{if(this.riverRide.saved)return this.riverRide.saved;return {version:1,...(this.freePlay?{freePlay:true as const}:{}),...(this.butterflies.found?{butterflies:this.butterflies.found}:{}),...(this.dragon.stage?{dragon:this.dragon.stage}:{}),...(this.chimes.step?{chimes:this.chimes.step}:{}),...(this.lilies.solved.size?{lilies:[...this.lilies.solved]}:{}),...(this.trail.step>=0?{feather:Math.floor(this.trail.step)}:{}),...(this.fair.stars.size?{stalls:[...this.fair.stars]}:{}),...(this.song.notes.size?{notes:[...this.song.notes]}:{}),...(this.lantern.stage?{lantern:this.lantern.stage}:{}),level:this.level,landscape:this.desert?undefined:VALLEY_REVISION,moments:{passage:this.passageOpen,auri:this.auriMet,boards:this.caveBoards},player:this.buildReturn?{x:this.buildReturn.player.x,z:this.buildReturn.player.z}:this.studio.ride?{x:this.studio.ride.start.x,z:this.studio.ride.start.z}:{x:this.player.x,z:this.player.z},gems:[...this.gems],dead:this.enemies.filter(e=>e.hp<=0).map(e=>e.id),shrines:[...this.shrines],heals:[...this.heals],elapsed:this.elapsed,checkpoint:this.checkpoint,adventure:{cave:this.inCave,secret:this.secretFound,rings:[...this.flightRings],scenes:[...this.visitedScenes],encounters:[...this.encounters]},guardian:{hp:this.enemies[12].hp,phase:this.bossPhase,roots:this.roots.map(r=>r.hp)},roamDead:this.crowd.filter(e=>e.hp<=0).map(e=>e.id),...(this.flying||this.landing?{flight:{y:this.flightY,yaw:this.cameraYaw,pitch:this.cameraPitch}}:{})};}
}
export function validateSave(v:unknown):v is Saved{if(!v||typeof v!=='object')return false;const s=v as Saved;if(s.freePlay!==undefined&&s.freePlay!==true)return false;const bounds=s.level==='desert'?DESERT_BOUNDS:WORLD_BOUNDS;const vec=(p:Vec)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=bounds.minX&&p.x<=bounds.maxX&&p.z>=bounds.minZ&&p.z<=bounds.maxZ;if(!vec(s.player)||!vec(s.checkpoint))return false;const ids=(a:number[],n:number)=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n);return (s.butterflies===undefined||(Number.isInteger(s.butterflies)&&s.butterflies>=0&&s.butterflies<=3))&&(s.dragon===undefined||(Number.isInteger(s.dragon)&&s.dragon>=0&&s.dragon<=7))&&(s.chimes===undefined||(Number.isInteger(s.chimes)&&s.chimes>=0&&s.chimes<=5))&&(s.lilies===undefined||(ids(s.lilies,s.level==='desert'?3:1)&&s.lilies.length===new Set(s.lilies).size&&s.lilies.every(i=>s.level==='desert'?Array.isArray(s.shrines)&&s.shrines.includes(i):!!s.stalls?.length)))&&(s.feather===undefined||(s.level!=='desert'&&validFeather(s.feather)))&&(s.stalls===undefined||(s.level!=='desert'&&ids(s.stalls,stalls.length)&&new Set(s.stalls).size===s.stalls.length))&&(s.notes===undefined||(s.level!=='desert'&&ids(s.notes,glades.length)&&new Set(s.notes).size===s.notes.length))&&(s.lantern===undefined||[0,1,2].includes(s.lantern))&&(s.landscape===undefined||s.landscape===VALLEY_REVISION)&&!(s.level==='desert'&&s.adventure?.cave)&&(!s.level||s.level==='forest'||s.level==='desert')&&(!s.moments||(typeof s.moments.passage==='boolean'&&typeof s.moments.auri==='boolean'&&(s.moments.boards===undefined||Number.isInteger(s.moments.boards)&&s.moments.boards>=0&&s.moments.boards<=spans)))&&(!s.roamDead||ids(s.roamDead,568))&&(!s.adventure||(typeof s.adventure.cave==='boolean'&&typeof s.adventure.secret==='boolean'&&ids(s.adventure.rings,3)&&ids(s.adventure.scenes,8)&&ids(s.adventure.encounters,3)&&(!s.adventure.cave||(s.player.x>=9&&s.player.x<=25&&s.player.z>=-62&&s.player.z<=-45&&!s.flight))))&&(!s.guardian||(Number.isFinite(s.guardian.hp)&&s.guardian.hp>=0&&s.guardian.hp<=12&&[1,2].includes(s.guardian.phase)&&Array.isArray(s.guardian.roots)&&s.guardian.roots.length===3&&s.guardian.roots.every(h=>Number.isFinite(h)&&h>=0&&h<=2)))&&(!s.flight||(Number.isFinite(s.flight.y)&&s.flight.y>=0&&s.flight.y<=160&&Number.isFinite(s.flight.yaw)&&Number.isFinite(s.flight.pitch)&&s.flight.pitch>=.15&&s.flight.pitch<=1.05))&&s.version===1&&vec(s.player)&&vec(s.checkpoint)&&ids(s.gems,10)&&ids(s.dead,13)&&ids(s.shrines,3)&&ids(s.heals,8)&&Number.isFinite(s.elapsed)&&s.elapsed>=0;}
