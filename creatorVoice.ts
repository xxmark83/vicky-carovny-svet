import {guideClips} from './guideClips';
import {adventureClips} from './adventureClips';
import type {Game} from './game';
import {introCaption} from './cinematic';
import {heroLine,type CharacterKind} from './characters';
import {spokenText} from './speech';
import {visitLine} from './koiStory';

const heroes={vicky:[] as string[],marek:[] as string[],chicken:[] as string[]};
for(const [text,[,who]] of Object.entries(guideClips))if(Object.hasOwn(heroes,who))heroes[who as keyof typeof heroes].push(text);

export function resumeGreeting(g:Game){
 if(g.flying){
  const guide=g.desert?'Fénix':'Sovička';
  return guide+(g.flightRings.size===3?': Po přistání můžeš postavit Auriho hnízdo.':': Leť za šipkou nebo poletíme spolu!');
 }
 if(g.freePlay)return 'Svět je zachráněný! Kam se dnes vydáme?';
 if(g.desert)return 'Vikoušek: Vlku, pokračujeme za Slunečním srdcem!';
 return g.shrines.size===3?'Vikoušek: Tři světla září! Vlku, pojďme společně k pokladu.':'Vikoušek: Vlku, jdeme dál! Rozzáříme zbývající svatyně.';
}

// Only the displayed score is variable. Each shopkeeper speaks the thank-you once.
export function adventureEntry(who:CharacterKind,text:string){
 if(!text)return;
 const key=heroLine(who,text.replace(/ Lampiony [1-4]\/4\.$/,''));
 return Object.hasOwn(adventureClips,key)?adventureClips[key]:undefined;
}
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
 if(!intro&&!workshop&&!riddle&&g.mode!=='playing'&&g.mode!=='won'&&g.mode!=='lost')return null;
 const scene=g.mode==='playing'?(visitLine(g)||g.song.line()||(g.lantern.shot?g.message:'')):'';
 if(!intro&&!riddle&&!scene){
  const discovery=g.outdoors?.narrator(g);
  if(discovery)return discovery;
 }
 const custom=g.studio.voiceId===g.voiceHintId&&g.mode===g.studio.lineMode&&g.studio.line&&g.studio.lineId;
 const title=intro?introCaption(g.introTime,g.level,g.detailedCast).title:'';
 const text=riddle||title||scene||(custom?g.studio.line:workshop?'':g.voiceHint);
 if(!text)return null;
 const id=riddle?'r'+riddle:intro?'i'+title:scene?'s'+text:custom?'p'+custom:'v'+g.voiceHintId;
 const key=custom&&!riddle&&!intro&&!scene?text:heroLine(g.character,spokenText(text));
 const entry=adventureEntry(g.character,text)??(Object.hasOwn(guideClips,key)?guideClips[key]:undefined);
 return entry?{id,entry}:null;
}
