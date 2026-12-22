import {Feather,Navigation,Pause,Waves,Undo2} from 'lucide-react';
import type {Game} from './game';
import {distance} from './map';
import {skyNames} from './skyTrail';
import {shortest} from './wolfSong';

type Props={game:Game;refresh:()=>void};
export function SkyDial({game:g,refresh}:Props){
 const active=g.riverRide.active;
 const tour=!g.desert&&<button type="button" className={'sky-assist river-trip'+(active?' on':'')}
  aria-keyshortcuts="P" disabled={g.living.rolling} onClick={e=>{e.currentTarget.blur();g.riverRide.toggle(g);refresh();}}>
  {active?<Undo2 size={18}/>:<Waves size={18}/>}{active?'Zpět do hry':'Vodopády'}<kbd>P</kbd>
 </button>;
 if(active)return <div className="sky-dial">{tour}</div>;
 const i=g.sky.next(g),earned=g.flightRings.size;
 if(i<0){
  if(g.elapsed-g.sky.at>5.8)return tour?<div className="sky-dial">{tour}</div>:null;
  return <div className="sky-dial sky-prize" role="status"><Feather size={22}/> 3/3 · Auriho hnízdo!</div>;
 }
 const p=g.layout.rings[i],r=distance(g.player,p);
 const turn=shortest(Math.atan2(g.player.x-p.x,g.player.z-p.z)-g.cameraYaw);
 const steering=g.sky.course>=0;
 const name=skyNames(g.desert)[i],label=g.sky.offer(g);
 const direction=Math.abs(turn)<.16?'rovně':turn>0?'vlevo':'vpravo';
 return <section className="sky-dial" aria-label="Nebeská stezka">
  {!steering&&tour}
  <div className="sky-direction" aria-label={name+', '+direction}>
   <Navigation size={19} fill="currentColor" style={{transform:'rotate('+(-turn-Math.PI/4)+'rad)'}}/>
  </div>
  <div className="sky-readout"><b>{name}</b>
   <span><span className="sky-feathers" aria-label={earned+' ze 3'}>
    {g.layout.rings.map((_,j)=><Feather size={15} key={j} className={g.flightRings.has(j)?'won':j===i?'focus':''}/>)}
   </span>{Math.round(r)} m</span>
  </div>
  <button type="button" className={'sky-assist'+(steering?' engaged':'')} aria-keyshortcuts="E"
   aria-label={label} aria-pressed={steering} onClick={()=>{g.interact();refresh();}}>
   {steering?<Pause size={15}/>:<Feather size={16}/>}{label}<kbd>E</kbd>
  </button>
 </section>;
}
