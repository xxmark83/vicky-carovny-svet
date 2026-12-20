// The same status exists before the application bundle and during level changes.
// Only advance on real lifecycle events. Steps do not estimate download time.
const boot=typeof document==='undefined'?null:document.getElementById('boot');
function stage(step:2|3|4,text:string){
 if(!boot?.isConnected)return;
 boot.dataset.step=String(step);
 boot.querySelector('#stage')!.textContent=' · '+step+' ze 4';
 boot.querySelector('#activity')!.textContent=text;
}
export function beginLoading(desert:boolean,entering:boolean,calm:boolean){
 if(!boot)return;
 if(!boot.isConnected)document.body.prepend(boot);
 const root=document.getElementById('root');
 if(root)root.inert=true;
 boot.classList.toggle('calm',calm);
 boot.classList.toggle('entering',entering);
 if(entering)stage(4,'Vyrážíme…');
 else stage(2,desert?'Chystám poušť…':'Chystám les…');
}
export function worldStage(){stage(3,'Stavím svět…');}
export function lightStage(){stage(4,'Rozsvěcím světla…');}
export function finishLoading(){
 if(!boot?.isConnected)return;
 boot.remove();
 const root=document.getElementById('root');
 if(root)root.inert=false;
}
