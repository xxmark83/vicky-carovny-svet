import {useEffect,useRef,useState} from 'react';
import {CheckCircle2,Download,FileDown,WifiOff,X} from 'lucide-react';

type Status='idle'|'loading'|'ready'|'missing'|'failed';
const supported=window.isSecureContext&&'serviceWorker' in navigator&&'caches' in window;

export function OfflineGame(){
 const modal=useRef<HTMLDialogElement>(null);
 const [state,setState]=useState<Status>('idle');
 const [percent,setPercent]=useState(0);
 const [online,setOnline]=useState(navigator.onLine);
 const ready=state==='ready',busy=state==='loading';
 function inspect(){if(supported)navigator.serviceWorker.controller?.postMessage('vikousek-status');}
 useEffect(()=>{
  const connection=()=>setOnline(navigator.onLine);
  function message(e:MessageEvent){
   const data=e.data;
   if(data?.kind!=='vikousek-pack')return;
   setState(data.state);
   setPercent(Math.min(99,Math.floor(100*data.bytes/data.total)));
  }
  window.addEventListener('online',connection);
  window.addEventListener('offline',connection);
  if(supported){
   navigator.serviceWorker.addEventListener('message',message);
   inspect();
  }
  return ()=>{
   window.removeEventListener('online',connection);
   window.removeEventListener('offline',connection);
   if(supported)navigator.serviceWorker.removeEventListener('message',message);
  };
 },[]);
 async function save(){
  setPercent(0);
  setState('loading');
  try{
   void navigator.storage?.persist?.().catch(()=>false);
   const worker=navigator.serviceWorker.controller;
   if(worker){worker.postMessage('vikousek-repair');return;}
   const reg=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
   const pending=reg.installing;
   if(pending){
    pending.addEventListener('statechange',()=>{
     if(pending.state==='redundant')setState('failed');
    });
   }else if(reg.active)reg.active.postMessage('vikousek-status');
   else setState('failed');
  }catch{setState('failed');}
 }
 return <>
  <button className="offline-open" aria-haspopup="dialog" onClick={()=>{
   if(!busy)inspect();
   modal.current?.showModal();
  }}>
   {ready?<CheckCircle2/>:<Download/>}
   {ready?'Připraveno offline':busy?'Stahování · '+percent+' %':'Stáhnout hru offline'}
  </button>
  <dialog ref={modal} className="offline-panel" aria-labelledby="pack-title" onKeyDown={e=>e.stopPropagation()}>
   <button className="offline-close" aria-label="Zavřít" onClick={()=>modal.current?.close()}><X/></button>
   <WifiOff size={28} aria-hidden="true"/>
   <h2 id="pack-title">Hraj i bez internetu</h2>
   <p>Kouzelný les, Zlatá poušť, louka i všechny nahrané hlasy v jednom balíčku.</p>
   {supported&&<>
    <div role="status" className="pack-status">
     {ready&&<><b><CheckCircle2 size={20}/> Hra je uložená</b>Otevři tuto adresu ve stejném prohlížeči. Smazáním dat webu přijdeš i o uloženou hru.</>}
     {busy&&<>Stahuji hru · {percent} %<progress value={percent} max={100}/>Nech tuto stránku otevřenou.</>}
     {state==='failed'&&'Stažení se nezdařilo. Zkontroluj připojení a volné místo.'}
     {state==='missing'&&'Část hry chybí. Připoj se a doplň soubory.'}
     {!online&&!ready&&!busy&&' Pro stažení potřebuješ internet.'}
    </div>
    {!ready&&!busy&&<button className="offline-save" disabled={!online} onClick={save}><Download size={19}/>{state==='idle'?'Uložit do zařízení · 15 MB':'Stáhnout znovu'}</button>}
    <p className="pack-hint">Na telefonu přidej hru na plochu přes nabídku prohlížeče nebo Sdílet. Potom ji otevři z ikony a ověř, že je uložená.</p>
   </>}
   {!supported&&<p>Tento prohlížeč nepodporuje offline úložiště. Na počítači můžeš použít soubor níže.</p>}
   {online?<a href="/vikousek-offline.html" download="vikousek-offline.html" className="offline-file"><FileDown size={20}/>Stáhnout soubor pro počítač</a>:
    <b>Pro stažení souboru se připoj k internetu.</b>}
   <p className="pack-hint">Soubor HTML otevři v prohlížeči. Herní postup z webu se do něj nepřenáší.</p>
  </dialog>
 </>;
}
