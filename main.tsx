import { createRoot } from 'react-dom/client';
import {finishLoading} from './loading';
import App from './App';
// The recovery link loads the live build even under a legacy cache-first
// worker. Refresh an existing offline install without enabling one by default.
if(location.pathname==='/hrat'&&navigator.onLine&&navigator.serviceWorker?.controller){
 const build=document.querySelector<HTMLMetaElement>('meta[name="application-version"]')?.content;
 // Version the worker URL too. A recent check of the old /sw.js may delay
 // registration.update() even when the new HTML has already arrived.
 if(build)void navigator.serviceWorker.register('/sw.js?build='+encodeURIComponent(build),{
  scope:'/',updateViaCache:'none',
 }).catch(()=>{/* The online game remains playable if offline storage is full. */});
}
const root=createRoot(document.getElementById('root')!);
if(new URLSearchParams(location.search).get('engine')==='benchmark'){
 finishLoading();
 void import('./Benchmark').then(({default:Benchmark})=>root.render(<Benchmark/>));
}else root.render(<App/>);
