// Append-only IDs: 0–35 belong to the original workshop.
export const firstPart=36;
export const families=['Dům','Střechy','Pokoj','Zahrada','Cesty','Hřiště','Kouzla'];
export const emblems=['🪟','🏰','🪑','🌷','🌉','🚂','🔮'];
export const pigments=['#36c1b6','#f57482','#ffbe56','#92cc49','#67b0fa','#bd88f4','#ee89bd'];
// A short discovery cue and a distinct suggestion after placing each part.
const entries=[
`Modré dveře|door|Dveře se otevřou, když přijdeš blíž.|Pojď dál! Kde bude obývák?
Dračí vrátka|door|Tudy může projít i dráček.|Dračí návštěva má kudy přijít.
Zámecké dveře|door|Zasadíme dveře do věže?|Královský vchod je hotový.
Kulaté okénko|round|Kulaté okno se hodí i na loď.|Zkus se podívat na oblohu.
Okno s růžemi|window|Pod oknem vykvetou růže.|Tady to voní!
Vitráž|window|Co takhle barevné sklo?|Sluníčko umí malovat.
Okenice|window|Přidej okenice na chaloupku.|Za oknem je celý svět.
Podkrovní okno|round|Pod střechou může být pokojíček.|Uvidíme odtud hvězdy?
Malý balkon|balcony|Balkon patří vysoko na zeď.|Odtud bude krásný výhled.
Květinový balkon|balcony|Zahrádka může růst i na balkoně.|Motýli mají kam přiletět.
Vstupní oblouk|arch|Zkus nad cestou postavit oblouk.|Brána je otevřená!
Markýza|canopy|Pruhovaná stříška udělá stín.|Pod ní by mohl být obchůdek.`,
`Jahodové tašky|roof|Otoč tašky šikmo ke hřebeni.|Střecha jako z jahod!
Mořská střecha|roof|Modrá střecha připomíná vlny.|Teď ještě komín.
Mechová střecha|roof|V lese se hodí zelená střecha.|Domeček se schoval mezi stromy.
Medový šindel|roof|Zlatá střecha září do dálky.|Včelky budou mít radost.
Hřebenáč|ridge|Spoj obě strany střechy.|Střecha drží pěkně pohromadě.
Cihlový komín|chimney|Komín postav až nahoru.|Tady se bude péct chleba.
Kamenný komín|chimney|Tenhle komín se hodí na hrad.|Kdepak máme krb?
Malá věžička|spire|Špička promění dům v hrádek.|Jako z pohádky!
Dračí vížka|spire|Kde bude hlídkovat drak?|Drak už vidí do údolí.
Zlatá kupole|dome|Kulatá kupole patří na palác.|Máme střechu pro princeznu.
Korouhvička|flag|Vlaječku dej na nejvyšší bod.|Ať ji všichni vidí!
Cimbuří|wall|Spoj cimbuří do dlouhé hradby.|Kdo bude dnes na stráži?`,
`Křesílko|seat|Po stavění si můžeš sednout.|Pohodlné místečko je připravené.
Královský trůn|seat|Posaď se jako král nebo královna.|Tady se bude vládnout.
Lavička|seat|Zkus lavičku pod stromem.|Pojď si odpočinout.
Květinová židle|seat|Kdo si přisedne ke stolu?|Je tu místo i pro kamaráda.
Psací stůl|desk|Uděláme si tvořivý koutek?|Na stole je místo na obrázek.
Knihovna|shelf|Knihovna je plná pohádek.|Kterou si přečteme první?
Komoda|cabinet|Kam schováme poklady?|Zásuvky čekají na překvapení.
Pohádková postýlka|bed|Postýlku dej do klidného koutku.|Sladké sny!
Sporák|stove|Tady můžeme uvařit večeři.|Už to bublá!
Dřez|sink|Hrnky umyjeme ve dřezu.|Teď je kuchyňka čistá.
Lednička|fridge|Kam dáme zmrzlinu?|Zmrzlina zůstane studená.
Dortík|cake|Dort dej na stůl.|Oslava může začít!
Noční lampička|lamp|Lampičku můžeš rozsvítit i zhasnout.|Zkus ji rozsvítit.
Krb|fire|Krb zahřeje celou chaloupku.|Přiložíme polínko?
Kobereček|rug|Měkký koberec patří na zem.|Tady se hezky chodí.`,
`Růžový keř|flower|Kde nám porostou růže?|Růže už rozkvetly.
Slunečnice|flower|Slunečnici dej na sluníčko.|Vyrostla skoro až k nebi!
Tulipány|flower|Zkus barevný záhonek.|Další květina do zahrádky.
Zvonečky|flower|Modré zvonky patří ke studánce.|Slyšíš to cinkání?
Houbičky|mushroom|Pod stromem rostou houby.|Kdo se schová pod klobouček?
Malá třešeň|tree|Zasaď stromek vedle cesty.|Až vyroste, udělá stín.
Jabloňka|tree|Kde bude ovocný sad?|Už se červenají jablíčka.
Ptačí budka|bird|Ptáčci mají rádi vysoké místo.|Máme domeček pro ptáčky.
Pítko|fountain|Nabídneme ptáčkům vodu?|Tady se můžou vykoupat.
Víla u kašny|fountain|Kašna ozdobí náměstí.|Voda se třpytí jako diamanty.
Krmítko|feed|Přidej k ohrádce krmení.|Zkus přivolat zvířátko.
Zahradní lucerna|lamp|Osvětli pěšinku k domu.|Za tmy najdeme cestu.`,
`Dřevěný můstek|bridge|Poskládej lávku přes potok.|Zkus se projít po prknech.
Kamenný most|bridge|Kamenný most unese i obra.|Kam cesta povede dál?
Dubové schůdky|stairs|Otoč schody směrem do kopce.|Teď se dostaneme výš.
Palácové schody|stairs|Tudy vystoupáme do paláce.|Zkus přidat další schůdek.
Bílý plůtek|fence|Spoj plot kolem zahrádky.|Nezapomeň na branku.
Ohrádka|fence|Zkus dát k plotu krmítko.|Bude tu bydlet zvířátko?
Živý plot|hedge|Z keřů se dá postavit bludiště.|Kudy vede cesta ven?
Branka|gate|Branka se otevírá sama.|Tudy se dostaneme dovnitř.
Rozcestník|sign|Kam ukáže šipka?|Tudy za dobrodružstvím.
Pouliční lampa|lamp|Postav lampu k mostu.|Rozsviť ji, až půjdeš kolem.`,
`Rovné koleje|track|Spoj koleje do řady a nastup.|Přidej kolej na konec trati.
Zatáčka|curve|Otoč zatáčku ke kolejím.|Vláček se může zatočit.
Nádraží|station|Zastávku dej vedle trati.|Pozor, vlak přijíždí!
Houpačka|swing|Přijď k houpačce a zhoupni se.|Jak vysoko se zhoupneme?
Skluzavka|slide|Zkus se sklouznout dolů.|Tři, dva, jedna, jedem!
Trampolína|bounce|Na trampolíně vyskočíš do výšky.|Hop a ještě výš!
Houpací koník|rock|Koník čeká na jezdce.|Vyrazíme na vyjížďku?
Pískoviště|sand|Vezmi si kyblík na písek.|Tady vyroste hrad.
Míč|ball|Přichystáme hřiště pro kamarády.|Kdo si chce hrát?
Dětský stan|tent|Postav si barevnou skrýš.|Tady bude naše tajná základna.
Větrník|pinwheel|Větrník má rád otevřená místa.|Čekáme na vítr!
Stánek se zmrzlinou|kiosk|Otevřeme si zmrzlinový stánek?|Dám si jahodovou!`,
`Měsíční světlo|lamp|Měsíc může svítit i na zahradě.|Zkus probudit měsíční světlo.
Hvězdná lampa|lamp|Rozsviť svou vlastní hvězdu.|Hvězdička čeká na dotek.
Křišťálový květ|crystal|Květ z krystalu ukrývá kouzlo.|Zkus ho probudit.
Dračí krystal|crystal|Uvnitř kamene spí dračí jiskra.|Probuď ji kouzlem.
Kotlík|pot|Co uvaříme v kotlíku?|Zamícháme kouzelný lektvar?
Kniha kouzel|book|Kniha má tajné zaklínadlo.|Vyzkoušej její kouzlo.
Čarodějnický klobouk|hat|Kdo tu nechal klobouk?|Uvnitř je překvapení.
Kouzelná hůlka|wand|Hůlka rozzáří okolí.|Stačí malé kouzlo.
Duha v oblacích|rainbow|Postav nad cestou duhu.|Kolik vidíš barev?
Strážný dráček|idol|Dráček bude hlídat tvůj dům.|Dráček už je na stráži.
Hvězdná brána|portal|Pod bránou se dá projít.|Pojď pod hvězdy.
Pokladnička|treasure|Kam ukryjeme tajný poklad?|Objev její tajemství!`
];
export const parts=entries.flatMap((list,family)=>list.split('\n').map((line,variant)=>{
 const [name,shape,hint,done]=line.split('|');
 return {family,variant,name,shape,hint,done,icon:emblems[family],color:pigments[family]};
})).map((item,i)=>({...item,kind:firstPart+i}));
export const part=(kind:number)=>parts[kind-firstPart] as typeof parts[number]|undefined;
export function partKind(shape:string,variant=0){return parts.filter(c=>c.shape===shape)[variant]!.kind;}
export const isDoor=(s?:string)=>s==='door'||s==='gate';
export const isTrack=(s?:string)=>s==='track'||s==='curve';
export const isLight=(s?:string)=>s==='lamp'||s==='fire';
export const isMagic=(s?:string)=>!!s&&['crystal','pot','book','hat','wand','rainbow','idol','portal','treasure'].includes(s);
export const directions2=[[0,1],[1,0],[0,-1],[-1,0]] as const;
export type Piece=typeof parts[number];
