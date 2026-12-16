import type {Game,Input} from './game';

export type Difficulty='story'|'adventure';
export const difficultyName={story:'Pohádka',adventure:'Dobrodružství'};

export function blendPad(input:Input,pad:Gamepad,previous:number){
 const axis=(index:number)=>{
  const raw=pad.axes[index]??0;
  return Math.sign(raw)*Math.max(0,Math.abs(raw)-.18)/.82;
 };
 const buttons=pad.buttons.reduce((bits,b,i)=>b.pressed?bits|(1<<i):bits,0);
 const edge=buttons&~previous;
 const x=axis(0),z=axis(1),turn=axis(2);
 const merged:Input={
  ...input,x:x||input.x,z:z||input.z,turn:turn||input.turn,
  attack:input.attack||!!(buttons&4),jumpTap:input.jumpTap||!!(edge&1),
  magicTap:input.magicTap||!!(edge&8),interact:input.interact||!!(edge&2),
 };
 return {buttons,merged,song:!!(edge&32),flight:!!(edge&16),pause:!!(edge&512)};
}

// Keep the original <=50 ms simulation step, including touch taps that are consumed once.
export function stepGame(game:Game,delta:number,input:Input){
 if(!Number.isFinite(delta)||delta<=0)return;
 const pause=game.mode==='playing'?Math.min(delta,game.magic.slow):0;
 game.magic.slow-=pause;
 const elapsed=Math.min(delta-pause*(game.calm?0:.58),.15);
 const steps=Math.ceil(elapsed/.05);
 for(let i=0;i<steps;i++)game.update(elapsed/steps,input);
}
