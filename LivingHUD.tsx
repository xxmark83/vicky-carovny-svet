import {Castle, Rabbit, RotateCcw, X, Music2, Crown} from 'lucide-react';
import type {Game} from './game';
import {finishColor} from './paint';
import {bridgeColors,span,honors,bridgeCell,filled} from './livingWorld';
import './living.css';
type Props={game:Game;refresh:()=>void};
const swatches=['#ff527f','#ffca23','#1cdaca','#b875ff'];
export function Roll({game:g,refresh}:Props){
 const l=g.living;
 return <button className="action jump roll-button" aria-label="Dračí vývrtka" aria-keyshortcuts="Space"
  disabled={l.rollCooldown>0||g.flightY<g.floor(g.player)+4}
  onClick={e=>{e.currentTarget.blur();l.trick(g);refresh();}}><RotateCcw size={25}/><small>OTOČKA</small></button>;
}
export function LivingHUD({game:g,refresh}:Props){
 const l=g.living;
 if(!l.busy){
  const reward=l.label(g);
  return reward?<div className="badge-flash" role="status"><Crown/>{reward} · {l.kingdom.rank}/7</div>:null;
 }
 const count=l.installed(g),missing=span-count;
 return <section className="rescue" aria-label="Záchrana zajíčků">
  <div className="rescue-title" role="status"><Rabbit size={28}/>{l.crossing?'Hop, hop, do bezpečí!':'Postav most'}
   {!l.crossing&&<strong>{count} / {span}</strong>}
  </div>
  <button className="leave-shore" aria-label={l.crossing?'Přeskočit oslavu':'Vrátit se do lesa'}
   onClick={()=>{l.leave(g);refresh();}}><X size={25}/></button>
  {!l.crossing&&<div className="rescue-kit">
   {g.nature.available&&<section className="bridge-steps" aria-label={'Chybí '+missing}>
    {Array.from({length:span},(_,i)=>{
     const finish=g.craft.fields.forest.at(bridgeCell(i))?.finish;
     const color=filled(g,i)?finish===undefined?'#edca9a':finishColor(finish):'transparent';
     return <i key={i} style={{backgroundColor:color}}/>;
    })}
    <b>Chybí {missing}</b>
   </section>}
   <div role="status">{g.messageUntil>g.elapsed?g.message:'Vyber barvu kostky'}</div>
   <div className="rescue-blocks">{bridgeColors.map(({name},i)=>
    <button key={name} aria-label={'Položit kostku · '+name} aria-keyshortcuts={String(i+1)}
     onClick={()=>{l.place(g,i);refresh();}}>
     <svg aria-hidden="true" viewBox="0 0 64 66" fill={swatches[i]}>
      <path d="M32 3 60 17V48L32 63 4 48V17Z" stroke="#fff9d8" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M32 5 58 18 32 31 6 18Z" fill="#ffffff70"/>
      <path d="M32 32 59 19V47L32 61Z" fill="#40116255"/>
      <Music2 x="8" y="24" width="21" height="21" color="white" strokeWidth={3} transform="skewY(14)"/>
     </svg>
    </button>)}</div>
  </div>}
 </section>;
}
export function KingdomGuide({game:g,visit}:{game:Game;visit:()=>void}){
 const k=g.living.kingdom;
 return <>
  <p><Castle size={18}/> Království <b>{k.rank}/7</b></p>
  <p className="map-tip">{!g.desert&&!k.has(0)?'Kousek za začátkem lesa odboč doleva. Tři zajíčci potřebují most.':
   !k.has(3)?'Vzleť s Aurim a zkus otočku.':!k.has(4)?'Postav ze dvanácti kostek něco svého.':
   k.rank===7?'Všech sedm věží svítí!':'Ještě chybí '+honors.filter((_,i)=>!k.has(i)).join(', ')+'.'}</p>
  {g.living.outside(g)&&!g.living.busy&&!g.inDialog&&!g.studio.ride&&
   <button className="visit-town" onClick={visit}><Castle size={20}/> Na královskou louku</button>}
 </>;
}
