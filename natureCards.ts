import type {Tier} from './discovery';
import {topicValid} from './nature';

// Pictogram and short Czech caption stay together on the smallest buttons.
// Questions in each row go from recognition to a connection to an explanation.
type Card=[question:string,right:string,left:string,other:string,fact:string];
const cards:[Card,Card,Card][]=[
 [ // Kravička
  ['Co na louce spásá kráva?','🌱 Trávu','🐟 Ryby','🪨 Kameny','Kráva ovine jazyk kolem trávy a utrhne ji.'],
  ['Kráva odpočívá a žvýká. Co dělá?','🌿 Přežvykuje','💤 Sní','🎵 Zpívá','Část potravy se jí vrací do tlamy. Kráva ji znovu rozžvýká.'],
  ['Proč kráva přežvykuje trávu?','🌾 Lépe ji rozmělní','💧 Vyrobí vodu','🦷 Schová si zuby','Rozmělněnou trávu pak v žaludku snáze rozloží drobní pomocníci zvaní mikrobi.']
 ],
 [ // Panda
  ['Co si nejraději dá panda velká?','🎋 Bambus','🍕 Pizzu','🐠 Rybičky','Panda velká jí hlavně bambus. Chutnají jí listy i výhonky.'],
  ['Kde najde panda nejvíc potravy?','🎋 V porostu bambusu','🏜️ V dunách','🧊 Na ledovci','Pandy velké žijí v horských lesích v Číně, kde roste bambus.'],
  ['Proč panda tak dlouho jí?','🍃 Bambus jí dá málo energie','💧 Bambus je bez vody','🌜 Jí jen za tmy','Z bambusu získá málo energie. Aby se nasytila, musí ho sníst spoustu.']
 ],
 [ // Fictional companion asks about real water.
  ['Moje kapka zmrzla. Co z ní je?','🧊 Led','🌼 Pyl','🪵 Dřevo','Když voda zmrzne, vznikne led. V teple zase roztaje.'],
  ['Kam zmizí voda z louže na slunci?','☀️ Vypaří se','🪨 Zkamení','❄️ Zmrzne','V teple se voda z hladiny mění na neviditelnou vodní páru.'],
  ['Co vzniká, když se vodní pára ochladí a srazí?','💧 Kapičky vody','🔥 Plamínky','🧂 Zrnka soli','Když se vodní pára srazí na drobné kapky, může vzniknout třeba mlha.']
 ],
 [ // Prasátko
  ['Kde se prasátko v horku ochladí?','💦 V bahně','🔥 U ohně','🧣 V šále','Mokré bahno ochladí kůži prasátka.'],
  ['Co prasátku pomáhá rýt v hlíně?','🐽 Rypák','🌀 Ocásek','👂 Uši','Citlivým rypákem hledá v hlíně třeba kořínky.'],
  ['Proč prasátku v létě pomáhá bahno?','🌡️ Málo se potí','☀️ Chce se zahřát','🌱 Pěstuje si trávu','Prasata se potem moc neochladí. Pomáhá jim mokrá bahenní lázeň.']
 ],
 [ // Ovečka
  ['Co roste ovečce na těle?','🧶 Vlna','🪶 Peří','🐟 Šupiny','Hustá ovčí vlna pomáhá ovečce udržet teplo.'],
  ['Co můžeme vyrobit z ovčí vlny?','🧣 Šálu','🪟 Sklo','🧂 Sůl','Ostříhaná vlna se vypere a spřede do příze. Z té se dá uplést šála.'],
  ['Která dvojice na louce přežvykuje?','🐄 Kráva a ovce','🐈 Kočka a pes','🐓 Slepice a husa','Ovce i kráva část spolknuté potravy znovu rozžvýkají. Jsou to přežvýkavci.']
 ],
 [ // Zajíček
  ['Čím zajíc zaslechne šustění?','👂 Ušima','🐾 Tlapkami','👀 Očima','Zajíc má dlouhé uši. Může je natočit za zvukem.'],
  ['Čím se zajíc odrazí ke skoku?','🐾 Zadníma nohama','👂 Ušima','🌬️ Foukáním','Zadní nohy má zajíc delší než přední. Při skoku se jimi silně odrazí.'],
  ['Jak vypadá právě narozený zajíc polní?','👀 Má srst a vidí','🥚 Je ve vejci','🪶 Je celý z peří','Malý zajíc polní se rodí osrstěný a s otevřenýma očima. Brzy se umí pohybovat.']
 ],
 [ // Kočička
  ['Co kočce trčí po stranách čumáčku?','🐱 Vousky','🦌 Parohy','🪽 Křídla','Kočičí vousky jsou citlivé na dotek.'],
  ['Co kočce pomáhá vnímat překážky ve tmě?','🐱 Hmatové vousky','🎀 Mašle','🔔 Rolnička','Když se vousky ohnou o překážku, kočka to ucítí.'],
  ['Jaký smysl využívá kočka při doteku vousky?','✋ Hmat','👃 Čich','👅 Chuť','U kořínků vousků jsou citlivá nervová zakončení. Kočka pozná i jemný dotek.']
 ],
 [ // Velbloud
  ['Co má velbloud na hřbetě?','🐪 Hrb','🦌 Parohy','🪽 Křídla','Velbloud jednohrbý má jeden hrb. Velbloud dvouhrbý má dva.'],
  ['Co má velbloud v hrbu do zásoby?','🟡 Tuk','💧 Vodu','⏳ Písek','V hrbu je uložený tuk. Je to zásoba energie na cestu.'],
  ['Velbloud dlouho nenachází jídlo. Co se stane s hrbem?','📉 Zmenší se','📈 Zvětší se','🐫 Přibude nový','Tělo spotřebovává tuk z hrbu. Hrb se může zmenšit a naklonit na stranu.']
 ],
 [ // Pouštní liška
  ['Co má fenek na hlavě nápadně velké?','👂 Uši','🦌 Parohy','🐦 Zobák','Fenek je malá pouštní liška s velikýma ušima.'],
  ['Kam se fenek schová před poledním žárem?','🕳️ Do nory','☀️ Na rozpálený písek','🌊 Do moře','Přes horký den fenek odpočívá v noře. Za potravou se vydává hlavně v noci.'],
  ['K čemu kromě poslechu slouží fenkovi uši?','🌬️ K ochlazování','🪽 K létání','💧 K ukládání vody','Velkýma ušima může z těla unikat přebytečné teplo.']
 ],
 [ // Skarabeus
  ['Mezi které živočichy patří skarabeus?','🪲 Brouky','🐟 Ryby','🐦 Ptáky','I ve skutečné přírodě žijí skarabeové. Patří mezi brouky.'],
  ['Kolik nohou má dospělý brouk?','6️⃣ Šest','8️⃣ Osm','4️⃣ Čtyři','Brouci patří mezi hmyz. Mají tři páry nohou.'],
  ['Co někteří skarabeové kutálejí?','🟤 Kuličku trusu','❄️ Sněhovou kouli','💎 Diamant','Někteří brouci si z trusu zvířat udělají kuličku. Slouží jako potrava jim nebo jejich larvám.']
 ],
 [ // Vlk
  ['Jak se vlk ozve na dálku?','🐺 Zavyje','🐱 Zamňouká','🐮 Zabučí','Vlci se vytím dorozumívají na dálku. Tak se může ozvat i vlk, který hledá svou rodinu.'],
  ['Jak říkáme skupině vlků?','🐾 Smečka','🐟 Hejno','🐝 Roj','Vlčí smečku často tvoří rodiče a jejich potomci.'],
  ['Vlk vyje za kopcem. Co tak může sdělit smečce?','📍 Kde se nachází','⏰ Kolik je hodin','🔢 Kolik má zubů','Vytí se nese daleko. Vlci podle hlasu poznají, odkud se druhý vlk ozývá.']
 ],
 [ // Zahrádka
  ['Co naliješ do konvičky pro květinu?','💧 Vodu','🧂 Sůl','🪨 Kamínky','Voda se vsákne do půdy. Odtud ji rostlina přijímá kořeny.'],
  ['Čím sazenice přijímá vodu z půdy?','🌱 Kořeny','🌸 Květy','🍎 Plody','Kořínky přijímají z půdy vodu a v ní rozpuštěné živiny.'],
  ['Odkud bere rostlina energii pro výrobu cukrů?','☀️ Ze světla','🪨 Z kamenů','🌬️ Z větru','Při fotosyntéze využívají zelené části rostliny světlo, vodu a oxid uhličitý. Vznikají cukry a kyslík.']
 ],
 [ // Motýl
  ['Co sladkého saje motýl z květu?','🌸 Nektar','🍋 Limonádu','🥛 Mléko','Mnoho motýlů saje z květů sladkou tekutinu. Říká se jí nektar.'],
  ['Čím motýl saje nektar?','🌀 Sosákem','🐾 Tlapkou','🪽 Křídlem','Sosák funguje podobně jako brčko. Motýl ho může svinout do spirálky.'],
  ['Co může motýl přenést z květu na květ?','🌼 Pyl','❄️ Sníh','🧊 Led','Pyl se může zachytit na těle motýla. Když ho přenese na další květ, pomáhá s opylením.']
 ],
 [ // Vodopád
  ['Kam padá voda z vodopádu?','⬇️ Dolů','⬆️ Nahoru','🌙 K Měsíci','Voda padá z výšky dolů. Pod skálou teče dál.'],
  ['Proč voda z okraje skály padá?','🌍 Přitahuje ji Země','🧲 Přitahuje ji magnet','🐟 Táhnou ji ryby','Země přitahuje vodu. Této přitažlivosti říkáme gravitace.'],
  ['Co může voda s kamínky za mnoho let udělat se skálou?','🪨 Obrousit ji','🎈 Nafouknout ji','🔥 Zapálit ji','Proud vody unáší drobné kamínky, které skálu pomalu obrušují. Je to jeden z druhů eroze.']
 ],
 [ // Oáza
  ['Co v oáze potřebují palmy k růstu?','💧 Vodu','🧊 Led','🧸 Hračky','Oáza je místo v suché krajině, kde je voda a mohou tam růst rostliny.'],
  ['Čemu se v poušti říká oáza?','🌴 Místu s vodou a zelení','🏜️ Písečnému kopci','🌋 Sopce','V oáze mají rostliny vodu. Kolem ní může být vyprahlá poušť.'],
  ['Odkud může i v suché poušti vyvěrat pramen?','💧 Z podzemní vody','🌙 Z Měsíce','🍃 Z listů palem','Pod zemí se může ukrývat voda. Tam, kde vyvěrá na povrch, může vzniknout oáza.']
 ],
 [ // Hory
  ['Jak se říká nejvyššímu místu hory?','⛰️ Vrchol','🌿 Úpatí','🏡 Vesnice','Vrchol je nahoře. Dole, kde hora začíná stoupat, je úpatí.'],
  ['Jak se jmenuje protáhlé nízké místo mezi horami?','🏞️ Údolí','⛰️ Vrchol','🌴 Ostrov','Údolí leží mezi kopci nebo horami. Často jím protéká řeka.'],
  ['Proč může být na vrcholu sníh, i když dole kvetou louky?','❄️ Nahoře bývá chladněji','🌞 Nahoře nesvítí slunce','🌙 Nahoře je stále noc','S rostoucí nadmořskou výškou bývá vzduch chladnější. Sníh se proto ve výšce může udržet déle.']
 ],
 [ // Duny
  ['Z čeho je písečná duna?','🏜️ Z písku','🧊 Z ledu','🪵 Ze dřeva','Duna je kopec z písku. V poušti ji může vytvarovat vítr.'],
  ['Co přesouvá zrnka písku po poušti?','🌬️ Vítr','🌙 Měsíc','🌈 Duha','Vítr posouvá zrnka písku. Kde se zastaví a hromadí, může růst duna.'],
  ['Proč se může celá duna pomalu posouvat?','🌬️ Vítr přenáší písek přes vrchol','🐾 Má skryté nohy','🌱 Roste jí stonek','Vítr žene zrnka vzhůru po svahu. Za vrcholem se sesypou na druhou stranu a duna se posune.']
 ]
];

export function natureCard(topic:number,tier:Tier){
 if(!topicValid(topic))throw RangeError('Unknown nature topic');
 const [question,correct,a,b,fact]=cards[topic][tier];
 const right=(topic*2+tier+1)%3;
 const choices=topic%2?[a,b]:[b,a];
 choices.splice(right,0,correct);
 return {topic,tier,question,right,fact,options:choices.map(text=>{
  const split=text.indexOf(' ');
  return {icon:text.slice(0,split),label:text.slice(split+1)};
 })};
}
