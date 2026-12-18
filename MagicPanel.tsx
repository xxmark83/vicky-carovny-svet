import {useImperativeHandle,type Ref} from 'react';
import {Boxes,Castle,LockKeyhole} from 'lucide-react';
import {dreamFriends,treasures,needed,wonderIds,wonders,type Wonder} from './dreamCatalog';
import {DreamIcon} from './DreamIcon';
import {prepareMeadowPlan} from './plans';
import {useRef,useState} from 'react';
import {Check,ChevronLeft,ChevronRight,Heart,RotateCcw,Sparkles,X,House,Pickaxe,HeartPulse} from 'lucide-react';
import type {Game} from './game';
import {helpers,figure,ink,finds,spells,validFigure,type Figure,type Spell} from './magicBook';
import {pigments} from './paint';
import {design,homeSite,plans,type Plan} from './plans';
import './magic.css';
import './dreams.css';

type Props={game:Game;refresh:()=>void};
const sprites={
 bridge:['.......','3.....3','1..3..1','1311131','1222221','1.....1','2.....2'],
 wall:['1..1..1','1111111','2332332','1111111','2211221','1111111','2222222'],
 spring:['...3...','..333..','.3.3.3.','...3...','3111113','1222221','.2...2.'],
 tower:['...3...','..313..','3.111.3','1111111','.22122.','.12121.','1222221'],
 ice:['...3...','.3.3.3.','..131..','33.3.33','..131..','.3.3.3.','...3...'],
 gate:['..111..','.13331.','13...31','13...31','13...31','13...31','22...22']
};
function Pixel({rows,color}:{rows:string[];color:(ch:string)=>string}){
 const w=rows.length;
 return <svg viewBox={'0 0 '+w+' '+(w+.4)} aria-hidden="true">{rows.map((row,y)=>[...row].map((c,x)=>c==='.'?null:
 <g key={y*10+x}><rect x={x} y={y+.16} width={1} height={1.04} fill="#201b43"/><rect x={x} y={y} width={1.01} height={1} rx={.1} fill={color(c)}/><path d={'M'+x+' '+y+'h1v.2h-1Z'} fill="white" opacity=".27"/></g>))}</svg>;
}
function SymbolTile({kind}:{kind:Spell}){
 const entry=spells.find(s=>s[3]===kind)!;
 return <Pixel rows={sprites[kind]} color={ch=>ch==='3'?'#ffeb86':ch==='2'?'#644a84':entry[2]}/>;
}
export function QuickSpell({game:g,refresh}:Props){

 const near=g.magic.inFinal(g);
 const kind=g.inCave&&g.caveBoards<3?'bridge':near&&g.magic.stormWarning>0?'wall':near&&g.rootsActive?'spring':g.magic.chosen;
 const entry=spells.find(s=>s[3]===kind)!;
 return <button className={'quick-magic'+(near?' urgent':'')} aria-label={'Vykouzlit · '+entry[0]} onClick={()=>{g.magic.cast(g,kind);refresh();}}>
  <SymbolTile kind={kind}/><span>{kind==='spring'?'Hup!':kind==='ice'?'Led':kind==='gate'?'Tunel':entry[0]}</span></button>;
}

