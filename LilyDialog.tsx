import {useEffect,useRef,useState} from 'react';
import {Check,Droplet,Heart,Sun,Volume2,X} from 'lucide-react';
import type {Sounds} from './Audio';
import type {Game} from './game';
import {petals,symbols} from './lilies';
import './fair.css';

function Flower({note}:{note:number}){
 const Sign=[Heart,Droplet,Sun][note];
 return <svg viewBox="0 0 96 96" aria-hidden="true">
  <ellipse cx="48" cy="73" rx="43" ry="15" fill="#387a61"/>
  <path d="M7 72Q24 62 37 74M89 72Q72 62 59 74" stroke="#90d58b" strokeWidth="4" fill="none"/>
  {Array.from({length:8},(_,k)=><path key={k} transform={'rotate('+k*45+' 48 45)'}
    d="M48 4 Q22 31 48 48 Q74 31 48 4" stroke="#52425d" strokeWidth="2" fill={petals[note]}/>)}
  <circle cx="48" cy="45" r="22" fill="#fff9db" stroke="#52425d" strokeWidth="2"/>
  <Sign x={32} y={29} width={32} height={32} stroke="#2d4151" fill={petals[note]}/>
 </svg>;
}

export function LilyDialog({game,sounds,refresh}:{game:Game;sounds:Sounds;refresh:()=>void}){
 const song=game.lilies,ref=useRef<HTMLDialogElement>(null);
 const [round,replay]=useState(0),[beat,setBeat]=useState(-1);
 const timer=useRef<number>(0);
 useEffect(()=>{
  const el=ref.current!;el.showModal();
  el.querySelector<HTMLButtonElement>('.fair-choices button')?.focus();
  return ()=>el.close();
 },[]);
 useEffect(()=>{
  let i=0;
  function play(){
   if(i===song.pattern.length){setBeat(-1);return;}
   sounds.lilyNote(song.pattern[i]);setBeat(i++);
   timer.current=window.setTimeout(play,640);
  }
  timer.current=window.setTimeout(play,280);
  return ()=>window.clearTimeout(timer.current);
 },[song,round,sounds]);
 function close(){song.close(game);refresh();}
 function tap(n:number){
  window.clearTimeout(timer.current);setBeat(-1);
  sounds.lilyNote(n);song.choose(game,n);refresh();
 }
 return <dialog ref={ref} className="fair-dialog lilies" aria-labelledby="melody" aria-describedby="steps" onCancel={e=>{e.preventDefault();close();}}>
  <header>
   <button type="button" className="fair-close" aria-label="Odejít od vody" onClick={close}><X size={21}/></button>
   <small>{game.desert?'ZLATÁ POUŠŤ  ·  OÁZA '+(song.active+1):'TAJEMSTVÍ POD VODOPÁDEM'}</small>
   <h2 id="melody">Zpívající lekníny</h2>
  </header>
  <div className="lily-score" id="steps" aria-label={song.pattern.map(i=>symbols[i]).join(', ')}>
   {song.pattern.map((n,i)=><span key={i} className={beat===i?'sounding':i<song.cursor?'played':i===song.cursor?'upcoming':''}>
    <Flower note={n}/>{i<song.cursor&&<Check size={18}/>}
   </span>)}
  </div>
  <div className="fair-choices">
   {symbols.map((label,i)=><button type="button" key={label} onClick={()=>tap(i)}
    className={song.help&&i===song.pattern[song.cursor]?'paw-tip':song.pattern[beat]===i?'sounding':''}>
    <Flower note={i}/>{label}
   </button>)}
  </div>
  <footer aria-live="polite">{song.hint}</footer>
  <button type="button" className="listen-again" onClick={()=>{setBeat(-1);replay(v=>v+1);}}><Volume2 size={18}/>Poslechnout znovu</button>
 </dialog>;
}
