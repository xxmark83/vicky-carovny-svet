import {createPortal} from 'react-dom';
import {useMemo,useRef,useState} from 'react';
import {Box,Brush,Check,PaintBucket,Music2,Square,X} from 'lucide-react';
import {finishId,hue,pattern,patterns,pigments,finishColor,musical,noteCode,type PaintMode} from './paint';
import type {Game} from './game';
import './paint.css';

const modes=[['place','Kostka',Box],['brush','Štětec',Brush],['bucket','Kbelík',PaintBucket]] as const;
const tips={
 place:'Polož novou barevnou kostku.',
 brush:'Přebarvi jednu kostku.',
 bucket:'Přebarvi spojené kostky stejného druhu i barvy.'
};
const stamps=['M5 5h14v14H5z M8 8v8h8V8z','M12 21 3 12V6H6V3H10V6H14V3H18V6H21V12Z','M12 1 15 8 23 9 17 15 19 23 12 19 5 23 7 15 1 9 9 8Z','M8 5 21 2V16H20V18H15V16H14V13H16V12H19V7L10 9V19H9V21H4V20H3V17H4V15H8Z'];
function PaintCube({id}:{id:number}){
 return <svg viewBox="0 0 64 66" className="paint-cube" aria-hidden="true">
  <path d="M3 16 32 3 61 16V50L32 63 3 50Z" fill={finishColor(id)} stroke="#4a253f" strokeWidth="3" strokeLinejoin="round"/>
  <path d="M4 16 32 4 60 16 32 28Z" fill="#fff" opacity=".39"/>
  <path d="M32 29 60 16V49L32 62Z" fill="#340f46" opacity=".25"/>
  <path d="M5 17 32 29V60M32 29 59 17" stroke="#fff9cd" fill="none" strokeWidth="2" opacity=".8"/>
  <path d="M12 15 30 7 37 10" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity=".85"/>
  {[1,-1].map(n=><g key={n} transform={n===1?'matrix(.93 .41 0 1 7 22)':'matrix(.93 -.41 0 1 35 32)'}>
   <path d={stamps[pattern(id)]} fill="#fffce1" stroke="#733850" strokeWidth=".7" fillRule="evenodd"/>
  </g>)}
 </svg>;
}

type Props={game:Game;meadow?:boolean;refresh:()=>void};
export function PaintBox({game,meadow=false,refresh}:Props){
 const c=game.craft,b=game.build,state=meadow?b:c;
 const dialog=useRef<HTMLDialogElement>(null);
 const [id,setId]=useState(state.dye),[mode,setMode]=useState<PaintMode>('place');
 const open=()=>{setId(state.dye);setMode(state.paint??'place');dialog.current?.showModal();};
 const swatch=(n:number)=>{setId(n);game.soundQueue.emit('construct',noteCode(n));};
 function apply(){
  if(meadow){
   b.selectPiece(3);if(mode!=='place')b.brush='block';b.inspiration=false;
  }else{
   const tool=mode==='place'&&c.tool!=='plan'?c.tool:'block';
   c.resetTool(tool);c.selected=3;
  }
  state.dye=id;state.paint=mode;state.notice=pattern(id)===3&&mode==='place'?'Polož noty a přehraj si je!':tips[mode];
  dialog.current?.close();refresh();
 }
 return <>
  <button className="paint-open" aria-label="Barvy a vzory" aria-haspopup="dialog" aria-pressed={!!state.paint} onClick={open}>
   {state.paint?<PaintCube id={state.dye}/>:<span aria-hidden="true" className="paint-wheel"/>}
   <small>{state.paint&&state.paint!=='place'?modes.find(([m])=>m===state.paint)?.[1]:'Barvy'}</small>
  </button>
  {createPortal(<dialog ref={dialog} className="paint-dialog" aria-label="Barvy a vzory" onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>
   <div className="paint-inner">
    <div className="paint-title"><PaintCube id={id}/><div><strong>Barvy a vzory</strong><small>{pigments[hue(id)].name} · {patterns[pattern(id)]}</small></div>
     <button aria-label="Zavřít barvy" onClick={()=>dialog.current?.close()}><X/></button>
    </div>
    <div className="paint-swatches" role="group" aria-label="Barva">
     {pigments.map((p,i)=><button key={p.name} aria-label={p.name} aria-pressed={hue(id)===i} onClick={()=>swatch(finishId(pattern(id),i))}>
      <i style={{backgroundColor:p.hex}}>{hue(id)===i&&<Check strokeWidth={4}/>}</i></button>)}
    </div>
    <div className="paint-stamps" role="group" aria-label="Vzor">
     {patterns.map((name,i)=><button key={name} aria-pressed={pattern(id)===i} onClick={()=>swatch(finishId(i,hue(id)))}><PaintCube id={finishId(i,hue(id))}/>{name}</button>)}
    </div>
    <div className="paint-modes" role="group" aria-label="Jak malovat">
     {modes.map(([value,name,Icon])=><button key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}><Icon/>{name}</button>)}
    </div>
    <p>{pattern(id)===3&&mode==='place'?'Každá barva hraje jiný tón.':tips[mode]}</p>
    <button className="paint-apply" onClick={apply}><Check strokeWidth={3}/> {mode==='place'?'Stavět':mode==='brush'?'Malovat':'Vybarvit'}</button>
   </div>
  </dialog>,document.querySelector('.app')??document.body)}
 </>;
}

export function PlayKeys({game,meadow=false,refresh}:Props){
 const state=meadow?game.build:game.craft;
 const cells=meadow?game.build.cells:game.craft.field(game).cells;
 const hasKeys=useMemo(()=>cells.some(musical),[cells]);
 if(!hasKeys)return null;
 const play=state.music.playing;
 return <button className="play-keys" aria-label={play?'Zastavit melodii':'Přehrát melodii'} onClick={()=>{
  if(play)state.music.stop();else state.music.start(cells);
  refresh();
 }}>{play?<Square fill="currentColor"/>:<Music2/>}{play?'Stop':'Přehrát'}</button>;
}
