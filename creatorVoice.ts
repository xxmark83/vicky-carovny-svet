import {guideClips} from './guideClips';
import type {Game} from './game';
import {introCaption} from './cinematic';
import {heroLine} from './characters';
import {spokenText} from './speech';
const heroes={vicky:[] as string[],marek:[] as string[],chicken:[] as string[]};
for(const [text,[,who]] of Object.entries(guideClips))if(Object.hasOwn(heroes,who))heroes[who as keyof typeof heroes].push(text);
export function speakPart(g:Game,line:string){
 g.studio.voiceId=g.voiceHintId;g.studio.line=line;g.studio.lineMode=g.mode;g.studio.lineId++;
}
export function heroCue(g:Game,n:number){
 const text=heroes[g.character][n];if(!text)return;
 speakPart(g,text);g.say(text);
}
export function guideCue(g:Game){
 const intro=g.mode==='intro',riddle=g.lilies.spoken||g.fair.spoken;
 const workshop=g.mode==='craft'||g.mode==='building';
 if(!intro&&!workshop&&!riddle&&g.mode!=='playing'&&g.mode!=='won')return null;
 const custom=g.studio.voiceId===g.voiceHintId&&g.mode===g.studio.lineMode&&g.studio.line&&g.studio.lineId;
 const title=intro?introCaption(g.introTime,g.level,g.detailedCast).title:'';
 const text=riddle||title||(custom?g.studio.line:workshop?'':g.voiceHint);
 const id=riddle?'r'+riddle:intro?'i'+title:custom?'p'+custom:'v'+g.voiceHintId;
 const entry=custom&&!riddle&&!intro?guideClips[text]:guideClips[heroLine(g.character,spokenText(text))];
 return entry?{id,entry}:null;
}
