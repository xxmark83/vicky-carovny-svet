import {Canvas} from '@react-three/fiber';
import {Component,useCallback,useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {ACESFilmicToneMapping,WebGLRenderer} from 'three';
import {usePilotControls} from './controls';
import {newOasisRun,OasisRun,pilotCamera} from './OasisRun';
import type {OasisStage} from './OasisRun';
import {OasisBenchmark,readBenchmarkResults,STORAGE_KEY} from './benchmark';
import type {BenchmarkEnd,BenchmarkStatus} from './benchmark';
import {createOasisWater} from '../oasisWater';
import type {OasisWater} from '../oasisWater';
import './pilot.css';

const requestedBackend=new URLSearchParams(location.search).get('backend');
const forceLegacy=requestedBackend==='webgl';
const forceTslWebgl=requestedBackend==='tsl-webgl';
const legacyLink='?backend=webgl';

class RenderBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  return this.state.failed?<p role="alert">Scénu se nepodařilo spustit. {forceLegacy?'Zkus prohlížeč s WebGL2.':<a href={legacyLink}>Otevřít verzi s WebGL2</a>}</p>:this.props.children;
 }
}

function App(){
 const [game,setGame]=useState(newOasisRun);
 const [stage,setStage]=useState<OasisStage>('approach');
 const [fps,setFps]=useState<number>();
 const [course,setCourse]=useState<{label:string;waterFactory?:()=>OasisWater}>();
 const [deviceLost,setDeviceLost]=useState(false);

 const [benchmark,setBenchmark]=useState<BenchmarkStatus>({kind:'idle'});
 const [results,setResults]=useState(readBenchmarkResults);
 const running=benchmark.kind==='running';
 const {input,pointer}=usePilotControls(!!course&&!running);

 useEffect(()=>{
  if(!running)return;
  const stopWhenHidden=()=>{
   if(document.hidden)setBenchmark({kind:'stopped',reason:'Karta byla skrytá. Spusť test znovu.'});
  };
  document.addEventListener('visibilitychange',stopWhenHidden);
  return ()=>document.removeEventListener('visibilitychange',stopWhenHidden);
 },[running]);
 useEffect(()=>{
  try{sessionStorage.setItem(STORAGE_KEY,JSON.stringify(results));}catch{}
 },[results]);

 const buildRenderer=useCallback(async (settings:{canvas:EventTarget})=>{
  const canvas=settings.canvas as HTMLCanvasElement;
  if(!forceLegacy){
   const [{WebGPURenderer},{createOasisWaterTSL}]=await Promise.all([
    import('three/webgpu'),import('./oasisWaterTSL'),
   ]);
   const renderer=new WebGPURenderer({canvas,antialias:true,forceWebGL:forceTslWebgl||deviceLost});
   renderer.toneMapping=ACESFilmicToneMapping;
   renderer.onDeviceLost=()=>{
    setCourse(undefined);
    setFps(undefined);
    setBenchmark(status=>status.kind==='running'?{kind:'stopped',reason:'Vykreslování přešlo na náhradní režim. Spusť nový test.'}:status);
    setDeviceLost(true);
   };
   await renderer.init();
   const native='isWebGPUBackend' in renderer.backend;
   const label=native?'WebGPU · TSL':forceTslWebgl?'WebGL2 · TSL':'WebGL2 · TSL (náhradní režim)';
   setCourse({label,waterFactory:createOasisWaterTSL});
   // Fiber v9 supports async WebGPU factories, while its renderer props are typed against WebGL.
   return renderer as unknown as WebGLRenderer;
  }
  const renderer=new WebGLRenderer({canvas,antialias:true});
  renderer.toneMapping=ACESFilmicToneMapping;
  setCourse({label:'WebGL2 · původní shader',waterFactory:createOasisWater});
  return renderer;
 },[deviceLost]);

 const instruction=stage==='restored'?'Oáza má zase vodu.':stage==='flowing'?'Voda teče do oázy.':stage==='ready'?'Otoč stavidlem.':'Dojdi ke stavidlu.';
 function reset(){
  setGame(newOasisRun());
  setStage('approach');
  setFps(undefined);
  setBenchmark({kind:'idle'});
 }
 function startBenchmark(){
  if(!course)return;
  reset();
  setBenchmark({kind:'running',run:new OasisBenchmark(course.label)});
 }
 function finishBenchmark(end:BenchmarkEnd){
  if('reason' in end){
   setBenchmark({kind:'stopped',reason:end.reason});
   return;
  }
  const {result}=end;
  setResults(previous=>[result,...previous.filter(item=>item.renderer!==result.renderer)].slice(0,6));
  setBenchmark({kind:'idle'});
 }

 return <main>
  <header>
   <div><h1>První oáza</h1><p role="status">{course?.label??'Připravuji vykreslování…'}</p><output aria-label="Aktuální snímky za sekundu">{fps??'–'} FPS</output></div>
   <nav aria-label="Vykreslování">
    <a href="./" aria-current={!forceLegacy&&!forceTslWebgl?'page':undefined}>WebGPU</a>
    <a href="?backend=tsl-webgl" aria-current={forceTslWebgl?'page':undefined}>WebGL2 / TSL</a>
    <a href={legacyLink} aria-current={forceLegacy?'page':undefined}>WebGL2</a>
    <a href="/">Zpět do hry</a>
   </nav>
  </header>
  <section className="scene" aria-label="3D náhled oázy">
   <RenderBoundary>
    <Canvas key={String(deviceLost)} gl={buildRenderer} dpr={1} camera={pilotCamera} fallback={<p role="alert">Tento prohlížeč nemůže zobrazit 3D náhled.</p>}>
     {course&&<OasisRun game={game} input={input} waterFactory={course.waterFactory} onStage={setStage} onFrames={setFps}
      benchmark={benchmark.kind==='running'?benchmark.run:undefined} onBenchmarkEnd={finishBenchmark}/>}
    </Canvas>
   </RenderBoundary>
  </section>
  <footer>
   <div className="directions" aria-label="Pohyb">
    <button disabled={!course||running} aria-label="Vlevo" {...pointer('left')}>←</button>
    <button disabled={!course||running} aria-label="Vpřed" {...pointer('up')}>↑</button>
    <button disabled={!course||running} aria-label="Vzad" {...pointer('down')}>↓</button>
    <button disabled={!course||running} aria-label="Vpravo" {...pointer('right')}>→</button>
   </div>
   <div className="sluice-actions">
    <p role="status">{instruction}</p>
    <button disabled={!course||running||stage!=='ready'} onClick={()=>{input.current.interact=true;}}>Otočit stavidlo</button>
    <button disabled={!course||running} onClick={reset}>Zkusit znovu</button>
    <button disabled={!course} onClick={running?reset:startBenchmark}>{running?'Zastavit test':'Změřit výkon'}</button>
   </div>
   <p className="keys">WASD / šipky pro pohyb · Q / C pro kameru · E pro stavidlo</p>
  </footer>
  <section className="benchmark" aria-labelledby="benchmark-title">
   <h2 id="benchmark-title">Test výkonu</h2>
   <p role="status">{running?'Probíhá průchod k oáze. Nech kartu otevřenou.':benchmark.kind==='stopped'?benchmark.reason:'Stejná cesta, otevření stavidla a otočení kamery v každém režimu.'}</p>
   {results.length>0&&<div className="benchmark-scroll">
    <table>
     <thead><tr><th>Vykreslování</th><th>Rozlišení</th><th>Průměr FPS</th><th>95 % snímků do</th><th>Snímky nad 33 ms</th></tr></thead>
     <tbody>{results.map(result=><tr key={result.renderer}>
      <th scope="row">{result.renderer}</th><td>{Math.round(result.width)} × {Math.round(result.height)}</td>
      <td>{result.fps}</td><td>{result.p95Ms} ms</td><td>{result.slowPercent} %</td>
     </tr>)}</tbody>
    </table>
   </div>}
  </section>
 </main>;
}

createRoot(document.getElementById('root')!).render(<App/>);
