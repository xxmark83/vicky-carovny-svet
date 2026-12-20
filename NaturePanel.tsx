import {Expeditions} from './ExpeditionPanel';
import {Compass} from 'lucide-react';
import {Listen} from './Listen';
import {FieldGuide} from './FieldGuide';
import {BookOpen,ChevronRight} from 'lucide-react';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Check,ChevronLeft,Leaf,Lightbulb,Settings2,Star,X} from 'lucide-react';
import {levels,charms,type Discovery,type Tier,type Outcome} from './discovery';
import {natureTrail,siteId,topics} from './nature';
import {natureCard} from './natureCards';
import {NatureArt} from './NatureArt';
import type {LevelId} from './levelConfig';
import './nature.css';

type Props={
 journal:Discovery; world:LevelId; start?:number; back?:()=>void;
 leave:()=>void;update:()=>void;note:(pitch:number)=>void;
};

function Question({id,world,journal,note,update,finish}:Props & {id:number;finish:()=>void}){
 const [tier]=useState(journal.nature.tier);
 const q=natureCard(id,tier),key=id*3+tier;
 const [miss,setMiss]=useState<number[]>([]);
 const [result,setResult]=useState<Outcome|'review'|null>(null);
 const [help,setHelp]=useState(journal.nature.hints.includes(key));
 const done=useRef(false);
 const heading=useRef<HTMLHeadingElement>(null);
 const next=useRef<HTMLButtonElement>(null);
 useLayoutEffect(()=>{if(result)next.current?.focus();else heading.current?.focus({preventScroll:true});},[result]);
 function showHint(){
  setHelp(true);
  journal.natureHint(id,tier);
  note(1);update();
 }
 function choose(index:number){
  if(done.current||miss.includes(index))return;
  if(index!==q.right){
   setMiss([...miss,index]);showHint();return;
  }
  done.current=true;
  const outcome=journal.finishNature(id,tier);
  setResult(outcome??'review');
  note(2);update();
 }
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!result&&/^(Digit|Numpad)[1-3]$/.test(e.code)){
    e.preventDefault();choose(Number(e.code.slice(-1))-1);
   }
  };
  window.addEventListener('keydown',key);
  return ()=>window.removeEventListener('keydown',key);
 });
 const found=result&&result!=='review'?result.unlocked:0;
 const name=topics[id].name;
 return <div className="nature-question">
  <div className="nature-picture">
   <NatureArt id={id} desert={world==='desert'} joy={!!result}/>
   <span>{name}</span>
  </div>
  <div className="nature-task">
   <div className="read-title"><h2 tabIndex={-1} ref={heading}>{result?'Přesně tak!':q.question}</h2><Listen clip={(result?'f':'q')+key}/></div>
   {result?<div className="nature-success">
    <p role="status">{q.fact}</p>
    <strong>{result==='review'?<><Check/> Už to víš!</>:<><Star fill="currentColor"/>{found?'Nový přívěsek – '+charms[found-1].name+'!':'Hvězda je tvoje!'}</>}</strong>
    <button className="dis-next" ref={next} onClick={finish}>Hotovo <Check/></button>
   </div>:<>
    <div className="nature-options">
     {q.options.map(({icon,label},i)=><button key={i} aria-keyshortcuts={String(i+1)} aria-label={label}
      className={help&&q.right===i?'clue':''} disabled={miss.includes(i)} onClick={()=>choose(i)}>
       <span aria-hidden="true">{icon}</span>{label}
     </button>)}
    </div>
    <div className="nature-actions">
     {help?<p role="status">Zkus obrázek, který září.</p>:
      <button onClick={showHint}><Lightbulb/> Nápověda</button>}
     <button onClick={finish}>Přeskočit</button>
    </div>
   </>}
  </div>
 </div>;
}

