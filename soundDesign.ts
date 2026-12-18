import {pigments} from './paint';
// Original layered effects, generated locally. Short transients leave room for narration.
export type Surface='sand'|'stone'|'wood'|'grass';
export type SoundKind='dig'|'treasure'|'construct'|'unbuild'|'step'|'swing'|'charged'|'shot'|'chargedShot'|'impact'|'shield'|'defeat'|'animal'|'root'|'gem'|'magic'|'shrine'|'win'|'hurt'|'heal'|'jump'|'boss'|'secret'|'ring'|'story'|'howl'|'chime'|'chorus'|'wolf'|'takeoff'|'land'|'peep'|'splash';
export type SoundEvent={kind:SoundKind;animal?:number;surface?:Surface};
export type SoundLayer={voice:OscillatorType|'noise';from:number;to:number;at:number;length:number;gain:number;filter?:BiquadFilterType;attack?:number};
const tone=(from:number,to:number,at:number,length:number,gain:number,voice:OscillatorType='sine'):SoundLayer=>({voice,from,to,at,length,gain});
const air=(from:number,to:number,at:number,length:number,gain:number,filter:BiquadFilterType='bandpass'):SoundLayer=>({voice:'noise',from,to,at,length,gain,filter});
const sparkle=(notes:number[],gain=.085,step=.065)=>notes.map((f,i)=>tone(f,f*1.002,i*step,.24,gain));
export function soundLayers(event:SoundEvent,variation=0):SoundLayer[]{
 if(event.kind==='construct'&&event.animal!==undefined&&event.animal>=200){
  switch(event.animal){
   case 201:return [air(210,3500,0,.68,.054),...sparkle([523,659,784,1047,1319,1568],.076,.097),tone(261,523,.38,.54,.064,'triangle')];
   case 203:return [air(2400,290,0,.24,.048),tone(128,73,0,.18,.09,'triangle'),...sparkle([494,740,988],.065,.07)];
   case 213:return [tone(183,61,0,.38,.13,'triangle'),air(450,4800,0,.34,.06),...sparkle([588,740,880,1175],.08,.054)];
   default:return sparkle(event.animal===211?[440,660]:[660,880],.056);
  }
 }
 const pitch=1+(variation%3-1)*.025;
 // Sky calls use their own motif, separate from the fox and bridge cues.
 if(event.kind==='peep'&&event.animal===23)return [
  tone(428,817,0,.19,.072),tone(845,746,.168,.16,.052),tone(738,1245,.33,.31,.05),
  tone(1476,2490,.33,.25,.012,'triangle'),air(450,1360,.04,.55,.023)
 ];
 if(event.kind==='peep'&&event.animal===21)return [
  tone(465,608,0,.24,.086),tone(555,487,.24,.42,.071),tone(1108,975,.24,.3,.016),
  air(1400,450,.08,.54,.026)
 ];
 if(event.kind==='peep'&&event.animal===22)return [
  tone(785,1175,0,.21,.062),tone(1180,1480,.14,.12,.038),
  tone(1370,980,.24,.32,.045),air(740,1930,0,.52,.021)
 ];
 if(event.kind==='ring'&&event.animal&&event.animal>=1&&event.animal<=3){
  const level=event.animal,base=[0,392,494,587][level];
  return [air(420,2850,0,.48,.054),{...tone(base*.49,base*.5,0,1.1,.07),attack:.068},
   ...sparkle([base,base*1.5,base*2,base*2.5],.069,.093),
   ...(level===3?[tone(784,784,.48,.84,.059),tone(392,392,.59,.88,.054)]:[])];
 }
 // Make wood, stone and magical blocks recognisable with eyes off the tray.
 if(event.kind==='construct'){
  const id=event.animal??0;
  const key=pigments[id-100];
  if(key){
   const f=key.hz;
   return [tone(f,f,0,.49,.108),tone(2*f,2*f,0,.24,.036,'triangle'),tone(3*f,3*f,.006,.115,.016),air(1800,410,0,.04,.018)];
  }
  if(id===1||id===12||id===19||id===20)return [
   tone(313*pitch,121,0,.074,.09,'triangle'),tone(392*pitch,210,.047,.09,.062,'triangle'),
   air(860,310,0,.065,.044),...sparkle([523,784],.029,.085)
  ];
  if(id===2||id===7||id===13)return [
   tone(135,56,0,.15,.089,'triangle'),air(2180,290,0,.096,.083),
   tone(868*pitch,721,.035,.15,.03),tone(460,380,.095,.1,.036)
  ];
  if(id===25)return [...sparkle([659,831,988,1318],.044,.053),air(510,2600,0,.22,.036)];
 }
 if(event.kind==='step'){
  const roll=.036+(variation%5)*.004;
  const heel=tone(141*pitch,68,0,.097,.046,'triangle');
  if(event.surface==='wood')return [heel,air(1550,465,0,.06,.044),
   tone(171*pitch,164*pitch,.005,.14,.037),tone(307*pitch,290,roll,.094,.022),air(710,380,roll,.08,.019)];
  if(event.surface==='stone')return [heel,air(2400,670,0,.059,.046),
   tone(513*pitch,488,.003,.054,.018,'triangle'),air(1150,480,roll,.086,.031)];
  if(event.surface==='sand')return [heel,air(3000*pitch,940,0,.132,.064),
   {...air(740,1980,roll,.16,.041),attack:.033},air(4050,1520,roll+.043,.067,.017)];
  return [heel,air(1250*pitch,370,0,.095,.052),{...air(2340,960,roll,.13,.042),attack:.022},
   air(3100,1670,roll+.04,.063,.021)];
 }
 if(event.kind==='howl'||event.kind==='chime'||event.kind==='chorus'){
  const notes=[293.66,369.99,440,587.33],f=notes[event.animal??0]??notes[0];
  if(event.kind==='howl')return [
   {...tone(f*.67,f,0,.53,.095),attack:.14},
   {...tone(f,f*.94,.31,1.04,.083),attack:.22},
   {...tone(f*1.95,f*1.88,.34,.86,.021),attack:.16},
   {...air(820,410,.04,.68,.018,'lowpass'),attack:.11}
  ];
  if(event.kind==='chorus')return notes.flatMap((hz,i)=>[
   tone(hz*2,hz*2.002,i*.29,.97,.072),tone(hz,hz,i*.29,1.04,.044,'triangle')]);
  return [tone(f*2,f*2.005,0,.99,.085),tone(f*3,f*3,.16,.84,.042),tone(f*4,f*4,.31,.91,.032)];
 }
 const plans:Record<Exclude<SoundKind,'animal'|'step'|'howl'|'chime'|'chorus'>,SoundLayer[]>={
 dig:[tone(162,67,0,.12,.099,'triangle'),air(2210,210,0,.13,.097),air(740,232,.056,.195,.078,'lowpass'),tone(480+(event.animal??0)%4*97,416,.027,.093,.027),air(2810,720,.125,.09,.045),air(1530,485,.19,.082,.022)],
 treasure:[...sparkle([523,659,784,1047,1318,1568],.066,.072),tone(523,1047,.19,.46,.044,'triangle'),air(650,3300,.1,.4,.037)],
 construct:[tone(198,72,0,.082,.095,'triangle'),air(1400,320,0,.05,.04),...sparkle([392,523,659].slice((event.animal??0)%2),.04,.054)],
 unbuild:[tone(207,92,0,.117,.086,'triangle'),air(2350,370,0,.096,.073),tone(468,358,.04,.084,.03),air(970,333,.089,.142,.054),air(1810,695,.157,.089,.029)],
 swing:[{...air(350,2460,0,.194,.16),attack:.066},air(1920,355,.083,.162,.13),tone(253,96,.048,.161,.064,'triangle'),tone(1037,984,.092,.225,.027),tone(1556,1476,.098,.16,.012)],
 charged:[air(450,4500,0,.25,.22),tone(180,750,0,.19,.12,'triangle'),tone(880,440,.06,.25,.09),...sparkle([1320,1760],.06,.06).map(n=>({...n,at:n.at+.13}))],
 shot:[tone(234,452,0,.105,.097,'triangle'),air(480,2430,0,.16,.087),tone(780,807,.037,.238,.063),tone(1168,1205,.052,.18,.027),air(1940,480,.077,.164,.063)],
 chargedShot:[tone(146,353,0,.163,.116,'triangle'),{...air(500,2900,0,.25,.13),attack:.063},air(2130,510,.116,.23,.09),...sparkle([587,880,1175],.053,.055).map(n=>({...n,at:n.at+.09}))],
 impact:[tone(228,98,0,.125,.096,'triangle'),air(2100,450,0,.092,.105),tone(527,515,.018,.104,.045),air(1680,535,.055,.091,.045),tone(1047,1040,.079,.206,.047),tone(1568,1562,.12,.166,.019)],
 shield:[tone(420,370,.025,.22,.09,'triangle'),tone(1070,1040,.026,.3,.08),tone(1580,1530,.026,.22,.035)],
 defeat:[air(1800,5500,.07,.22,.12),...sparkle([523,784,1047,1568],.10,.07).map(n=>({...n,at:n.at+.08})),tone(220,660,.04,.25,.075,'triangle')],
 root:[air(700,200,.025,.18,.16,'lowpass'),tone(210,90,.025,.16,.12,'triangle'),...sparkle([784,1175],.06,.055).map(n=>({...n,at:n.at+.08}))],
 gem:sparkle([1047,1568,2093],.09,.06),magic:[air(300,3500,0,.45,.13),tone(160,880,0,.4,.10,'triangle'),...sparkle([440,660,880,1320],.08,.09)],
 shrine:[air(500,3000,.05,.6,.075),...sparkle([392,494,587,784,988,1175],.09,.11)],
 win:[...sparkle([523,659,784,1047,1319,1568],.11,.13),tone(262,262,0,.7,.07,'triangle'),tone(392,392,.4,.6,.055)],
 hurt:[tone(280,150,0,.17,.1,'triangle'),tone(420,260,.06,.15,.045)],heal:sparkle([440,660,880],.08,.08),
 jump:[tone(220,580,0,.17,.075,'triangle')],boss:[tone(196,196,0,.25,.09,'triangle'),tone(147,147,.15,.28,.08,'triangle'),tone(294,392,.3,.3,.065)],
 secret:sparkle([523,784,988,1568],.09,.12),ring:sparkle([784,1047,1568],.085,.09),story:sparkle([392,587],.065,.1),
 peep:[tone(1100,1780,0,.132,.065),tone(2020,1560,.09,.13,.021,'triangle'),
  tone(1090,1580,.245,.11,.056),tone(1540,990,.33,.13,.041)],
 splash:[air(1740,430,0,.38,.16,'lowpass'),air(4500,1900,.1,.51,.061),
  tone(210,636,.025,.14,.081),tone(375,908,.18,.112,.046),tone(610,1030,.287,.086,.03)],
 wolf:[tone(190,300,0,.10,.065,'triangle'),tone(280,120,.075,.14,.055,'triangle'),air(500,250,.01,.12,.035,'lowpass')],
 takeoff:[air(300,2400,0,.5,.10),tone(180,880,0,.45,.075,'triangle'),...sparkle([660,988],.05,.11).map(n=>({...n,at:n.at+.2}))],
 land:[air(650,180,0,.17,.09,'lowpass'),tone(150,65,0,.14,.08,'triangle'),...sparkle([659,784],.045,.07).map(n=>({...n,at:n.at+.08}))],
 };
 if(event.kind==='animal'){
  // Cheerful stylized animal replies: moo, panda hum, bubbles, oink, baa, hop and meow.
  const voices:SoundLayer[][]=[
   [tone(140,190,.24,.28,.065,'triangle'),tone(190,130,.49,.26,.055,'triangle'),tone(280,260,.26,.4,.02)],
   [tone(230,300,.24,.19,.055,'triangle'),tone(300,200,.42,.2,.045,'triangle')],
   [tone(430,860,.24,.12,.055),tone(660,1320,.4,.12,.055)],
   [tone(270,170,.24,.10,.055,'triangle'),tone(290,150,.4,.11,.055,'triangle'),air(700,450,.25,.09,.025)],
   [tone(370,325,.24,.36,.055,'triangle'),tone(740,650,.25,.34,.022,'triangle')],
   [tone(650,1000,.24,.09,.05),tone(850,1250,.4,.09,.05)],
   [tone(520,780,.24,.18,.055,'triangle'),tone(780,320,.4,.28,.055,'triangle')],
   [tone(175,250,.24,.25,.06,'triangle'),tone(250,135,.47,.3,.055,'triangle')],
   [tone(650,1050,.24,.18,.045,'triangle'),tone(1050,500,.4,.2,.045,'triangle')],
   [tone(700,1500,.24,.12,.045),tone(900,1800,.4,.14,.045)],
  ];return (voices[event.animal??2]??voices[2]).map(n=>({...n,from:n.from*pitch,to:n.to*pitch}));
 }
 return plans[event.kind].map(n=>({...n,from:n.from*pitch,to:n.to*pitch}));
}
export class SoundQueue {
 private pending:SoundEvent[]=[];
 emit(kind:SoundKind,animal?:number){this.add({kind,animal});}
 step(surface:Surface){this.add({kind:'step',surface});}
 private add(event:SoundEvent){this.pending.push(event);if(this.pending.length>64)this.pending.splice(0,this.pending.length-64);}
 drain(){const events=this.pending;this.pending=[];return events;}
 clear(){this.pending=[];}
}
// One audible cue per kind in a frame, including one animal reply, even for area attacks.
export function coalesceSounds(events:SoundEvent[]){const kinds=new Set<SoundKind>();return events.filter(e=>{if(kinds.has(e.kind))return false;kinds.add(e.kind);return true;});}
