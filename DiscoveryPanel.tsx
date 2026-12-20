import {Listen} from './Listen';
import {useEffect,useRef,useState} from 'react';
import {Leaf} from 'lucide-react';
import {NaturePanel} from './NaturePanel';
import {ArrowRight,Check,ChevronLeft,FastForward,Lightbulb,Moon,PawPrint,Settings2,Star,Sun,X} from 'lucide-react';
import {charms,charmFor,levels,skillFor,type Discovery,type Puzzle,type Tier,type Outcome} from './discovery';
import type {LevelId} from './levelConfig';
import './discovery.css';

type Props={nature?:number;journal:Discovery;world:LevelId;leave:()=>void;update:()=>void;note:(pitch:number)=>void};
const emblems=[Moon,Sun,PawPrint];
const labels=['měsíc','slunce','tlapka'];

function Emblem({index}:{index:number}){
 const Icon=emblems[index];
 return <Icon aria-hidden="true" fill={charms[index].tint} color={charms[index].tint} strokeWidth={2}/>;
}

// A little paper theatre. No canvas or new render pass behind the modal.
function Night({desert,won}:{desert:boolean;won:boolean}){
 return <svg className="dis-night" viewBox="0 0 480 126" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path fill={desert?'#a56373':'#226272'} d="M0 43 27 23 79 46 163 75 225 68 302 37 353 56 411 17 480 32V126H0Z"/>
  <path fill={desert?'#d58861':'#124559'} d="M0 70Q70 26 172 76T361 67T480 64V126H0Z"/>
  {desert?<g fill="#673f61"><path d="M25 92V51Q25 37 34 47V64H43V51Q47 43 50 51V67Q50 73 35 73V95ZM445 86V43Q450 31 456 43V58H466V51Q471 42 474 51V60Q474 68 456 68V88Z"/></g>:
  <g fill="#082d40">{[16,62,107,345,385,432,473].map((x,i)=><path key={x} transform={'translate('+x+' '+[62,83,98,96,79,63,82][i]+')'} d="M0-51 18-21H10L25 1H14L33 24H-33L-14 1H-25L-10-21H-18Z"/>)}</g>}
  <path fill={desert?'#894652':'#0a5652'} d="M0 73Q101 95 197 84T392 79L480 66V126H0Z"/>
  <g className="dis-pup" transform="translate(240 81) scale(.79)">
   {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
    <path d="M-39-5Q-55-57-40-51L-10-29Z" fill="#abc2d7" stroke="#193855" strokeWidth="3"/>
    <path d="M-38-16-41-42-21-26Z" fill="#f3a899"/>
   </g>)}
   <path fill="#90abc7" d="M-42-3Q-42-35 0-35T42-3L49 10 41 9 44 17Q0 57-44 17L-41 9-49 10Z"/>
   <path fill="#fff1d2" d="M0 12Q-18-20-42-3L-48 12-36 11-43 18Q0 57 43 18L36 11 48 12 42-3Q18-20 0 12"/>
   {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
    <ellipse cx="27" cy="14" rx="8" ry="3.5" fill="#ffa59a"/>
    {won?<path d="M12 5Q17-5 24 5" strokeWidth="4" strokeLinecap="round" fill="none" stroke="#202040"/>:<><ellipse cx="18" cy="3" rx="5.5" ry="7" fill="#202040"/><circle cx="16" r="2" fill="white"/></>}
    <path d="M0 18Q6 26 11 18" fill="none" stroke="#493543" strokeLinecap="round" strokeWidth="2.5"/>
   </g>)}
   <path d="M-8 12C-8 7 8 7 8 12Q0 25-8 12" fill="#232342"/>
  </g>
  <path fill={desert?'#603448':'#0a332f'} d="M0 92Q120 97 202 108T480 87V126H0Z"/>
  {[210,270].map(x=><ellipse key={x} cx={x} cy="110" rx="11" ry="7" fill="#fff1d2"/>)}
 </svg>;
}

