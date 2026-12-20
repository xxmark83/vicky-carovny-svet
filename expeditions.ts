import type {LevelId} from './levelConfig';
// Stable numbers in the journal. Each pair of field missions unlocks a
// companion card. The text on the back comes from a narrated nature fact.
export const journeys:[topic:number,name:string,fact:number,task:string,good:string,other:string,third:string][]=[
 [0,'Snídaně na louce',0,'Krávě kručí v břiše. Kam ji zavedeš?','🌱 Na pastvinu','🪨 Na skálu','🛶 Na loďku'],
 [1,'Zelený košík',3,'Panda čeká na svačinu. Co jí natrháš?','🎋 Bambusové listy','🌹 Růže','🌾 Klasy žita'],
 [3,'Blátivé lázně',11,'Prasátku je horko. Jakou lázeň mu připravíš?','💦 Mokré bahno','🍂 Suché listí','🧣 Teplou deku'],
 [4,'Zimní dílna',13,'Chceš uplést šálu z ovčí vlny. Co z ní upředeš?','🧶 Přízi','🌾 Slámu','🌿 Trávu'],
 [5,'Skok přes potok',16,'Zajíc chce přeskočit potok. Čím se pořádně odrazí?','🐾 Zadníma nohama','👂 Ušima','🐰 Ocáskem'],
 [6,'Cesta potmě',19,'Kočka prochází tmavou škvírou. Čím ucítí stěny vedle čumáčku?','🐱 Vousky','👀 Očima','🐈 Ocasem'],
 [11,'Žíznivý klíček',34,'Sazenice vadne. Kam naliješ vodu, aby ji mohla nasát?','🌱 Ke kořenům','🪨 Na kámen','🪵 Na plot'],
 [12,'Květinový posel',38,'Motýl přeletěl na další květ. Co mu na těle přinesl?','🌼 Pyl','🧊 Led','🧂 Sůl'],
 [10,'Volání za kopcem',32,'Vlk za kopcem hledá smečku. Co uslyší jeho rodina?','🐺 Vytí','🐮 Bučení','🐱 Mňoukání'],
 [13,'Ztracená lodička',39,'Lodičku strhl vodopád. Kde ji budeš hledat?','💧 Pod vodopádem','☁️ V oblacích','🏔️ Na vrcholu'],
 [7,'Cesta bez jídla',22,'Velbloud nemá co jíst. Odkud získá energii na cestu?','🐪 Z tuku v hrbu','🌬️ Z větru','🏜️ Z písku'],
 [8,'Polední úkryt',25,'Pálí slunce. Kde bude fenek čekat na večer?','🕳️ V noře','☀️ Na slunci','🪨 Na horké skále'],
 [9,'Šest malých stop',28,'Brouk má tři páry nohou. Kolik botiček mu vyrobíš?','👟 Šest','👟 Tři','👟 Osm'],
 [9,'Kulička na cestu',29,'Skarabeus kutálí kuličku trusu. K čemu mu může být?','🍽️ Jako potrava','🔔 Jako zvonek','🛶 Jako loďka'],
 [2,'Kouzlo tepla',7,'Na slunci vysychá loužička. V co se voda mění?','💨 Ve vodní páru','🧊 V led','🪨 V kámen'],
 [14,'Tábor pod palmami',43,'Výprava hledá vodu. Kam ji v poušti zavedeš?','🌴 Do oázy','🏜️ Na suchou dunu','🌵 Na vyprahlou pláň'],
 [15,'Od úpatí vzhůru',45,'Stojíš na úpatí hory. Kam půjdeš za výhledem z vrcholu?','⬆️ Nahoru','⬇️ Dolů','🕳️ Pod zem'],
 [15,'Mezi dvěma kopci',46,'Řeka teče mezi horami. Kudy vede její cesta?','🏞️ Údolím','☁️ Oblakem','🏔️ Po vrcholcích'],
 [16,'Písečná stavba',48,'Chceš postavit malou dunu. Co nasypeš na hromádku?','🏖️ Písek','🌿 Listí','❄️ Sníh'],
 [16,'Putující kopec',50,'Duna se pomalu stěhuje. Co přenáší její zrnka?','🌬️ Vítr','🌞 Světlo','🌙 Měsíční svit']
];
export const bonuses:[name:string,fact:number][]=[
 ['Hostina v bambusu',4],['Tajemství vlny',12],['Zaječí radar',15],['Květinová brčka',37],['Rodina vlků',31],
 ['Uši jako vějíře',26],['Broučí poklad',27],['Tajný pramen',44],['Sníh na horách',47],['Písečná bouře',49]
];
export function journeyIds(world:LevelId){const start=world==='forest'?0:10;return Array.from({length:10},(_,i)=>i+start);}
export const validJourney=(id:number)=>Number.isInteger(id)&&id>=0&&id<journeys.length;
export function journeyChoices(id:number){
 const [,,,task,good,other,third]=journeys[id];
 const right=[1,2,0,2,1,0,1,0,2,1,0,2,1,2,0,1,2,0,1,0][id];
 const options=[other,third];options.splice(right,0,good);
 return {right,task,options:options.map(s=>({icon:s.split(' ')[0],label:s.slice(s.indexOf(' ')+1)}))};
}
export function collection(done:readonly number[]){
 const gold=bonuses.flatMap((_,i)=>done.includes(i*2)&&done.includes(i*2+1)?[i+journeys.length]:[]);
 return [...done,...gold];
}
