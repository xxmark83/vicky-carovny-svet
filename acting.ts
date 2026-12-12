import type {Game} from './game';
import {dialogue} from './dialogue';
import {MathUtils} from 'three';
import type {PartyModel} from './partyModels';

type Part='Vikoušek'|'Míra'|'Vlk'|'Cink';
const smooth=MathUtils.smoothstep;
const neutral={turn:0,nod:0,lift:0,smile:0,gesture:0};

// Act on phrases, rather than pulling the whole head around on each syllable.
// All channels return to neutral between lines, including a skipped cutscene.
export function beat(g:Game,role:Part){
 if(!g.dragon.shot&&!g.chimes.shot&&!g.trail.shot&&!g.lilies.shot)return neutral;
 const cue=dialogue(g);
 if(!cue)return neutral;
 const u=cue.age/cue.clip.seconds;
 if(u<=0||u>=1)return neutral;
 const speaking=cue.line.startsWith(role+':');
 const side=cue.line.startsWith('Vlk:')||role==='Vikoušek'?-1:1;
 const pulse=(a:number,b:number,c:number)=>smooth(u,a,b)*(1-smooth(u,b,c));
 const rise=pulse(0,.19,.56),settle=pulse(.2,.48,.77),answer=pulse(.49,.76,1);
 const bright=/[!?]$/.test(cue.line);
 const turn=side*(speaking?-.36*rise+.48*answer:.83*pulse(0,.32,1));
 const nod=speaking?-.52*rise+.8*settle-(bright?.65:.15)*answer:.7*answer-.28*settle;
 const lift=speaking?.92*rise+(bright?.83:.44)*answer:.54*settle;
 const happy=cue.clip.file!=='star0'&&cue.clip.file!=='bells0';
 return {turn,nod,lift,smile:happy?pulse(.1,.65,1)*(speaking?.86:.5):0,
  gesture:speaking?pulse(0,.4,.94):0};
}

export function expression(actor:PartyModel,cue:ReturnType<typeof beat>,extra=0){
 if(!actor.face)return;
 actor.face.turn.value=cue.turn;
 actor.face.lift.value=Math.min(1,cue.lift+extra);
 actor.face.joy.value=Math.max(actor.face.joy.value,cue.smile);
}
