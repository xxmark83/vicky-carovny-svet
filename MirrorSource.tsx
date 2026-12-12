import type {ReactNode} from 'react';
import {useLayoutEffect,useRef} from 'react';
import type {Group} from 'three';

export const reflectionLayer=3;

// A second layer on the existing meshes keeps scenery and actors in a reflection
// without re-rendering every particle, light, shadow map, and distant tree.
export function MirrorSource({children}:{children:ReactNode}){
 const ref=useRef<Group>(null);
 useLayoutEffect(()=>{
  const root=ref.current!;
  root.traverse(o=>o.layers.enable(reflectionLayer));
  return ()=>root.traverse(o=>o.layers.disable(reflectionLayer));
 },[children]);
 return <group ref={ref}>{children}</group>;
}
