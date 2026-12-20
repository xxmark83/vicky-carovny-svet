import {useContext,useLayoutEffect,useRef,useState,useEffect} from 'react';
import {createPortal} from 'react-dom';
import {Check,Shapes,X} from 'lucide-react';
import {fieldLines} from './fieldLines';
import {goals,completedDesign,spontaneousDesign} from './buildPuzzles';
import {Learning,Listen} from './Listen';
import type {Game} from './game';
import {charms} from './discovery';

// Parallel projection, ordered from the back so the same blueprint works
// at toolbar and full card sizes. No extra WebGL scene or frame callback.
function Model({id}:{id:number}){
 const blocks=goals[id].shape.map(([x,y,z])=>({u:(x-z)*18,v:(x+z)*9-y*21,y,order:x+y+z}));
 const left=Math.min(...blocks.map(p=>p.u))-20,right=Math.max(...blocks.map(p=>p.u))+20;
 const top=Math.min(...blocks.map(p=>p.v))-11,bottom=Math.max(...blocks.map(p=>p.v))+32;
 return <svg aria-hidden="true" viewBox={[left,top,right-left,bottom-top].join(' ')}>
  {blocks.sort((a,b)=>a.order-b.order).map(({u,v,y},i)=>{
   const [lid,l,r]=[['#a8ffe1','#34c7b9','#229899'],['#ffed9b','#ffc64e','#e68a40'],['#ffd4ea','#ff98b7','#d95d8c']][y];
   return <g key={i} transform={'translate('+u+' '+v+')'} stroke="#173d4d" strokeWidth="1.25" strokeLinejoin="round">
    <path d="M-18 0 0 9v21l-18-9Z" fill={l}/><path d="M18 0 0 9v21l18-9Z" fill={r}/>
    <path d="M0 -9 18 0 0 9 -18 0Z" fill={lid}/>
   </g>;
  })}
 </svg>;
}

function Blueprints({close}:{close:()=>void}){
 const {journal}=useContext(Learning)!;
 const modal=useRef<HTMLDialogElement>(null);
 const [id,show]=useState(journal.design.active??goals.findIndex((_,i)=>!journal.design.done.includes(i)));
 const selected=Math.max(0,id);
 const goal=goals[selected];
 function choose(id:number|null){journal.selectDesign(id);close();}
 useLayoutEffect(()=>{const el=modal.current!;el.showModal();return ()=>el.close();},[]);
 return createPortal(<dialog className="blueprints" ref={modal} onCancel={e=>{e.preventDefault();close();}} aria-label="Stavitelské výzvy">
  <div className="bp-top"><Shapes/>Stavitelské výzvy<button aria-label="Zavřít výzvy" onClick={close}><X/></button></div>
  <div className="bp-layout">
   <div className="bp-pick">{goals.map((g,i)=>
    <button key={i} onClick={()=>show(i)} aria-pressed={i===selected}>
     <Model id={i}/>{g.title}{journal.design.done.includes(i)&&<Check aria-label="Splněno"/>}
    </button>
   )}</div>
   <div className="bp-instructions">
    <div className="bp-diagram"><Model id={selected}/><Listen clip={'b'+selected}/></div>
    <p aria-live="polite">{goal.tip}</p>
    <small>Barvy i materiál si vybereš ty.</small>
    <button className="bp-start" onClick={()=>choose(selected)}>{journal.design.done.includes(selected)?'Postavit znovu':'Zkusit výzvu'}</button>
    <button onClick={()=>choose(null)}>Stavět bez výzvy</button>
   </div>
  </div>
 </dialog>,document.body);
}

export function BuildMission({game,refresh}:{game:Game;refresh:()=>void}){
 const {journal}=useContext(Learning)!;
 const [open,setOpen]=useState(false),[won,celebrate]=useState('');
 const meadow=game.mode==='building';
 const field=meadow?game.build:game.craft.field(game);
 const cells=field.cells,flash=meadow?game.build.flash:game.craft.flash;
 const active=journal.design.active;
 const baseline=useRef({field,cells,active});
 useLayoutEffect(()=>{
  const prev=baseline.current;
  baseline.current={field,cells,active};
  if(prev.active!==active||prev.field!==field||!flash||flash.dig||prev.cells===cells)return;
  if(active===null){
   if(!game.nature.available||flash.remove||flash.size&&flash.size>1)return;
   const id=spontaneousDesign(prev.cells,cells);
   if(id===undefined||!game.outdoors.built(game,id))return;
   celebrate(fieldLines[id]);flash.design=id===12?2:0;flash.at=performance.now();
   game.react('joy',1.25);game.soundQueue.emit('chime');refresh();
   return;
  }
  if(!completedDesign(active,prev.cells,cells))return;
  const old=journal.charm;
  const first=journal.finishDesign(active);
  const bonus=old<journal.charm?' · '+charms[journal.charm-1].name:'';
  celebrate(goals[active].title+' ✓'+(first?' +1 ★':'')+bonus);
  // Share the existing workshop pulse and its bounded particle pool.
  flash.design=active;flash.at=performance.now();
  game.wolfMood='happy';game.wolfMoodTime=1.6;
  game.react('joy',1.25);game.soundQueue.emit('gem');refresh();
 },[field,cells,active,flash,journal,game,refresh]);
 useEffect(()=>{
  if(!won)return;
  const timer=setTimeout(()=>celebrate(''),won.includes('✓')?3300:5200);
  return ()=>clearTimeout(timer);
 },[won]);
 return <>
  <button className="blueprint-btn" onClick={()=>setOpen(true)} aria-label="Stavitelské výzvy">
   {active===null?<Shapes/>:<Model id={active}/>}<b>{active===null?'Výzvy':goals[active].title}</b>
  </button>
  {won&&<output className={won.includes('✓')?'bp-won':'bp-won free-find'}>{won}</output>}
  {open&&<Blueprints close={()=>{setOpen(false);refresh();}}/>}
 </>;
}
