import {ChevronLeft,ChevronRight,BookOpen} from 'lucide-react';
import {useLayoutEffect,useRef} from 'react';
import {topics} from './nature';
import {natureCard} from './natureCards';
import {NatureArt} from './NatureArt';
import {Listen} from './Listen';

export function FieldGuide({id,turn,quiz}:{id:number;turn:(id:number)=>void;quiz:()=>void}){
 const title=useRef<HTMLHeadingElement>(null);
 useLayoutEffect(()=>{title.current?.focus({preventScroll:true});},[id]);
 const name=id===2?'Voda':topics[id].name;
 return <section className="field-guide">
  <div className="guide-page">
   <nav aria-label="Listovat knihou">
    <button aria-label="Předchozí stránka" onClick={()=>turn((id+topics.length-1)%topics.length)}><ChevronLeft/></button>
    <h2 tabIndex={-1} ref={title}>{name}<small><BookOpen/> {id+1} / {topics.length}</small></h2>
    <button aria-label="Další stránka" onClick={()=>turn((id+1)%topics.length)}><ChevronRight/></button>
   </nav>
   <div className="nature-picture"><NatureArt id={id} desert={[7,8,9,14,16].includes(id)} joy/></div>
   <select aria-label="Obsah knihy" value={id} onChange={e=>turn(Number(e.target.value))}>
    {topics.map((item,i)=><option value={i} key={i}>{item.icon} {i===2?'Voda':item.name}</option>)}
   </select>
  </div>
  <div className="guide-text">
   {([0,1,2] as const).map(tier=><div key={id*3+tier}>
    <p>{natureCard(id,tier).fact}</p>
    <Listen clip={'f'+(id*3+tier)} label={'Přečíst zajímavost '+(tier+1)}/>
   </div>)}
   <button className="dis-next" onClick={quiz}>Zkusit otázku <ChevronRight/></button>
  </div>
 </section>;
}
