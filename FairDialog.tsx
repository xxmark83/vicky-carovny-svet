import {useEffect,useRef} from 'react';
import {X,Star} from 'lucide-react';
import type {Game} from './game';
import {stalls} from './lanternFair';
import './fair.css';

const art={
 'Rohlíček':<g stroke="#984528" fill="#ed943b">
  <path d="M12 72Q-3 27 35 23L40 52Q21 55 12 72ZM84 72Q99 27 61 23L56 52Q75 55 84 72Z"/>
  <path d="M18 37Q17 19 39 21L44 51L25 57Z M78 37Q79 19 57 21L52 51L71 57Z" fill="#ffc15c"/>
  <path d="M28 24Q48 12 68 24L59 52Q48 49 37 52Z" fill="#ffae3c"/>
  <path d="M39 28Q49 24 57 28M25 35L27 32M71 35L69 32" stroke="#ffe597" fill="none" strokeWidth="5"/>
 </g>,
 'Květina':<g stroke="#783547">
  <path d="M47 48V83 M47 74Q23 77 19 58Q41 55 47 74M47 81Q49 60 76 63Q72 82 47 81" fill="#65b16c" stroke="#35653c"/>
  {[0,60,120,180,240,300].map(a=><ellipse key={a} cx="47" cy="21" rx="13" ry="15" fill="#f983a2" transform={'rotate('+a+' 47 37)'}/>)}
  <circle cx="47" cy="37" r="13" fill="#ffcb52"/><circle cx="43" cy="33" r="4" fill="#fff3ac" stroke="none"/>
 </g>,
 'Rybka':<g stroke="#1b525b" fill="#38b9bc">
  <path d="M37 34Q54 4 65 34 M35 54Q46 88 61 60M32 46L9 29Q17 48 9 66Z" fill="#f2a452"/>
  <path d="M25 47Q55 6 88 47Q60 89 25 47Z"/>
  <path d="M62 29Q52 48 62 65Q79 61 88 47Q76 32 62 29Z" fill="#ffcd73"/>
  <circle cx="70" cy="44" r="4.3" fill="#103f46"/><path d="M36 42L45 47L36 53M45 39L52 44L45 50" fill="none" stroke="#96eede"/>
 </g>,
 'Nit':<g stroke="#783047" transform="rotate(18 48 48)">
  <path d="M36 70Q55 54 74 68Q97 92 65 82" stroke="#b94b7b" fill="none"/>
  <rect x="28" y="24" width="40" height="48" rx="6" fill="#ea6997"/>
  <path d="M30 43L66 34M30 55L66 46M30 66L66 58" stroke="#ffbad6" fill="none"/>
  {[14,68].map(y=><rect key={y} x="20" y={y} width="56" height="13" rx="6" fill="#ffbc5f"/>)}
  <path d="M43 14V9H53V14" fill="#ffde86"/>
 </g>
};
const choices:(keyof typeof art)[][]=[
 ['Květina','Rohlíček','Nit'],['Nit','Rohlíček','Rybka'],
 ['Květina','Rybka','Rohlíček'],['Rybka','Květina','Nit']
];

export function FairDialog({game,refresh}:{game:Game;refresh:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const fair=game.fair,i=fair.active,p=stalls[i],solved=fair.stars.has(i);
 useEffect(()=>{
  const dialog=ref.current!;
  dialog.showModal();
  dialog.querySelector<HTMLButtonElement>('.fair-choices button')?.focus();
  return ()=>dialog.close();
 },[]);
 function close(){fair.close(game);refresh();}
 function choose(j:number){fair.choose(game,j);refresh();}
 return <dialog ref={ref} className="fair-dialog" aria-labelledby="trader" aria-describedby="riddle" onCancel={e=>{e.preventDefault();close();}}>
  <header>
   <div className="fair-progress" aria-label={fair.stars.size+' ze čtyř lampionů'}>
    {stalls.map((_,k)=><Star key={k} size={19} color={fair.stars.has(k)?'#ffdc74':'#96bbaa'} fill={fair.stars.has(k)?'#ffcb48':'none'}/>)}
   </div>
   <button type="button" className="fair-close" aria-label="Odejít ze stánku" onClick={close}><X size={20}/></button>
   <small>SLAVNOST LAMPIONŮ</small><h2 id="trader">{p.name}</h2>
  </header>
  <p id="riddle">{fair.question}</p>
  <div className="fair-choices">
   {choices[i].map((name,j)=>solved&&j!==p.answer?null:
    <button type="button" key={name} onClick={()=>choose(j)} className={j===fair.missed?'retry':''}>
     <svg aria-hidden="true" viewBox="0 0 96 96" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{art[name]}</svg>
     <span>{solved?'Vypustit lampiony':name}</span>
    </button>)}
  </div>
  <footer aria-live="polite">{fair.missed>=0?p.hint:fair.complete?'Královna světlušek už je s tebou.':solved?
   'Na mapě najdeš další stánky u domečků.':'Vyber obrázek. Můžeš to zkusit víckrát.'}</footer>
 </dialog>;
}
