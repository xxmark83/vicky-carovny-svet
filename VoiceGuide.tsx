import {heroLine} from './characters';
import {useEffect,useRef,useState} from 'react';
import type {Game} from './game';
import {guideCue} from './creatorVoice';
import {dialogue} from './dialogue';
import {introCaption} from './cinematic';
import {chooseCzechVoice,spokenText} from './speech';
// Use local recordings first. A Czech system voice can fill dynamic prompts.
export function VoiceGuide({game,enabled,introSound=false,volume=.5,onSpeaking}:{game:Game;enabled:boolean;introSound?:boolean;volume?:number;onSpeaking:(speaking:boolean)=>void}){
 const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),seen=useRef(''),owner=useRef(game),notify=useRef(onSpeaking),session=useRef(0);
 notify.current=onSpeaking;
 const riddle=game.lilies.spoken||game.fair.spoken,prior=useRef('');
 const dubbed=dialogue(game)?.clip.file||guideCue(game)?.id;
 const introTitle=game.mode==='intro'?introCaption(game.introTime,game.level,game.detailedCast).title:'';
 useEffect(()=>{if(!('speechSynthesis' in window))return;const update=()=>setVoices(window.speechSynthesis.getVoices());update();window.speechSynthesis.addEventListener('voiceschanged',update);return()=>window.speechSynthesis.removeEventListener('voiceschanged',update);},[]);
 useEffect(()=>{
  if(!('speechSynthesis' in window))return;
  if(owner.current!==game){owner.current=game;seen.current='';session.current++;window.speechSynthesis.cancel();notify.current(false);}
  const intro=game.mode==='intro'&&introSound,allowed=volume>0&&(intro||enabled&&(!!riddle||['playing','won'].includes(game.mode)));
  if(dubbed){
   // A dubbed line already has its own sound and timing. Suppress
   // the generic device reader, including after a skip or reload.
   seen.current='hint-'+game.voiceHintId;session.current++;
   window.speechSynthesis.cancel();notify.current(false);return;
  }
  if(!allowed){session.current++;window.speechSynthesis.cancel();notify.current(false);return;}
  if(!riddle&&seen.current.startsWith('fair-')){
   session.current++;window.speechSynthesis.cancel();notify.current(false);
   seen.current=prior.current;
  }
  if(riddle&&!seen.current.startsWith('fair-'))prior.current=seen.current;
  const id=riddle?'fair-'+riddle:intro?`intro-${introTitle}`:`hint-${game.voiceHintId}`;
  if(seen.current===id||!riddle&&!intro&&!game.voiceHintId)return;
  const voice=chooseCzechVoice(voices);if(!voice)return;
  seen.current=id;const token=++session.current;window.speechSynthesis.cancel();notify.current(false);
  const u=new SpeechSynthesisUtterance(heroLine(game.character,spokenText(riddle||(intro?introTitle:game.voiceHint))));u.voice=voice;u.lang='cs-CZ';u.rate=intro?1:.94;u.pitch=1.04;u.volume=Math.min(1,volume*1.4);
  const finish=()=>{if(session.current===token)notify.current(false);};u.onstart=()=>{if(session.current===token)notify.current(true);};u.onend=finish;u.onerror=finish;window.speechSynthesis.speak(u);
 },[enabled,dubbed,game,game.mode,game.voiceHintId,riddle,introTitle,introSound,volume,voices]);
 useEffect(()=>()=>{session.current++;if('speechSynthesis' in window)window.speechSynthesis.cancel();notify.current(false);},[]);
 return null;
}
export function CzechVoiceStatus(){
 const [voice,setVoice]=useState<string|null>(null);
 useEffect(()=>{if(!('speechSynthesis' in window))return;const update=()=>setVoice(chooseCzechVoice(window.speechSynthesis.getVoices())?.name??null);update();window.speechSynthesis.addEventListener('voiceschanged',update);return()=>window.speechSynthesis.removeEventListener('voiceschanged',update);},[]);
 return <p className="small-copy">České hlasy pro příběhy a dílnu vytvořila umělá inteligence. {voice?`Další rady předčítá ${voice}.`:'Další rady najdeš na obrazovce.'} <a href="/voices/CREDITS.txt" target="_blank" rel="noreferrer">Autoři hlasů</a></p>;
}
