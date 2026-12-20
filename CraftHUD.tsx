import {BuildMission} from './BuildMission';
import {CreatorPanel} from './CreatorPanel';
import {firstPart} from './creatorCatalog';
import {DreamIcon} from './DreamIcon';
import {isWonder} from './dreamCatalog';
import {PaintBox,PlayKeys} from './PaintBox';
import {ToyPick,DepthMeter} from './BuildIcons';
import {fillHelp,pickHelp} from './earth';
import {RAINBOW} from './building';
import {useState} from 'react';
import {BrickWall,Flower2,Focus,Check,ChevronLeft,ChevronRight,Shovel,RotateCw,Undo2,Redo2,Gem,Mountain,ZoomIn,ZoomOut,Boxes,Layers,Minus,Plus,X,Box,MoveHorizontal,Grid3X3} from 'lucide-react';
import {canRotatePiece,firstOre,isGem} from './building';
import {areaOf,crystalOf,oreOf,heightLimit,limit,mineSteps,pieces} from './worldCraft';
import {plans,type Plan} from './plans';
import type {Game} from './game';
import './craft.css';

export function CraftHUD({game,done,refresh,openShelf}:{game:Game;openShelf:()=>void;done:()=>void;refresh:()=>void}){
 const [open,setOpen]=useState(false);
 const c=game.craft,f=c.field(game),area=areaOf(game),max=heightLimit(area);
 const crystal=crystalOf(area),planning=c.tool==='plan';
 const swatches=[RAINBOW,1,2,crystal,oreOf(area),14,12,13,18,19,20,21,0,4,3,...pieces.slice(0,firstPart).map((_,i)=>i)]
  .filter((k,i,list)=>list.indexOf(k)===i&&c.unlocked(game,k));
 const rotate=planning||canRotatePiece(c.selected)&&!c.erase&&!c.fill;
 const holes=f.pits.some(p=>Math.hypot(p.x-game.player.x,p.z-game.player.z)<=10.01);
 const last=c.flash?.dig?c.flash:undefined;
 const digDepth=(last&&f.pit(last)?.depth)??0;
 const pick=()=>{const erase=!c.erase;c.resetTool();c.erase=erase;c.notice=erase?pickHelp:'Ťukni na políčko a stav!';};
 const fill=()=>{const next=!c.fill;c.resetTool();c.fill=next;c.notice=next?fillHelp:'Ťukni na políčko a stav!';};
 const swatch=(i:number)=><button key={i} aria-label={'Stavět · '+pieces[i].name} aria-pressed={!c.paint&&!c.erase&&!c.fill&&c.selected===i}
   onClick={change(()=>c.choose(i))}><span className={'kit-block'+(isGem(i)||i>=firstOre?' shine':'')} style={{backgroundColor:pieces[i].color}}>{pieces[i].icon}</span><small>{pieces[i].name}</small></button>;
 const change=(fn:()=>void)=>()=>{fn();c.hover=null;refresh();};
 function zoom(amount:number){c.zoom=Math.min(1.7,Math.max(.63,c.zoom+amount));}
 function layer(value:number){c.cut=Math.max(0,Math.min(max,value));c.hover=null;refresh();}
 const choosePlan=(p:Plan)=>{c.selectPlan(game,p);setOpen(false);};
 const cancel=()=>{c.resetTool();c.notice='Klepni na políčko nebo na kostku.';setOpen(false);};
 return <section className={'field-kit '+area} aria-label="Kouzelné stavění">
  <header>
   <div><strong>{game.inCave?'Křišťálová jeskyně':game.info.title}</strong><small>{f.cells.length} / {limit}</small></div>
   <BuildMission game={game} refresh={refresh}/><button className="kit-done" onClick={done}><Check/> Hotovo</button>
  </header>
  <div className="kit-view">
   {c.focus&&!planning&&<button aria-label="Pohled na postavu" onClick={change(()=>{c.focus=null;c.zoom=1;c.cut=0;})}><Focus/></button>}
   <button aria-label="Otočit pohled doleva" onClick={change(()=>{c.yaw-=Math.PI/4;})}><ChevronLeft/></button>
   <button aria-label="Přiblížit" onClick={change(()=>zoom(-.18))}><ZoomIn/></button>
   <button aria-label="Oddálit" onClick={change(()=>zoom(.18))}><ZoomOut/></button>
   <button aria-label="Otočit pohled doprava" onClick={change(()=>{c.yaw+=Math.PI/4;})}><ChevronRight/></button>
  </div>
  {open&&<div className="kit-shade" onClick={()=>setOpen(false)}>
   <div role="dialog" aria-label="Moje dílna" className="kit-book" onClick={e=>e.stopPropagation()}>
    <div className="kit-heading"><span>Moje dílna</span><button aria-label="Zavřít dílnu" onClick={()=>setOpen(false)}><X/></button></div>
    <div className="kit-plans">{(Object.keys(plans) as Plan[]).filter(id=>!isWonder(id)).filter(p=>p==='nest'?!!game.book.skyBadges&&!game.inCave:!game.inCave||p==='garden'||p==='shelter'||p==='piano').map(p=>
     <button key={p} aria-label={plans[p].name} onClick={change(()=>choosePlan(p))}><span>{plans[p].icon}</span>{plans[p].name}</button>)}</div>
    <div className="kit-strokes">{(['block','line','floor','wall'] as const).map((tool,i)=>
     <button key={tool} aria-pressed={c.tool===tool&&!c.erase&&!c.fill} onClick={change(()=>{const keep=c.paint==='place';c.resetTool(tool);if(keep)c.paint='place';c.notice=tool==='wall'?'Táhni prstem a postav zeď vysokou tři kostky.':i?'Táhni prstem po políčkách.':'Klepni na políčko.';setOpen(false);})}>{[<Box/>,<MoveHorizontal/>,<Grid3X3/>,<BrickWall/>][i]}{['Kostka','Řada','Plocha','Zeď'][i]}</button>)}</div>
    {area==='forest'&&<button className="kit-meadow" onClick={()=>{if(game.enterBuild())refresh();}}><Flower2/> Tvořivá louka</button>}
    <div className="kit-layer"><Layers/><span>{c.cut?'Vrstva '+c.cut:'Všechny vrstvy'}</span>
     <button aria-label="Nižší vrstva" onClick={()=>layer(c.cut?c.cut-1:1)}><Minus/></button>
     <button aria-label="Vyšší vrstva" onClick={()=>layer(c.cut+1)} disabled={c.cut===max}><Plus/></button>
     <button onClick={()=>layer(0)}>Vše</button>
    </div>
   </div>
  </div>}
  {c.cut>0&&<div className="kit-slice"><button aria-label="O jednu vrstvu níž" onClick={()=>layer(c.cut-1)}><Minus/></button><button onClick={()=>layer(0)}>Vrstva {c.cut} · Zobrazit vše</button><button aria-label="O jednu vrstvu výš" disabled={c.cut===max} onClick={()=>layer(c.cut+1)}><Plus/></button></div>}
  <footer>
   <div className="paint-status"><PlayKeys game={game} refresh={refresh}/><div className={(c.erase?'digging ':c.fill?'filling ':'')+'kit-hint'} role="status">{!c.storageError&&(c.erase||c.fill)&&<DepthMeter depth={digDepth}/>}{c.storageError?'Stavbu se nepodařilo uložit. Nezavírej stránku.':c.notice}</div></div>
   <div className="kit-tray">
    <button className="kit-main" aria-label="Moje dílna" aria-expanded={open} onClick={()=>setOpen(!open)}><Boxes/><small>Dílna</small></button>
    {planning?<div className="kit-confirm">
     <button aria-label="Zrušit předlohu" onClick={change(cancel)}><X/><small>Zrušit</small></button>
     <button aria-label="Otočit stavbu" onClick={change(()=>c.rotate(game))}><RotateCw/><small>Otočit</small></button>
     <button className="kit-mine" disabled={!c.validPreview} onClick={change(()=>c.commit(game))}><Check/><small>Postavit</small></button>
    </div>:<>
    <div className="kit-pieces" aria-label="Stavební díly">
     <CreatorPanel game={game} refresh={refresh}/>
     <button className="wonder-shortcut" aria-label="Kouzelné stavby" onClick={openShelf}><DreamIcon name="carousel"/><small>Stavby</small></button>
     {game.book.skyBadges>0&&!game.inCave&&<button className="nest-plan" aria-label="Auriho hnízdo" onClick={change(()=>choosePlan('nest'))}><span aria-hidden="true">🪺</span><small>Hnízdo</small></button>}
     <PaintBox game={game} refresh={refresh}/>
     {swatches.slice(0,3).map(swatch)}
     {c.nearCrystal(game)&&<button className="kit-mine" onClick={change(()=>c.mine(game))} aria-label={'Vytěžit '+pieces[crystal].name}><Gem/><small>Krystal</small></button>}
     {c.nearOre(game)&&<button className="kit-ore" onClick={change(()=>c.chip(game))} aria-label="Rozbít kámen"><Mountain/><small>{f.chips} / {mineSteps}</small></button>}
     {swatches.slice(3).map(swatch)}
    </div>
    <div className="kit-tools">
     {c.tool!=='block'&&<button aria-label="Po jedné kostce" aria-pressed onClick={change(cancel)}>{c.tool==='line'?<MoveHorizontal/>:c.tool==='wall'?<BrickWall/>:<Grid3X3/>}<small>{c.tool==='line'?'Řada':c.tool==='wall'?'Zeď':'Plocha'}</small></button>}
     {rotate&&<button aria-label="Otočit díl" onClick={change(()=>c.rotate(game))}><RotateCw/><small>Otočit</small></button>}
     <button className="pick-button" aria-label="Krumpáč" aria-keyshortcuts="K" aria-pressed={c.erase} onClick={change(pick)}><ToyPick/><small>Kopat</small></button>
     {(holes||c.fill)&&<button className="fill-button" aria-pressed={c.fill} onClick={change(fill)}><Shovel/><small>Zasypat</small></button>}
     <button disabled={!f.history.length} onClick={change(()=>c.undo(game))}><Undo2/><small>Zpět</small></button>
     {!!f.future.length&&<button onClick={change(()=>c.undo(game,true))}><Redo2/><small>Znovu</small></button>}
    </div></>}
   </div>
  </footer>
 </section>;
}
