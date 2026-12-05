import {Canvas} from '@react-three/fiber';
import {Component,useCallback,useState} from 'react';
import type {ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {ACESFilmicToneMapping,WebGLRenderer} from 'three';
import {usePilotControls} from './controls';
import {newOasisRun,OasisRun,pilotCamera} from './OasisRun';
import type {OasisStage} from './OasisRun';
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
 const {input,pointer}=usePilotControls(!!course);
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
  setCourse({label:'WebGL2 · původní shader'});
  return renderer;
 },[deviceLost]);

 const instruction=stage==='restored'?'Oáza má zase vodu.':stage==='flowing'?'Voda teče do oázy.':stage==='ready'?'Otoč stavidlem.':'Dojdi ke stavidlu.';
 function reset(){
  setGame(newOasisRun());
  setStage('approach');
  setFps(undefined);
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
     {course&&<OasisRun game={game} input={input} waterFactory={course.waterFactory} onStage={setStage} onFrames={setFps}/>}
    </Canvas>
   </RenderBoundary>
  </section>
  <footer>
   <div className="directions" aria-label="Pohyb">
    <button disabled={!course} aria-label="Vlevo" {...pointer('left')}>←</button>
    <button disabled={!course} aria-label="Vpřed" {...pointer('up')}>↑</button>
    <button disabled={!course} aria-label="Vzad" {...pointer('down')}>↓</button>
    <button disabled={!course} aria-label="Vpravo" {...pointer('right')}>→</button>
   </div>
   <div className="sluice-actions">
    <p role="status">{instruction}</p>
    <button disabled={!course||stage!=='ready'} onClick={()=>{input.current.interact=true;}}>Otočit stavidlo</button>
    <button disabled={!course} onClick={reset}>Zkusit znovu</button>
   </div>
   <p className="keys">WASD / šipky pro pohyb · Q / C pro kameru · E pro stavidlo</p>
  </footer>
 </main>;
}

createRoot(document.getElementById('root')!).render(<App/>);
