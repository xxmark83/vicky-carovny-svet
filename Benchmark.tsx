import {useLayoutEffect,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import Scene from './Scene';
import {Game} from './game';
import type {Input} from './game';
import {random} from './map';
import {stepGame} from './controls';
import {savedProfile} from './graphics';
import {performanceSummary} from './perfStats';

const args=new URLSearchParams(location.search);
const profile=savedProfile(args.get('profile'),false);
const world=args.get('world')==='desert'?'desert':'forest';
const minutes=Number(args.get('minutes'));
const duration=[10,20,30].includes(minutes)?minutes*60000:0;
const frames=Math.min(10000,Math.max(30,Number.parseInt(args.get('frames')||'300')||300));
const hz=Number(args.get('hz'));
const target=[60,90,120,144,240].includes(hz)?hz:60;
const warm=12;
function record(){
 return {world,profile,target,seed:340,step:1/60,warm,frames:[] as number[],cpuMs:[] as number[],
  windows:[] as object[],resolution:'',backend:'',startupMs:0,valid:true,done:false,
  summary:null as ReturnType<typeof performanceSummary>};
}
type Report=ReturnType<typeof record>;
function Driver({game,input,report,progress}:{game:Game;input:Input;report:Report;progress:(text:string)=>void}){
 const {clock,gl,setFrameloop}=useThree();
 const session=useRef({index:-warm,last:0,elapsed:0,windowStart:0,cpu:0,rng:random(340)});
 const state=session.current;
 const previous=useRef(0);
 useLayoutEffect(()=>{
  // Only this Canvas owns this clock. Real delivery intervals use performance.now.
  const original=clock.getDelta;
  clock.getDelta=()=>{
   clock.elapsedTime=Math.max(0,state.index+warm)/60;
   return 1/60;
  };
  const interrupt=()=>{if(document.hidden){previous.current=0;state.last=0;report.valid=false;}};
  document.addEventListener('visibilitychange',interrupt);
  return ()=>{clock.getDelta=original;document.removeEventListener('visibilitychange',interrupt);};
 },[clock,state,report]);
 useFrame(()=>{
  const canvas=gl.domElement;
  if(!canvas.dataset.firstFrameMs||document.hidden||report.done)return;
  state.cpu=performance.now();
  const size=canvas.width+'×'+canvas.height;
  if(state.index===0){
   report.backend=canvas.dataset.renderer??'';
   report.resolution=size;report.startupMs=Number(canvas.dataset.firstFrameMs);
  }
  if(state.index>=0){
   if(size!==report.resolution||report.backend!==canvas.dataset.renderer)report.valid=false;
   state.last=state.cpu;
  }
  const i=Math.max(0,state.index);
  input.z=i%240<120?-1:1;
  input.x=.4*Math.sin(i/50);input.attack=i%56<6;input.magic=i%90===22;input.jump=i%130===35;
  const old=Math.random;
  try{
   Math.random=state.rng;
   if(state.index>=0){
    stepGame(game,1/60,input);
    if(i%120===15)for(let k=0;k<5;k++)game.burst({x:game.player.x+k-2,z:game.player.z-2},'#ffa851',32);
    game.soundQueue.drain();
   }
  }finally{Math.random=old;}
 },-4);
 useFrame(()=>{
  if(!state.cpu||report.done)return;
  const now=performance.now();
  const cpu=now-state.cpu;state.cpu=0;
  if(state.index++<0)return;
  report.cpuMs.push(cpu);
  const memory=gl.info.memory;
  if(state.index%30===1)progress(duration?Math.round(state.elapsed/1000)+' / '+duration/1000+' s':state.index+' / '+frames+' snímků');
  if(state.last===0)return;
  // Include delivery of the final frame. Discard the first callback interval after a resume.
  if(state.index>1&&previous.current){
   const delta=state.last-previous.current;
   report.frames.push(delta);state.elapsed+=delta;
  }
  previous.current=state.last;
  const done=duration?state.elapsed>=duration:report.frames.length>=frames;
  if(done||state.elapsed>=60000*(report.windows.length+1)){
   report.windows.push({seconds:state.elapsed/1000,stats:performanceSummary(report.frames.slice(state.windowStart),target),
    geometries:memory.geometries,textures:memory.textures});
   state.windowStart=report.frames.length;
  }
  if(done){
   report.done=true;
   report.summary=performanceSummary(report.frames,target);
   setFrameloop('never');
   progress((report.valid?'Hotovo':'Přerušené měření')+' · '+report.summary?.fps.toFixed(2)+' FPS · P99 '+report.summary?.p99.toFixed(1)+' ms');
  }
 },4);
 return null;
}

export default function Benchmark(){
 const [game]=useState(()=>{
  const g=new Game(undefined,world);g.mode='playing';g.invulnerable=1e6;g.guide.opening=false;
  return g;
 });
 const [report]=useState(record);
 const input=useRef<Input>({x:0,z:0,attack:false,jump:false,interact:false,magic:false});
 const [message,setMessage]=useState('Příprava scény…');
 function save(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='vikousek-benchmark.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 return <div style={{position:'fixed',inset:0}}>
  <Scene engine="benchmark" game={game} input={input} profile={profile} reduced={false}
   driver={<Driver game={game} input={input.current} report={report} progress={setMessage}/>}
   onReady={()=>{}} onSlow={()=>{}} onError={()=>setMessage('Chyba grafického zařízení')}/>
  <div id="benchmark" style={{position:'absolute',bottom:'5%',left:'5%',background:'#072632ec',color:'#f9e9c2',borderRadius:16,padding:'12px 20px'}}>
   <b>Benchmark · {world} · {profile}</b> · {message}
   {report.done&&<button type="button" className="perf-action" onClick={save}>Uložit JSON</button>}
  </div>
 </div>;
}