function Sky({q,hint,solved}:{q:Puzzle;hint:boolean;solved:boolean}){
 const pattern=q.skill==='pattern';
 const gap=q.gap,half=q.motif.length/2,paired=(gap+half)%q.motif.length;
 let number=0;
 return <div className={'dis-sky'+(pattern?' dunes':'')}>
  <Night desert={pattern} won={solved}/>
  {pattern?<div className="dis-pattern" role="img" aria-label={q.motif.map((v,i)=>(i===half?'Druhý řádek, ':'')+(i===gap&&!solved?'chybějící obrázek':labels[v])).join(', ')}>
   {[0,1].map(row=><div key={row}>{q.motif.slice(row*half,(row+1)*half).map((v,j)=>{
    const i=row*half+j;
    return <span key={i} className={i===gap?'gap':hint&&i===paired?'guide':''}>{i===gap&&!solved?'?':<Emblem index={v}/>}</span>;
   })}</div>)}
  </div>:<div className={'dis-stars groups-'+q.groups.length} role="img" aria-label={q.groups.map(n=>Array(n).fill('hvězda').join(', ')).join('. ')}>
   {q.groups.map((n,i)=><div className={'dis-flock size-'+n} key={i}>
    {Array.from({length:n},(_,j)=><span key={j}><Star aria-hidden="true" fill="currentColor"/>{hint&&<b>{++number}</b>}</span>)}
   </div>)}
  </div>}
  {solved&&<div className="dis-sparks" aria-hidden="true">{Array.from({length:8},(_,i)=><Star key={i} fill="currentColor"/>)}</div>}
 </div>;
}

