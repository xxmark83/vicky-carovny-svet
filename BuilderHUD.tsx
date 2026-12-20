import {BuildMission} from './BuildMission';
import {CreatorPanel} from './CreatorPanel';
import {firstPart} from './creatorCatalog';
import {isWonder} from './dreamCatalog';
import {PaintBox,PlayKeys} from './PaintBox';
import {ToyPick,DepthMeter} from './BuildIcons';
import {pickHelp,fillHelp} from './earth';
import {RAINBOW} from './building';
import {design,plans,prepareMeadowPlan,type Plan} from './plans';
import {heroLine} from './characters';
import {ArrowLeft,ChevronLeft,ChevronRight,Plus,Minus,Shovel,Undo2,Redo2,Check,Box,House,Focus,RotateCw} from 'lucide-react';
import type {Game} from './game';
import {BUILD_KINDS,BUILD_LOT,canRotatePiece} from './building';
export function BuilderHUD({game,onClose,refresh}:{game:Game;onClose:()=>void;refresh:()=>void}){const b=game.build,gift=b.nextGift();
 const available=[RAINBOW,1,0,2,...BUILD_KINDS.slice(0,firstPart).map((_,i)=>i)].filter((i,n,all)=>b.unlocked(i)&&all.indexOf(i)===n);
 const swatch=(i:number)=>{
  const k=BUILD_KINDS[i],active=!b.paint&&!b.erase&&!b.fill&&!b.plan&&b.selected===i;
  return <button key={k.name} className={active?'selected':''} aria-label={'Kostka '+k.name} aria-pressed={active} onClick={()=>{b.selectPiece(i);refresh();}}>
   <span className="cube-swatch" style={{background:k.color}}>{k.icon}</span><small>{k.name}</small>
  </button>;
 };
 const last=b.flash?.dig?b.flash:undefined;
 const digDepth=(last&&b.pit(last)?.depth)??0;
 const select=(id:Plan)=>{
  document.querySelector('.build-palette')?.scrollTo({left:0});
  prepareMeadowPlan(b,id);refresh();
 };
 return <section className="builder-hud" aria-label="Tvořivá louka"><header className="builder-header"><div><span>LEVEL 1 · TVŮJ KOUSEK LESA</span><b role="status">{game.meadowWolf.resting?'Vlk našel pelíšek 🐾':heroLine(game.character,'Vikoušek staví 🌼')}</b></div><BuildMission game={game} refresh={refresh}/><button onClick={onClose} aria-label="Hotovo, zpátky"><Check/>Hotovo</button></header><div className="builder-view"><button aria-label="Otočit louku doleva" onClick={()=>{b.yaw-=Math.PI/4;b.hover=null;refresh();}}><ChevronLeft/></button><button aria-label="Přiblížit stavbu" disabled={b.zoom<=.65} onClick={()=>{b.zoom=Math.max(.65,b.zoom-.15);b.hover=null;refresh();}}><Plus/></button><button aria-label="Oddálit stavbu" disabled={b.zoom>=1.65} onClick={()=>{b.zoom=Math.min(1.65,b.zoom+.15);b.hover=null;refresh();}}><Minus/></button><button aria-label="Otočit louku doprava" onClick={()=>{b.yaw+=Math.PI/4;b.hover=null;refresh();}}><ChevronRight/></button><button aria-label="Celá louka" onClick={()=>{b.resetView();refresh();}}><Focus/></button><button aria-label="Obrázková předloha domečku" aria-pressed={b.inspiration} className={b.inspiration?'selected':''} onClick={()=>{b.inspiration=!b.inspiration;b.notice=b.inspiration?'Průhledný domeček je jen nápad. Tvůj domeček může být jiný!':'Klepni = kostka. Táhni = posuň pohled.';refresh();}}><House/></button></div>{b.inspiration&&<div className="blueprint-tip"><span>🏡</span><b>Zkus domeček!</b><small>Nech vlkovi otevřený vchod a pod střechou dvě volná políčka.</small></div>}<div className="builder-basket"><div className="paint-status"><PlayKeys game={game} meadow refresh={refresh}/><p role="status">{!b.storageError&&(b.erase||b.fill)&&<DepthMeter depth={digDepth}/>}{b.storageError?'Stavbu se nepodařilo uložit. Nezavírej stránku.':heroLine(game.character,b.notice)}</p></div><div className="build-palette" aria-label="Vyber kostku">
 {b.plan?<><button className="plan-cancel" aria-label="Zrušit předlohu" onClick={()=>{b.plan=null;b.preview=[];refresh();}}>Zrušit</button>
 <button aria-label="Otočit předlohu na louce" onClick={()=>{b.turn=(b.turn+1)%4;b.preview=b.copyAt(b.planCenter)??design(b.plan!,b.planCenter,b.turn);refresh();}}><RotateCw/><small>Otočit</small></button>
 <button className="selected plan-create"  onClick={()=>{const piano=b.plan==='piano',nest=b.plan==='nest';if(b.stamp(b.preview)){game.soundQueue.emit('gem');if(nest){game.sky.newNest=false;b.notice='Auri má svůj pelíšek!';game.soundQueue.emit('treasure');}if(piano){b.music.start(b.cells);b.notice='Přidej další noty a přehraj si je!';}}refresh();}}>Postavit</button></>:null}
 {!b.plan&&<CreatorPanel game={game} refresh={refresh} meadow/>}
 {!b.plan&&<PaintBox game={game} meadow refresh={refresh}/>}
 {!b.plan&&available.slice(0,3).map(swatch)}
 {(['line','floor','wall'] as const).map(tool=><button key={tool} aria-label={tool==='line'?'Řada na louce':tool==='wall'?'Zeď na louce':'Podlaha na louce'} aria-pressed={b.brush===tool} className={b.brush===tool?'selected':''} onClick={()=>{
  b.plan=null;b.preview=[];b.erase=false;b.fill=false;b.hover=null;b.origin=null;b.inspiration=false;
  if(b.paint!=='place')b.paint=null;
  b.brush=b.brush===tool?'block':tool;
  b.notice=b.brush==='block'?'Klepni na políčko.':tool==='line'?'Táhni prstem a postav řadu.':tool==='wall'?'Táhni prstem a postav zeď vysokou tři kostky.':'Táhni z rohu do rohu a vytvoř podlahu.';refresh();
 }}><span className="cube-swatch">{tool==='line'?'↔':tool==='wall'?'🧱':'▦'}</span><small>{tool==='line'?'Řada':tool==='wall'?'Zeď':'Podlaha'}</small></button>)}
 {(Object.keys(plans) as Plan[]).filter(id=>!isWonder(id)).filter(id=>id!=='nest'||game.book.skyBadges).map(id=><button key={id} onClick={()=>select(id)} aria-pressed={b.plan===id} aria-label={'Předloha '+plans[id].name}><span className="cube-swatch">{plans[id].icon}</span><small>{plans[id].name}</small></button>)}{available.slice(b.plan?0:3).map(swatch)}{gift&&<button key="gift" className="gift-teaser" aria-label={`Zabalená kostka. ${b.lockedNotice(gift.kind)}`} onClick={()=>{b.notice=b.lockedNotice(gift.kind);refresh();}}><span className="cube-swatch">🎁</span><small>🐾 {gift.missing}</small></button>}</div><div className="builder-tools">{!b.erase&&!b.fill&&!b.plan&&canRotatePiece(b.selected)&&<button aria-label="Otočit díl o 90 stupňů" onClick={()=>{b.rotatePiece();refresh();}}><RotateCw/>Otočit</button>}<button className={'pick-button'+(b.erase?' selected':'')} aria-label="Krumpáč" aria-keyshortcuts="K" aria-pressed={b.erase} onClick={()=>{b.paint=null;b.plan=null;b.preview=[];b.origin=null;b.brush='block';b.fill=false;b.hover=null;b.erase=!b.erase;b.notice=b.erase?pickHelp:'Klepni na zem nebo na bok kostky.';refresh();}}><ToyPick/>Kopat</button>
 {(b.pits.length>0||b.fill)&&<button aria-pressed={b.fill} className={'fill-button'+(b.fill?' selected':'')} onClick={()=>{
  b.paint=null;b.plan=null;b.preview=[];b.origin=null;b.brush='block';b.erase=false;b.hover=null;b.fill=!b.fill;b.notice=b.fill?fillHelp:'Ťukni na políčko a stav!';refresh();
 }}><Shovel/>Zasypat</button>}<button disabled={!b.history.length} onClick={()=>{b.undo();refresh();}}><Undo2/>Zpátky</button>{b.future.length>0&&<button onClick={()=>{b.redo();refresh();}}><Redo2/>Znovu</button>}<span><Box size={15}/>{b.cells.length}/{BUILD_LOT.limit}</span></div></div><span className="builder-safe"><ArrowLeft size={14}/> {b.brush==='block'?'Klepni = kostka · Táhni = pohled':'Táhni prstem a pusť'}</span></section>;}
