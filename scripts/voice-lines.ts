import {introCaption} from '../cinematic.ts';
import {parts} from '../creatorCatalog.ts';
import {heroLine} from '../characters.ts';
import {spokenText} from '../speech.ts';
import {writeFileSync} from 'node:fs';
const cues=new Map<string,string>();
function add(text:string,role='guide'){if(!cues.has(text))cues.set(text,role);}
for(const p of parts){add(p.hint);add(p.done,'fairy');}
for(const world of ['forest','desert'] as const)for(const detailed of [true,false])
 for(let i=0;i<60;i++)for(const hero of ['vicky','marek','chicken'] as const)
  add(heroLine(hero,spokenText(introCaption(i,world,detailed).title)));
for(const s of ['Diamanty jsou dole. Přistaň na mýtině.','Rozbij tři sluneční pečeti mečem.','Rozbij tři svítící kořeny mečem.','Pojď za tlapkami k modrému diamantu.','Otoč stavidlem a pusť vodu k palmám.','Pojď za tlapkami ke stavidlu.','Vlk ti ukáže cestu jeskyní.','Pojď za vlkem. Zvířátko potřebuje pomoc.','Už jsou zase spolu. Vlku, to zlaté pírko je pro tebe.'])add(s,'wolf');
for(const [role,lines] of Object.entries({
 vicky:['Jé, já se houpu!','Jupí, jedu dolů!','Už sedím.','Všichni nastupovat!','Páni, to je výška!','Teď je tu krásně vidět.','Pojď ke mně, kamaráde!','Zkusím kouzlo!','Moje první stavba!'],
 marek:['Podívej, jak se houpu!','Svištím dolů!','Chvíli si sednu.','Vlak je připravený. Jedeme!','Letím jako drak!','Rozsvítil jsem světlo.','Pojď, mám něco dobrého!','Čáry máry!','Tohle jsem postavil já!'],
 chicken:['Kokodák, já létám!','Pozor, jede slepička!','Tady si načechrám peří.','Kokodák, mašinka jede!','Až nad kurník!','Už vidím na zrní!','Pojď sem na svačinku!','Kouzelná peříčka!','Můj nový kurník!']
}))for(const line of lines)add(line,role);
const result=Array.from(cues,([text,role],i)=>({file:'kouzlo'+String(i).padStart(3,'0'),text,role}));
writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(result.length+' českých replik');
