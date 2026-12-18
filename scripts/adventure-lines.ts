// The keys are the Czech subtitles as displayed after choosing a hero.
// Keep the original in-game text for numbers, but give actors natural spoken Czech.
import {writeFileSync} from 'node:fs';
import {heroLine} from '../characters.ts';
import {stalls} from '../lanternFair.ts';
import {symbols} from '../lilies.ts';
import {SHRINE_STORIES} from '../map.ts';
import {DESERT_STORIES} from '../desert.ts';
import {ENCOUNTERS} from '../adventure.ts';
import {FRIEND_CAST} from '../friends.ts';
import {BUILD_KINDS,FRIEND_GIFTS} from '../building.ts';
import {glades} from '../wolfSong.ts';
import {koiNames} from '../koiStory.ts';
import {sigils} from '../dragon.ts';
import {helpers} from '../magicBook.ts';
import {guideClips} from '../guideClips.ts';
import {skyNames} from '../skyTrail.ts';

const lines=new Map<string,{key:string;file:string;role:string;text:string;acting:string;slot?:number}>();
const reveal='Start with a little surprised intake of breath, then share the discovery with a smile.';
const kind='Give a short, gentle nudge to a younger friend. At ease, no pressure or exaggerated cheer.';
const win='A delighted, relieved smile after doing something together. Let the warmth land.';
const clue='Play a guessing game with a friend. Give them a chance to think. Gentle, curious intonation.';
const action='Quick and clear, one thought at a time. Confident, reassuring, no shouting.';
const short='A very quick, natural reaction to something happening right now. One breath.';
const heroes=['vicky','marek','chicken'] as const;
function add(key:string,role:string,acting=kind,text=key.replace(/^[^:]{1,24}: /,''),slot?:number){
 if(lines.has(key)||guideClips[key])return;
 const file=key.endsWith('Vlku, jdeme dál! Rozzáříme zbývající svatyně.')?'vyprava-resume-'+role:'hlas-'+String(lines.size).padStart(3,'0')+'-'+role;
 lines.set(key,{key,file,role,text,acting,slot});
}
function hero(text:string,acting=reveal,slot?:number){
 for(const who of heroes)add(heroLine(who,'Vikoušek: '+text),who,acting,heroLine(who,text),slot);
}
function shared(text:string,role:string,acting=kind){
 for(const who of heroes)add(heroLine(who,text),role,acting);
}
hero('Vlku, jdeme dál! Rozzáříme zbývající svatyně.',win);
hero('Slyšíš to, vlku? To je Auri! Pojď, najdeme jeho první světlo.','First a hushed curious question to your wolf. A flicker of recognition on Auri, then an invitation full of wonder.');
hero('Vlku, pokračujeme za Slunečním srdcem!',win);
hero('Tři světla září! Vlku, pojďme společně k pokladu.',win);
shared('Auri: Poušť ztratila vodu! Vikoušku, probuď tři oázy a najdi Sluneční srdce.','auri','A little worried at first. Reassure your friend that you believe in them.');
for(const bird of ['Sovička','Fénix']){
 const role=bird==='Sovička'?'owl':'phoenix';
 for(const line of ['Po přistání můžeš postavit Auriho hnízdo.','Leť za šipkou nebo poletíme spolu!'])add(bird+': '+line,role,kind);
 for(const gate of skyNames(bird==='Fénix'))add(bird+': '+gate+'! Pohybem převezmeš řízení.',role,action);
}
add('Svět je zachráněný! Kam se dnes vydáme?','guide',clue);
for(const line of [...SHRINE_STORIES,...DESERT_STORIES,...ENCOUNTERS.map(e=>e.text)]){
 if(line.startsWith('Vikoušek: '))hero(line.slice(10),win);else shared(line,'auri',reveal);
}
for(const text of [
 'Most svítí! Máš plná srdíčka a kouzlo je připravené.',
 'Tři sluneční pečeti drží štít! Rozbij je zlatým mečem.',
 'Strážce se ukryl za kořeny! Rozbij všechny tři zlatým mečem. Vlk ti ukáže bezpečné místo.',
 'Dojdi k jezírku a polož tři díly mostu.',
 'Voda se vrátila! V chrámu rozbij tři sluneční pečeti a osvoboď strážce.',
 'Vikoušku, vrátila jsi mi tři světla! Děkuji vám oběma. Teď společně osvobodíme strážce pokladu.',
 'Věneček je tvůj!',
 'Tvoje píseň zní v oázách. Vlk si ji ponese domů!'
])shared('Auri: '+text,'auri',text.includes('štít')||text.includes('Rozbij')?action:win);
for(const text of [
 'To je strážce pokladu! Vlku, ukaž mi bezpečné místo.',
 'Štít zmizel! Teď mávni mečem!',
 'Nejdřív osvobodíme strážce. Potom se světlo vrátí!',
 'Štít ještě drží! Nejdřív rozbiju všechny tři sluneční pečeti.',
 'Štít drží tři kořeny. Nejdřív je rozbiju mečem!',
 'Pírko hledá maminku. Pojď za vlkem a zlatými pírky!',
 'Letíme! Meč teď střílí zlaté koule.'
])hero(text,action);
for(const text of [
 'Vlk našel sluneční medailon! Toto tajemství je naše.',
 'Lesní věneček! Vlku, našel jsi naše první tajemství.',
 'Náš most pořád září!',
 'Všech deset! Auri, tvůj poklad už je blízko.',
 'První diamant! Vlku, společně to zvládneme.',
 'Čtyři lampiony! Podívej, poletí s námi královna světlušek!',
 'Tajná zahrada! Vlku, ten přívěsek je pro tebe!',
 'Haf, haf! Vlk našel tajný průchod za vodopádem!',
 'Do jeskyně se můžeme vrátit.',
 'Trochu vody a zahrádka zase krásně kvete!',
 'Tamhle na vodě! Zavoláme maminku?',
 'Jsme dole! Pojďme prozkoumat poušť.',
 'Jsme dole! Pojďme prozkoumat les.'
])hero(text);
hero('Jsi můj nejlepší kamarád. Děkuji, že mě hlídáš.','Speak softly and affectionately, kneeling beside a beloved puppy. A tiny smile at the end.');
shared('Dokázali jsme to, Vikoušku! Les znovu září.','wolf',win);
add('Dokázali jsme to! Oázy žijí a Sluneční srdce je svobodné.','auri',win);
for(const text of [
 'Stiskni Rozsvítit a vrať oáze vodu.','Stiskni Rozsvítit a probuď světlo.',
 'Pojď za tlapkami. Oáza potřebuje vodu.','Pojď za tlapkami. Rozsvítíme svatyni.',
 'Stiskni Otevřít poklad. Dokázala jsi to!','Poklad čeká! Pojď za zlatými tlapkami.',
 'Svět je zachráněný. Co postavíme?','Přistaň na volném místě','Postav most přes jezírko',
 'Vrať se k vodopádu','Najdi lesní věneček','Vyskoč ke krystalu','Otevři zlatou truhlu',
 'Najdi modrý diamant','Mávni mečem','Osvoboď strážce','Probuď oázu','Rozsviť svatyni',
 'Zpět k Pírku','S Pírkem k vodopádu','Rozbij sluneční pečeť','Rozbij kouzelný kořen',
 'Zlatá truhlice','Osvoboď zvířátko','Poslední zakletý strážce',
 'Vlk: Haf! V písku je něco zlatého…','Vlk: Haf! Za vodopádem cítím něco kouzelného…',
 'Vlk: Haf! Pojď o kousek dál a polož další díl.','Vlk: Máme všechny! Zpátky za Cinkem.',
 'Vlk: Obě zahrádky kvetou! Motýlek poletí se mnou.','Vlk: Slyšíš ty lekníny? Zpívá s nimi celý les!'
])shared(text,'wolf',text.includes('Haf')?reveal:kind);
for(const x of sigils)add('Vlk: Haf! Teď září '+x+'.','wolf',short);
for(const x of ['Hledej stopu, kterou ti ukazuje vlk!','Šlápni na zářící znamení. Vlk ti napoví!'])add('Míra: '+x,'mira',kind);
for(const text of ['Poběž za vlkem! Hledáme ještě tři zvonky.','Poběž za vlkem! Chybí nám dva zvonky.','Poběž za vlkem! Už jen jeden zvonek!'])add('Cink: '+text,'chime',kind);
for(const text of ['Cink! První zvonek! Pojď dál!','Cink! Druhý zvonek! Pojď dál!'])add('Vlk: '+text,'wolf',win);
for(const text of ['Zpívá první oáza!','Už zpívají dvě oázy!','Zpívají všechny tři oázy!'])add('Vlk: '+text,'wolf',win);
for(const x of symbols)add('Vlk: Haf! Teď je na řadě '+x+'.','wolf',kind);
for(const notes of [[0,2,1],[1,0,2],[2,1,0,1],[0,2,1,2,0]]){
 const names=notes.map(i=>symbols[i]);
 add('Zahraj se mnou. '+names.join(', ')+'.','guide','Gently teach a rhythm. Give each symbol a clear beat, leave a small space before each one. No singing.','Zahraj se mnou. '+names.join('… ')+'.');
}
for(const f of FRIEND_CAST){
 const female=['Kravička','Panda','Ovečka','Kočička','Pouštní liška'].includes(f.name);
 const present=f.name==='Prasátko'?'přineslo':female?'přinesla':'přinesl';
 const lead='Nový kamarád! '+f.name+'.';
 const announce=f.name==='Modrý kamarád'?'Podívej! Modrý kamarád je volný!':'Jé, '+f.name.toLowerCase()+'! Teď už jste kamarádi.';
 add(lead,'guide',win,announce);
 const gifts=['kostku vody','cihlu','mráček','kouzelnou kostku','zlatou kostku'];
 FRIEND_GIFTS.forEach(({kind},i)=>{
  const name=BUILD_KINDS[kind].name;
  add(lead+' Přinesl ti novou stavební kostku: '+name+'.','guide',reveal,
   'Jé, '+f.name.toLowerCase()+'! A '+present+' ti '+gifts[i]+'!');
 });
}
stalls.forEach((s,i)=>{
 const who=['baker','otter','squirrel','fox'][i];
 add(s.clue,who,clue);add(s.hint,who,kind);add(s.name+': '+s.thanks,who,win);
});
add('Pustíme spolu lampiony ještě jednou?','guide',clue);
for(const text of [
 'Most je hotový! Přejdi jezírko.','Krystal je tvůj! Štít se rozplynul.',
 'Vítej doma! Dveře se otevřou, když k nim přijdeš.','Vítej na své louce!',
 'Svět je tvůj! Stav, létej a hledej tajemství.','Tři zlatá pírka! Po přistání postav Auriho hnízdo.',
 'Klepni na Hnízdo a vyber místo pro Auriho!','Strážce pokladu je svobodný!',
 'Poklad je tvůj! Zkus teď postavit svůj domov.','Nejdřív přistaň na volném místě.',
 'Nejdřív vyjdeme z jeskyně.','Popoleťme kousek dál nad mýtinu.',
 'Vlk tě hlídá. Zkus to od svatyně znova.','Vlk tě hlídá. Diamanty i oslabená kouzla zůstaly!',
 'Panda má štít vpředu. Obejdi ji a zasáhni záda.',
 'Přidej ke krmítku ještě jeden díl plotu.','Přidej ke krmítku dva díly plotu.',
 'Připoj další kolej, nebo vyber hotovou trať.','Z vajíčka se líhne dráček!',
 'Tady je nízký strop. Zkus trampolínu venku.','Otoč se k volné cestě a zkus to znovu.',
 'Ustup kousek od okraje.','Nejdřív přejdi na břeh.',
 'Pojďme do pouště!','Připravená, Vikoušku?'
])shared(text,'guide',text.startsWith('Vítej')?win:kind);
for(const h of helpers)add(h.title+' je na světě! '+h.desc,'guide',reveal);
for(const name of ['Chrám','Zámek'])for(let i=1;i<=2;i++)
 add('Zlaté pírko '+i+' ze 3! '+name+' se rozzářil.','guide',win,(i===1?'První':'Druhé')+' zlaté pírko! '+name+' se rozzářil.');
add('Lípa: Světluška bloudí. Pomůžete jí?','tree',short,undefined,2.52);
add('Knotek: Je zpátky! Lucerny svítí!','light',short,undefined,2.52);
add('Vlk: Haf! Za bránou doprava, za světýlky!','wolf',short,undefined,2.91);
add('Vlk: Haf! Mám na šátku hvězdičku!','wolf',short,undefined,2.91);
hero('Vlku, rybka!',short,1.88);
add('Vlk: Jé, na čumáčku!','wolf',short,undefined,1.47);
hero('K vodopádu!',short,1.72);
for(const name of koiNames)hero('Jé, '+name+'!',short,1.72);
add('Vlk: Zazpívej se mnou!','wolf',short,undefined,1.97);
for(const g of glades)hero(g.line,short,3.66);
hero('Všechny čtyři tóny! Teď je nosíš na šátku.',short,3.66);
const result=[...lines.values()];
if(new Set(result.map(l=>l.file)).size!==result.length)throw Error('Duplicate filenames');
writeFileSync(process.argv[2],JSON.stringify(result,null,2));
console.log('Total',lines.size,'longest',Math.max(...result.map(l=>l.text.length)));
