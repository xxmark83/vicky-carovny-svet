import type {Game} from './game';
export function guardianCue(g:Game){
 const e=g.enemies[12];
 if(e.hp<=0)return {kind:'free',text:'Strážce je svobodný!',color:'#a7ed9a'} as const;
 if(g.magic.stormWarning>0&&!e.windup)return {kind:'jump',text:g.magic.protection(g)?'Štít! Zůstaň u hradby':'Bouře! Hradba nebo skok',color:'#b8eeff'} as const;
 if(g.rootsActive&&g.magic.crystal)return {kind:'jump',text:'Trampolínou ke krystalu!',color:'#ffe985'} as const;
 if(g.rootsActive)return {kind:'roots',text:g.desert?'Mečem rozbij 3 pečeti':'Mečem rozbij 3 kořeny',color:'#d9b7ff'} as const;
 if(e.windup>0)return e.attackKind==='wave'?{kind:'jump',text:'Vlna! Skoč nebo ustup',color:'#8de4ff'} as const:{kind:'dodge',text:'Úder! Uhni z kruhu',color:'#ffc082'} as const;
 if(e.stunned>0)return {kind:'hit',text:'Teď! Mávni mečem',color:'#ffdf77'} as const;
 return {kind:'ready',text:'Strážce pokladu',color:'#fff0bc'} as const;
}
