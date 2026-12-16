import {useMemo,useEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import {MathUtils,Vector3} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {uniform} from 'three/tsl';
import type {Game} from './game';
import {heroCoverage} from './renderNodes';

export function useHeroFadeMaterial(game:Game){
 const hero=useMemo(()=>uniform(new Vector3()),[]),active=useMemo(()=>uniform(1),[]);
 const material=useMemo(()=>{
  const m=new MeshStandardNodeMaterial({roughness:.9,alphaTest:.5});
  m.opacityNode=heroCoverage(hero,active);
  return m;
 },[hero,active]);
 useFrame((_,dt)=>{
  active.value=MathUtils.damp(active.value,game.mode==='intro'?0:game.mode==='craft'||game.mode==='building'?2:1,8,dt);
  if(game.mode==='menu')hero.value.set(3.7,2.1,9.5);
  else if(game.mode==='craft'&&(game.craft.anchor||game.craft.focus))hero.value.set((game.craft.anchor??game.craft.focus)!.x,(game.craft.anchor??game.craft.focus)!.y+1.5,(game.craft.anchor??game.craft.focus)!.z);
  else hero.value.set(game.player.x,game.floor(game.player)+game.player.y+1.2,game.player.z);
 });
 useEffect(()=>()=>material.dispose(),[material]);
 return material;
}
