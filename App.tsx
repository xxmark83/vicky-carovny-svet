import {FamilyProgress} from './FamilyProgress';
import {Learning} from './Listen';
import {Discovery} from './discovery';
import {invitationName,topics} from './nature';
import type {ComponentProps} from 'react';
import {Telescope} from 'lucide-react';
import {beginLoading,finishLoading} from './loading';
import {Kingdom} from './livingWorld';
import {LivingHUD,Roll,KingdomGuide} from './LivingHUD';
import {resumeGreeting} from './creatorVoice';
import {ICEGEM,RUBY} from './building';
import {MagicBook} from './magicBook';
import {MagicPanel,QuickSpell} from './MagicPanel';
import {gameStorage as localStorage} from './gameStorage';
import {OfflineGame} from './OfflineGame';
import {ButterflyDial,DragonDial} from './DragonDial';
import {SkyDial} from './SkyDial';
import {LilyDialog} from './LilyDialog';
import {visitLine} from './koiStory';
import {FairDialog} from './FairDialog';
import {stalls} from './lanternFair';
import {glades} from './wolfSong';
import {Journey,askWolf,badges,nextStep} from './journey';
import {Settings2,Home,Medal,Crown,Sun,Feather,WandSparkles,ChevronRight,ChevronLeft,Flower2,Castle,SlidersHorizontal} from 'lucide-react';
import type {Difficulty} from './controls';
import {getEngine} from './engineMode';
import {profileKeys,savedProfile} from './graphics';
import {FIRST_OASIS} from './desert';
import {WorldCraft,craftAreas,crystalOf,oreOf,mineSteps} from './worldCraft';
import {FirstBlockHand,ToyBlocks} from './BuildIcons';
import {CraftHUD} from './CraftHUD';
import {MarekPortrait} from './Marek';
import {characterKind,CHARACTER_SAVE,heroLine,vocative,team} from './characters';
import {ChickenPortrait} from './ChickenPortrait';
import type {LevelId} from './levelConfig';
import {DEFAULT_PREFERENCES,REWARD_SAVE,DESERT_REWARD_SAVE,storySaveKey,INTRO_SEEN_SAVE,introSeen,markIntroSeen} from './levelConfig';
import {introCaption,introCastIndex} from './cinematic';
import {BUILD_KINDS} from './building';
import {SHARED_FRIENDS,FRIEND_CAST,FRIENDS_SAVE} from './friends';
import {CreativeBuild,BUILD_SAVE} from './building';
import {BuilderHUD} from './BuilderHUD';
import {CzechVoiceStatus} from './VoiceGuide';
import {guardianCue} from './guardian';
import {CHARGE_SECONDS} from './swordCombat';
import {INTRO_SECONDS} from './map';
import { Component, memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ErrorInfo, PointerEvent, ReactNode } from 'react';
import { Box, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, BookOpen, Clapperboard, Ellipsis, PawPrint, Compass, Diamond, Heart, Leaf, Music2, Map, Maximize, Pause, Play, RotateCcw, Shield, Sparkles, Sword, Volume2, VolumeX, X } from 'lucide-react';
import Scene from './Scene';
import {Sounds} from './Audio';
import {MiniMap} from './MapView';
import { Game, distance, validateSave } from './game';
import type { Input, Saved } from './game';
import './style.css';
import './kid.css';
import './family.css';
import './magicEdition.css';
// The optional activity is downloaded only on demand. A lost connection must
// never trap a player in a loading overlay or close their current adventure.
type Panel=typeof import('./DiscoveryPanel').default;
function DiscoveryGate(props:ComponentProps<Panel>){
 const [PanelView,setPanelView]=useState<Panel|null>(null);
 const [failed,setFailed]=useState(false);
 const pending=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
  let active=true;
  const dialog=pending.current!;
  dialog.showModal();
  import('./DiscoveryPanel').then(mod=>{if(active)setPanelView(()=>mod.default);})
   .catch(()=>{if(active)setFailed(true);});
  return ()=>{active=false;dialog.close();};
 },[]);
 if(PanelView)return <PanelView {...props}/>;
 return <dialog className="family-box" ref={pending} aria-label="Kouzelné poznávání" onCancel={props.leave}>
  <div><strong role="status">{failed?'Úlohy se nepodařilo načíst. Zkus to později.':'Chystám kouzla…'}</strong>
   <button onClick={props.leave}><ChevronLeft/> Zpět do hry</button></div>
 </dialog>;
}
function setting(key:string,fallback:number,min:number,max:number){const value=Number(localStorage.getItem(key)??fallback);return Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;}
const EMPTY:Input={x:0,z:0,attack:false,jump:false,magic:false,interact:false};
function readSave(level:LevelId='forest'):Saved|undefined{try{const s=JSON.parse(localStorage.getItem(storySaveKey(level))||'null');return validateSave(s)&&(s.level??'forest')===level?s:undefined;}catch{return undefined;}}
class Boundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}componentDidCatch(error:Error,info:ErrorInfo){finishLoading();console.error('3D scene error',error,info);}render(){return this.state.failed?<div className="webgl-error"><h2>Svět se nepodařilo načíst</h2><p>Zkus obnovit stránku v prohlížeči s podporou WebGPU nebo WebGL2.</p><button onClick={()=>location.reload()}>Obnovit stránku</button>{!new URLSearchParams(location.search).has('backend')&&<a href="?backend=webgl">Spustit v režimu WebGL2</a>}</div>:this.props.children;}}
// Fixed outlines keep the title and its Czech accents intact before fonts load.
const StoryTitle=memo(function StoryTitle(){
 return <header className="intro-header">
  <h1><a className="brand" href="#" aria-label="Vikoušek a kouzelný svět">
   <span className="brand-word">Vikoušek</span>
   <svg className="story-title" viewBox="-8 -5 529 121" aria-hidden="true">
    <defs>
     <linearGradient id="story-gold" x2="0" y2="100" gradientUnits="userSpaceOnUse">
      <stop stopColor="#fffcdd"/><stop offset=".44" stopColor="#fff5bb"/><stop offset="1" stopColor="#ffcc5c"/>
     </linearGradient>
     <path id="story-k" d="M1 14 26 6v55l15-14q6-6-4-8v-4h30v4q-7 0-15 7L42 56l16 29q4 7 11 8v5q-20 5-28-8L28 67l-2 2v15q0 8 7 9v5H0v-5q7-1 7-9V28q0-9-6-9Z"/>
     <g id="story-letters" fillRule="evenodd" strokeLinejoin="round">
      <path d="M0 29Q0-1 33 11q9 3 12 0l-1 6q-12 1-8 12l18 47 17-49q4-11-9-11v-6h27v6q-5 1-8 13L55 99l-15 8-29-79q-4-9-11 1Z"/>
      <path d="M87 41l26-8v51q0 8 7 9v5H86v-5q8-1 8-9V56q0-10-7-10ZM104 2q2 10 12 12-10 2-12 12-2-10-12-12 10-2 12-12Z"/>
      <use href="#story-k" x="125"/>
      <path d="M225 33q32 0 32 32 0 35-33 35-31 0-31-32 0-35 32-35Zm-1 8q-11 0-11 23 0 28 13 28 11 0 11-22 0-29-13-29Z"/>
      <path d="M260 38l24-4v40q0 20 17 10V53q0-10-7-10v-5l26-4v49q0 9 8 9v5l-24 3-2-9q-8 9-20 9-17 0-17-20V53q0-9-5-10Z"/>
      <path d="M376 36v17h-6q-4-14-14-12-9 1-7 9 1 4 14 10 18 7 16 21-2 24-37 18l-9-3-1-18h6q5 16 18 14 8-1 7-8-1-6-14-11-20-9-16-24 5-22 43-13ZM335 9l4-5 16 10 17-10 4 5-18 18h-6Z"/>
      <path d="M403 70q3 27 29 13l4 5q-8 12-24 12-29 0-29-32 0-35 30-35 25 0 25 31Zm-1-8 18-5q0-16-8-16-9 0-10 21Z"/>
      <use href="#story-k" x="443"/>
     </g>
    </defs>
    <use href="#story-letters" transform="translate(0 6)" fill="#774420" stroke="#382919" style={{strokeWidth:6}}/>
    <use href="#story-letters" transform="translate(0 3)" fill="#df8b30" stroke="#a76120" style={{strokeWidth:3}}/>
    <use href="#story-letters" fill="url(#story-gold)" stroke="#fff9cd" style={{strokeWidth:1.6}}/>
   </svg>
   <em className="brand-sub"><Sprig/>a kouzelný svět<Sprig/></em>
  </a></h1>
 </header>;
});
function Sprig(){
 return <svg viewBox="0 0 80 26" aria-hidden="true" fill="currentColor">
  <path d="M1 15Q37 10 78 19Q53 16 1 15ZM53 13Q39 12 37 2Q49 2 53 13ZM42 16Q35 25 24 22Q29 15 42 16ZM30 12Q18 13 14 6Q24 4 30 12ZM63 15Q60 7 68 3Q70 12 63 15ZM53 17Q64 15 68 24Q57 25 53 17Z"/>
 </svg>;
}
const WorldEmblem=memo(function WorldEmblem({desert=false}:{desert?:boolean}){
 return <svg viewBox="0 0 40 40" aria-hidden="true">
  <circle cx="20" cy="20" r="18" fill={desert?'#ffc269':'#9ae3d5'}/>
  <circle cx={desert?25:13} cy="13" r="6" fill="#fff4b1"/>
  {desert?<><path d="M3 23Q14 15 36 28A18 18 0 0 1 3 23Z" fill="#ce7539"/><path d="M7 32Q28 19 38 22A18 18 0 0 1 7 32Z" fill="#ffe797"/><path d="M13 29Q18 18 15 13Q8 14 6 19Q7 11 13 11Q10 9 7 10Q11 4 16 10Q20 4 25 9Q21 9 19 12Q26 10 26 18Q21 14 18 14Q21 22 17 29Z" fill="#3a7359"/></>:<>
   <path d="M3 25Q15 16 37 24A18 18 0 0 1 3 25Z" fill="#599562"/><path d="M6 31Q25 23 37 25A18 18 0 0 1 6 31Z" fill="#c1df77"/>
   <path d="m22 5-7 12h3l-5 7h3l-5 7h22l-5-7h3l-5-7h3Z" fill="#105740"/><path d="m22 5-7 12h3l-5 7h3l-5 7 11-3Z" fill="#2c885d"/>
  </>}
  <circle cx="20" cy="20" r="18" fill="none" stroke="#fff0b0"/>
 </svg>;
});
function VickyPortrait(){return <svg viewBox="0 0 64 64" className="vicky-portrait" aria-hidden="true"><defs><linearGradient id="portraitGold" x2="1" y2="1"><stop stopColor="#fff0b1"/><stop offset="1" stopColor="#ad7934"/></linearGradient></defs><circle cx="32" cy="32" r="30" fill="#694f33" stroke="url(#portraitGold)" strokeWidth="3"/><path d="M18 57q-8-23-3-36 5-16 21-12 19 2 19 19l-7 28" fill="#9b622d"/><path d="M36 18q26-9 22 17l-9 19-6-8 8-20-11 3" fill="#ba8247"/><path d="m46 23 7 2" stroke="#5cbee9" strokeWidth="5"/><path d="M20 39q10 9 23 0l8 19H13Z" fill="#fff2de"/><ellipse cx="32" cy="29" rx="15" ry="18" fill="#f5c8a4"/><path d="M17 27q-2-18 15-17 19-1 17 18l-6-10-4 8-5-10-7 11-3-8Z" fill="#a56b31"/><path d="M22 15q10-6 20 0M19 19l7-7m10 1 7 8" fill="none" stroke="#d49d59" strokeWidth="2"/><ellipse cx="26" cy="30" rx="3.5" ry="5" fill="#5c3928"/><ellipse cx="39" cy="30" rx="3.5" ry="5" fill="#5c3928"/><circle cx="27" cy="28" r="1.5" fill="#fff"/><circle cx="40" cy="28" r="1.5" fill="#fff"/><path d="M28 40q5 4 10-1" fill="none" stroke="#ba6974" strokeWidth="2" strokeLinecap="round"/><path d="m31 52-4-4q-2-5 4-3 6-2 4 3Z" fill="#e987b5"/></svg>;}
// Short taps on phones that support vibration (Android). iOS Safari has no vibration API.
const BUZZ:Partial<Record<string,number|number[]>>={impact:10,shield:8,root:16,gem:14,land:12,hurt:45,boss:40,defeat:[18,30,24],shrine:[20,40,40],win:[30,50,30,50,60]};
function buzz(events:{kind:string}[]){if(!events.length||!('vibrate' in navigator)||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;let best:number|number[]|undefined,weight=0;for(const e of events){const p=BUZZ[e.kind];if(p===undefined)continue;const w=Array.isArray(p)?p.reduce((a,b)=>a+b,0):p;if(w>weight){weight=w;best=p;}}if(best!==undefined)try{navigator.vibrate(best);}catch{}}
function Joystick({input}:{input:React.RefObject<Input>}){
 // A small child's thumb rarely lands on a fixed ring. On touch screens the whole lower-left
 // corner starts the stick where the thumb touches, and the ring follows a drifting thumb.
 // Update only the two transforms for continuous input. Keep movement
 // values on the original analogue curve without a React render per sample.
 const thumb=useRef<HTMLDivElement>(null);
 function setKnob(p:{x:number;y:number}){
  if(thumb.current)thumb.current.style.transform='translate('+p.x+'px,'+p.y+'px)';
 }
 function setBase(p:{x:number;y:number}){
  if(!stick.current)return;
  stick.current.style.transform='translate('+p.x+'px,'+p.y+'px)';
  stick.current.classList.toggle('floating',!!(p.x||p.y));
 }
 const pointer=useRef<number|null>(null),origin=useRef({x:0,y:0}),home=useRef({x:0,y:0}),size=useRef(119),stick=useRef<HTMLDivElement>(null);
 function update(e:PointerEvent<HTMLDivElement>){if(pointer.current!==e.pointerId)return;const max=size.current*.34,o=origin.current;let x=e.clientX-o.x,y=e.clientY-o.y;const len=Math.hypot(x,y);if(len>max){const over=len-max,half=size.current/2;o.x=Math.max(half,Math.min(window.innerWidth-half,o.x+x/len*over));o.y=Math.max(half,Math.min(window.innerHeight-half,o.y+y/len*over));x=x/len*max;y=y/len*max;setBase({x:o.x-home.current.x,y:o.y-home.current.y});}const strength=Math.hypot(x,y)/max;const factor=strength<.12?0:(strength-.12)/(.88*strength);input.current.x=x/max*factor;input.current.z=y/max*factor;setKnob({x,y});}
 function begin(e:PointerEvent<HTMLDivElement>){if(pointer.current!==null)return;const b=stick.current!.getBoundingClientRect();home.current={x:b.left+b.width/2,y:b.top+b.height/2};size.current=b.width;const inside=Math.hypot(e.clientX-home.current.x,e.clientY-home.current.y)<=b.width/2;origin.current=inside?{...home.current}:{x:e.clientX,y:e.clientY};setBase({x:origin.current.x-home.current.x,y:origin.current.y-home.current.y});pointer.current=e.pointerId;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}update(e);}
 function release(){
  if(pointer.current===null)return;
  pointer.current=null;input.current.x=0;input.current.z=0;
  setKnob({x:0,y:0});setBase({x:0,y:0});
 }
 function end(e:PointerEvent<HTMLDivElement>){if(e.pointerId===pointer.current)release();}
 useEffect(()=>{
  window.addEventListener('blur',release);
  window.addEventListener('resize',release);
  return ()=>{
   window.removeEventListener('blur',release);
   window.removeEventListener('resize',release);
   release();
  };
 },[input]);
 const handlers={onPointerDown:begin,onPointerMove:update,onPointerUp:end,onPointerCancel:end,onLostPointerCapture:end};
 return <><div className="joy-zone" aria-hidden="true" {...handlers}/><div ref={stick} className="joystick" role="group" aria-label="Dotykový joystick: pohyb" {...handlers}><span className="joy-arrow up"><ArrowUp size={14}/></span><span className="joy-arrow down"><ArrowDown size={14}/></span><span className="joy-arrow left"><ArrowLeft size={14}/></span><span className="joy-arrow right"><ArrowRight size={14}/></span><div ref={thumb} className="joy-knob"/><span className="joy-caption">POHYB</span></div></>;}
