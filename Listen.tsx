import {createContext,useContext,useLayoutEffect,useRef,useState} from 'react';
import {Volume2,Square} from 'lucide-react';
import type {Sounds} from './Audio';
import type {Discovery} from './discovery';
import './learn.css';

export const Learning=createContext< {sounds:Sounds;journal:Discovery;voice:boolean;volume:number} |null>(null);

export function Listen({clip,label='Přečíst nahlas'}:{clip:string;label?:string}){
 const {sounds,voice,volume}=useContext(Learning)!;
 const [status,setStatus]=useState<'ready'|'playing'|'failed'>('ready');
 const active=useRef(false);
 useLayoutEffect(()=>{
  setStatus('ready');
  return ()=>{if(active.current){active.current=false;sounds.lessons.stop();}};
 },[clip,sounds,voice,volume]);
 if(!voice||!volume)return null;
 function play(){
  if(active.current){sounds.lessons.stop();return;}
  try{
   sounds.unlock();
   active.current=true;setStatus('playing');
   void sounds.lessons.play(sounds.ctx!,volume,clip,failed=>{
    if(active.current)setStatus(failed?'failed':'ready');
    active.current=false;
   });
  }catch{active.current=false;setStatus('failed');}
 }
 return <button className="read-aloud" onClick={play} aria-pressed={status==='playing'} aria-label={status==='playing'?'Zastavit čtení':label}>
  {status==='playing'?<Square fill="currentColor"/>:status==='failed'?<span role="alert">↻</span>:<Volume2/>}
 </button>;
}
