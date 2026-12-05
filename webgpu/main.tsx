import {Canvas,useFrame} from '@react-three/fiber';
import {Component,useCallback,useState} from 'react';
import type {ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {ACESFilmicToneMapping,WebGLRenderer} from 'three';
import {Oasis} from '../DesertScenery';
import {OasisSluice} from '../OasisSluice';
import {DESERT_SHRINES,FIRST_OASIS} from '../desert';
import {Game} from '../game';
import type {OasisWater} from '../oasisWater';
import './pilot.css';

const shrine=DESERT_SHRINES[FIRST_OASIS];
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

function OasisScene({game,waterFactory}:{game:Game;waterFactory?:()=>OasisWater}){
 useFrame(({camera},dt)=>{
  const step=Math.min(dt,.1);
  game.elapsed+=step;
  game.shrinePulse[FIRST_OASIS]=Math.max(0,game.shrinePulse[FIRST_OASIS]-step);
  camera.lookAt(shrine.x+1,1.3,shrine.z);
 },-1);
 return <>
  <color attach="background" args={['#f5d6a5']}/>
  <fog attach="fog" args={['#f5d6a5',32,72]}/>
  <hemisphereLight args={['#fff2d6','#b57748',2]}/>
  <directionalLight position={[shrine.x+7,16,shrine.z+5]} intensity={3} color="#ffe7bd"/>
  <mesh position={[shrine.x,-.032,shrine.z]} rotation={[-Math.PI/2,0,0]}>
   <planeGeometry args={[220,220]}/><meshStandardMaterial color="#d3a365" roughness={.95}/>
  </mesh>
  <Oasis game={game} index={FIRST_OASIS} low waterFactory={waterFactory}/>
  <OasisSluice game={game}/>
 </>;
}

function App(){
 const [game]=useState(()=>new Game(undefined,'desert'));
 const [restored,setRestored]=useState(false);
 const [course,setCourse]=useState<{label:string;waterFactory?:()=>OasisWater}>();
 const [deviceLost,setDeviceLost]=useState(false);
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

 function toggleSluice(){
  if(restored){
   game.shrines.delete(FIRST_OASIS);
   game.shrinePulse[FIRST_OASIS]=0;
  }else{
   game.shrines.add(FIRST_OASIS);
   game.shrinePulse[FIRST_OASIS]=8;
   game.elapsed=0;
  }
  setRestored(!restored);
 }

 return <main>
  <header>
   <div><h1>První oáza</h1><p role="status">{course?.label??'Připravuji vykreslování…'}</p></div>
   <nav aria-label="Vykreslování">
    <a href="./" aria-current={!forceLegacy&&!forceTslWebgl?'page':undefined}>WebGPU</a>
    <a href="?backend=tsl-webgl" aria-current={forceTslWebgl?'page':undefined}>WebGL2 / TSL</a>
    <a href={legacyLink} aria-current={forceLegacy?'page':undefined}>WebGL2</a>
    <a href="/">Zpět do hry</a>
   </nav>
  </header>
  <section className="scene" aria-label="3D náhled oázy">
   <RenderBoundary>
    <Canvas key={String(deviceLost)} gl={buildRenderer} dpr={1} camera={{position:[shrine.x+8,22,shrine.z+12],fov:48,near:.2,far:120}} fallback={<p role="alert">Tento prohlížeč nemůže zobrazit 3D náhled.</p>}>
     {course&&<OasisScene game={game} waterFactory={course.waterFactory}/>}
    </Canvas>
   </RenderBoundary>
  </section>
  <footer><button disabled={!course} onClick={toggleSluice}>{restored?'Vypustit oázu':'Otočit stavidlo'}</button></footer>
 </main>;
}

createRoot(document.getElementById('root')!).render(<App/>);