export function NaturePanel(props:Props){
 const {journal,world,start,leave,back,update}=props;
 const [id,choose]=useState(start);
 const [book,page]=useState<number>();
 const [trip,visit]=useState(false),[album,showAlbum]=useState(false);
 const [selected,pick]=useState<number>();
 const [settings,configure]=useState(false);
 const modal=useRef<HTMLDialogElement>(null);
 const head=useRef<HTMLHeadingElement>(null);
 const track=journal.nature;
 const list=natureTrail(world);
 const intro=world==='forest'?'Kouzelný les':'Zlatá poušť';
 function finish(){if(start!==undefined)leave();else choose(undefined);}
 function goBack(){if(settings)configure(false);else if(trip){
   if(selected!==undefined)pick(undefined);
   else if(album)showAlbum(false);
   else visit(false);
  }else if(id!==undefined)finish();else if(book!==undefined)page(undefined);else back?.();}
 useLayoutEffect(()=>{
  const el=modal.current!;
  el.showModal();
  return ()=>el.close();
 },[]);
 useLayoutEffect(()=>{
  modal.current?.scrollTo(0,0);
  if((id===undefined&&book===undefined)||settings)head.current?.focus({preventScroll:true});
  else modal.current?.querySelector<HTMLHeadingElement>('.nature-task h2')?.focus({preventScroll:true});
 },[id,settings,book,trip,album,selected]);
 return <dialog className="discovery nature-panel" ref={modal} aria-label="Objevy v přírodě"
  onCancel={e=>{e.preventDefault();goBack();}}>
  <header>
   <button aria-label={settings||trip?'Zpět':start!==undefined?'Zpět':book!==undefined&&id!==undefined?'Zpět do knihy':id!==undefined||book!==undefined?'Zpět k objevům':'Zpět k úlohám'} onClick={goBack}><ChevronLeft/></button>
   <strong><Star fill="currentColor"/>{journal.stars}</strong>
   <button aria-label="Nastavit poznávání přírody" aria-pressed={settings} onClick={()=>configure(!settings)}><Settings2/></button>
   <button aria-label="Zavřít objev" onClick={leave}><X/></button>
  </header>
  {settings?<section className="nature-setup">
   <h2 tabIndex={-1} ref={head}>Poznávání přírody</h2>
   <div className="dis-tiers">{levels.map((text,i)=><button key={text} aria-pressed={i===track.tier} onClick={()=>{journal.configure('nature',i as Tier,journal.auto);update();}}>{text}</button>)}</div>
   <button aria-pressed={journal.auto} onClick={()=>{journal.configure('nature',track.tier,!journal.auto);update();}}>Měnit obtížnost u všech úloh<b>{journal.auto?'Ano':'Ne'}</b></button>
   <button aria-pressed={track.offers} onClick={()=>{journal.setOffers(!track.offers);update();}}>Nabízet objevy při hraní<b>{track.offers?'Ano':'Ne'}</b></button>
   <button className="dis-next" onClick={()=>configure(false)}>Hotovo</button>
  </section>:trip?<Expeditions key={String(selected)} {...props} selected={selected} pick={pick} album={album} showAlbum={showAlbum} close={()=>pick(undefined)}/>:id===undefined&&book!==undefined?<FieldGuide id={book} turn={page} quiz={()=>choose(book)}/>:id===undefined?<section className="nature-trail">
   <small>{intro}</small><h2 ref={head} tabIndex={-1}>Objevy v přírodě</h2>
   <div>{list.map(tag=>{
    const i=siteId(tag),solved=track.done.includes(i*3+track.tier);
    return <button key={i} onClick={()=>choose(i)}><span aria-hidden="true">{topics[i].icon}</span>
     {tag}{solved?<Check aria-label="Vyřešeno"/>:<Leaf/>}</button>;
   })}
   <button className="open-guide" onClick={()=>page(0)}><BookOpen/> Kniha přírody <ChevronRight/></button></div>
   <button className="open-trips" onClick={()=>visit(true)}><Compass/> Výpravy a kartičky <ChevronRight/></button>
  </section>:<Question {...props} key={id} id={id} finish={finish}/>}
  {journal.temporary&&<p className="dis-warning">Hvězdy zůstanou jen do zavření hry.</p>}
 </dialog>;
}