function Chamber({game:g}:{game:Game}){
 const {loot,count,figures}=g.book;
 const dragon=figures[0]??figure(0);
 return <div className={'gem-cave'+(g.calm?' still':'')} aria-label="Tajná komnata">
  <svg viewBox="0 0 300 88" aria-hidden="true">
   <path d="M0 0H300V88H0Z" fill="#171443"/>
   <path fill="#352464" d="M0 0H300V88H270V64H239V33H210V17H90V25H58V50H25V79H0Z"/>
   <path fill="#5a4090" d="M0 0H97V9H44V23H25V43H14V69H0ZM221 0H300V72H283V46H266V17H236V8H221Z"/>
   <path fill="#7355ab" d="M0 65H33V57H57V67H242V61H270V70H300V88H0Z"/>
   <path fill="#462f72" d="M0 78H300V88H0ZM59 60H133V70H59ZM173 60H232V70H173Z"/>
   {[23,45,255,274].map((x,i)=><g key={x} transform={'translate('+x+' '+(i%2?7:0)+')'}>
    <path d="M-9 58V32L0 21L9 32V58Z" fill={i<2?'#21cadb':'#b268fb'}/><path d="M-9 32L0 21V51Z" fill="#fff" opacity=".64"/>
   </g>)}
   <g transform="translate(96 58)" opacity={count<2?.55:1}>
    <path fill="#c36129" stroke="#ffca55" strokeWidth="4" d="M-24 0V-21H24V0Z"/>
    <g className={loot&1?'opened':''}><path d="M-24 -22V-31H-18V-35H18V-31H24V-22Z" stroke="#ffca55" strokeWidth="4" fill="#8d3825"/></g>
    {loot&1?<path d="M-21 -23L-14 -30L-8 -27L0 -34L11 -29L19 -31L22 -23Z" fill="#fff794"/>:<path fill="#fff398" d="M-5 -25H5V-13H-5Z"/>}
   </g>
   {[68,132,165,233].map((x,i)=><path key={x} transform={'translate('+x+' '+(i%2?39:19)+')'} fill="#fff1a5" d="M-5 0L-1 -1L0 -7L1 -1L5 0L1 1L0 6L-1 1Z"/>)}
  </svg>
  {!(loot&2)&&<div className={count>=4?'egg-rest ready':'egg-rest'}><DreamIcon name="egg"/></div>}
  {!!(loot&2)&&<div className="baby">{dragon.sculpt&&g.detailedCast?<DreamIcon name="spark"/>:<Pixel rows={dragon.rows} color={c=>ink(dragon,c)}/>}</div>}
 </div>;
}
const tabs=['Pomocník','Kouzla','Poklady','Domov','Stavby'];
const icons=[HeartPulse,Sparkles,Pickaxe,House,Castle];
const homePlans:Plan[]=['lodge','pen','orchard','pond','fountain','cup'];
export function MagicPanel({game:g,refresh,shelf,detailed}:Props&{shelf:Ref<()=>void>;detailed:boolean}){
 const dlg=useRef<HTMLDialogElement>(null),book=g.book,home=g.mode==='building';
 const [page,set]=useState(0),[toy,edit]=useState<Figure>(()=>book.current||figure(0));
 const [tip,hint]=useState(''),[paint,dye]=useState('1');
 const close=()=>dlg.current?.close();
 const load=(id:number)=>{const saved=book.figures[id];edit(saved?{...saved,sculpt:detailed&&saved.sculpt===true}:{...figure(id),sculpt:detailed});dye('1');hint('');};
 const btn=(i:number)=>{hint('');set(i);};
 useImperativeHandle(shelf,()=>()=>{btn(4);dlg.current?.showModal();});
 function chooseWonder(id:Wonder){
  const n=needed(id);
  if(n>book.count){hint('Potřebuješ ještě '+(n-book.count)+' '+(n-book.count===1?'krystal':n-book.count<5?'krystaly':'krystalů')+'. Kopni třikrát na novém políčku.');return;}
  if(home)prepareMeadowPlan(g.build,id);else g.craft.selectPlan(g,id);
  close();refresh();
 }
 const done=()=>{close();if(home)g.leaveBuild();else g.craft.finish(g);refresh();};
 function awaken(){
  if(!book.awaken(toy)){hint('Přidej ještě pár kostek.');return;}
  g.magic.birthday=g.elapsed+g.portalTime;g.magic.hatch=-20;g.magic.nextAid=g.elapsed+.8;
  done();g.burst(g.player,pigments[toy.hue].hex,36);g.emitSound('construct',201);
  g.say(helpers[toy.id].title+' je na světě! '+helpers[toy.id].desc);
 }
 function plan(id:Plan){
  if(!home&&!g.enterBuild())return;
  const b=g.build;
  b.selectPiece(1);b.resetView();b.brush='block';b.turn=0;b.plan=id;b.inspiration=false;
  const p=homeSite(b,id);
  b.planCenter=p??{x:9,z:9,y:0,kind:0};b.preview=design(id,b.planCenter,0);
  b.notice=p?'Výborně! Vyber místo nebo klepni na Postavit.':'Uvolni místo, nebo vyber menší stavbu.';
  close();refresh();
 }
 function pixel(y:number,x:number){
  const c=toy.rows[y][x];if(c==='H'){awaken();return;}
  const rows=toy.rows.slice(),row=rows[y];rows[y]=row.slice(0,x)+(c===paint?'.':paint)+row.slice(x+1);
  edit({...toy,rows});hint('');g.soundQueue.emit('construct',100+toy.hue);
 }
 return <>
  <button className={'magic-open'+(book.room?' reward':'')} aria-label="Kouzelná dílna" onClick={()=>{load(Math.max(0,book.active));set(book.room?2:home?3:0);dlg.current?.showModal();}}>
   <Sparkles aria-hidden="true"/><span>{book.room?'Poklad':'Kouzla'}</span>
  </button>
  <dialog ref={dlg} className="magic-panel" aria-label="Kouzelná dílna" onClick={e=>{if(e.target===dlg.current)close();}}>
   <div className="magic-sheet">
    <div className="magic-head"><strong>Kouzelná dílna</strong><button aria-label="Zavřít kouzla" onClick={close}><X/></button></div>
    <div className="magic-tabs">{tabs.map((name,i)=>{
     const Icon=icons[i];return i===3&&(g.desert||g.inCave)?null:<button key={i} aria-pressed={page===i} onClick={()=>btn(i)}><Icon/>{name}{i===2&&book.room?' •':''}</button>;
    })}</div>
    {page===0&&<div className="toy-editor">
     {toy.sculpt?<div className="toy-stage"><DreamIcon name={dreamFriends[toy.id]}/></div>:<div className="toy-board" aria-label="Poskládej pomocníka">{toy.rows.map((row,y)=>[...row].map((c,x)=><button key={y*9+x} className={c==='H'?'heart-cell':c==='.'?'blank':''}
       aria-label={c==='H'?'Vložit srdce':'Kostka '+(y*9+x+1)} style={c!=='.'?{backgroundColor:ink(toy,c)}:{}} onClick={()=>pixel(y,x)}>{c==='H'&&<Heart fill="white"/>}</button>))}</div>}
     <div className="toy-settings">
      <div className="toy-choice"><button aria-label="Předchozí pomocník" onClick={()=>load((toy.id+4)%5)}><ChevronLeft/></button>
       <b>{helpers[toy.id].title}<small>{toy.id+1} / 5</small></b><button aria-label="Další pomocník" onClick={()=>load((toy.id+1)%5)}><ChevronRight/></button></div>
      <p>{helpers[toy.id].desc}</p>
      {toy.sculpt?<div className="toy-ribbon">{dreamFriends.map((name,i)=>
       <button key={name} onClick={()=>load(i)} aria-pressed={i===toy.id} aria-label={helpers[i].title}><DreamIcon name={name}/></button>)}</div>:<>
      <div className="inks">{pigments.map((p,i)=><button key={i} aria-label={p.name} aria-pressed={toy.hue===i} onClick={()=>{edit({...toy,hue:i});dye('1');g.soundQueue.emit('construct',100+i);}} style={{background:p.hex}}>{toy.hue===i&&<Check/>}</button>)}</div>
      <div className="inlays">{['Zlato','Led','Mech'].map((m,i)=><button key={m} aria-pressed={toy.material===i} onClick={()=>{edit({...toy,material:i});dye('3');}}>{m}</button>)}<button aria-label="Původní tvar" onClick={()=>edit(figure(toy.id))}><RotateCcw/></button></div>
      <p>{tip||'Ťuknutím přidej nebo odeber kostku.'}</p></>}
      {detailed&&<button className="change-shape" onClick={()=>{edit({...toy,sculpt:!toy.sculpt});hint('');}}>{toy.sculpt?<><Boxes/> Upravit z kostek</>:<><Sparkles/> Pohádková podoba</>}</button>}
      <button className="make-live" disabled={!validFigure(toy)} onClick={awaken}><Heart fill="#ff4573"/> Vložit srdce a oživit</button>
      {book.current&&<button className="let-rest" onClick={()=>{book.active=-1;book.save();close();refresh();}}>Nechat pomocníka odpočívat</button>}
     </div>
    </div>}
    {page===1&&<><div className="magic-grid">{spells.map(([name,desc,,kind])=>
     <button key={kind} aria-label={name} disabled={g.inCave&&kind==='spring'} onClick={()=>{
      g.magic.chosen=kind;done();if(g.mode==='playing')g.magic.cast(g,kind);
     }}><SymbolTile kind={kind}/><b>{name}</b><small>{desc}</small></button>)}</div>
     <p>Vyber kouzlo. Příště ho najdeš vedle tlačítka Stavět.</p></>}
    {page===2&&<><div className="discovery">
     <strong>{book.count>=2?'Tajná komnata':'Pokladnice'} · {book.count} / 6</strong>
     {book.count>=2&&<Chamber game={g}/>}<p>{tip||(book.count===6?'Všechny krystaly už září!':'Kopni třikrát na stejném místě. Pak zkus nové políčko.')}</p>
     {book.room&&<button className="make-live" aria-label={book.loot&1?'Vylíhnout dráčka':'Otevřít truhlu'} onClick={()=>{
      const n=book.loot&1?2:1;
      if(!book.open(n))return;
      g.soundQueue.emit('treasure');
      if(n===2){
       done();g.magic.hatch=g.elapsed+g.portalTime;g.magic.birthday=g.magic.hatch+1.08;g.magic.nextAid=g.elapsed+2.6;
       g.say('Z vajíčka se líhne dráček!');
      }else hint('Máš zlato! Zkus z něj postavit hrad.');
      refresh();
     }}>{book.loot&1?<><DreamIcon name="egg"/> Vylíhnout dráčka</>:'🎁 Otevřít truhlu'}</button>}
     <div className="gems-grid">{finds.map(([name,desc],i)=><button key={name} aria-label={name} onClick={()=>hint(book.count>i?desc:'Prozkoumej další políčko.')}>{book.count>i?<DreamIcon name={treasures[i]}/>:<i style={{background:'#61557f'}}/>}{name}</button>)}</div>
     <small>{book.loot&1?'✓ Truhla':'Truhla za 2 nálezy'} · {book.loot&2?'✓ Dračí vejce':'Vejce za 4 nálezy'}</small>
    </div></>}
    {page===3&&<><div className="magic-grid home-grid">{homePlans.map(id=><button key={id} aria-label={plans[id].name} onClick={()=>plan(id)}><span>{plans[id].icon}</span><b>{plans[id].name}</b></button>)}</div>
     <button className="make-live" onClick={()=>{if(!home&&!g.enterBuild())return;close();g.leaveBuild();g.visitHome();refresh();}}>Projít se po louce <House/></button>
     <p>Tvůj domov v lese · {g.friends.size} druhů zvířátek</p></>}
    {page===4&&<>
     <p className="wonder-clue" role="status">{tip||(book.count===6?'Všechny stavby jsou tvoje! Vyber si jednu.':'Vyber si stavbu. Tři kopnutí na novém políčku odemknou další.')}</p>
     <div className="wonder-shelf">{wonderIds.map(id=>{
      const n=needed(id),locked=n>book.count;
      return <button key={id} aria-label={wonders[id].name} data-locked={locked} aria-description={locked?'Klepni pro nápovědu k odemčení.':undefined} onClick={()=>chooseWonder(id)}>
       <DreamIcon name={id}/><strong>{wonders[id].name}</strong>
       {locked&&<small><LockKeyhole size={13}/>{book.count}/{n}</small>}
      </button>;
     })}</div>
    </>}
    {book.error&&<p role="alert">Změny zůstanou jen v tomto okně.</p>}
   </div>
  </dialog>
 </>;
}
