import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {BookmarkPlus,Check,ChevronLeft,FolderHeart,X} from 'lucide-react';
import {parts,part,firstPart,families} from './creatorCatalog';
import {speakPart} from './creatorVoice';
import {prepareMeadowPlan,plans,type Plan} from './plans';
import {needed} from './dreamCatalog';
import type {Game} from './game';
import './creator.css';
const covers=[4,19,24,41,51,64,76];
const kits=[['villa',7],['railway',63],['playpark',65],['ranch',49]] as const;
function Icon({id}:{id:number}){
 return <span aria-hidden className="toy-icon" style={{backgroundPosition:(id%10)*100/9+'% '+Math.floor(id/10)*100/8+'%'}}/>;
}
export function CreatorPanel({game,refresh,meadow=false}:{game:Game;refresh:()=>void;meadow?:boolean}){
 const c=game.craft,b=game.build,state=meadow?b:c;
 const [open,show]=useState(false),[tab,choose]=useState(-1),[info,update]=useState('');
 const selected=part(state.selected);
 const close=()=>{show(false);refresh();};
 useEffect(()=>{
  if(!open)return;
  const key=(e:KeyboardEvent)=>{
   if(e.code==='Escape'){e.preventDefault();show(false);}
   if(e.code!=='Tab')e.stopPropagation();
  };
  window.addEventListener('keydown',key,true);
  return ()=>window.removeEventListener('keydown',key,true);
 },[open]);
 function kit(id:Plan,slot?:number){
  const copy=slot===undefined?null:c.album[slot];
  if(copy?.some(q=>q.nest&&(!game.book.skyBadges||game.inCave)||q.wonder&&needed(q.wonder)>game.book.count||!c.unlocked(game,q.kind))){update('Nejdřív si odemkni všechny díly předlohy.');return;}
  if(meadow){
   prepareMeadowPlan(b,id);
   if(copy){b.copy=copy;b.preview=b.copyAt(b.planCenter)!;}
  }else c.selectPlan(game,id,copy);
  close();
 }
 const active=!!selected&&!state.paint&&!state.erase&&!state.fill;
 return <><button className="creator-open" aria-label="Kouzelné dílky" aria-pressed={active} onClick={()=>{choose(-1);show(true);update('');}}>
  <Icon id={active?state.selected-firstPart:19}/><small>Dílky</small>
 </button>{open&&createPortal(<div className="toy-shade" onClick={close}>
  <section className="toy-box" role="dialog" aria-modal aria-label="Kouzelné dílky" onClick={e=>e.stopPropagation()}>
   <header>{tab!==-1&&<button aria-label="Zpět na skupiny" onClick={()=>{choose(-1);update('');}}><ChevronLeft/></button>}
    <strong>{tab===-1?'Kouzelné dílky':tab===7?'Moje předlohy':families[tab]}</strong>
    <button autoFocus aria-label="Zavřít dílky" onClick={close}><X/></button></header>
   <div className="toy-scroll" key={tab}>
    {tab===-1?<><div className="toy-cards categories">{[...families,'Moje předlohy'].map((name,i)=>
      <button key={i} onClick={()=>choose(i)}>{i===7?<FolderHeart/>:<Icon id={covers[i]}/>}<span>{name}</span></button>)}</div>
     <h3>Postav a vyzkoušej</h3><div className="toy-cards kits">{kits.map(([id,n])=>
      <button key={id} onClick={()=>kit(id)}><Icon id={n}/><span>{plans[id].name}</span></button>)}</div></>:
    tab===7?<div className="toy-saves">
     <button onClick={()=>{c.rememberDesign(game,meadow);update(state.notice);refresh();}}><BookmarkPlus/> Uložit stavbu</button>
     <p role="status">{info||'Uloží se okolí posledního dílku, nejvýš 9 × 9 políček. V albu zůstanou tři nejnovější stavby.'}</p>
     {c.album.map((cells,i)=><button key={i} onClick={()=>kit('cottage',i)}><Icon id={(cells.find(q=>part(q.kind))?.kind??firstPart)-firstPart}/>Stavba {i+1} · {cells.length} dílů</button>)}
    </div>:<div className="toy-cards pieces">{parts.filter(p=>p.family===tab).map(p=>
      <button key={p.kind} aria-pressed={active&&p.kind===state.selected} onClick={()=>{
       if(meadow){b.brush='block';b.selectPiece(p.kind);}else{c.resetTool();c.choose(p.kind);}
       state.turn=0;state.notice=p.name+' · '+p.hint;speakPart(game,p.hint);close();
      }}><Icon id={p.kind-firstPart}/><span>{p.name}</span>{active&&p.kind===state.selected&&<Check/>}</button>)}</div>}
   </div>
  </section>
 </div>,document.body)}</>;
}
