import {useState,useRef,useContext} from 'react';
import {X,BookOpen,ChevronRight} from 'lucide-react';
import {levels,type Tier} from './discovery';
import {goals} from './buildPuzzles';
import {topics} from './nature';
import {Learning} from './Listen';

export function FamilyProgress({refresh}:{refresh:()=>void}){
 const {journal:d}=useContext(Learning)!;
 const modal=useRef<HTMLDialogElement>(null);
 const [showing,show]=useState(false);
 const n=d.nature;
 const found=topics.filter((_,i)=>d.studied(i)).length;
 const free=d.design.done.length;
 const next=found===0?'Pohlaďte v lese vlka a zkuste spolu zjistit, jak se vlci domlouvají.':
  !free?'Ve stavění vyzkoušejte věž. Kolik kostek by měla dvakrát vyšší věž?':
  'Zkuste z kostek postavit vlastní vzor ze dvou barev. Kdo uhodne, která barva bude další?';
 return <>
  <button className="fold-family" onClick={()=>{show(true);modal.current?.showModal();}}><BookOpen/> Pro rodiče <ChevronRight/></button>
  <dialog className="family-box progress-box" ref={modal} aria-label="Pro rodiče" onClick={e=>{e.stopPropagation();if(e.target===modal.current)modal.current.close();}} onClose={()=>show(false)}>
   {showing&&<div>
    <header><strong>Pro rodiče</strong><button aria-label="Zavřít přehled" onClick={()=>modal.current?.close()}><X/></button></header>
    <p>Společné výsledky všech hráčů v tomto prohlížeči. Všechny úlohy jsou dobrovolné.</p>
    <details>
     <summary>Soukromí, uložená hra a klidné efekty</summary>
     <p>Postup, stavby, výsledky a nastavení zůstávají v tomto prohlížeči. Účet ani jméno dítěte nejsou potřeba. Na sdíleném zařízení mohou ostatní na hru navázat.</p>
     <p>Pro úplný výmaz zavřete hru a v nastavení prohlížeče odstraňte data tohoto webu. Přijdete také o uložené stavby a offline obsah. Stažené soubory smažte zvlášť.</p>
     <p>Hrajte společně a dělejte přestávky. V Nastavení otevřete Podrobnosti a zapněte Klidné efekty. Při nepohodlí hru přerušte.</p>
     <p>© 2026 Marek Baláž · Vikoušek a kouzelný svět</p>
    </details>
    <section className="progress-table">
     <div><b>Úlohy</b><span>Bez pomoci</span><span>S pomocí</span></div>
     {(['count','pattern','nature'] as const).map((skill,i)=>{
      const t=skill==='nature'?n:d.track(skill);
      const total='solved' in t?t.solved:t.done.length;
      const alone='independent' in t?t.independent:total-t.helped.length;
      const name=['Počítání','Vzory','Příroda'][i];
      return <div key={skill}>
       <label>{name}
        <select aria-label={'Obtížnost – '+name} value={t.tier} onChange={e=>{d.configure(skill,Number(e.target.value) as Tier,d.auto);refresh();}}>
         {levels.map((level,j)=><option key={level} value={j}>{level}</option>)}
        </select>
       </label>
       <b>{alone}</b><b>{total-alone}</b>
      </div>;
     })}
     <div><b>Výpravy</b><b>{d.trips.done.length-d.trips.helped.length}</b><b>{d.trips.helped.length}</b></div>
    </section>
    <p>Pomoc znamená nápovědu nebo další pokus. U přírody a výprav se počítá jen první řešení.</p>
    <div className="family-stats">
     <span>Témata přírody <b>{found} / {topics.length}</b></span>
     <span>Stavební výzvy <b>{free} / {goals.length}</b></span>
    </div>
    <p>Ve hře se objevilo <b>{d.observed.filter(id=>id<10).length} z 5</b> situací v přírodě a u mostu. Při volném stavění hra rozpoznala <b>{d.observed.filter(id=>id>=10).length} z 8</b> tvarů a vzorů. Tyto objevy se nepočítají jako vyřešené úlohy.</p>
    <p>Počet výprav se známým tématem zvládnutých napoprvé při dalším spuštění hry je <b>{d.trips.applied.length}</b>. Zkuste se dítěte zeptat, proč zvolilo danou odpověď.</p>
    <button aria-pressed={d.auto} onClick={()=>{d.configure('nature',n.tier,!d.auto);refresh();}}>Měnit obtížnost podle výsledků <b>{d.auto?'Ano':'Ne'}</b></button>
    <button aria-pressed={n.offers} onClick={()=>{d.setOffers(!n.offers);refresh();}}>Nabízet objevy během hry <b>{n.offers?'Ano':'Ne'}</b></button>
    <p className="family-tip"><b>Tip na společnou hru</b>{next}</p>
    {d.temporary&&<p role="status">Prohlížeč teď neukládá výsledky natrvalo.</p>}
   </div>}
  </dialog>
 </>;
}
