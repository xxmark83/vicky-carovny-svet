import {useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeftRight,Check,Star} from 'lucide-react';
import type {Discovery,Tier} from './discovery';
import {bonuses,journeyChoices,journeyIds,journeys} from './expeditions';
import {natureCard} from './natureCards';
import {topics} from './nature';
import {NatureArt} from './NatureArt';
import {Listen} from './Listen';
import type {LevelId} from './levelConfig';
import './expeditions.css';

type Props={journal:Discovery;world:LevelId;note:(pitch:number)=>void;update:()=>void;
 selected?:number;pick:(id?:number)=>void;album:boolean;showAlbum:(on:boolean)=>void;close:()=>void};
const golden=(id:number)=>id>=journeys.length;
function details(id:number){
 const [title,fact]=golden(id)?bonuses[id-journeys.length]:[journeys[id][1],journeys[id][2]] as const;
 const topic=Math.floor(fact/3);
 return {title,topic,fact,icon:topics[topic].icon,text:natureCard(topic,fact%3 as Tier).fact};
}

function Card({id,back}:{id:number;back:()=>void}){
 const {title,topic,icon,text,fact}=details(id);
 const [flipped,turn]=useState(false);
 const rare=golden(id);
 return <section className={'souvenir'+(rare?' rare':'')}>
  <button className="flip-card" onClick={()=>turn(!flipped)} aria-label={'Otočit kartu – '+title+(flipped?'. '+text:'')} aria-pressed={flipped}>
   <span className="card-sides">
    <span className="face front"><small>{rare?'Zlatá karta':'Karta z výpravy'} · {id+1}/30</small>
     <NatureArt id={topic} desert={rare?id>=25:id>=10} joy/>
     <b>{title}</b><span><ArrowLeftRight/> Otočit</span>
    </span>
    <span className="face reverse"><b>{icon} {title}</b><span>{text}</span><ArrowLeftRight/></span>
   </span>
  </button>
  <div><Listen clip={'f'+fact} label="Přečíst zajímavost z karty"/><button className="dis-next" onClick={back}>Hotovo <Check/></button></div>
 </section>;
}
export function Expeditions({journal:d,world,note,update,selected:id,pick,album,showAlbum,close}:Props){
 const [miss,setMiss]=useState<number[]>([]);
 const [reward,setReward]=useState(false);
 const [finished,finish]=useState<number[]>([]);
 const head=useRef<HTMLHeadingElement>(null);
 useLayoutEffect(()=>{head.current?.focus({preventScroll:true});},[id,album]);
 const cards=d.cards;
 if(finished.length>0)return <div aria-live="polite"><h2>Výprava se povedla! {reward?' +1 ★':''}</h2>
  <Card key={finished[0]} id={finished[0]} back={()=>{if(finished.length>1){setReward(false);finish(finished.slice(1));}else close();}}/></div>;
 if(id!==undefined){
  if(album)return <Card id={id} back={close}/>;
  const {task,options,right}=journeyChoices(id);
  const [topic,name]=journeys[id];
  function choose(index:number){
   if(id===undefined||miss.includes(index))return;
   if(index!==right){d.tripHint(id);setMiss([...miss,index]);note(1);}
   else{
    const first=d.finishTrip(id);
    setReward(first);finish(first?d.cards.filter(k=>!cards.includes(k)):[id]);
    note(2);
   }
   update();
  }
  return <section className="nature-question">
   <div className="nature-picture"><NatureArt id={topic} joy={false} desert={world==='desert'}/><span>{name}</span></div>
   <div className="nature-task">
    <div className="read-title"><h2 ref={head} tabIndex={-1}>{task}</h2><Listen clip={'m'+id}/></div>
    <div className="nature-options">{options.map(({icon,label},i)=><button key={i} onClick={()=>choose(i)} disabled={miss.includes(i)}
     className={(miss.length||d.trips.hints.includes(id))&&right===i?'clue':''}><span>{icon}</span>{label}</button>)}</div>
    <div className="nature-actions"><button onClick={close}>Zkusit jindy</button></div>
   </div>
  </section>;
 }
 const list=journeyIds(world);
 return <section className="trip-book">
  <h2 tabIndex={-1} ref={head}>{album?'Moje kartičky · '+cards.length+'/30':world==='forest'?'Výpravy do lesa':'Výpravy do pouště'}</h2>
  <button className="dis-next" onClick={()=>showAlbum(!album)}>{album?'Zpět na výpravy':'Moje kartičky · '+cards.length+'/30'}</button>
  {album?<>
   <p>Za dvojici výprav získáš i zlatou kartu.</p>
   <div className="card-rack">{Array.from({length:30},(_,i)=>{
    const owned=cards.includes(i),info=details(i);
    return <button key={i} disabled={!owned} aria-label={info.title+(owned?'':' – nezískaná')} onClick={()=>pick(i)} className={golden(i)?'gold':''}>
     {owned?info.icon:golden(i)?<Star/>:i+1}
    </button>;
   })}</div>
  </>:<>
   <p>Pomoz kamarádům a sbírej kartičky.</p>
   <div className="trip-path">{list.map(i=><button key={i} onClick={()=>pick(i)}>
    <span>{details(i).icon}</span>{journeys[i][1]}{cards.includes(i)&&<Check aria-label="Splněno"/>}
   </button>)}</div>
  </>}
 </section>;
}
