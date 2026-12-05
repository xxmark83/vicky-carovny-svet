import {useEffect,useRef} from 'react';
import type {PointerEvent} from 'react';
import type {Input} from '../game';

const movementKeys=new Map([
 ['KeyW','up'],['ArrowUp','up'],['KeyS','down'],['ArrowDown','down'],
 ['KeyA','left'],['ArrowLeft','left'],['KeyD','right'],['ArrowRight','right'],
 ['KeyQ','orbitLeft'],['KeyC','orbitRight'],
] as const);
type KeyCode=Parameters<typeof movementKeys.get>[0];
type Direction=NonNullable<ReturnType<typeof movementKeys.get>>;

export function usePilotControls(enabled:boolean){
 const input=useRef<Input>({x:0,z:0,attack:false,jump:false,magic:false,interact:false});
 const pressed=useRef(new Map<string|number,Direction>());
 function apply(){
  const held=new Set(pressed.current.values());
  input.current.x=Number(held.has('right'))-Number(held.has('left'));
  input.current.z=Number(held.has('down'))-Number(held.has('up'));
  input.current.turn=Number(held.has('orbitRight'))-Number(held.has('orbitLeft'));
 }

 useEffect(()=>{
  if(!enabled)return;
  const clear=()=>{pressed.current.clear();input.current.interact=false;apply();};
  const down=(event:KeyboardEvent)=>{
   if(event.altKey||event.ctrlKey||event.metaKey)return;
   if(event.code==='KeyE'&&!event.repeat)input.current.interact=true;
   const direction=movementKeys.get(event.code as KeyCode);
   if(!direction)return;
   event.preventDefault();
   pressed.current.set(event.code,direction);
   apply();
  };
  const up=(event:KeyboardEvent)=>{if(pressed.current.delete(event.code))apply();};
  window.addEventListener('keydown',down);
  window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',clear);
  return ()=>{
   window.removeEventListener('keydown',down);
   window.removeEventListener('keyup',up);
   window.removeEventListener('blur',clear);
   document.removeEventListener('visibilitychange',clear);
   clear();
  };
 },[enabled]);

 function pointer(direction:Direction){
  function release(event:PointerEvent<HTMLButtonElement>){
   if(pressed.current.delete(event.pointerId))apply();
  }
  return {
   onPointerDown(event:PointerEvent<HTMLButtonElement>){
    if(event.button!==0)return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pressed.current.set(event.pointerId,direction);
    apply();
   },
   onPointerUp:release,onPointerCancel:release,onLostPointerCapture:release,
  };
 }
 return {input,pointer};
}
