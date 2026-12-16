import {Check,ChevronLeft,ChevronRight,Eraser,RotateCw,Undo2,Pickaxe,ZoomIn,ZoomOut} from 'lucide-react';
import {canRotatePiece} from './building';
import {areaOf,crystalOf,firstGem,limit,pieces} from './worldCraft';
import type {Game} from './game';
import './craft.css';

export function CraftHUD({game,done,refresh}:{game:Game;done:()=>void;refresh:()=>void}){
 const c=game.craft,f=c.field(game),area=areaOf(game);
 const crystal=crystalOf(area);
 const swatches=[crystal,1,2,14,12,13,0,4,3,...pieces.map((_,i)=>i)]
  .filter((k,i,list)=>list.indexOf(k)===i&&c.unlocked(game,k));
 const rotate=canRotatePiece(c.selected)&&!c.erase;
 const change=(fn:()=>void)=>()=>{fn();c.hover=null;refresh();};
 function zoom(amount:number){c.zoom=Math.min(1.35,Math.max(.63,c.zoom+amount));}
 return <section className={'field-kit '+area} aria-label="Kouzelné stavění">
  <header>
   <div><strong>{game.inCave?'Křišťálová jeskyně':game.info.title}</strong><small>{f.cells.length} / {limit}</small></div>
   <button className="kit-done" onClick={done}><Check/> Hotovo</button>
  </header>
  <div className="kit-view">
   <button aria-label="Otočit pohled doleva" onClick={change(()=>{c.yaw-=Math.PI/4;})}><ChevronLeft/></button>
   <button aria-label="Přiblížit" onClick={change(()=>zoom(-.18))}><ZoomIn/></button>
   <button aria-label="Oddálit" onClick={change(()=>zoom(.18))}><ZoomOut/></button>
   <button aria-label="Otočit pohled doprava" onClick={change(()=>{c.yaw+=Math.PI/4;})}><ChevronRight/></button>
  </div>
  <footer>
   <div className="kit-hint" role="status">{c.storageError?'Stavbu se nepodařilo uložit. Nezavírej stránku.':c.notice}</div>
   <div className="kit-tray">
    <div className="kit-pieces" aria-label="Stavební díly">
     {c.nearCrystal(game)&&<button className="kit-mine" onClick={change(()=>c.mine(game))} aria-label={'Vytěžit '+pieces[crystal].name}><Pickaxe/><small>Těžit</small></button>}
     {swatches.map(i=><button key={i} aria-label={'Stavět · '+pieces[i].name} aria-pressed={!c.erase&&c.selected===i}
      onClick={change(()=>c.choose(i))}><span className={'kit-block'+(i>=firstGem?' shine':'')} style={{backgroundColor:pieces[i].color}}>{pieces[i].icon}</span><small>{pieces[i].name}</small></button>)}
    </div>
    <div className="kit-tools">
     {rotate&&<button aria-label="Otočit díl" onClick={change(()=>{c.turn=(c.turn+1)%4;c.notice='Díl je otočený.';})}><RotateCw/><small>Otočit</small></button>}
     <button aria-pressed={c.erase} onClick={change(()=>{c.erase=!c.erase;c.notice=c.erase?'Klepni na svou kostku.':'Klepni na políčko.';})}><Eraser/><small>Guma</small></button>
     <button disabled={!f.history.length} onClick={change(()=>c.undo(game))}><Undo2/><small>Zpět</small></button>
    </div>
   </div>
  </footer>
 </section>;
}