function Action({input,kind,children,label,hint,className='',disabled=false}:{input:React.RefObject<Input>;kind:'attack'|'jump'|'magic';children:ReactNode;label:string;hint:string;className?:string;disabled?:boolean}){const pointer=useRef<number|null>(null);const cancel=()=>{pointer.current=null;input.current[kind]=false;input.current[`${kind}Tap`]=false;if(kind==='attack')input.current.attackCancel=true;};return <button className={`action ${className}`} aria-label={label} disabled={disabled} onClick={e=>{if(e.detail===0)input.current[`${kind}Tap`]=true;}} onPointerDown={e=>{e.preventDefault();pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);input.current[`${kind}Tap`]=true;input.current[kind]=kind!=='magic';}} onPointerUp={e=>{if(pointer.current!==e.pointerId)return;pointer.current=null;input.current[kind]=false;}} onPointerCancel={cancel} onLostPointerCapture={()=>{if(pointer.current!==null)cancel();}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat){input.current[`${kind}Tap`]=true;input.current[kind]=kind!=='magic';}}}} onKeyUp={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.current[kind]=false;}}}>{children}<small>{hint}</small></button>;}
export default function App(){
 const [character,setCharacter]=useState(()=>{try{return characterKind(localStorage.getItem(CHARACTER_SAVE));}catch{return characterKind(null);}});
 useEffect(()=>{try{localStorage.setItem(CHARACTER_SAVE,character);}catch{}},[character]);
 const [learning]=useState(()=>new Discovery(localStorage));
 const [discovering,setDiscovering]=useState(false);
 const [nature,setNature]=useState<number>();
 const resumeNature=useRef<Game|null>(null);
 const freshNature=useRef(0);
 const startDiscovery=()=>{extras.current?.close();setDiscovering(true);};
 const [journey]=useState(()=>new Journey(localStorage));
 const settings=useRef<HTMLDialogElement>(null),restart=useRef<HTMLDialogElement>(null),projects=useRef<HTMLDialogElement>(null);
 const [advanced,moreSettings]=useState(false);
 const showSettings=()=>{extras.current?.close();moreSettings(false);settings.current?.showModal();};
 const [book]=useState(()=>new MagicBook(localStorage));
 const [craft]=useState(()=>new WorldCraft(localStorage));
 const [build]=useState(()=>{try{const b=new CreativeBuild(JSON.parse(localStorage.getItem(BUILD_SAVE)||'null'));for(const a of craftAreas){if(craft.fields[a].rainbow)b.rainbow=true;if(craft.fields[a].mined)b.crystals.add(crystalOf(a));if(craft.fields[a].chips===mineSteps)b.crystals.add(oreOf(a));}b.starUnlocked=localStorage.getItem(REWARD_SAVE)==='yes'||b.cells.some(c=>c.kind===5);b.sunUnlocked=localStorage.getItem(DESERT_REWARD_SAVE)==='yes'||b.cells.some(c=>c.kind===11);return b;}catch{return new CreativeBuild();}});
 useEffect(()=>{let revision=build.revision,rewardStored=false;const save=()=>{let failed=false;if(build.starUnlocked&&!rewardStored){try{rewardStored=localStorage.setItem(REWARD_SAVE,'yes');failed=!rewardStored;}catch{failed=true;}}if(revision===build.revision&&!build.storageError){build.storageError=failed;return;}try{const stored=localStorage.setItem(BUILD_SAVE,JSON.stringify(build.save()));revision=build.revision;build.storageError=failed||!stored;}catch{build.storageError=true;}};const timer=setInterval(save,500);window.addEventListener('pagehide',save);const hidden=()=>{if(document.hidden)save();};document.addEventListener('visibilitychange',hidden);return()=>{save();clearInterval(timer);window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',hidden);};},[build]);
 const [friends]=useState(()=>{try{SHARED_FRIENDS.load(JSON.parse(localStorage.getItem(FRIENDS_SAVE)||'null'));}catch{}return SHARED_FRIENDS;});const [album,setAlbum]=useState(false);
 useEffect(()=>{let revision=friends.revision;const save=()=>{if(revision===friends.revision)return;try{localStorage.setItem(FRIENDS_SAVE,JSON.stringify(friends.save()));revision=friends.revision;}catch{}};const timer=setInterval(save,500);window.addEventListener('pagehide',save);const hidden=()=>{if(document.hidden)save();};document.addEventListener('visibilitychange',hidden);return()=>{save();clearInterval(timer);window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',hidden);};},[friends]);
 const [rightStick,setRightStick]=useState(()=>localStorage.getItem('vicky-stick')==='right');
 useEffect(()=>{localStorage.setItem('vicky-stick',rightStick?'right':'left');},[rightStick]);
 const extras=useRef<HTMLDialogElement>(null),shelf=useRef<()=>void>(null);
 const [voice,setVoice]=useState(()=>localStorage.getItem('vicky-voice')!=='no');
 useEffect(()=>{localStorage.setItem('vicky-voice',voice?'yes':'no');},[voice]);const [saves,setSaves]=useState<Record<LevelId,Saved|undefined>>(()=>({forest:readSave('forest'),desert:readSave('desert')}));const [game,setGame]=useState(()=>new Game(undefined,localStorage.getItem('vikousek-last-world')==='desert'?'desert':'forest'));const input=useRef<Input>({...EMPTY});const [,render]=useState(0);const [readyGame,setReadyGame]=useState<Game>();const loaded=readyGame===game;const [backend,setBackend]=useState('');const [error,setError]=useState(false);const [map,setMap]=useState(false);const [help,setHelp]=useState(false);const [sound,setSound]=useState(()=>localStorage.getItem('vicky-sound-v21')!=='no');const [music,setMusic]=useState(()=>localStorage.getItem('vicky-music-v21')!=='no');const [volume,setVolume]=useState(()=>setting('vicky-volume',DEFAULT_PREFERENCES.volume,0,1));const [sensitivity,setSensitivity]=useState(()=>setting('vicky-camera',1,.4,1.8));const [engine,setEngine]=useState(()=>getEngine(new URLSearchParams(location.search).get('engine')??localStorage.getItem('vicky-engine-v1')??(localStorage.getItem('vicky-quality-v21')?'optimized':'adaptive')));
 const [profile,setProfile]=useState(()=>savedProfile(localStorage.getItem('vicky-quality-v21'),matchMedia('(pointer:coarse)').matches));
 const [difficulty,setDifficulty]=useState<Difficulty>(()=>localStorage.getItem('vicky-difficulty')==='adventure'?'adventure':'story');
 const [detailedCast,setDetailedCast]=useState(()=>localStorage.getItem('vicky-cast')!=='classic');
 const [reduced,setReduced]=useState(()=>localStorage.getItem('vicky-calm')==='yes'||(localStorage.getItem('vicky-calm')===null&&matchMedia('(prefers-reduced-motion: reduce)').matches));
 useLayoutEffect(()=>{
  if(loaded||error)finishLoading();
  else beginLoading(game.desert,readyGame?.level===game.level,reduced);
 },[game,readyGame,loaded,error,reduced]);
 const sounds=useRef(new Sounds());
 useEffect(()=>{sounds.current.voice=voice;},[voice]);const [toast,setToast]=useState('');const [autoQuality,setAutoQuality]=useState(false);const onSlow=useCallback(()=>{setProfile(p=>profileKeys[Math.max(0,profileKeys.indexOf(p)-1)]);setAutoQuality(true);},[]);const viewDrag=useRef<{id:number;x:number;y:number;dragged:boolean;mouse:boolean;started:number;fired:boolean}|null>(null);const onReady=useCallback((renderer:string)=>{setReadyGame(game);setBackend(renderer);},[game]);const onRecover=useCallback(()=>{
  input.current={...EMPTY};viewDrag.current=null;game.cancelSword();
  if(game.mode==='playing')game.mode='paused';
  if(engine==='adaptive'){setProfile('performance');setAutoQuality(true);}
  setReadyGame(undefined);render(v=>v+1);
 },[game,engine]);
 const onError=useCallback(()=>{setError(true);game.mode='paused';},[game]);
 useEffect(()=>{game.cameraSensitivity=sensitivity;sounds.current.enabled=sound;sounds.current.music=music;sounds.current.volume=volume;localStorage.setItem('vicky-camera',String(sensitivity));localStorage.setItem('vicky-volume',String(volume));localStorage.setItem('vicky-music-v21',music?'yes':'no');localStorage.setItem('vicky-sound-v21',sound?'yes':'no');},[game,sensitivity,music,sound,volume]);
 useEffect(()=>{const unlock=()=>{try{sounds.current.unlock();}catch{}};window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);};},[]);
 useEffect(()=>{game.detailedCast=detailedCast;},[game,detailedCast]);
 useEffect(()=>()=>sounds.current.dispose(),[]);useEffect(()=>{document.title=`VIKOUŠEK A KOUZELNÝ SVĚT · BETA 12.1 · CINEMATIC MAGIC EDITION · ${game.info.title}`;},[game.level]);
 game.discoveryCharm=learning.charm;
 game.nature.available=learning.nature.offers;
 useEffect(()=>{game.nature.learned=id=>learning.studied(id);game.outdoors.onDiscovery=id=>learning.observe(id);},[game,learning]);
 game.character=character;
 if(book.count>=3)build.crystals.add(ICEGEM);
 if(book.count>=6)build.crystals.add(RUBY);
 if(book.loot&1)build.crystals.add(10);
 const [kingdom]=useState(()=>new Kingdom(localStorage));
 game.living.kingdom=kingdom;
 useEffect(()=>{
  if(build.starUnlocked||saves.forest?.freePlay)kingdom.earn(5);
  if(build.sunUnlocked||saves.desert?.freePlay)kingdom.earn(6);
 },[build,kingdom,saves]);
 game.craft=craft;game.book=book;game.calm=reduced;game.journey=journey;
 const both=build.starUnlocked&&build.sunUnlocked;
 const [flashed,notify]=useState(-1);
 useEffect(()=>{
  if(!['playing','building','craft','menu'].includes(game.mode))return;
  const old=journey.earned;journey.inspect(game,game.mode!=='menu');if(old!==journey.earned)refresh();
  if(old!==journey.earned&&journey.remaining>0)notify(journey.fresh);
 },[game,game.mode,build.revision,craft.revision,journey]);
 useEffect(()=>{
  if(flashed<0)return;
  const timer=setTimeout(()=>notify(-1),3200);
  return ()=>clearTimeout(timer);
 },[flashed]);
 useEffect(()=>{if(game.mode==='won'){
  localStorage.setItem(game.desert?DESERT_REWARD_SAVE:REWARD_SAVE,'yes');
  localStorage.setItem(storySaveKey(game.level),JSON.stringify({...game.save(),freePlay:true}));
 }},[game,game.mode]);
 const line=(s:string)=>heroLine(character,s);
 game.difficulty=difficulty;
 if(game.build!==build){game.build=build;game.ensureBuildExit();}
 // Import earned gates from 2.1, even if a different world is opened first.
 useEffect(()=>{
  for(const world of ['forest','desert'] as const){
   if(saves[world]?.adventure?.rings.length===3)book.awardNest(world==='desert');
  }
 },[book,saves]);
 const saved=saves[game.level];let filmSeen=false;try{filmSeen=introSeen(localStorage.getItem(INTRO_SEEN_SAVE),game.level);}catch{}const chooseLevel=(level:LevelId)=>{setSaves(s=>({...s,[level]:readSave(level)}));setGame(new Game(undefined,level));input.current={...EMPTY};};
 const refresh=useCallback(()=>render(v=>v+1),[]);const toggleCraft=()=>{
  viewDrag.current=null;input.current={...EMPTY};
  if(game.mode==='craft')craft.finish(game);
  else if(!craft.begin(game)&&game.mode==='playing')game.say('Počkej na volnou chvilku na zemi.');
  refresh();
 };
 const pause=()=>{if(game.mode==='craft'){toggleCraft();return;}viewDrag.current=null;game.cancelSword();if(game.mode==='building')game.leaveBuild();else if(game.mode==='playing')game.mode='paused';else if(game.mode==='paused')game.mode='playing';input.current={...EMPTY};refresh();};
 useEffect(()=>{let paused=false,last:unknown[]=[];const timer=setInterval(()=>{
  // The scene animates independently. Don't rebuild the DOM or the scene tree
  // on an idle workbench. Include pointer edits, keyboard actions and save errors.
  if(game.mode==='craft'||game.mode==='building'){
   const c=game.craft,b=game.build;
   const state=game.mode==='craft'
    ?[game.mode,c.revision,c.preview,c.notice,c.yaw,c.storageError,c.focus,c.cut,c.music.playing]
    :[game.mode,b.revision,b.preview,b.notice,b.storageError,game.meadowWolf.resting,b.music.playing];
   if(state.every((v,i)=>v===last[i]))return;
   last=state;
  }else if(last.length)last=[];
  if(paused&&game.mode==='paused')return;
  paused=game.mode==='paused';
  const drag=viewDrag.current;if(game.mode==='playing'&&drag?.mouse&&!drag.dragged&&!drag.fired&&performance.now()-drag.started>180){drag.fired=true;input.current.attack=true;input.current.attackTap=true;}refresh();},120);return ()=>clearInterval(timer);},[game]);
 // Audio runs on animation frames, independently of the slower text HUD refresh.
 useEffect(()=>{let frame=0;const update=()=>{sounds.current.tick(game);const events=game.soundQueue.drain();if(!document.hidden&&game.mode==='playing')buzz(events);if(!document.hidden&&['playing','won','craft','building'].includes(game.mode))sounds.current.playEvents(events);frame=requestAnimationFrame(update);};frame=requestAnimationFrame(update);return()=>{cancelAnimationFrame(frame);game.soundQueue.clear();};},[game]);
 useEffect(()=>{const save=()=>{if(game.mode==='craft'||game.mode==='playing'||game.mode==='paused'||game.mode==='lost'||game.mode==='building'&&game.buildReturn?.mode==='playing'){try{localStorage.setItem(storySaveKey(game.level),JSON.stringify(game.save()));}catch{}}if(game.mode==='won'||game.freePlay){try{if(game.mode==='won')localStorage.setItem(storySaveKey(game.level),JSON.stringify({...game.save(),freePlay:true}));if(game.desert)localStorage.setItem(DESERT_REWARD_SAVE,'yes');}catch{}}};const timer=setInterval(save,2500);const hidden=()=>{if(document.hidden&&game.mode==='playing'){game.cancelSword();game.mode='paused';input.current={...EMPTY};save();refresh();}};document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',save);return ()=>{clearInterval(timer);save();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',save);};},[game]);
 useEffect(()=>{const keys=new Set<string>();const apply=()=>{input.current.x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));input.current.z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));input.current.rise=keys.has('Space');input.current.fall=keys.has('ShiftLeft')||keys.has('ShiftRight');input.current.turn=Number(keys.has('KeyC'))-Number(keys.has('KeyQ'));input.current.tilt=Number(keys.has('KeyT'))-Number(keys.has('KeyG'));};const down=(e:KeyboardEvent)=>{
  if(document.querySelector('dialog[open]')){keys.clear();return;}
  if(e.code==='KeyN'&&!e.repeat&&game.mode==='playing'&&document.querySelector('.nature-invite')){
   e.preventDefault();keys.clear();document.querySelector<HTMLButtonElement>('.nature-invite')?.click();return;
  }
  if(game.mode==='playing'&&game.living.busy){
   e.preventDefault();
   if(e.repeat)return;
   if(e.code==='Escape')game.living.leave(game);
   if(e.code==='KeyE')game.interact();
   if(/^Digit[1-4]$/.test(e.code))game.living.place(game,Number(e.code[5])-1);
   refresh();return;
  }
  if(e.code==='KeyB'&&!e.repeat&&!game.inDialog&&['playing','craft'].includes(game.mode)){
   e.preventDefault();keys.clear();toggleCraft();return;
  }
  if((game.mode==='craft'||game.mode==='building')&&!e.repeat&&e.code==='KeyK'){
   e.preventDefault();document.querySelector<HTMLButtonElement>('.pick-button')?.click();return;
  }
  if(game.mode==='building'&&!e.repeat&&['KeyB','KeyZ','KeyY'].includes(e.code)){
   e.preventDefault();if(e.code==='KeyB')pause();else if(e.code==='KeyY'||e.shiftKey)build.redo();else build.undo();refresh();return;
  }
  if(game.mode==='craft'){
   if(!e.repeat&&e.code==='Escape')toggleCraft();
   if(!e.repeat&&(e.code==='KeyZ'||e.code==='KeyY')){e.preventDefault();game.craft.undo(game,e.code==='KeyY'||e.shiftKey);refresh();}
   if(!e.repeat&&e.code==='KeyR'){game.craft.rotate(game);refresh();}
   return;
  }
  if(game.inDialog){
   if(e.repeat)return;
   const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('.fair-choices button,.listen-again'));
   const which=buttons.indexOf(document.activeElement as HTMLButtonElement);
   if(e.code==='Escape'){e.preventDefault();game.closeDialog();refresh();}
   else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();buttons[(which+buttons.length+(e.code==='ArrowLeft'?-1:1))%buttons.length]?.focus();
   }else if(e.code==='Enter'&&e.target===window)buttons[Math.max(0,which)]?.click();
   else if(e.code==='KeyR'&&game.lilies.active>=0)buttons.at(-1)?.click();
   else if(/^Digit[123]$/.test(e.code))buttons[Number(e.code.slice(-1))-1]?.click();
   return;
  }
  // Gamepad events are dispatched on window, which has no Element.closest.
  const target=e.target instanceof Element?e.target:null;
  if(target?.closest('input,select,textarea')||target?.closest('button')&&['Enter','Space'].includes(e.code))return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(game.mode==='won'||game.mode==='lost')return;if(e.code==='Escape'&&!e.repeat){setMap(false);setHelp(false);pause();return;}if(e.code==='KeyM'&&!e.repeat&&['playing','paused'].includes(game.mode)){game.cancelSword();input.current={...EMPTY};setMap(m=>!m);game.mode=game.mode==='playing'?'paused':'playing';refresh();}if(game.mode!=='playing')return;keys.add(e.code);if(e.code==='KeyJ')input.current.attack=true;if(e.code==='Space'){if(game.flying&&!e.repeat)game.living.trick(game,input.current.x);else if(!game.flying)input.current.jump=true;}if(e.code==='KeyK')input.current.magic=true;if(e.code==='KeyF'&&!e.repeat)game.toggleFlight();if(e.code==='KeyP'&&!e.repeat){game.riverRide.toggle(game);refresh();}if(e.code==='KeyV'&&!e.repeat){game.song.toggle(game);refresh();}if(e.code==='KeyR'){game.cameraYaw=0;game.cameraPitch=.48;}if(e.code==='KeyE'&&!e.repeat)input.current.interact=true;apply();};const up=(e:KeyboardEvent)=>{if(e.target instanceof Element&&e.target.closest('button')&&['Enter','Space'].includes(e.code))return;keys.delete(e.code);if(e.code==='KeyJ')input.current.attack=false;if(e.code==='Space')input.current.jump=false;if(e.code==='KeyK')input.current.magic=false;apply();};const blur=()=>{game.cancelSword();keys.clear();input.current={...EMPTY};if(game.mode==='playing'){game.mode='paused';refresh();}};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};},[game]);
 const start=(resume=false,level:LevelId=game.level,film=false)=>{
  localStorage.setItem('vikousek-last-world',level);
  const next=new Game(resume?saves[level]:undefined,level);
  next.character=character;
  let seen:string|null=null;
  try{seen=localStorage.getItem(INTRO_SEEN_SAVE);}catch{}
  if(!resume&&(film||next.desert&&!introSeen(seen,level))){
   next.beginIntro();
   try{
    localStorage.setItem(INTRO_SEEN_SAVE,markIntroSeen(seen,level));
   }catch{}
  }else if(!resume){
   next.startAdventure();
  }else{
   next.mode='playing';
   next.say(resumeGreeting(next),'story');
  }
  input.current={...EMPTY};
  setGame(next);
  try{sounds.current.unlock();}catch{}
 };
 const quality=engine==='adaptive'?'auto':profile;
 const setQuality=(mode:'auto'|'performance'|'high'|'balanced'|'ultra'|'cinematic')=>{
  const automatic=mode==='auto',p=automatic?savedProfile(null,matchMedia('(pointer:coarse)').matches):mode;
  setEngine(automatic?'adaptive':'optimized');setProfile(p);setAutoQuality(false);
  localStorage.setItem('vicky-engine-v1',automatic?'adaptive':'optimized');localStorage.setItem('vicky-quality-v21',p);
 };
 const toggleSound=()=>{try{sounds.current.unlock();sounds.current.enabled=!sound;setSound(!sound);}catch{setToast('Zvuk se nepodařilo zapnout.');}};
 const full=()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(document.documentElement.requestFullscreen)void document.documentElement.requestFullscreen().catch(()=>{setToast('Na tomto zařízení hraj přímo v prohlížeči.');});else setToast('Na iPhonu můžeš hru přidat na plochu přes Sdílet.');setTimeout(()=>setToast(''),4000);};
 const openMap=()=>{if(!['playing','paused'].includes(game.mode))return;game.cancelSword();game.mode='paused';input.current={...EMPTY};setMap(true);refresh();};
 const toMenu=()=>{
  const data=game.mode==='won'?{...game.save(),freePlay:true as const}:game.save();
  localStorage.setItem(storySaveKey(game.level),JSON.stringify(data));
  setSaves(s=>({...s,[game.level]:data}));setGame(new Game(undefined,game.level));
 };
 const showProjects=()=>{extras.current?.close();journey.inspect(game,false);refresh();projects.current?.showModal();};
 const lead=()=>{if(game.mode==='paused')pause();askWolf(game);refresh();};
 function openNature(id:number){
  if(game.mode==='playing'){
   resumeNature.current=game;
   game.nature.dismiss();
   game.cancelSword();input.current={...EMPTY};viewDrag.current=null;
   game.mode='paused';
  }
  freshNature.current=learning.stars;
  setNature(id);setDiscovering(true);
 }
 function leaveDiscovery(){
  if(resumeNature.current===game&&game.mode==='paused'&&loaded&&!error&&!document.hidden&&document.hasFocus()){
   input.current={...EMPTY};game.mode='playing';
   if(freshNature.current<learning.stars){
    game.react('joy',1.25);game.wolfMood='happy';game.wolfMoodTime=1.5;
    game.burst(game.player,'#ffde72',12);
   }
  }
  if(!learning.nature.offers)game.nature.dismiss();
  resumeNature.current=null;setDiscovering(false);setNature(undefined);
 }
 const nearShrine=game.inCave?-1:game.layout.shrines.findIndex((p,i)=>!game.shrines.has(i)&&distance(p,game.player)<4);const nearChest=!game.freePlay&&!game.inCave&&distance(game.layout.chest,game.player)<4;const playing=game.mode==='playing';const boss=game.enemies[12];const bossNear=playing&&!game.inCave&&!game.flying&&boss.hp>0&&distance(boss,game.player)<17;const celebrating=game.mode==='won'&&game.portalTime<7;const victoryReady=game.mode==='won'&&!celebrating;
 const trading=game.inDialog;
 useEffect(()=>{if(trading||game.living.busy){viewDrag.current=null;input.current={...EMPTY};}},[trading,game.living.busy]);
 const singing=game.song.shot;
 const meeting=game.dragon.shot||game.chimes.shot||game.lilies.shot||game.trail.shot||game.fair.visit;
 const subtitle=line(game.dragon.line(game)||game.chimes.line(game)||game.lilies.line(game)||visitLine(game)||game.trail.line(game)||game.song.line()||game.message);
 const action=playing&&!game.flying&&nearShrine<0&&!nearChest?game.nearbyAction:'';
 const flutter=playing&&!bossNear&&!meeting&&!game.flying&&!game.landing&&!game.inCave&&game.butterflies.active;
 const tracing=flutter||playing&&!bossNear&&!meeting&&game.dragon.nearby(game);
 const offered=playing&&!bossNear&&!tracing&&flashed<0?game.nature.visible(game):-1;
 const invitation=offered>=0&&!learning.studied(offered)?offered:-1;
 useEffect(()=>{if(invitation>=0)game.nature.present(game,invitation);},[game,invitation]);
 const songOffer=playing&&!tracing&&!bossNear&&!meeting&&(!action||action==='Pohladit vlka')&&game.song.offer(game)>=0;
 return <Learning.Provider value={{sounds:sounds.current,journal:learning,voice,volume}}><main className={`app ${game.living.busy?'living-cut':''} ${rightStick?'right-stick':''} ${reduced?'calm':''} mode-${game.mode} level-${game.level}`}>
 <div className="world" onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{if(!playing||game.riverRide.active||game.living.busy||viewDrag.current)return;viewDrag.current={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false,mouse:e.pointerType==='mouse',started:performance.now(),fired:false};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const p=viewDrag.current;if(!p||p.id!==e.pointerId)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)+Math.abs(dy)>3){p.dragged=true;if(p.fired){input.current.attack=false;input.current.attackCancel=true;}}if(p.dragged)game.cameraYaw-=dx*.009*game.cameraSensitivity;p.x=e.clientX;p.y=e.clientY;}} onPointerUp={e=>{const p=viewDrag.current;if(p?.id!==e.pointerId)return;if(p.fired)input.current.attack=false;else if(!p.dragged&&playing)input.current.attackTap=true;viewDrag.current=null;}} onPointerCancel={e=>{if(viewDrag.current?.id!==e.pointerId)return;if(viewDrag.current?.fired){input.current.attack=false;input.current.attackCancel=true;}viewDrag.current=null;}}><Boundary><Scene engine={engine} key={game.level} detailedCast={detailedCast} game={game} input={input} profile={profile} reduced={reduced} onReady={onReady} onRecover={onRecover} onError={onError} onSlow={onSlow}/></Boundary></div>
 {discovering&&<DiscoveryGate journal={learning} world={game.level} nature={nature} leave={leaveDiscovery}
  update={refresh} note={pitch=>sounds.current.lilyNote(pitch)}/>}
 <dialog className="family-box" ref={settings} aria-label="Nastavení" onClick={e=>{if(e.target===settings.current)settings.current?.close();}}>
 <div>
 <header>{advanced&&<button className="back-family" onClick={()=>moreSettings(false)} aria-label="Zpět k nastavení"><ChevronLeft/></button>}<strong>{advanced?'Podrobnosti':'Nastavení'}</strong>
 <button aria-label="Zavřít nastavení" onClick={()=>settings.current?.close()}><X/></button></header>
 {!advanced?<>
 <h3>Obraz</h3>
 <div className="quality-choices">{([['auto','Samo',WandSparkles],['performance','Plynule',Feather],['ultra','Nádherně',Sun]] as const).map(([v,name,Icon])=>
 <button key={v} aria-pressed={quality===v||v==='ultra'&&quality==='cinematic'} onClick={()=>setQuality(v)}><Icon/>{name}</button>)}</div>
 <p className="quality-answer" aria-live="polite">{quality==='auto'?autoQuality?'Hra ubrala detaily pro plynulejší pohyb.':'Hra si sama hlídá plynulý pohyb.':quality==='performance'?'Méně efektů pro plynulejší hru.':quality==='ultra'||quality==='cinematic'?'Ostřejší obraz, světlo a jemné stíny.':'Vlastní nastavení. Změníš ho v podrobnostech.'}</p>
 <h3>Jak chceš hrát?</h3>
 <div className="difficulty-choices">{(['story','adventure'] as const).map(v=><button key={v} aria-pressed={difficulty===v} onClick={()=>{setDifficulty(v);localStorage.setItem('vicky-difficulty',v);}}>{v==='story'?<BookOpen/>:<Sword/>}{v==='story'?'Pohádka':'Výprava'}</button>)}</div>
 <p>{difficulty==='story'?'Více času na úskok a delší ochrana.':'Strážci budou o něco rychlejší.'}</p>
 <div className="sound-choices">
 <button aria-pressed={sound} onClick={toggleSound}>{sound?<Volume2/>:<VolumeX/>} Zvuky</button>
 <button aria-pressed={music} onClick={()=>{try{sounds.current.unlock();setMusic(!music);}catch{setToast('Hudbu se nepodařilo zapnout.');}}}><Music2/> Hudba</button>
 <button aria-pressed={voice} onClick={()=>setVoice(!voice)}><PawPrint/> Hlas</button>
 </div>
 <FamilyProgress refresh={refresh}/>
 <button className="fold-family" onClick={()=>moreSettings(true)}><SlidersHorizontal/> Podrobnosti <ChevronRight/></button>
 </>:<>
 <div className="family-extra">
 <label>Grafika<select value={quality} onChange={e=>setQuality(e.currentTarget.value as typeof quality)}><option value="auto">Automaticky</option>{profileKeys.map((k,i)=><option value={k} key={k}>{['Plynulá','Vyvážená','Vysoká','Nádherná','Filmová'][i]}</option>)}</select></label>
 <label>Hlasitost<input aria-label="Hlasitost" type="range" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label>
 <label>Rychlost kamery<input aria-label="Rychlost kamery" type="range" min=".4" max="1.8" step=".1" value={sensitivity} onChange={e=>setSensitivity(Number(e.target.value))}/></label>
 <button aria-pressed={detailedCast} onClick={()=>{setDetailedCast(!detailedCast);localStorage.setItem('vicky-cast',detailedCast?'classic':'story');}}><Sparkles/>Postavy <b>{detailedCast?'Pohádkové':'Původní'}</b></button>
 <button aria-pressed={reduced} onClick={()=>{setReduced(!reduced);localStorage.setItem('vicky-calm',reduced?'no':'yes');}}><Leaf/>Klidné efekty <b>{reduced?'Ano':'Ne'}</b></button>
 <button className="swap-stick" aria-pressed={rightStick} onClick={()=>setRightStick(v=>!v)}><ArrowLeft/>Ovládání <b>{rightStick?'Vpravo':'Vlevo'}</b></button>
 {game.mode==='paused'&&<button onClick={()=>{settings.current?.close();game.cameraYaw=game.player.yaw+Math.PI;game.cameraPitch=.48;pause();}}><Compass/>Srovnat pohled</button>}
 <button onClick={full}><Maximize/>Celá obrazovka</button>
 <button onClick={()=>{settings.current?.close();setHelp(true);}}><BookOpen/>Jak se hraje</button>
 {game.mode==='paused'&&<button onClick={()=>{settings.current?.close();restart.current?.showModal();}}><RotateCcw/>Začít znovu</button>}
 <p>{backend} · {localStorage.temporary?'Postup se po zavření může ztratit.':'Postup se ukládá v tomto prohlížeči.'}</p><CzechVoiceStatus/>
 </div>
 </>}
 <button className="primary safe-done" onClick={()=>settings.current?.close()}><Check/> Hotovo</button>
 </div>
 </dialog>
 <dialog className="family-box" ref={restart} aria-label="Začít znovu?"><div>
 <header><strong>Začít znovu?</strong><button aria-label="Zavřít" onClick={()=>restart.current?.close()}><X/></button></header>
 <p>Začneš od začátku v tomto světě. Tvoje stavby, pomocníci a odznaky zůstanou.</p>
 <button className="primary" onClick={()=>restart.current?.close()}>Nechat si postup</button>
 <button className="fold-family" onClick={()=>{restart.current?.close();start(false);}}><RotateCcw/> Začít znovu</button></div>
 </dialog>
 <dialog className="family-box" ref={projects} aria-label="Stavitelské odznaky" onClick={e=>{if(e.target===projects.current)projects.current?.close();}}>
 <div><header><strong>Odznaky stavitele</strong><button aria-label="Zavřít odznaky" onClick={()=>projects.current?.close()}><X/></button></header>
 <p>Stav v jakémkoli světě. Odznaky ti zůstanou, i když svou stavbu později přestavíš.</p>
 {badges.map(({title,hint,limit,color},i)=>{
 const Icon=[Flower2,Music2,Castle][i],earned=!!(journey.earned&1<<i);
 return <div key={title} className="badge-row"><span style={{color}}><Icon/></span><div><strong>{title}</strong><p>{earned?'Odznak je tvůj!':hint}</p><div className="badge-track"><i style={{width:100*(earned?1:journey.counts[i]/limit)+'%',background:color}}/></div></div><b>{earned?<Check/>:journey.counts[i]+'/'+limit}</b></div>;
 })}
 <button className="primary safe-done" onClick={()=>projects.current?.close()}><Check/> Hotovo</button></div>
 </dialog>
  {(game.mode==='craft'||game.mode==='building')&&<FirstBlockHand/>}
 {(game.mode==='craft'||game.mode==='building')&&<MagicPanel game={game} refresh={refresh} shelf={shelf} detailed={detailedCast}/>}
 {game.mode==='craft'&&<CraftHUD game={game} openShelf={()=>shelf.current?.()} done={toggleCraft} refresh={refresh}/> }
 {game.mode==='building'&&<BuilderHUD game={game} refresh={refresh} onClose={()=>{game.leaveBuild();input.current={...EMPTY};refresh();}}/>}
 {game.mode==='menu'&&<div className="intro">
  <section className="intro-content">
   <StoryTitle/>
   <button className="gear" aria-label="Nastavení" onClick={showSettings}><Settings2/></button>
   <div className="character-picker" role="group" aria-label="Vyber si postavu">
    <span>{both?<><Crown size={18}/> Oba světy září!</>:'Vyber si hrdinu'}</span>
    <div>
     <button aria-label="Hrát za Vikouška" aria-pressed={character==='vicky'} onClick={()=>setCharacter('vicky')}><VickyPortrait/><b>Vikoušek</b>{character==='vicky'&&<Check aria-hidden="true"/>}</button>
     <button aria-label="Hrát za slepici" aria-pressed={character==='chicken'} onClick={()=>setCharacter('chicken')}><ChickenPortrait/><b>Slepice</b>{character==='chicken'&&<Check aria-hidden="true"/>}</button>
     <button aria-label="Hrát za Marka" aria-pressed={character==='marek'} onClick={()=>setCharacter('marek')}><MarekPortrait/><b>Marek</b>{character==='marek'&&<Check aria-hidden="true"/>}</button>
    </div>
   </div>
   <div className="level-picker" role="group" aria-label="Vybrat dobrodružství">
    <button aria-pressed={!game.desert} onClick={()=>chooseLevel('forest')}><WorldEmblem/><b>Kouzelný les{build.starUnlocked?' ✓':''}</b></button>
    <button aria-pressed={game.desert} onClick={()=>chooseLevel('desert')}><WorldEmblem desert/><b>Zlatá poušť{localStorage.getItem(DESERT_REWARD_SAVE)==='yes'?' ✓':''}</b></button>
   </div>
   <button className="primary start" disabled={!loaded} onClick={()=>start(!!saved)}>{loaded&&<span className="play-spark" aria-hidden="true">✦</span>}<Play size={20} fill="currentColor"/>{saved?'Pokračovat':'Hrát'}<ArrowRight size={22}/></button>
   <div className="home-foot"><button className="more-open" aria-haspopup="dialog" onClick={showProjects}><Medal/> Odznaky <small>{badges.filter((_,i)=>journey.earned&1<<i).length}/3</small></button>
    <span className="release-mark">BETA 12.1</span>
    <button className="more-open" aria-haspopup="dialog" onClick={()=>extras.current?.showModal()}><Ellipsis/>Další</button></div>
   {localStorage.temporary&&<small role="status">Postup se po zavření hry může ztratit.</small>}
   <dialog className="more-menu" ref={extras} aria-label="Další možnosti" onClick={e=>{if(e.target===e.currentTarget)extras.current?.close();}}>
    <div>
     <header><strong>Další možnosti</strong><button aria-label="Zavřít nabídku" onClick={()=>extras.current?.close()}><X/></button></header>
     <button className="open-discovery" aria-haspopup="dialog" disabled={!loaded} onClick={startDiscovery}><Telescope/> Kouzelné poznávání <b>{learning.stars} ★</b></button>
     <button onClick={()=>{extras.current?.close();setAlbum(true);}}><PawPrint/> Kamarádi <b>{friends.size}/{FRIEND_CAST.length}</b></button>
     <button onClick={()=>{extras.current?.close();setHelp(true);}}><BookOpen/> Jak se hraje</button>
     {(!game.desert||filmSeen)&&<button disabled={!loaded} onClick={()=>start(false,game.level,true)}><Clapperboard/> Úvodní film</button>}
     {location.protocol!=='file:'&&!location.pathname.endsWith('/vikousek-offline.html')&&<OfflineGame/>}
     {saved&&<button disabled={!loaded} onClick={()=>{extras.current?.close();restart.current?.showModal();}}><RotateCcw/> Začít od začátku</button>}
     <span className="eyebrow">BETA 12.1 · CINEMATIC MAGIC EDITION</span>
    </div>
   </dialog>
  </section>
 </div>}
 {game.mode==='intro'&&<section className="cinematic-intro" aria-label="Minutové dobrodružné představení světa"><div className="cinema-top"><span>VIKOUŠEK A KOUZELNÝ SVĚT · 0{game.info.number}</span>{game.introTime<INTRO_SECONDS&&<button className="skip-film" onClick={()=>{game.introTime=INTRO_SECONDS;game.playIntro();refresh();}}><Play size={18} fill="currentColor"/>Hrát hned</button>}</div><div className={`cinema-caption ${introCastIndex(game.introTime)>=0?'cast-caption':''}`} role="status" key={line(introCaption(game.introTime,game.level,detailedCast).title)}><span>{line(introCaption(game.introTime,game.level,detailedCast).eyebrow)}</span><h1>{line(introCaption(game.introTime,game.level,detailedCast).title)}</h1><p>{line(introCaption(game.introTime,game.level,detailedCast).text)}</p></div><div className="cinema-bottom">{game.introTime>=INTRO_SECONDS?<button className="primary" onClick={()=>{game.playIntro();refresh();}}><Play fill="currentColor"/>Hrát dobrodružství</button>:<div className="cinema-progress" role="progressbar" aria-label="Průlet světem" aria-valuenow={Math.floor(game.introTime)} aria-valuemin={0} aria-valuemax={INTRO_SECONDS}><i style={{width:`${game.introTime/INTRO_SECONDS*100}%`}}/></div>}</div></section>}
 {game.mode!=='menu'&&game.mode!=='intro'&&game.mode!=='building'&&game.mode!=='craft'&&<div className="hud child-hud"><header className="game-header"><div className="health-card"><div className="avatar">{character==='chicken'?<ChickenPortrait/>:character==='marek'?<MarekPortrait/>:<VickyPortrait/>}</div><div className="hearts" aria-label={`Zdraví ${Math.ceil(game.health)} z 5`}>{Array.from({length:5},(_,i)=><Heart key={i} size={18} fill={i<Math.ceil(game.health)?'#f4a69b':'transparent'} color={i<Math.ceil(game.health)?'#f4a69b':'#859a89'}/>)}</div></div><div className="counters"><span aria-label={`Diamanty ${game.gems.size} z 10`}><Diamond size={20}/><b>{game.gems.size}<small>/10</small></b></span><span aria-label={`${game.desert?'Oázy':'Svatyně'} ${game.shrines.size} z 3`}><Sparkles size={20}/><b>{game.shrines.size}<small>/3</small></b></span></div><nav className="tools"><button aria-label="Pauza" disabled={game.mode==='won'||game.mode==='lost'} onClick={pause}><Pause size={24}/></button></nav></header><div className={`hurt-vignette ${game.hurtFlash>0?'visible':''}`}/>
 {invitation>=0&&<button className="next-step nature-invite" aria-haspopup="dialog" aria-keyshortcuts="N"
   onClick={()=>{if(game.nature.visible(game)===invitation)openNature(invitation);}}>
   <span aria-hidden="true">{topics[invitation].icon}</span>{invitationName(invitation)}<ChevronRight/></button>}
 {invitation<0&&playing&&!bossNear&&!meeting&&!singing&&!trading&&!tracing&&!game.freePlay&&!game.flying&&!game.landing&&!game.lantern.shot&&game.messageUntil<=game.elapsed&&
    <button className="next-step" onClick={lead} aria-label={'Vlku, ukaž cestu. '+nextStep(game)}><PawPrint/>{nextStep(game)}<ChevronRight/></button>}
 {playing&&<>{bossNear&&<div className="boss-hud"><span className={`guardian-cue cue-${guardianCue(game).kind}`} style={{color:guardianCue(game).color}}>{guardianCue(game).kind==='roots'?<Shield size={19}/>:guardianCue(game).kind==='jump'?<ArrowUp size={19}/>:guardianCue(game).kind==='dodge'?<ArrowRight size={19}/>:<Sword size={19}/>} {guardianCue(game).text}</span><div className="boss-health" role="progressbar" aria-label="Zdraví strážce" aria-valuenow={boss.hp} aria-valuemin={0} aria-valuemax={boss.maxHp}><i style={{width:`${boss.hp/boss.maxHp*100}%`}}/></div></div>}
 {!game.riverRide.active&&<div className="bottom-controls"><div className="movement"><Joystick input={input}/></div><div className="actions">{playing&&!game.flying&&!game.landing&&!meeting&&!singing&&!trading&&!game.lantern.shot&&<><QuickSpell game={game} refresh={refresh}/><button className={'craft-open'+(game.sky.newNest&&!game.inCave?' nest-ready':'')} aria-label={game.sky.newNest&&!game.inCave?'Postavit Auriho hnízdo':'Stavět z kostek'} aria-keyshortcuts="B" onClick={toggleCraft}><ToyBlocks/><span>{game.sky.newNest&&!game.inCave?'Hnízdo':'Stavět'}</span></button></>}<button className="action flight-switch" aria-label={game.flying?'Přistát':'Vzlétnout'} disabled={game.landing||game.inCave} onClick={e=>{e.currentTarget.blur();game.toggleFlight();refresh();}}>{game.flying?<Leaf size={25}/>:<Sparkles size={25}/>}<small>{game.landing?'…':game.flying?'DOLE':'LET'}</small></button>{playing&&game.flying&&!game.landing&&<Roll game={game} refresh={refresh}/>}{!game.flying&&!game.landing&&<Action input={input} kind="jump" label="Skočit" hint="SKOK" className="jump"><ArrowUp size={26}/></Action>}<Action input={input} kind="attack" label={game.flying?'Střílet zlaté koule':'Útok mečem'} hint={game.swordCharge>.18?'DRŽ':game.flying?'STŘÍLEJ':'MEČ'} className={`attack ${game.swordCharge>.18?'charging':''} ${game.attackPower>1&&game.attackTime>0?'golden':''}`}><svg className="sword-progress" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="47" pathLength="1" style={{strokeDashoffset:1-game.swordCharge/CHARGE_SECONDS}}/></svg><Sword size={34}/></Action></div></div>}
 {flutter?<ButterflyDial game={game}/>:tracing&&<DragonDial game={game}/>}
 {!tracing&&!bossNear&&!game.riverRide.active&&<div className={`game-message ${game.lantern.shot||singing||meeting?'gift-line':''} ${meeting?'reunion-line':''} ${singing||meeting||game.messageUntil>game.elapsed?'visible':''}`} role="status">{(game.lantern.shot||singing||meeting)&&<b>{subtitle.split(':')[0]}</b>}<span>{subtitle.replace(/^(Vikoušek|Marek|Slepice|Auri|Vlk|Lípa|Knotek|Pírko|Cink|Míra): /,'')}</span></div>}
 {!game.flying&&!game.landing&&(nearShrine>=0||nearChest)&&<button className="interact" onClick={()=>{game.interact();refresh();}}><Sparkles size={23}/>{nearChest?'Otevřít poklad':game.desert&&nearShrine===FIRST_OASIS?'Otočit stavidlo':'Rozsvítit'}</button>}</>}
 </div>}{celebrating&&<div className="celebration"><Sparkles size={32}/><span>{team(character)}</span><h2>{vocative[character]}, <em>{line('dokázala jsi to!')}</em></h2><p>{game.lilies.solved.size&&game.portalTime>3.1?(game.desert?'Auri: Tvoje píseň zní v oázách. Vlk si ji ponese domů!':'Vlk: Slyšíš ty lekníny? Zpívá s nimi celý les!'):game.desert?'Voda se vrátila. Oázy kvetou. Sluneční srdce je tvoje!':'Vlk se těší. Auri září. Celý les oslavuje s tebou!'}</p><button onClick={()=>{game.portalTime=7;refresh();}}>Zobrazit poklad <ArrowRight size={16}/></button></div>}
 {flashed>=0&&!game.living.label(game)&&!meeting&&!trading&&!bossNear&&['playing','craft','building'].includes(game.mode)&&<div className="badge-flash" role="status"><Medal/>{badges[flashed].title}</div>}
 {playing&&(singing||songOffer)&&<button type="button" className={'wolf-song'+(singing?' singing':'')}
  aria-label={(singing?'Ukončit píseň':'Zpívat s vlkem')+', '+game.song.notes.size+' ze 4 tónů'} aria-keyshortcuts="V"
  onClick={()=>{game.song.toggle(game);refresh();}}>
  <Music2 size={20}/><span>{singing?'Ukončit píseň':game.song.complete?'Zpívat znovu':'Zpívat s vlkem'}</span>
  <span className="song-notes" aria-hidden="true">{glades.map((p,i)=><i key={i} style={{background:game.song.notes.has(i)?p.color:undefined}}/>)}</span>
  <kbd>V</kbd>
 </button>}
 {playing&&game.flying&&<SkyDial game={game} refresh={refresh}/>}
 {playing&&<LivingHUD game={game} refresh={refresh}/>}
 {action&&!game.living.busy&&<button className={`interact ${action==='Pohladit vlka'?'pet-icon':''}`} aria-label={action} onClick={()=>{game.interact();refresh();}}>{action==='Pohladit vlka'?<><Heart size={22}/><small>VLK</small></>:<><Leaf size={18}/>{action}</>}</button>}
 {game.lilies.active>=0&&<LilyDialog game={game} sounds={sounds.current} refresh={refresh}/>}
 {game.fair.active>=0&&<FairDialog game={game} refresh={refresh}/>}
 {!trading&&!(discovering&&resumeNature.current===game)&&(game.mode==='paused'||game.mode==='lost'||victoryReady||help||map)&&<div className="modal-backdrop"><section className={`modal ${map?'map-modal':help?'':game.mode==='paused'?'family-pause':game.mode==='won'?'family-win':''}`} role="dialog" aria-modal="true" aria-label={map?'Mapa lesa':help?'Jak se hraje':game.mode==='won'?'Vítězství':'Pauza'}>
 {map?<><div className="modal-top"><span className="eyebrow">TVŮJ KOUZELNÝ SVĚT</span><button className="close" aria-label="Zavřít mapu" onClick={()=>{setMap(false);game.mode='playing';refresh();}}><X size={22}/></button></div><h2>Každá cesta<br/><em>někam vede.</em></h2><div className="map-layout"><MiniMap game={game} large/><div className="map-legend"><KingdomGuide game={game} visit={()=>{setMap(false);game.mode='playing';input.current={...EMPTY};game.living.visit(game);refresh();}}/><p><Box size={17}/> Moje stavby <b>🧱 {craft.fields[game.level].cells.length+(game.desert?0:craft.fields.cave.cells.length)}</b></p><p className="map-tip">Zlatá kostka ukazuje tvou stavbu. Krystaly najdeš u vstupu do lesa, na začátku pouště a v jeskyni za vodopádem.</p><p><Diamond size={17}/> Diamanty <b>{game.gems.size}/10</b></p><p><Sparkles size={17}/> {game.desert?'Oázy':'Svatyně'} <b>{game.shrines.size}/3</b></p><p><Shield size={17}/> Strážci <b>{game.defeated}/13</b></p>
 <p><Sparkles size={17}/> Dračí hvězda <b>{game.dragon.solved?'Rozsvícena':game.dragon.playingStones?game.dragon.count+'/3':game.dragon.stage?'Na stopě':'U brány'}</b></p>
 <p className="map-tip">{game.dragon.solved?'Vlk nosí hvězdu. U studánky můžeš kouzlo zopakovat.':game.dragon.stage?'Jdi za svítící stopou. U studánky šlápni na tři znamení v pořadí, které ti ukazuje vlk.':'U vstupní brány se podívej vpravo. Modrá dračice ztratila hvězdu.'}</p>
 <p><Sparkles size={17}/> Motýlí zahrádky <b>{game.butterflies.count}/2</b></p>
 <p className="map-tip">{game.butterflies.complete?'Motýlek létá s vlkem. U otevřených květů můžeš přivolat celý roj.':game.desert?'Hledej oranžové motýlky u cesty před tržištěm a za první oázou.':'Hledej tyrkysové motýlky za bránou a za první zatáčkou v lese.'}</p>
 <p><Music2 size={17}/> Cinkovy zvonky <b>{game.chimes.step===5?'Vráceny':Math.max(0,game.chimes.step-1)+'/3'}</b></p>
 <p><Music2 size={17}/> Zpívající lekníny <b>{game.lilies.solved.size}/{game.desert?3:1}</b></p>
 <p className="map-tip">{game.desert?game.lilies.solved.size===3?'Vlk má sluneční přívěsek!':'U obnovené oázy zahraj na lekníny. V každé uslyšíš jinou melodii.':game.lilies.solved.size?'Zahrada kvete a vlk má svítící přívěsek.':'Vyřeš hádanku u stánku. Následuj kapříka od pekárny k leknínům pod vodopádem.'}</p>{!game.desert&&<><p className="map-tip">{game.trail.complete?'Pírko už je u maminky. Vlk nosí zlaté pírko.':game.trail.active?'S Pírkem k vodopádu · '+Math.floor(game.trail.step)+' / 25 m. Sleduj zlatá pírka.':'Ztracené káčátko najdeš cestou od brány k pekárně. Za rozcestím odboč vpravo.'}</p>
 <p><Sparkles size={17}/> Lampiony <b>{game.fair.stars.size}/4</b></p>
 <p className="map-tip">{game.fair.complete?'Královna světlušek tě provází lesem. Hledej čtyři kapříky pod vodopády.':'Každá hádanka přidá kapříka do tůňky. Zbývá '+stalls.filter((_,i)=>!game.fair.stars.has(i)).map(s=>s.place).join(', ')+'.'}</p>
 <p><Music2 size={17}/> Vlčí píseň <b>{game.song.notes.size}/4</b></p><p className="map-tip">{game.song.complete?'Vlčí píseň je celá! Pohlaď vlka a zahraje ti ji.':'U jelena se zastav a zvol Zpívat s vlkem. V háji nejprve pomoz strážci. Zbývá '+glades.filter((_,i)=>!game.song.notes.has(i)).map(p=>p.place).join(', ')+'.'}</p></>}<p className="map-tip">Barevné mýtiny: {game.visitedScenes.size}/8 · Zlaté kruhy: {game.flightRings.size}/3 · {game.flightRings.size===3?'Zlatá křídla. Ptáček hledá diamanty. V dílně čeká Auriho hnízdo.':game.desert?'Vzlétni a leť s fénixem.':'Vzlétni a leť se sovou.'} · {game.desert?'Zlatá značka: sluneční medailon.':'Fialová značka: jeskyně za vodopádem.'}</p><p className="map-tip">{game.desert?'Prozkoumej duny, pyramidu a oázy. Medailon se skrývá u západních ruin.':'Přejdi přes dřevěný most. Zlatá šipka tě vede k nejbližšímu cíli.'}</p><button className="primary" onClick={()=>{setMap(false);game.mode='playing';refresh();}}>Zpátky do světa <ArrowRight size={17}/></button></div></div></>:help?<><div className="modal-top"><span className="eyebrow">MALÝ PRŮVODCE</span><button className="close" aria-label="Zavřít návod" onClick={()=>setHelp(false)}><X size={22}/></button></div><h2>Tvoje první<br/><em>dobrodružství.</em></h2><ul className="help-cards"><li><Box/><b>Zvol Stavět. Za tři zlatá pírka z nebeských bran získáš Auriho hnízdo. Ťuknutím položíš kostku. Krumpáčem ji rozbiješ nebo vykopeš jámu.</b></li><li><span aria-hidden="true">💎</span><b>Sbírej diamanty</b></li><li><span aria-hidden="true">⚔️</span><b>Mávni mečem a osvoboď zvířátka</b></li><li><span aria-hidden="true">✨</span><b>{game.desert?'Rozsviť 3 oázy':'Rozsviť 3 svatyně'}</b></li><li><span aria-hidden="true">🎁</span><b>Otevři poklad</b></li></ul><p className="help-tip">🎠 Ve stavění vyber Stavby. V Kouzlech si můžeš oživit pomocníka nebo si ho poskládat z kostek.</p><p className="help-tip">⛏️ U zářícího krystalu otevři kostky a zvol Těžit. Získáš nový díl pro všechny výpravy. Po jedné vrstvě můžeš chodit.</p><p className="help-tip">🐺 Nevíš kudy? Jdi za vlkem a za zlatou šipkou.</p><details className="more-help"><summary>Podrobný návod pro rodiče</summary><ol className="instructions"><li><Diamond/><div><b>Najdi 10 diamantů</b><p>Prozkoumej cestu i odbočky. Sleduj zlatou šipku a mapu.</p></div></li><li><Sword/><div><b>Osvoboď 13 {game.desert?'pouštních':'lesních'} strážců</b><p>Mačkej velký meč. Ze svítícího kruhu odskoč. Vlk ti pomůže. Zvířátka mimo příběh můžeš osvobodit, pokud chceš.</p></div></li><li><Sparkles/><div><b>{game.desert?'Vrať vodu třem oázám':'Probuď tři svatyně'}</b><p>{game.desert?'Osvoboď okolní strážce. V první oáze otoč stavidlem tlačítkem na obrazovce nebo klávesou E. Další oázy rozsvítíš stejným ovládáním.':'Osvoboď okolní strážce a stiskni E nebo svítící tlačítko. Tady se ti obnoví zdraví.'}</p></div></li><li><Check/><div><b>Otevři zlatou truhlici</b><p>Strážce střídá úder a vlnu. Ve druhé fázi rozbij tři {game.desert?'sluneční pečeti':'kořeny'}, které drží jeho štít. Potom ho osvoboď a otevři poklad.</p></div></li></ol><div className="control-guide"><span><kbd>B</kbd> stavět / hotovo · <kbd>Z</kbd> zpět · <kbd>R</kbd> otočit díl</span><span><kbd>WASD / ↑↓←→</kbd> pohyb</span><span><kbd>J / klik</kbd> útok · podržení: zlatý úder</span><span><kbd>SPACE</kbd> skok</span><span><kbd>K</kbd> kouzlo</span><span><kbd>F</kbd> chůze / let</span><span><kbd>Q / C</kbd> otočit kameru</span><span><kbd>R</kbd> kamera na sever</span><span><kbd>E</kbd> stánek / pohlazení / tajemství / svatyně</span>{!game.desert&&<span><kbd>V / RB</kbd> zazpívat s vlkem u jelena</span>}<span><kbd>M / ESC</kbd> mapa / pauza</span><span>Gamepad · levá páčka pro pohyb, pravá pro kameru, A skok, B akce, X meč, Y kouzlo, LB let, Start pauza</span></div><p className="small-copy">{game.desert?'Poušť obklopují vysoké hory. Osvoboď strážce a rozsviť oázy. Modré diamanty jsou na zemi, tři zlaté kruhy ve vzduchu. Vlk ti pomůže najít tajný medailon u západních ruin. Ovládání meče a letu zůstává stejné. Postup v poušti se ukládá odděleně od lesa.':<>Prozkoumávej les i mimo cestu a přes kopce. Na mobilu chodíš levým kolečkem a útočíš velkým mečem. Podrž meč a sám vyšle silný zlatý úder. Panda si chrání předek; zlatý úder prolomí její štít. Před rozběhem zvířátka ukáže oranžová šipka jeho směr. Tlačítko LET tě vynese nahoru a DOLE bezpečně přistane. Ve vzduchu meč sám míří zlaté koule. Pohled otočíš tažením po volném obrázku. Diamanty a svatyně jsou na zemi. V jeskyni za vodopádem můžeš u jezírka postavit třídílný most. Použij tlačítko akce nebo E. Na druhém břehu čeká věneček. Tři oblouky odmění let zlatou jiskrou. Obě tajemství jsou dobrovolná. Jahody doplňují zdraví. U vstupu do lesa je tvořivá louka s předlohou domečku. Tažením posuneš pohled, domeček ukáže obrázkovou předlohu. Auriho poklad odemkne hvězdnou kostku. Zvol Stavět a klepni na zem nebo na bok kostky. V Dílně můžeš postavit zeď jedním tahem. V lese odtud dojdeš i na Tvořivou louku. Třikrát kopni na stejném místě a najdi duhovou kostku. Tlačítkem Zasypat vrátíš zem po vrstvách. Stavba se ukládá samostatně a zůstane i po restartu dobrodružství. Postup se ukládá v tomto prohlížeči.</>}</p></details><button className="primary" onClick={()=>setHelp(false)}>Rozumím <Check size={18}/></button></>:game.mode==='won'?<>
 <div className="prize-icon">{both?<Crown/>:game.desert?<Sun/>:<Sparkles/>}</div>
 <h2>{both?'Oba světy září!':game.desert?'Poušť rozkvetla!':'Les zase září!'}</h2>
 <p className="prize-line">{both?'Vlk získal korunku obou světů. Bude ji nosit na každé výpravě.':game.desert?'Sluneční kostka je tvoje! V lese čeká hvězda pro vlka.':'Hvězdná kostka je tvoje! Získej slunce a vlk dostane korunku.'}</p>
 <div className="trip-stats"><span><Diamond/>10/10</span><span><Sparkles/>3/3</span><span><Shield/>13/13</span></div>
 {!both&&<button className="primary" onClick={()=>{const other=game.desert?'forest':'desert';start(!!saves[other],other);}}><Play fill="currentColor"/>{game.desert?'Do kouzelného lesa':'Do Zlaté pouště'} <ArrowRight/></button>}
 <button className={both?'primary':'prize-more'} onClick={()=>{game.explore();input.current={...EMPTY};refresh();}}><Compass/> Prozkoumávat dál</button>
 <div className="prize-foot"><button className="meadow-menu" onClick={()=>{if(!game.desert){game.explore();game.visitHome();game.enterBuild();refresh();return;}const next=new Game(readSave('forest'),'forest');next.build=build;next.craft=craft;next.mode='playing';next.inCave=false;next.flying=false;next.visitHome();next.enterBuild();setGame(next);}}>🌼 Postavit něco krásného</button><button onClick={toMenu}><Home/> Hlavní menu</button></div>
 </>:game.mode==='lost'?<><span className="eyebrow">VLK NA TEBE DÁVÁ POZOR</span><h2>Malá pauza.<br/><em>Nová odvaha.</em></h2><p className="modal-copy">Vrať se k poslední svatyni s plným zdravím.<br/>Tvoje diamanty i osvobozené stíny zůstávají.</p><button className="primary" onClick={()=>{game.continue();refresh();}}>Zkusit to znova <Heart size={18}/></button><button className="text-button" onClick={()=>restart.current?.showModal()}>Začít znovu</button></>:<>
 <header className="trip-title"><WorldEmblem desert={game.desert}/><div><small>{game.freePlay?'Volná hra':'Tvoje výprava'}</small><strong>{game.info.title}</strong></div>
 <button onClick={showSettings} aria-label="Nastavení" className="gear"><Settings2/></button></header>
 <div className="trip-stats"><span aria-label="Diamanty"><Diamond/>{game.gems.size}/10</span><span aria-label={game.desert?'Oázy':'Svatyně'}><Sparkles/>{game.shrines.size}/3</span><span aria-label="Osvobození strážci"><Shield/>{game.defeated}/13</span></div>
 <button className="primary" onClick={pause}><Play fill="currentColor"/> Pokračovat</button>
 <div className="trip-grid">
 {game.freePlay?<button onClick={showProjects}><Medal/>Odznaky</button>:<button aria-label="Vlku, ukaž cestu" onClick={lead}><PawPrint/>Ukaž cestu</button>}
 <button onClick={openMap}><Map/>Mapa</button>
 <button onClick={()=>setAlbum(true)}><Heart/>Kamarádi</button>
 <button onClick={toMenu}><Home/>Hlavní menu</button>
 <button className="open-discovery" aria-haspopup="dialog" onClick={startDiscovery}><Telescope/> Kouzelné poznávání <b>{learning.stars} ★</b></button>
 </div>
 </>}
  </section></div>}
 {album&&<div className="modal-backdrop album-backdrop"><section className="modal album-modal" role="dialog" aria-modal="true" aria-label="Kamarádi"><div className="modal-top"><span className="eyebrow">TVOJI KAMARÁDI</span><button className="close" aria-label="Zavřít kamarády" onClick={()=>setAlbum(false)}><X size={22}/></button></div><h2>{friends.size} z {FRIEND_CAST.length}<br/><em>{friends.complete?'Všichni jsou s tebou!':'Kdo ještě chybí?'}</em></h2><ul className="album-grid">{FRIEND_CAST.map((f,id)=><li key={id} className={friends.has(id)?'found':'missing'} aria-label={friends.has(id)?f.name:'Ještě neznámý kamarád'}>{friends.has(id)?<button className="album-learn" aria-haspopup="dialog" aria-label={'Poznat zvířátko · '+f.name} onClick={()=>openNature(id)}>
  <span className="album-icon" aria-hidden="true">{f.icon}</span><b>{f.name}</b>
  {learning.studied(id)?<Check/>:<Leaf/>}
 </button>:<><span className="album-icon" aria-hidden="true">{f.icon}</span><b>?</b></>}{friends.freed[id]>1&&<small>× {friends.freed[id]}</small>}</li>)}</ul><p className="small-copy">Osvoboď zvířátko mečem. Klepni na jeho obrázek a objev něco nového!</p>{build.nextGift()&&<p className="album-gift">🎁 Ještě {build.nextGift()!.missing} {build.nextGift()!.missing===1?'kamarád':build.nextGift()!.missing<5?'kamarádi':'kamarádů'} a dostaneš novou kostku na stavění.</p>}</section></div>}
 {game.newFriend&&game.newFriend.until>game.elapsed&&game.mode==='playing'&&<div className="friend-toast" role="status" key={game.newFriend.id}><span aria-hidden="true">{FRIEND_CAST[game.newFriend.id].icon}</span><div><small>NOVÝ KAMARÁD</small><b>{FRIEND_CAST[game.newFriend.id].name}</b></div><i>{friends.size}/{FRIEND_CAST.length}</i>{game.newFriend.gift>=0&&<em><span className="cube-swatch" style={{background:BUILD_KINDS[game.newFriend.gift].color}}>{BUILD_KINDS[game.newFriend.gift].icon}</span>Nová kostka: {BUILD_KINDS[game.newFriend.gift].name}</em>}</div>}
 {error&&<div className="fatal"><h2>3D grafika byla přerušena</h2><p>Obnov stránku. Poslední uložený postup zůstane.</p><button className="primary" onClick={()=>location.reload()}>Obnovit</button></div>}
 {toast&&<div className="toast">{toast}</div>}
 {new URLSearchParams(location.search).get('qa')==='1'&&<output id="render-metrics" style={{position:'absolute',bottom:0,left:0,zIndex:100,fontSize:11,color:'white',background:'#152c25',pointerEvents:'none'}}>Měření…</output>}</main></Learning.Provider>;
}
