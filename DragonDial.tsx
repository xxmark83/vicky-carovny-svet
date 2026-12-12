import type {Game} from './game';
import {Moon,Sun,Star,PawPrint,Navigation,Check} from 'lucide-react';
import {starRoute,sigils,jewels} from './dragon';
import {distance} from './map';
import {shortest} from './wolfSong';

const icons=[Moon,Sun,Star];
export function DragonDial({game:g}:{game:Game}){
 const q=g.dragon,p=q.target(g),r=starRoute(g);
 const turn=shortest(Math.atan2(g.player.x-p.x,g.player.z-p.z)-g.cameraYaw);
 const done=q.hunting?q.stage-1:q.count;
 const name=q.hunting?'Za vlkem':sigils[r.order[q.count]];
 const metres=Math.round(distance(g.player,p));
 const hint=g.elapsed<g.messageUntil&&/^(Míra|Vlk):/.test(g.message)?g.message:'';
 return <div className="dragon-dial">
  <Navigation className="dragon-bearing" size={22} fill="currentColor"
   style={{transform:'rotate('+(-turn-Math.PI/4)+'rad)'}}/>
  <div role="status"><small>{q.hunting?'Hvězdné stopy':'Šlápni na znamení'}</small><strong>{name} · {metres} m</strong></div>
  <div className="dragon-signs" aria-label={done+' ze 3'}>
   {r.order.map((id,k)=>{
    const Icon=k<done?Check:q.hunting?PawPrint:icons[id];
    return <span key={k} className={k===done?'lit':k<done?'found':''}
     style={{color:k<done?'#aaffb8':q.hunting?'#ffe19f':jewels[id]}}>
      <Icon size={18} fill={k===done&&id!==1?'currentColor':'none'}/>
    </span>;
   })}
  </div>
  {hint&&<div className="dragon-hint" role="status">{hint}</div>}
 </div>;
}