export default function DiscoveryPanel(props:Props){
 const [trail,open]=useState(false);
 if(trail||props.nature!==undefined)return <NaturePanel {...props} start={props.nature} back={()=>open(false)}/>;
 return <PuzzlePanel {...props} explore={()=>open(true)}/>;
}
function PuzzlePanel({journal,world,leave,update,note,explore}:Props&{explore:()=>void}){
 const skill=skillFor(world),forest=skill==='count';
 const modal=useRef<HTMLDialogElement>(null),head=useRef<HTMLHeadingElement>(null);
 const [settings,showSettings]=useState(false);
 const [q,setQ]=useState(()=>journal.puzzle(skill));
 const [won,setWon]=useState<Outcome|null>(null);
 const [,paint]=useState(0);
 const track=journal.track(skill),earned=charmFor(journal.stars),target=charms[earned];
 const hint=!won&&track.hint;
 const picked=useRef(false);
 useEffect(()=>{
  const el=modal.current!;
  el.showModal();
  return ()=>el.close();
 },[]);
 useEffect(()=>{
  modal.current?.scrollTo(0,0);
  head.current?.focus({preventScroll:true});
 },[q,settings,won]);
 function refresh(){paint(x=>x+1);update();}
 function close(){modal.current?.close();}
 function another(){
  if(!won)journal.skip(q);
  setQ(journal.puzzle(skill));setWon(null);picked.current=false;refresh();
 }
 function choose(index:number){
  if(won||picked.current)return;
  const result=journal.answer(q,index);
  if(result){picked.current=true;setWon(result);note(2);}
  else note(0);
  refresh();
 }
 function setTier(tier:Tier){
  if(tier===track.tier)return;
  journal.configure(skill,tier,journal.auto);
  setQ(journal.puzzle(skill));setWon(null);picked.current=false;refresh();
 }
 const title=settings?'Kouzelné poznávání':won?'Výborně!':forest?'Kolik hvězd září?':'Co patří místo otazníku?';
 const tip=forest?q.tier===0?'Spočítej velké hvězdy na obloze.':q.tier===1?'Sečti obě skupiny.':'V každé skupině je stejně hvězd.':
  'Oba řádky mají být stejné.';
 const helped=forest?'Vlk ti hvězdy očísloval.':'Chybí '+labels[q.answer]+'. Zkus vybrat stejný obrázek.';
 const solution=forest?(q.tier===0?'Počet hvězd je '+q.answer+'.':q.tier===1?q.groups.join(' + ')+' = '+q.answer:q.groups.length+' × '+q.groups[0]+' = '+q.answer):'Oba řádky jsou stejné!';
 return <dialog className="discovery" ref={modal} aria-label="Kouzelné poznávání" onClose={leave}
  onCancel={e=>{if(settings){e.preventDefault();showSettings(false);}}}>
  <div className="dis-inner">
   <header>
    <button aria-label={settings?'Zpět k úloze':'Obtížnost a odměny'} onClick={()=>showSettings(!settings)}>{settings?<ChevronLeft/>:<Settings2/>}</button>
    <strong><Star fill="currentColor"/>{journal.stars}<span className="dis-tally"> {journal.stars===1?'hvězda':journal.stars>=2&&journal.stars<=4?'hvězdy':'hvězd'}</span></strong>
    {!settings&&<button className="nature-open" onClick={explore}><Leaf/>Příroda</button>}
    <button aria-label="Zavřít poznávání"  onClick={close}><X/></button>
   </header>
   <div className="dis-heading"><small>{forest?'Kouzelný les · Počítání':'Zlatá poušť · Vzory'}</small>
    <div className="read-title"><h2 tabIndex={-1} ref={head}>{title}</h2>
     {!settings&&!won&&<Listen key={q.id} clip={forest?'c'+q.tier:'p'}/>}
    </div></div>
   {settings?<section className="dis-setup">
    <strong>Obtížnost pro {forest?'počítání':'vzory'}</strong>
    <div className="dis-tiers">{levels.map((text,i)=><button key={text} aria-pressed={i===track.tier} onClick={()=>setTier(i as Tier)}>{text}</button>)}</div>
    <button className="dis-auto" aria-pressed={journal.auto} onClick={()=>{journal.configure(skill,track.tier,!journal.auto);refresh();}}>
     <span>Přizpůsobovat všechny úlohy</span><b>{journal.auto?'Ano':'Ne'}</b></button>
    <p>{journal.auto?'Třikrát za sebou bez pomoci? Zkusíš vyšší stupeň. Dvakrát s pomocí? Vrátíš se o stupeň níž.':'Obtížnost všech úloh si teď volíš ručně.'}</p>
    <strong>Přívěsky pro vlka</strong>
    <div className="dis-charms">{charms.map((c,i)=><div key={c.name} className={i<earned?'earned':''}><Emblem index={i}/>{c.name}<span>{i<earned?<Check/>:<>{c.stars}<Star fill="currentColor"/></>}</span></div>)}</div>
    {earned>0&&<button className="dis-auto" aria-pressed={journal.wear} onClick={()=>{journal.setWear(!journal.wear);refresh();}}>Vlk nosí přívěsek<b>{journal.wear?'Ano':'Ne'}</b></button>}
    <button className="dis-next" onClick={()=>showSettings(false)}>Zpět k úloze</button>
   </section>:<>
    <Sky q={q} hint={hint} solved={!!won}/>
    <div className="dis-play">
     <p role="status">{won?solution:hint?helped:tip}</p>
     {won?<div className="dis-win">
      <strong><Star fill="currentColor"/>{won.unlocked?'Nový přívěsek – '+charms[won.unlocked-1].name+'!':'Hvězda je tvoje!'}</strong>
      <button className="dis-next" onClick={another}>Další úloha <ArrowRight/></button>
      <button className="dis-end" onClick={close}>Hotovo</button>
     </div>:<>
      <div className="dis-choices">{q.options.map((v,i)=>
       <button key={i} disabled={track.missed.includes(i)} aria-label={forest?String(v):labels[v]} onClick={()=>choose(i)}>
        {forest?v:<Emblem index={v}/>}
       </button>)}</div>
      <div className="dis-tools">
       <button disabled={hint} onClick={()=>{journal.hint(q);note(1);refresh();}}><Lightbulb/> Nápověda</button>
       <button onClick={another}><FastForward/> Přeskočit</button>
      </div>
     </>}
    </div>
    <button className="dis-path" onClick={()=>showSettings(true)}>
     <Emblem index={Math.min(earned,2)}/>
     {target?<><span>{target.name} pro vlka</span><progress aria-label={target.name} max={target.stars} value={journal.stars}/><b>{journal.stars}/{target.stars}</b></>:
      <span>Všechny přívěsky jsou tvoje!</span>}
    </button>
   </>}
   {journal.temporary&&<p className="dis-warning">Hvězdy zůstanou jen do zavření hry.</p>}
  </div>
 </dialog>;
}
