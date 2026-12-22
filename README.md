# Vikoušek a kouzelný svět · BETA 12.1 · Cinematic Magic Edition

## Osm nových mýtin · 12.1.0

V Kouzelném lese projdi od začátku k první kamenné bráně a odboč doleva. Hned za stromy najdeš jednu ze dvou nejrovnějších mýtin. Druhá je za třešněmi vpravo u vesničky. Klepni na **Stavět** a můžeš začít. Mýtiny nemají vlastní režim ani podmínky pro odemknutí.

- Počet stromů s kolizemi klesl z 3 141 na 2 700. Zůstaly třešně, stromy u vstupní brány a všech osm oblouků s lucernami. Na západním okraji zůstal hustý les.
- Osm mýtin má poloměr 9 až 12 metrů. Při kontrole ze středu každé z nich bylo v dosahu stavění celkem 2 462 použitelných políček oproti 2 231 v předchozí verzi. Výška terénu, uložené stavby a pravidla pro pokládání kostek zůstávají stejné.
- U kvetoucích okrajů se nové rostliny při stavění a kopání schovají. Po vrácení úpravy se znovu objeví. Při nižší kvalitě grafiky se mění množství dekorací, průchodnost je stejná.

## S Aurim nad vodopády · 12.0.0

V **Kouzelném lese** klepni na **LET** a pak na **Vodopády**. Na klávesnici použij **F** a potom **P**. Auri tě během 36 sekund vezme pod dvěma kamennými oblouky přes čtyři vodopády až k zámku. Do běžného letu se vrátíš na stejném místě. Kdykoli můžeš stisknout **Zpět do hry**, **P** nebo začít řídit. Pro přistání stiskni po návratu **DOLE** nebo **F**.

- Výlet je dobrovolný. Během něj se ukládá stav před odletem. Nepřibývají diamanty ani body, čas úkolů stojí a vzdušné souboje tě neruší.
- Na cestě od brány se otvírají výhledy k zámku a řece. V průhledech ubylo 92 z 3 233 stromů. Souřadnice staveb, svatyní a uložených pozic se nemění.
- U rybářského domku se otáčí vodní kolo. Podél řeky přibyly kvetoucí břehy a lekníny. Voda reaguje na pohyb a nízký průlet. Ve Zlaté poušti se světlo odráží na hladině oázy.
- Vzdálené koruny mají jednodušší siluetu v mlze. Úseky řeky se kreslí jako souvislé pásy a krajina za zámkem se skryje, když je celá za hranicí viditelnosti. Nastavení omezeného pohybu vypíná náklon kamery.

Kontrolu vydání spustíš příkazy `npm run lint`, `npm test`, `npm run build`, `npm run test:assets` a `npm run test:offline`. Příkaz `node --import tsx qa/replay.mjs ../predchozi-verze` porovná záznamy ovládání v obou světech a v obou obtížnostech s místním checkoutem předchozí verze.

## Objevy přímo při hraní · 11.1.0

Stačí stisknout **Hrát**. Nový hráč má objevy zapnuté automaticky. Dřívější volba v **Nastavení → Pro rodiče → Nabízet objevy během hry** zůstává uložená. Vypnutí hlasu zachová text a animace.

- V lese projdi jetelem vpravo u první cesty. U zajíčka klepni na **Dát zajíčkovi jetel** nebo stiskni E. Když odejdeš daleko, jetel se vrátí na původní místo.
- U ostrůvku přibývají díly mostu podle skutečně položených kostek. Zahrádku můžeš zalít a pozorovat cestu vody. Doprovodíš-li motýla ke květu, uvidíš pyl a další malé květy.
- Ve Zlaté poušti se projdi kolem velblouda u začátku cesty. Průvodce nechá doznít uvítání. Motýlí zahrádky jsou v obou světech.
- Při volném stavění vznikají objevy přímo pokládáním nebo barvením kostek. Zkus čtverec, krychli, věž, schody, bránu, střídání barev nebo materiálů a řadu pěti kostek se zrcadlovým uspořádáním. Vlastní plán ani otevření výzvy nejsou potřeba.
- V přehledu pro rodiče se tyto situace počítají zvlášť. Samotné zobrazení objevu nedokládá, že dítě látku ovládá. Hra za něj nepřidává hvězdy ani nemění obtížnost. Dřívější otázky a výpravy zůstávají dostupné.

Nových 18 českých replik používá místní syntetický hlas Jirka a funguje i v přenosné verzi.

## Společné vydání 11.0.0

Všech pět částí je volitelných. Výsledky nemění postup v dobrodružství ani přístup ke kostkám, nástrojům a materiálům.

### Třetí fáze · Stavitelské výzvy

Při stavění otevři **Výzvy**. Vyber věž, cestičku, zahrádku, schody, bránu nebo krychli. Na obrázku uvidíš potřebné kostky. Na rovném místě můžeš stavět v jakémkoli směru, barvě i materiálu. U brány nech volný průchod. Zvolený návrh se ukazuje na tlačítku a pamatuje si ho hra i po zavření. Kdykoli zvol **Stavět bez výzvy**. Na nic se nemusíš ptát a nic se ti nesmaže.

V lese, jeskyni, poušti i na louce platí stejná pravidla. První splnění přidá hvězdu. Hra rozpoznává tvary jen při úpravě dotčených políček, mimo vykreslovací smyčku. Načtení, přebarvení, krok zpět ani pouhé otevření výzvy body nepřidají.

### Čtvrtá fáze · Kniha přírody a předčítání

**Další → Kouzelné poznávání → Příroda → Kniha přírody** otevírá všech 17 ilustrovaných témat bez odemykání. Listuj šipkami nebo vyber téma z obsahu. U každé ze 51 zajímavostí je reproduktor. Otázku si můžeš vyzkoušet a vrátit se na stejnou stránku.

Reproduktor přečte i zadání počítání, vzorů, staveb a přírodovědných otázek s možnostmi. Další klepnutí čtení zastaví. Přehrávání respektuje nastavení **Hlas** a hlasitost. 132 nových nahrávek vzniklo místně pomocí Piper, český hlas Jirka. Přehrávání nevolá žádné hlasové API. Viz [autoři hlasů](public/voices/CREDITS.txt).

V nabídce **Příroda → Výpravy a kartičky** je deset příběhových situací v každém světě. Každá výprava má vlastní namluvený úkol a obrázkovou kartičku. Dvojice sousedních úkolů (1 a 2, 3 a 4 atd.) navíc přidá zlatou kartu. Celá sbírka má 30 karet. Klepnutím ji otočíš a můžeš si přehrát zajímavost. Opakování nepřidává hvězdy.

### Pátá fáze · Pro rodiče

V menu nebo pauze otevři **Nastavení → Pro rodiče**. Přehled rozlišuje samostatné řešení a řešení s pomocí, ukazuje prozkoumaná témata a jedinečné stavby. Každé oblasti lze nastavit obtížnost. Přepínač přizpůsobení je společný. Nabídky v přírodě lze vypnout bez omezení obsahu knihy. Přehled ukazuje i výpravy zvládnuté na první pokus s tématem procvičeným v dřívějším spuštění hry. Tento ukazatel sám o sobě neověřuje porozumění. Údaje zůstávají v prohlížeči a všichni hráči na něm mají společný přehled.

### Druhá fáze · Objevy v přírodě

V lese pohlaď vlka. Po skončení jeho repliky můžeš klepnout na **Vlčí stopa** nebo stisknout **N**. Na výběr máš tři obrázky (klávesy **1**, **2**, **3**). Po vyřešení se dozvíš krátkou zajímavost. Klepnutím na **Hotovo** se vrátíš přímo do hry.

- **Další → Kouzelné poznávání → Příroda** nebo stejná volba v pauze otevře témata daného světa. Les má pět, poušť čtyři. Vlk a motýl se objevují v obou světech. V albu **Kamarádi** si klepnutím na každého osvobozeného kamaráda otevřeš jeho otázku. Celkem je tu 17 témat po třech otázkách.
- Nabídka sama zmizí po osmi sekundách hraní. V nastavení přírody ji můžeš úplně vypnout. Čas na odpověď není omezený. Za přeskočení nic neztratíš. Dobrodružství se zastaví až po otevření otázky.
- Každá z 51 otázek dá jednu hvězdu při prvním vyřešení, i s nápovědou. Opakování stejné otázky už hvězdu nepřidá. Příroda má vlastní stupeň obtížnosti a s ostatními hrami sdílí přívěsky a přepínač automatického přizpůsobení. Původní záznamy z první fáze se načtou bez vynulování.
- Otázky jsou v češtině s obrázky a volitelným předčítáním. Zdroje pro autory jsou v [poznámkách k přírodě](PRIRODA.md). Hra je při hraní nestahuje.

### První fáze

V nabídce **Další → Kouzelné poznávání** nebo v pauze si můžeš zahrát krátkou dobrovolnou hru. V Kouzelném lese počítáš hvězdy, ve Zlaté poušti doplňuješ obrázky. Úlohu můžeš kdykoli přeskočit nebo zavřít. Příběh i stavění zůstávají volně přístupné.

- Posuvníky vlevo nahoře otevřou nastavení. Pro každou hru zvlášť vyber obtížnost podle věku (6–7, 8 nebo 9–10 let). Ve výchozím stavu začínáš na prvním stupni. Automatické přizpůsobení lze vypnout pro všechny tři oblasti.
- Tři samostatná řešení za sebou zvyšují obtížnost o stupeň. Dvě řešení s pomocí ji snižují. Nápověda se objeví také po chybném výběru. Přeskočená úloha se nepočítá.
- Každá vyřešená úloha přidá jednu hvězdu i s nápovědou. Za 3, 6 a 12 hvězd získáš přívěsky pro vlka. Vlk nosí ten nejnovější, v nastavení ho můžeš schovat.
- Pro všechny postavy v daném prohlížeči je společný jeden záznam. Klíče `vikousek-discovery-v1` a `vikousek-discovery-v1-backup` uchovávají výsledky, nastavení i rozdělané úlohy v zařízení, bez jména či data narození. Uložené stavby a příběh mají vlastní záznamy. Web a soubor stažený do počítače nesdílejí úložiště.
- Samostatné testy spustíš příkazem `node --import tsx --test discovery.test.ts`.

## BETA 10.0 · Živý svět (10.0.1)


**Živý svět** přináší do lesa záchranu tří zajíčků. Postav jim hudební most, pozvi je na svou louku a podívej se, jak za ní roste království. V obou světech zkus dračí vývrtku a vydej se za vlkem k pokladu. [Ovládání, sedm věží a měření výkonu](ZIVY_SVET.md)


**Kouzelná dílna** přidává 85 dílů, čtyři hotové stavby a tři místa v albu. Klepni na **Stavět → Dílky → Vláčkodráha → Postavit → Hotovo**. U kolejí zvol **Jet vlakem**. [Průvodce dílnou, hlasy a testováním](KOUZELNA_DILNA.md).

**Dračí dílna** přinesla 12 kouzelných staveb, dračí vejce a 50 nových 3D modelů. Postav si studnu, vykopej krystaly a vyber si, kdo tě bude doprovázet do lesa i do pouště. [Průvodce stavbami, pomocníky a testováním](DRACI_DILNA.md).

**Magic Kingdom** přidala 16 modelů, zvířecí pomocníky, létajícího draka a nové výhledy v obou světech. [Co vyzkoušet a jak změny ověřit](MAGIC_KINGDOM.md).

Předchozí verze **Magic Ultra** přinesla jemnější světlo, nové povrchy staveb, upravené hory a vodu i úspornější vykreslování při letu. [Změny, výsledky měření a postup testování](MAGIC_ULTRA.md).

Během načítání se zobrazí pohled na les vytvořený z herních modelů. Na výšku a na šířku má vlastní kompozici. Po načtení scény můžeš hned hrát. Nové modely Marka, zámku a hnízda jsou součástí webové i přenosné verze.

**Tři zlatá pírka** jsou dobrovolné dobrodružství v obou světech. Vzlétni a proleť třemi různými zlatými branami. Sova v lese nebo fénix v poušti ti pomohou s řízením. Za každou bránu získáš pírko a na jedné z věží se rozsvítí světlo.

Po třetí bráně přistaň, klepni na **Hnízdo**, vyber místo a potvrď ho fajfkou. Auri zakrouží nad hnízdem a usne. V nabídce **Stavět** najdeš hnízdo i později, venku v obou světech a na Tvořivé louce. Plán zůstane v tomto prohlížeči i po restartu příběhu. Pokud už máš v uložené hře všechny tři brány, můžeš stavět rovnou.

Zvol hrdinu a svět, pak klepni na **Hrát** nebo **Pokračovat**. V nastavení vyber **Samo**, **Plynule** nebo **Nádherně**. V podrobnostech jsou i všechny ruční volby grafiky. Obtížnost **Pohádka** dává více času na reakci.

Když nevíš kudy dál, klepni v pauze na **Ukaž cestu**. Vlk ti poradí a při chůzi ukáže cestu světýlky. Po dokončení obou světů získá zlatou korunku.

Zkus získat tři stavitelské odznaky. Vysaď tři rostliny, postav z pěti hudebních kostek melodii nebo postav věž vysokou šest kostek. Odznaky se ukládají do tohoto prohlížeče a po přestavbě ti zůstanou. Výzvy můžeš splnit i po otevření truhly.

## Kouzelná dílna

V dobrodružství klepni na **Stavět → Kouzla**. Vyber si dráčka, obra, robůtka, pejska nebo skřítka. Přidej kostky, vyber barvu a klepni na **Vložit srdce a oživit**. Vždy tě doprovází jeden pomocník. Všechny tvoje návrhy se ukládají do tohoto prohlížeče.

V záložce **Kouzla** vyber most, hradbu, trampolínu, věž, ledovou cestu nebo duhový tunel. Nové kouzlo stejného druhu nahradí předchozí. Kouzla jsou dočasná, vlastní stavby z kostek zůstanou. U strážce se rychlé tlačítko mění podle situace. Při bouři zůstaň u hradby. Krystal nad hlavou sebereš skokem na trampolíně. Štít můžeš dál zrušit také u kořenů.

**Krumpáčem** kopni třikrát do stejného volného políčka. Pro další nález si vyber nové místo. V záložce **Poklady** se po dvou nálezech otevře tajná komnata s truhlou. Po čtyřech můžeš vylíhnout dráčka. Klepnutím na krystal zjistíš, co umí.

V lese otevři **Domov**. Postav si domek, výběh, sad, kašnu, jezírko a síň slávy. Stiskni **Projít se po louce** a dojdi ke dveřím. Po vítězství v obou světech můžeš zvolit **Prozkoumávat dál** a pokračovat ve stavění.

Tři rychlé zásahy vyšlou barevnou vlnu. Pro klidnější hraní lze omezit pohybové efekty. Dílna, nalezené krystaly a uložený příběh mají samostatné záznamy v místním úložišti. Starší stavby a příběhy se načítají beze změny formátu.

## Barevná dílna a hudební kostky

Ve hře otevři **Stavět → Barvy**. Vyber barvu a vzor, potom jeden ze tří nástrojů. **Kostka** staví, **Štětec** maluje jeden díl a **Kbelík** obarví spojené sousedy stejného druhu a odstínu. Změnu vrátíš jediným klepnutím na **Zpět**. Původní stavby lze upravovat i na Tvořivé louce.

Zkus vzor **Noty**. Každá z osmi barev hraje jiný tón. **Přehrát** zahraje až 16 posledních hudebních kostek podle pořadí stavění. V dobrodružství můžeš po klávesách na zemi běhat. **Dílna → Duhové piano → Postavit** ti připraví celou stupnici. V nabídce je i **Velké srdce**, které si můžeš přebarvit.

## První kostka a krumpáč

Vyber postavu a svět a stiskni **Hrát**. Kamarády, návod, film a stažení najdeš pod **Další**. V dobrodružství zvol na zemi zlaté **Stavět** dole nad mečem. Na své starší stavby se dostaneš i přes **Dílna → Tvořivá louka** v Kouzelném lese. Na prázdné ploše ti ručička ukáže jedno volné políčko. Vyber materiál a ťukni na něj.

- **Kopat** nebo klávesa **K** zapne krumpáč. Ťuknutím na svoji kostku ji rozbiješ. Na prázdném políčku vykopeš jednu vrstvu. Tři políčka u nápovědy ukazují hloubku.
- Třikrát kopni na stejném místě. Za první takovou jámu získáš **Duhu** pro obě dobrodružství i louku. Odměna ti zůstane i po zasypání nebo vrácení úpravy.
- **Zasypat** vrátí jednu vrstvu. **Zpět** a **Znovu** fungují i na kopání. Na rovné zemi můžeš znovu stavět. Postava z jámy vyjde automaticky.
- V každé oblasti lze vykopat až 384 políček do hloubky tří vrstev. Na tvořivé louce je k dispozici všech 18 × 18 polí. Uložené stavby z předchozí verze zůstávají čitelné. Hra ukládá změny do tohoto prohlížeče.

## Dílna a stavění tahem

**Zeď** vytvoří jedním tahem tři vrstvy kostek. Vyber **Řadu** a táhni prstem po zemi. **Podlahu** vytvoříš tahem z rohu do rohu. Na louce stejným tlačítkem přepneš zpátky na jedinou kostku. Celou úpravu lze vrátit i obnovit jedním krokem.

V **Dílně** najdeš chaloupku, rozhlednu, zahrádku, vlčí pelíšek, květnou bránu a altánek. Na louce jsou přímo v nabídce. Klepnutím umísti náhled na volné místo, otoč ho a vyber **Postavit**. V jeskyni se pod strop vejdou dvě menší předlohy. Stavbu můžeš rozebrat, přidat okna, ploty, trámy a truhlíky. V dobrodružství lze při stavění skrýt horní vrstvy a vidět skrz stěny před postavou.

Třikrát klepni na novou žílu a získáš jadeit v lese, mozaiku v poušti nebo hvězdné sklo v jeskyni. Odemčené díly zůstávají dostupné i na louce. Při stavění se přepočítají stíny po změně stavby nebo výhledu. Pohyb kurzoru sám o sobě nový průchod pro stíny nepotřebuje.

## Marek a kouzelné stavění

V nabídce jsou Vikoušek, slepice a Marek. Výběr se pamatuje v prohlížeči a všichni tři sdílejí postup. Marek má vlastní účes, portrét, oblečení, české oslovení a lidskou animaci chůze. Při pokračování promluví každá postava vlastním hlasem.

Na zemi zvol **Stavět** nad mečem nebo stiskni **B**. Hra se zastaví a ukáže volná políčka. Vyber díl a klepni na zem, horní nebo boční stěnu. Na mobilu posouvej paletu do stran. Šipky otáčejí kameru, lupy mění vzdálenost. **R** otáčí schody a střechy. Krumpáč vrátí díl i části bez opory, **Z** vrátí poslední úpravu. Zvol Hotovo nebo stiskni **Esc**. Na původní louce se dál otevře dílna s předlohou domečku.

- Smaragd roste vpravo u lesní brány, jantar vlevo na začátku pouště a ametyst vlevo u vstupu do jeskyně. U krystalu otevři stavění a klepni na něj nebo na Krystal. Každý trvale zpřístupní jeden materiál ve všech třech oblastech i na louce. Zvířátka i poklady dál přinášejí další díly.
- Ze dřeva můžeš položit chodník, z kamenů postavit věž, lucernou označit cestu. Jednu vrstvu postava překročí, vysoké stěny ji zastaví. Na mapě označují zlaté kostky skupiny staveb. Značka jeskyně je u vodopádu.
- Staví se do deseti metrů od postavy. Posuň se a znovu otevři stavění, aby šlo pokračovat dál. Každá oblast má vlastní limit 1 800 dílů, výška je dvanáct vrstev venku a čtyři v jeskyni. Úkoly, most v jeskyni, obyvatelé a strmé svahy mají chráněná místa. Na bezpečných políčkách můžeš kopat i zasypávat. Těžba je dobrovolná a k dokončení dobrodružství ji nepotřebuješ.
- Stavby se ukládají místně do samostatných položek `vikousek-workshop-v1-forest`, `-desert` a `-cave`. Restart příběhu je nemaže. Historie posledních čtyřiceti úprav v každé oblasti platí do zavření hry. Přenesení samostatného HTML do jiného zařízení nepřenáší uložené stavby.
- WebGL2 na zařízeních s limitem 16 KiB používá pro více než 256 matic atributy. Úprava ve `scripts/instance-limit.mjs` platí i pro přenosný soubor a při změně implementace Three.js vyžaduje kontrolu.

Lesní údolí podle výtvarné předlohy: skutečný výškový svět, pěší výprava k zámku a jednoduchý čarovný let. React 19, TypeScript, react-three-fiber 9, Three.js 0.180, Vite a Vercel.

## Verze 3.39.0 · Méně práce na jeden snímek

- Hlavní pohled, stíny a případný odraz jezírka sdílejí aktualizaci poloh objektů. Každá kamera dál počítá vlastní viditelnost. Kmeny, kořeny, lampičky, truhla a svatyně používají společné dávky. Prázdné skupiny stavebnice se vynechávají.
- Kamera vybírá překážky v okolí úsečky mezi postavou a požadovaným místem kamery. Výsledek porovnáváme s úplným průchodem mapy na 2 400 místech.
- Obloha se během hry vykresluje za neprůhlednou krajinou. Vzdálené koruny bezpečně mimo prostor mezi kamerou a postavou nepotřebují výpočet průhlednosti. Nastavení kvality, světla, rozlišení stínů i odrazy zůstávají stejné.
- V pauze a nad dialogem zůstává poslední snímek, ovládání včetně gamepadu běží dál. Změna velikosti nebo profilu obnoví obraz. Pauza se nezapočítává do živého měření přes `?qa=1`.

### Kontrola snímků

Použij lokální sestavení s `VICKY_LAB=1`, samostatnou instanci Chromium s povoleným WebGPU a ladicím portem na localhostu. Pro srovnání spusť druhý build před úpravou se stejnými soubory `qa/playtest.tsx` a `qa/frameAudit.ts`. Každý build má vlastní port. Ukázka pro les, pro poušť nahraď `forest` hodnotou `desert` a použij jiné výstupní složky.

```sh
REFERENCE=1 CDP_PORT=9361 SAMPLES=16 node qa/frame-audit.mjs 3191 /tmp/pred forest ultra webgpu
CDP_PORT=9361 SAMPLES=16 node qa/frame-audit.mjs 3192 /tmp/po forest ultra webgpu
node --import tsx qa/frame-compare.mjs /tmp/pred /tmp/po
```

Sonda pro Three r180 sleduje jeden podrobný snímek každého záběru a zvlášť měří další snímky. Shodné volání znamená stejný objekt, geometrii, materiál, stranu a rozsah ve stejném průchodu. Odraz, stín a vykreslení opačné strany jsou samostatné operace. Sonda nepočítá překrytí jednotlivých pixelů. Čas CPU zahrnuje odeslání příkazů a případné čekání na ovladač. Interval snímků vychází ze skutečných časových značek prohlížeče, animace používají řízené hodiny. Referenční režim připouští původní vykreslování během pauzy.

## Verze 3.38.0 · Motýlí zahrádky

V lese jdi rovně po hlavní cestě za vstupní branou. V poušti hledej oranžového motýlka před tržištěm. U motýlka vyber **Za motýlkem**, následuj vlka a u poupěte zvol **Probudit květ**. Další zahrádka čeká v lese za první zatáčkou a v poušti za první oázou. Přehled je v mapě. Po otevření obou květů v jednom světě poletí motýlek s vlkem. U otevřeného květu můžeš roj přivolat znovu.

- **23 · Animace.** Při rozhovoru reagují Míra, Cink, vlk a Vikoušek na délku repliky i na to, kdo právě mluví. Gesta, zvedání víček, natočení hlavy, odlesky a zbarvení tváří doplňují původní pohyb úst. Modely i hlasy pocházejí z verze 3.37.0.
- **24 · Průzkum.** V obou světech jsou dvě volitelné odbočky. Hráč si volí pořadí. Vlk při vedení čeká a v nebezpečí nebo při odletu přestane navádět. Uložení má volitelné pole `butterflies` se dvěma bity. Starší pozice jsou platné. Květy nejsou podmínkou dokončení příběhu. Panda se po ztrátě výhledu zastaví, modrý strážce prozkoumá okolí posledního spatřeného místa. Ovládání, rychlost a pravidla souboje zůstávají stejné.
- **25 · Výkon.** Keře se vykreslují ve dvou skupinách podle vzdálenosti. Zámek za koncem mlhy se vynechá s rezervou pro siluetu a stíny. Zvířata využívají opakovaně použitelné buňky pro rozestupy a společný seznam podle druhu. Prázdné skupiny neposílají matice na GPU. Při změně světa lze po dobu 2,2 s znovu využít již dekódované postavy. Nevyužité zdroje se uvolní.

### Ověření vydání

Spusť `npm test`, `npm run test:assets`, `npm run build` a níže uvedené scénáře. Pro porovnání použij samostatnou kopii verze 3.37.0 s dostupnými závislostmi. Časy procesoru pro simulaci zvířat se měří bez vykreslování. Výsledky nelze přepočítat na FPS.

```sh
node --import tsx qa/gardens.mjs
node --import tsx qa/dragon.mjs
node --import tsx qa/sky-sim.mjs
node --import tsx qa/replay.mjs /tmp/ref337
node --import tsx qa/crowd-perf.mjs /tmp/ref337
```

S izolovaným testovacím prohlížečem a místním serverem podle popisu níže můžeš použít další scénáře. Pro kontrolu dotyku slouží produkční sestavení na portu 3183. Na portu 3182 spusť sestavení `VICKY_LAB=1` pouze pro místní testování. Do produkce nasazuj běžné `dist`.

```sh
GARDENS=1 BACKEND=webgl CDP_PORT=9387 node --import tsx qa/dragon-touch.mjs 3183 /tmp/zahrada
POSTCARDS=1 CDP_PORT=9361 node qa/valley.mjs /tmp/les 3182 webgpu ultra gate guideWing flower pollen speaks pool castle
DESERT=1 POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/poust 3182 webgpu ultra dune guideWing flower pollen spring
CDP_PORT=9365 node qa/trail.mjs /tmp/motyli 3182 desert webgpu 72 garden
```

Návrat k předchozímu vydání je možný přes commit `725bbaa`. Při načtení v předchozí verzi se po novém uložení ztratí jen nový údaj o květech.

## Verze 3.37.0 · Hlasy kouzelného světa

U brány můžeš oslovit Míru nebo Cinka. České hlasy mají také shledání u vody s Pírkem a probuzení leknínů. Když přerušíš příběh nebo hru pozastavíš, zastaví se i hlas. V pauze lze vypnout **Hlasovou pomoc** a přesunout **Joystick** vpravo. Nastavení se ukládá na zařízení.

### Fáze 20 · Les, voda a kamera

- Překážky před hrdinou se ořezávají v prostoru mezi ním a kamerou. Odpadá viditelný bodkovaný vzor. Květiny se při detailních záběrech sklánějí. Aktivní znamení u studánky zůstává čitelné i v záhonu.
- U kořenů rostou kapradiny a zvonky. Šířka polostínu reaguje na výšku slunce, kontaktní stín na došlap a na výšku Míry. U vybraných tůní WebGPU High a vyšší zohledňuje úhel pohledu při deformaci odrazu. Mělčiny mají pohyblivou světelnou kresbu. Jde o výtvarnou aproximaci.
- Původní tři druhy stromů mají ve vzdálené variantě 140 trojúhelníků místo 254. Model zblízka zůstal stejný. Pro přegenerování použij `npm run assets:build`.

### Fáze 21 · Hlasy a animace

- 609 předem vytvořených nahrávek v češtině. Příběhy, úvodní film, rady a dílna využívají hlasy umělé inteligence OpenAI. Podklady, autorství a licence jsou v [přehledu hlasů](public/voices/CREDITS.txt). Uživatelé neposílají zvuk ani text do externí služby. Pokud nahrávka chybí, zůstane na obrazovce jen text.
- Zvuk se dekóduje přes Web Audio. Animace úst čtyř stávajících modelů z Meshy využívá amplitudu uloženou po 40 ms. Při změnách délky audia aktualizuj obálku v `voiceClips.ts`. Pohyb je odvozený od hlasitosti. Nejde o přesné rozlišení hlásek. Vlk při čekání natáčí uši, zvedá čenich a reaguje ocasem.

### Fáze 22 · Ovládání a výkon

- Dotykový ovladač aktualizuje přímo dva posuny, používá původní citlivost a uvolní se i při otočení obrazovky. Nastavení strany nemění směr pohybu. Adaptivní rozlišení reaguje i na pravidelné propady při dobrém průměru. Při krátkém dialogu se nemění. Cinematic Extreme má stále pevný profil.
- Polní květina má 37 trojúhelníků oproti původním 57. Kontrola všech atributů geometrie je součástí `npm test`. Další kontroly spustíš příkazy `npm run test:assets`, `npm run build`, `node --import tsx qa/dragon.mjs`, `node --import tsx qa/sky-sim.mjs` a `node --import tsx qa/replay.mjs /tmp/ref336`. Poslední příkaz vyžaduje samostatnou kopii verze da99a7b se závislostmi.
- Použij samostatný lokální server a prázdný profil Chromia pro dotykový test podle verze 3.36.0 níže. Test navíc kontroluje skutečné přehrání audia a obě strany joysticku. Video z `qa/trail.mjs` používá skutečné události a časy dialogů v simulaci. Zvuk se skládá přes OfflineAudioContext. Testovací sestavení s `VICKY_LAB=1` není určeno k publikaci.

## Verze 3.36.0 · Dračí hvězda

U vstupu do lesa i pouště jdi pár kroků vpravo k tyrkysové dračici a vyber **Pomoci Míře** (E, tlačítko na obrazovce nebo B na ovladači). Následuj vlka a projdi třemi stopami. U studánky šlápni na zářící znamení. V každém světě je pořadí jiné a vlk ti při chybném kroku napoví. Za souhvězdí získá vlk hvězdu na obojek. U studánky si můžeš přehrát závěr znovu.

- Fáze 17 přidává stíny ve spárách z hloubky obrazu na WebGPU Ultra a Cinematic, místní přízemní mlhu, kresbu kmenů a světelné odlesky na vodě. Jde o aproximace. Počet průchodů scénou kvůli nim neroste.
- Fáze 18 přináší nový původní model z Meshy v `public/cast/mira-v1.glb` (12 408 trojúhelníků). Oči, úsměv, křídla, hlavu a ocas animuje hra. Vlk pomáhá na volné trase a počká, když zůstaneš pozadu. Ovládání chůze a boje se nemění.
- Fáze 19 přidává dvě varianty malé hvězdárny a volitelnou výpravu. Postup patří k uložené hře daného světa. Staré pozice bez pole `dragon` začínají krokem 0. Uložený krok 7 zachová odměnu. Načtení nikdy nevynutí filmovou scénu. Květiny mají společnou geometrii pro okvětní lístky, střed i stonek. Tráva používá méně trojúhelníků.
- Testuj pomocí `npm test`, `npm run test:assets`, `npm run build` a `node --import tsx qa/dragon.mjs`. Poslední příkaz ověřuje 128 tras na dvou obtížnostech při 15, 30, 60 a 120 krocích za sekundu.
- Pro dotykový test na samostatném lokálním serveru s produkčním sestavením spusť `CDP_PORT=9369 BACKEND=webgl node --import tsx qa/dragon-touch.mjs 3153 /tmp/touch`. Používej vyhrazený testovací profil Chromia i lokální port, protože se nastavuje uložená pozice. Pro film na lokálním testovacím sestavení s `VICKY_LAB=1` použij `CDP_PORT=9361 node qa/trail.mjs /tmp/film 3152 desert webgpu 80 dragon`. Rychlost snímání neurčuje skutečnou snímkovou frekvenci zařízení.

## Verze 3.35.0 · Nebeská stezka

Vzlétnout můžeš pomocí **F**, tlačítka **LET** nebo levého předního tlačítka na ovladači. Nahoře najdeš sovu v lese a fénixe v poušti. Vyber **Letět se sovou** nebo **Letět s fénixem** (E nebo B na ovladači). Průvodce tě dovede k nejbližší nezískané bráně a pak se zastaví. Chceš letět sám? Pohni páčkou, otoč kameru nebo zvol **Volný let**. Po třetí bráně dostaneš zlatá křídla. Po přistání ptáček ukazuje na blízké diamanty.

- Stezka využívá původní tři kruhy v každém světě a uložené pole `adventure.rings`. Po načtení máš řízení v ruce. Průchod bránami je dobrovolný. Hlavní úkol, ovládání chůze a souboje zůstávají stejné.
- Sova a fénix jsou dva původní modely vytvořené pro tuto hru v Meshy. Modely v `public/cast` mají vlastní texturu. Šest pohybových masek pro každý model vzniká lokálně v `skyArt.ts`. Offline převod očekává exporty owl.glb a sunbird.glb a používá `node scripts/pack-party.mjs /cesta/k/exportum owl` a obdobně sunbird. Pro hraní ani sestavení se účet nebo klíč k Meshy nepoužívá.
- Každá dvojice ostrovů sdílí jeden mesh. Hráčovy světelné stopy uchovávají nejvýš 24 vzorků pro každé křídlo. Performance a Balanced vynechávají stopy i pás světla v TSL. Omezení efektů vypne záblesk brány, jiskry i stopy. Mraky sdílejí jednu instancovanou geometrii.
- Herní kontrola probíhá přes `npm test`, `npm run test:assets`, `npm run build` a `node --import tsx qa/sky-sim.mjs`. Shodu chůze a bojů s verzí 3.34.0 ověřuje `node --import tsx qa/replay.mjs /cesta/k/verzi-3.34`.

### Záznam letu a dotykový test

Použij samostatný místní profil Chromia s CDP. Dotykový scénář nastaví testovací pozici pouze na vyhrazeném lokálním serveru s produkčním sestavením. Pro snímky a záznam spusť místní sestavení s `VICKY_LAB=1` v jiném adresáři. Laboratorní stránky nepatří do produkčního sestavení.

```sh
CDP_PORT=9369 BACKEND=webgl node --import tsx qa/sky-touch.mjs 3143 /tmp/nebe-dotyk
POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/les 3142 webgpu ultra ascent skyI skyII skyIII corona scout
DESERT=1 POSTCARDS=1 CDP_PORT=9361 node qa/valley.mjs /tmp/poust 3142 webgpu ultra ascent skyI skyII skyIII corona scout
CDP_PORT=9361 node qa/trail.mjs /tmp/nebe 3142 desert webgpu 80 sky
```

## Verze 3.34.0 · Cinkovy tři zvonky

U vstupní brány se podívej trochu doleva. Malý fenek v tyrkysové šále čeká u cesty. Vyber **Pomoci lišáčkovi** na obrazovce, klávesou **E** nebo tlačítkem **B** na ovladači. Následuj vlka a projdi třemi zvonky. V lese vede pěšina doprava, v poušti ke karavaně. Vrať se k Cinkovi a vyber **Vrátit zvonky**. Na mapě **M** uvidíš postup. Pohyb, akce nebo **Přeskočit příběh** ukončí záběr. Písničku můžeš později přehrát přes **Pozdravit Cinka**.

- Fáze 14. Nový původní model z Meshy s pěti lokálními deformacemi, pohybem uší, hlavy a ocásku, mrkáním a odlesky v očích. Převod zdrojového exportu `fenek.glb` využívá `node scripts/pack-party.mjs /cesta/k/exportu fenek`. Při výpadku modelu ho zastoupí jednodušší figurka. Hra ke spuštění nepotřebuje účet ani klíč.
- Fáze 15. Vlk se při hledání zastaví, když zůstaneš pozadu. Zvonky jsou slyšet ve směru cíle. Každý svět má vlastní melodii pro flétnu a syntetické smyčce. Hudbu a efekty lze vypnout odděleně. Strážci umí jednou obejít překážku na cestě k poslednímu známému místu. Časy útoků, chůze a soubojů zůstaly stejné.
- Ukládají se pouze kroky 1–5 do volitelného pole `chimes` v daném světě. Starší pozice bez tohoto pole začnou s dostupným úkolem. Získání pokladu na zvoncích nezávisí. Omezení efektů zachová původní kameru a vypne poskakování a poletující jiskry.
- Fáze 16. Stromy mají podrobnější okraje korun, barvy RGBA8 a prostřední stupeň detailu se stejnými buffery. Dlaždice za koncem mlhy se testují v souřadnicích kamery. Odraz a hlavní kamera si ponechávají samostatné ořezání po stranách.

### Ověření 3.34.0

V kořeni projektu spusť `npm test`, `npm run test:assets`, `npm run build`, `node --import tsx qa/chimes.mjs` a `node --import tsx qa/replay.mjs /cesta/k/verzi-3.33`. Starší adresář musí mít dostupné závislosti. Test trasy používá běžné vstupy, dvě úrovně, obě obtížnosti a čtyři frekvence simulace.

Prohlížečové testy vyžadují zvláštní testovací profil Chromia s lokálním CDP. Používej vyhrazený lokální port, scénář dotyku přepisuje pozici pouze na testovacím localhostu. Příklady pro server s obsahem dist na portu 3133 a samostatný laboratorní build na portu 3132 jsou níže.

```sh
CHIMES=1 CDP_PORT=9369 BACKEND=webgl node --import tsx qa/lilies.mjs 3133 /tmp/cink-dotyk
CDP_PORT=9365 node qa/chime-audio.mjs
VICKY_LAB=1 npx vite build --outDir /tmp/lab
POSTCARDS=1 CDP_PORT=9361 node qa/valley.mjs /tmp/cink-les 3132 webgpu ultra gate fox trio bread stream crown
DESERT=1 POSTCARDS=1 CDP_PORT=9361 node qa/valley.mjs /tmp/cink-poust 3132 webgpu ultra dune fox trio camp spring blue temple sunheart
CDP_PORT=9365 node qa/trail.mjs /tmp/cink-film 3132 desert webgpu 80 chimes
```

Video používá uložený stav se třemi nalezenými zvonky. Test přehraje poslední příchod a rozhovor v krocích 0,05 s, ukládá obraz desetkrát za sekundu a zvuk efektů i hudby syntetizuje ze stejných funkcí v OfflineAudioContext. Neslouží k měření FPS.

## Verze 3.33.0 · Tajemství pod vodopádem a zpívající oázy

- V lese vyřeš libovolnou hádanku na slavnosti. Od pekárny vyraz podél květin s kapříkem k vodopádu. Na pravém břehu použij **Zahrát na lekníny**. Pokud doprovázíš Pírko, nejprve zavolej maminku. Vchod do jeskyně zůstal za vodou. V poušti vyzkoušej každou ze tří obnovených oáz. Tóny lze přehrát i bez zvuku podle tvarů. Rytmus je volný, chyby nic nestojí.
- Ovládání podporuje dotyk, čísla 1–3, šipky, Enter a R pro zopakování. Na ovladači použij B u vody, volbu křížem a A. Tlačítko B nebo Escape zavře hádanku. Odměna je součástí rozehraného světa. Ukládají se jen vyřešená místa, scénka a rozpracovaná píseň se po načtení neopakují. Starší pozice zůstávají platné. Po výhře v lese tlačítko pro poušť respektuje již rozehranou poušť.
- Obě úrovně mají vlastní závěrečnou melodii a znak nad truhlou. Les získal podrost, poušť kvetoucí břehy, karavanový trh, detailnější chrám a pohyblivé světlo na vodě. WebGPU Ultra a Cinematic rozptylují světlo v prachu podle větru. Postavy používají stávající lokální modely z Meshy s novými gesty. Herní kamera se při klidných efektech k leknínům nepřepíná.
- Ověření lze spustit příkazy `npm test`, `npm run test:assets`, `node --import tsx qa/lily-sim.mjs`, `node --import tsx qa/replay.mjs /cesta/k/verzi-3.32` a `npm run build`. V porovnávaném adresáři musí být dostupné závislosti.
- V odděleném testovacím profilu Chromia s lokálním CDP spusť nad místní kopií dist příkaz `CDP_PORT=9361 node --import tsx qa/lilies.mjs 3125 /tmp/lekniny`. Používej vyhrazený lokální port, kontrola nastaví na této adrese vlastní testovací pozici. Pro WebGL2 přidej `BACKEND=webgl`.
- Pro snímky použij zvláštní sestavení `VICKY_LAB=1 npx vite build --outDir /tmp/lab` na lokálním portu 3126 a `POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/les 3126 webgpu ultra lotus fishway gate bread stream lilies reveal necklace crown`. Pro poušť použij `DESERT=1 POSTCARDS=1 CDP_PORT=9361 node qa/valley.mjs /tmp/oazy 3126 webgpu ultra dune camp dry spring blue sunset temple gold bloom sunheart`. Výhra je vždy poslední záběr. Příkaz `CDP_PORT=9365 node qa/trail.mjs /tmp/melodie 3126 entrance webgpu 80 lilies` zaznamená příchod a scénku po automatickém zadání tónů v herní simulaci. Testovací stránka se do běžného sestavení nedostane.

## Verze 3.32.0 · Hvězdní kapříci

Za první bránou se dej doprava k pekárně. U stánku s červenou stříškou a kapříkem vyber **Pekárna · Hádanka**. Až se Ouško zeptá na křupavý měsíček, ukaž na rohlíček. Když je vlk s tebou, rybka přiletí až k jeho čumáčku. Najdeš ji také v tůňce u vodopádu. V dalších třech stáncích získáš tři další barvy.

- Každá správná odpověď odemkne jednoho kapříka. Mapa **M** ukazuje počet lampionů a zbývající stánky. Uložení nadále využívá pole `stalls`. Splněné hádanky ze starších verzí se počítají automaticky. Vypuštěním lampionů u stejného stánku můžeš setkání zopakovat. Zvířátka ani předměty nepřibydou duplicitně.
- Návštěva trvá 5,3 s a dá se přeskočit pohybem, otočením, akcí nebo tlačítkem **Přeskočit příběh**. Během záběru stojí protivníci. Při omezení efektů zůstává kamera u hráče, kapříci nevyskakují a kvetoucí větve se nehoupou. Se vzdáleným vlkem dostaneš odměnu bez přesunu kamery. Chůze, ovládání a pravidla boje zůstávají stejné.
- Všech pět tůní sdílí čtyři původní modely s animovaným ocasem a ploutvemi. Hra zobrazuje hejno u nejbližší vody. Kruhy po dopadu vznikají v místě kontaktu. Vodní materiál v TSL vrství světlo podle proudění, počasí a výšky nad hladinou. Jemné světelné vzory jsou stylizované. Úsporná varianta využívá jeden vzorek textury místo dvou.
- Stánky mají vlastní malované oblouky, lampiony, směrovky ve tvaru ryb a výrobky v rukou prodavačů. Květy u vstupní brány se ohýbají podle větru s největší výchylkou na koncích trsů.
- `npm test`, `npm run test:assets`, `npm run build` a `node --import tsx qa/fair-sim.mjs` ověří modely, simulaci hry a 1 280 návštěv. Kontrola vstupů proti minulé verzi používá `node --import tsx qa/replay.mjs /cesta/k/verzi-3.31`. Obě verze potřebují nainstalované závislosti.
- V samostatném testovacím profilu Chromium spusť `CDP_PORT=9361 node --import tsx qa/fair.mjs 3113 /tmp/trh` proti místnímu serveru s produkčním obsahem dist. Přepíše místní testovací pozici na tomto portu. Ověří dotyk, klávesnici i virtuální ovladač.
- Pro obrazovou kontrolu použij `VICKY_LAB=1 npx vite build` a místní server na portu 3112. Příkazy `POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/detail 3112 webgpu ultra kiss gate school bread ripple family stream bank moon fern pier rose festival bridge courier soar` a `CDP_PORT=9361 node qa/trail.mjs /tmp/film 3112 entrance webgpu 72 fair` zaznamenají scény a události. Pro nasazení používej běžné sestavení bez laboratoře.

## Verze 3.31.0 · Hvězdný plášť

V nastavení zvol **Postavy → Pohádkové**. Ozdoby Vikouška uvidíš zepředu při otočení kamery u pekárny. Zkus pohladit vlka nebo se rozběhnout přes první bránu. Při chůzi, skoku i letu si všimni zlaté výšivky na zádech. Volba **Původní** zůstává k dispozici. Uložení hry, pravidla boje a pohyb se nezměnily.

- Čelenka, spona, stuhy a plášť tvoří jednu vrstvu na stávající kostře postavy. Dva morfovací cíle ovládají pohyb látky podle chůze, deště a letu. Vlk má vlastní vrstvu srsti, která přebírá barvy a váhy kostí z povrchu původního modelu. Po změně kvality se uvolní použité materiály a geometrie. Profil s nižším detailem kreslí 4 760 přidaných trojúhelníků místo 16 088.
- Světlo pod korunami se promítá na cestu a terén pomocí jednokanálové textury s mipmapami a materiálů TSL. Tato stylizace doplňuje dynamické stíny. V dešti a v noci slábne. Omezení efektů zastaví chvění vzoru.
- Stromy a skály se vykreslují po druzích a úrovních detailu. Každý kus posuzujeme samostatně podle kamery. Blízké stromy zachováme i za kamerou kvůli stínům a odrazům. Třímetrové pásmo brání přeskakování detailu u hranice. Při letu se dohled zvětšuje.
- `npm test` zahrnuje 1 000 změn pohledu. `npm run test:assets` nově zkouší také 720 póz obou vrstev včetně rychlé varianty. Pro kontrolu pohybu proti 3.30.0 použij `node --import tsx qa/replay.mjs /cesta/k/verzi-3.30` s nainstalovanými závislostmi v obou verzích.
- V lokálním sestavení `VICKY_LAB=1 npx vite build` s testovacím Chromium porovnej záběry přes `POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/plast 3102 webgpu ultra joy pair pet step gate fern trail shower night`. Port 3102 patří místnímu serveru sestavení. `CDP_PORT=9365 node qa/trail.mjs /tmp/beh 3102 entrance webgpu 80 party` zaznamená pohlazení, běh, kouzlo a skok. Pro nasazení používej běžné `npm run build` bez laboratoře.

## Verze 3.30.0 · Pírko a vrbová tůň

Za první bránou se dej doprava k pekárně. U cedule **Květinový vršek** najdi žluté káčátko pod zlatým pírkem. Vyber **Pomoci káčátku** dotykem, klávesou **E** nebo tlačítkem **B** na ovladači. Následuj vlka k vodopádu. Pokud se vzdálíš, Pírko na tebe počká. Na mapě **M** je vidět zbývající cesta.

- U vody počkej na Pírko a vyber **Zavolat maminku**. Vlk získá zlaté pírko na šátek. Krátkou scénu můžeš znovu přehrát u stejného břehu. Přeskočíš ji pohybem, otočením, skokem, akcí nebo klávesou **E**. Při omezení efektů zůstane kamera u hráče.
- Během setkání stojí protivníci. U vchodu má přednost jeskyně. Při boji se setkání nespustí. Výprava je dobrovolná a nemění pravidla boje, rychlost chůze ani podmínky dokončení lesa.
- Uložená pozice s volitelným polem `feather` zachycuje postup v celých metrech od 0 do 25. Hodnota 26 značí získanou odměnu. Starší pozice bez tohoto pole fungují dál. Čas a polohu kamery filmové scény neukládáme.
- Na březích pěti tůní rostou vrby a lekníny. Dekorativní kameny, stromy i plůtky jsou průchozí. Vlny v TSL sledují oba ptáky. Vyšší profily přidávají živý odraz ve vodě pomocí stávajícího zrcadla. Úsporná varianta snižuje počet listů a hustotu modelů.
- `npm test`, `npm run test:assets`, `npm run build` a `node --import tsx qa/feathers.mjs` ověří pozice, průchody a uložení. Poslední skript zkouší tři souběžné trasy, dvě obtížnosti a čtyři frekvence vstupů. Pro ověření dotykem použij samostatný místní server s obsahem `dist` a prázdný profil Chromium. Test `CDP_PORT=9361 node --import tsx qa/feather-touch.mjs 3092 /tmp/pirko` přepisuje místní testovací pozici na tomto portu.
- Se sestavením `VICKY_LAB=1 npx vite build --outDir /tmp/forest330` a místním serverem na portu 3091 lze pořídit snímky `POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/vrby 3091 webgpu ultra family drops stream hollow trail moon gate willow bank` a záznam `CDP_PORT=9361 node qa/trail.mjs /tmp/setkani 3091 entrance webgpu 60 rescue`. Testovací stránka se do produkce nesestavuje.

## Verze 3.29.0 · Slavnost lampionů

Od první brány se vydej doprava po pěšině k domečku u vodopádu. Před ním stojí pekař Ouško u vozíku s červenou stříškou. Přijď k němu a klepni na **Pekárna · Hádanka** nebo stiskni **E** (na gamepadu **B**). Vyber obrázek dotykem, šipkami a Enter, číslem 1 až 3 nebo směrovým křížem a **A**. Rozhovor ukončíš křížkem, **Esc** nebo **B**. Po dobu hádanky je svět pozastavený. Když se spleteš, dostaneš nápovědu. Když zapneš hlasové pokyny, uslyšíš otázku i nápovědu od své pohádkové postavy.

- Další stánky najdeš u rybářského domku, zahradnice a růžového domku. Na mapě **M** jsou vedle domků lampiony. Dokončené mají zlatou výplň a zatržítko. U rozsvíceného stánku můžeš lampiony pustit znovu.
- Po čtvrté hádance tě lesem doprovází královna světlušek. Pořadí je libovolné. Počítají se pouze různé stánky. Ukládají se vyřešené hádanky, rozhovor ani animace se neukládají. Starší pozice jsou kompatibilní.
- Obyvatelé přecházejí mezi domem a stánkem. Zdraví tě, za deště se drží u stříšky a na protější straně cesty hledají potravu ježci. U stánku dostane přednost probíhající příběh. Během letu nebo blízko protivníka je hádanka vypnutá.
- Původní průchodnost mapy zůstává stejná. Vozíky a zvířátka jsou scénické objekty. Osvětlení stánků využívá stávající lokální světlo mezi kouzly. Úsporné profily zkracují dohled a snižují počet lampionů, s omezením efektů stoupají jen čtyři a pomaleji.

Pro testy slouží `npm test`, `npm run test:assets` a `npm run build`. Příkaz `node --import tsx qa/fair-sim.mjs` prověří 1 280 krátkých příchodů ke stánkům na obou obtížnostech včetně nápověd a obnovení pozice. V prohlížeči s vyhrazeným místním profilem Chromium a CDP lze použít `CDP_PORT=9365 node --import tsx qa/fair.mjs 3087 /tmp/fair` proti statickému serveru sestavení na portu 3087. Test zapisuje vlastní testovací pozici na místní adrese. Pro laboratorní sestavení s `VICKY_LAB=1` lze použít scénář `node qa/trail.mjs /tmp/fair-film 3086 entrance webgpu 60 fair` s nastaveným CDP_PORT. Ten simuluje poslední návštěvu u pekaře, volbu obrázku zadá přímo a zaznamená 3D plátno i zvukové události.

## Verze 3.28.0 · Čtyři tóny pro vlka

U brány se zastav poblíž jelena se zlatým parožím a vyber **Zpívat s vlkem**, stiskni **V** nebo pravé horní tlačítko **RB** na gamepadu. Počkej, až jelen odpoví. Na vlkově šátku se rozzáří kamínek. Další tóny najdeš v háji, u mostu a u vodopádu. Polohy i zbývající tóny najdeš na mapě (**M**). Až bude píseň celá, můžeš si ji poslechnout znovu při pohlazení vlka.

- Zpěv je dobrovolný. Pokud je blízko strážce, nejprve mu pomoz. Písnička funguje i v libovolném pořadí a opakování nepřidává další kamínek. Ovládání cesty, soubojů, letu a pohlazení zůstává stejné.
- Vlk nastraží uši, otočí hlavu a odpoví jelenovi. Oba společníci dostali mrkání a úsměv. Výraz využívá původní kostru, lokální deformaci a barevnou vrstvu na stávajícím povrchu obličeje. Tóny a jejich ozvěna vznikají ve Web Audio.
- Záběr zruší pohyb, otočení kamery, skok, akce nebo opětovná volba zpěvu. Pauza zastaví herní hodiny. Při omezení efektů zůstává běžná kamera. Ukládají se pouze tóny, které už dostaly odpověď. Starší pozice jsou kompatibilní.
- Při úpravě modelu vlka zkontroluj polohu očí a vrcholy 10172 a 1459 ve švu šátku. Test póz kontroluje také uchycení ozdoby při změně polohy a natočení celého modelu.

Kontrola v lokálním testovacím sestavení s `VICKY_LAB=1` používá verzi stránky bez HUD. Ukázka finále začíná s dalšími třemi tóny v uloženém stavu. Mobilní kontrola běží nad běžným produkčním sestavením v čistém profilu prohlížeče.

```sh
CHORUS=1 POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/pisen 3082 webgpu ultra gate hart bank bridge fern pair pet
CDP_PORT=9361 node qa/trail.mjs /tmp/duet 3082 entrance webgpu 72 duet
CHECK_CAST=1 CHECK_SONG=1 OUT=/tmp/dotyk CDP_PORT=9365 node qa/mobile.mjs 3083
```

## Verze 3.27.0 · Živé údolí

U první brány se podívej doprava mezi květiny. Jelen se zlatým parožím sleduje Vikouška a při přiblížení se rozplyne ve světluškách. Potkáš ho i v háji, u mostu a u vody. V boji ustoupí. Nic neblokuje, pohyb a pravidla hry zůstávají stejné.

- Čtyři chaloupky zdobí zavěšená světla, rozety a větrné růžice. Po návratu světlušky svítí lucerny u první dílny jasněji. Omezení efektů zklidní pohyb.
- U čtyř vodopádů přibyly skalní římsy, převislé rostliny a za slunce duha v tříšti. Mělčiny a hlubší voda se liší barvou. Déšť mění odlesky na hladině a na kamenné cestě.
- Na vyšších profilech WebGPU vrhají mezery v korunách světelné skvrny do obrazu podle hloubky scény. Pro paprsky a osvětlení povrchu se používá společná procedurální maska. Dva nejlehčí profily vynechávají jednotlivé kruhy kapek.
- Každá kapradina má stále 60 lístků, ale nová skládaná geometrie včetně stonků vyžaduje jen 310 trojúhelníků místo 1 440. Dlaždice má zkosené horní hrany a plochý střed, celkem 60 místo 300 trojúhelníků.

Kontrola prostředí v lokálním sestavení s `VICKY_LAB=1` a spuštěným testovacím Chromiem používá `CDP_PORT` pro port ladění. Číslo 3078 níže označuje HTTP port sestavení. Pomocné ovládání scén je dostupné jen v testovacím sestavení.

```sh
GEOMETRY=1 POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/udoli 3078 webgpu ultra gate fern shower lamps morning shore bank bridge
CDP_PORT=9361 node qa/trail.mjs /tmp/vyprava 3078 entrance webgpu 84 valley
```

## Verze 3.26.0 · Pohádkové postavy

V pauze přepneš **Postavy** mezi volbami **Pohádkové** a **Původní**. Předvolba se ukládá zvlášť, takže neovlivní postup ani ovládání. Při načítání nebo výpadku zůstává původní model. Zkus se zastavit u vlka a stisknout **E**.

- Pět vlastních návrhů z Meshy je v `public/cast/*-v1.glb`. Všechna data jsou součástí hry. Aplikace se k Meshy nepřipojuje. Pro spuštění a sestavení není potřeba klíč.
- Vikoušek a vlk používají animované kostry. Pohyb vychází z uražené vzdálenosti, zbytek pózy upravují herní události. Auri skládá křídla a otáčí ocasem, panda pohybuje tlapkami, zvedá amulet a naklání hlavu. Lesní strážci mají vlastní kostry a sdílejí geometrii i texturu.
- `npm run test:assets` kontroluje animace, dotyk se zemí, opakování póz, velikost souborů a nezávislost koster. `npm test` kontroluje herní pravidla. Porovnání s předchozí verzí lze spustit příkazem `node --import tsx qa/replay.mjs /cesta/k/predchozi-verzi`.
- Volitelný offline import `node scripts/pack-party.mjs /cesta/k/exportum` vyžaduje ImageMagick a původní exporty `{vicky,wolf}-{walk,run,extra}.glb`, `{sprig,panda}-walk.glb` a `auri.glb`. Běžný build používá již připravené soubory.
- Testovací sestavení `VICKY_LAB=1 npx vite build --outDir /tmp/party-lab` má vlastní stránku pro snímky. Po spuštění místního HTTP serveru nad tímto adresářem na portu 3071 a testovacího Chromia s CDP na portu 9365 použij příkazy níže.

```sh
POSTCARDS=1 CDP_PORT=9365 node qa/valley.mjs /tmp/portrety 3071 webgpu ultra pair gate pet joy step auri bestiar
CDP_PORT=9365 node qa/trail.mjs /tmp/vyprava 3071 entrance webgpu 76 party
```

## Verze 3.25.0 · Světluška na cestě domů

V lese se u levého sloupu vstupní brány zastav u Lípy. Klepni na **Oslovit Lípu** nebo stiskni **E**. Sleduj s vlkem zlatá světla. Za bránou se dej doprava k první chaloupce. U Knotka zvol **Vrátit světlušku**. Rozsvítí se okna i lucerny a vlk získá zlatou ozdobu. Rozhovor ukončí pohyb nebo opakované stisknutí tlačítka. Volba pro omezení pohybu vypíná přiblížení kamery. Úkol je dobrovolný a jeho stav se ukládá s běžným postupem.

- Dva původní návrhy postav byly vytvořeny a opatřeny kostrou v Meshy. Zkomprimované GLB v `public/cast` obsahují textury i animace Idle, Big Wave Hello a Happy Jump. Skript `node scripts/pack-neighbor.mjs vstup.glb vystup.glb` upraví vložený atlas z exportu pomocí ImageMagick. Na hraní i sestavení stačí lokální soubory v repozitáři. Hra ke službě Meshy nepřistupuje.
- WebGPU při kvalitě High, Ultra a Cinematic Extreme počítá přízemní mlhu v 5, 8 nebo 12 vzorcích podél pohledového paprsku až k hloubce scény. Prostup slunce korunami je aproximovaný šumovou texturou. WebGL2 a úsporné profily si ponechávají původní mlhu. Vítr, déšť, stíny a kouř z komínů používají herní čas.
- `npm test` zahrnuje předávání světlušky a kompatibilitu uložených her. `npm run test:assets` ověří také obě kostry. `node --import tsx qa/light-route.mjs` odehraje úkol od startu v obou obtížnostech při třech časových krocích.
- V lokálním testovacím sestavení lze příběhové záběry zkontrolovat pomocí `node qa/valley.mjs /tmp/les 3051 webgpu ultra keeper lipa knot delivered` a natočit obě setkání přes `node qa/trail.mjs /tmp/film 3051 entrance webgpu 64 keepers`. Používej vlastní testovací prohlížeč s CDP a nastav jeho port v `CDP_PORT`. Pro film se úseky skládají v 10 snímcích za sekundu.

## Verze 3.24.0

Duby mají široké rozložité koruny, břízy světlé kmeny a převislé listy a třešně růžové shluky květů. Stávající kmeny u vstupu obrůstají břečťan a choroše. Nové původní modely s dvojí úrovní detailu jsou v `public/models`. Vytváří je `npm run assets:build`.

Slunce sleduje mřížku stínové mapy, kolem kořenů je tmavší tráva a pod došlapujícími tlapkami i botami vzniká kontaktní stín. WebGPU na profilech High, Ultra a Cinematic Extreme vykresluje odraz nejbližší viditelné hladiny pod vodopádem nebo hlavním mostem. Ve vzdálenosti 20 až 32 metrů odraz mizí. Odráží se vybraná geometrie, včetně postav, stromů a vodopádů. Performance, Balanced a WebGL2 používají levnější barevný odlesk.

Vikoušek má vyšívaný kabátek, sponky, mašli a manžety. Vlka zdobí šátek se sponou a vrstvená srst. Auri získal šupiny a čelenku, slepička ozdobné peří. Klouby a pohyb jsou původní.

Pro srovnávací záběry s lokálním testovacím prostředím použij příkazy níže. Přepnutí u vody ověří přechod Ultra → Performance → Ultra ve stejné hře.

```sh
CDP_PORT=9365 node qa/valley.mjs /tmp/valley 3040 webgpu ultra pair bank shore glade oaks gate grove house
CDP_PORT=9365 node qa/switch.mjs /tmp/check-water 3040 webgpu ultra bank
```

## Verze 3.23.0

Vstupní bránu rámují kvetoucí větve, cestu lemují kapradiny a nové lampášky. Směr slunečních paprsků se řídí denní dobou. Čtyři chaloupky poznáš podle různobarevných šindelů a rozet. Na mostě přibyly květinové girlandy a na zámku praporky. Pod vodopády se proud tříští o hladinu mezi lekníny. Zlaté kouzlo vykreslí na zemi světelný ornament. V režimu omezených efektů je slabší, neotáčí se a nepřidává hvězdy.

Chůze, ovládání, zásahy, kolize i uložené pozice zůstávají stejné. Nové detaily se skládají do společné geometrie. Profily Performance a Balanced snižují množství listů, šindelů a vodní tříště.

### Opakování vizuální kontroly

Vytvoř místní verzi pomocí `VICKY_LAB=1 npx vite build --outDir dist-lab`, spusť `python -m http.server 3040 --bind 127.0.0.1 --directory dist-lab` a použij samostatný testovací profil Chromia s ladicím portem. Příklad pro port 9365 je níže.

```sh
CDP_PORT=9365 node qa/valley.mjs /tmp/valley 3040 webgpu ultra gate grove house bank pool bridge castle night magic
CDP_PORT=9365 node qa/trail.mjs /tmp/trail 3040 entrance webgpu 64 spell
```

První skript použije pevné pozice ve hře a uloží PNG se statistikami vykreslení. Druhý přehrává vstupy v krocích po 50 ms a ukládá snímky, události a zvuk efektů. Výsledných 20 snímků za sekundu určuje rychlost přehrávání videa, výkon hardwaru je nutné měřit zvlášť. Běžný `npm run build` nepřidává testovací obrazovku do hry.

Shodu pohybu postav a soubojů s předchozí verzí kontroluje `node --import tsx qa/replay.mjs /cesta/k/predchozi-verzi`. Skript porovnává otisky stavů po jednotlivých krocích v lese i na poušti při obou obtížnostech. Po odehrání běžecké části umístí postavu přímo před protivníka.

## Verze 3.22.1

Při změně grafického profilu se mapa stínů vytvoří znovu. Tím se na WebGL2 odstraní pokus o kreslení s uvolněnou texturou. Otisky nadále používají jednu společnou texturu i při změně hustoty terénu.

## Verze 3.22.0

Vikoušek, slepice a vlk přizpůsobují nohy povrchu. Na písku a v trávě najdeš otisky bot, tlapek i ptačích prstů. Zkus se zastavit na hraně kamene a dřeva v jeskyni a poslechni si změnu kroků. Vlk při běhu drží krok vedle hráčky a na lávkách se stáhne od zábradlí. [Porovnání pohybu a postup ověření](KROKY.md) popisuje změny od verze 3.21.0.

## Verze 3.21.0

Vikoušek má novou geometrii vlasů, plynulé mrkání a dvoukloubový došlap. Vlk při chůzi ohýbá tlapky a při čekání, hlídání nebo mazlení sleduje hráčku. Auri má tvarované blány křídel, článkovaný ocas a odlišnou animaci letu, přistání a odletu. Jeho náprsní srdce sílí s každou probuzenou svatyní či oázou. Choreografie setkání a animace běží přímo v herní scéně.

## Verze 3.20.0

Za vodopádem lze postavit tři díly mostu. V pauze jsou dostupné dva stupně obtížnosti, pět grafických profilů a klidné efekty. Hlavní stránka používá WebGPU na podporovaných zařízeních a WebGL2 jako zálohu. [Technická zpráva a návod k testům](REMASTER.md) obsahuje postup měření, omezení a změny od revize b89dbcd.

## Nové v 3.0

- Lesní mapa má 400 × 550 herních metrů. Hlavní klikatá cesta měří přibližně 713 metrů, zámek stojí na terase 95 metrů nad vstupem. Věže dosahují přibližně 136 metrů a okolní hřebeny přesahují letovou hladinu 140 metrů.
- Spojitý terén s údolím, svahy, horní zahradou a roklí. Hlavní most má vyrovnané nájezdy, tři menší mosty umožňují boční průzkum přes vodní ramena.
- Čtyři velké kaskády na východním svahu s navazujícími vodními plochami, upraveným dnem, skalami a vodní mlhou. Malý vodopád zůstává vstupem do původní tajné jeskyně.
- Nový zámek s pěti věžemi, růžovými střechami, okny, římsami a zahradními záhony.
- Měkčí koruny stromů a kameny, válcové kmeny, jemnější povrchy, sedm oblých modelů lesních zvířátek, zaoblený vlk a oblečení, podrobnější prameny vlasů. Vikoušek má v běžném světě přibližně 1,8 metru.
- Jemná záře světel a kouzel v podrobné grafice, barevné skalní svahy a mlha do dálky. Vzdálené koruny mají méně trojúhelníků; úsporný režim vynechává obrazové efekty. Automatické snížení kvality při dlouhodobě pomalém vykreslování zůstává.
- Pohyb, pomoc vlka, mapa, letové souboje, bezpečné přistávání, intro a výšky předmětů jsou přizpůsobeny novému světu. Let a návrat na zem nevyžadují ovládání výšky.
- Příběh nadále vyžaduje 10 diamantů, tři svatyně a osvobození 13 příběhových strážců. Dobrovolná zvířátka, zahrádky, stavění a tajemství zůstávají. Poušť si zachovává vlastní hranice i původní letovou hladinu 40 metrů.
- Staré lesní souřadnice se při načtení jednou převedou. Sesbírané věci a postup zůstanou. Interiér jeskyně a stavby na tvořivé louce zůstávají na svých vlastních souřadnicích.

## Ověření a rozsah

`npm test` ověřuje 115 scénářů včetně skutečného průchodu kolizní mapou obou světů, souboje samotným mečem, dokončení příběhu, migrace uložených pozic, výšek, přistání a mezí modelů. Lesní simulační trasa po regionálních zastávkách trvá přibližně 615 herních sekund; nejde o měření prvního hraní dítětem.

`npm run build` provádí kontrolu TypeScriptu a produkční sestavení. Prohlížečová kontrola pokrývá hlavní scenérie a mobilní rozložení. Fyzický iPhone/iPad, Safari a hraní dítětem jsou stále nutné k ověření výkonu a obtížnosti.

Výsledkem je stylizovaná hra vykreslovaná v reálném čase. Nejde o filmový render ani o zaručenou procentní shodu s referenční AI ilustrací. Domky a zámek jsou venkovní scenérie; jejich interiéry nejsou nové herní prostory. Hory vymezují mapu, nejsou dalším neomezeným světem. Uložení zůstává místní v prohlížeči.

## Spuštění

```sh
npm ci
npm test
npm run build
npm run dev
```

Zvukové efekty, původní hudba, česká hlasová pomoc a podrobná grafika jsou při prvním spuštění zapnuté. Uložené preference se respektují. Prohlížeč odemkne zvuk až po klepnutí. Přepínače zvuku, hudby, hlasu a grafiky jsou v pauze.

## Oba světy

Každý má vlastní mapu, deset diamantů, tři probouzená místa, třináct příběhových strážců, dvě fáze závěrečného souboje a truhlici. Dobrovolná tajemství a tři letové oblouky neblokují dokončení. Vysoké hory ohraničují všechny strany nad letovou hladinou. Chodit lze i mimo cesty a přes mírné kopce. Let má jedinou hladinu 40 m, automaticky mířené zlaté koule a bezpečné přistávání.

**Les:** vodopádová jeskyně, věneček, tři světla pro draka Auriho, vlk odhalující průchod, rozkvétající příroda a závěrečné setkání s Aurim. Osm pojmenovaných scenérií. Kravička, panda, modrý kamarád, prasátko, ovečka, zajíček a kočička.

**Poušť:** duny, palmové oázy, pyramida, barevné skály, větrná brána, tábor a sluneční chrám. Obnovené oázy vrátí vodu a květiny. Odměnou je Sluneční srdce. Noví velbloudi, pouštní lišky a skarabeové mají stejnou voxelovou mřížku 0,115 m jako lesní zvířátka.

V každém světě zůstává 70 putujících pozemních a 498 vzdušných obyvatel. Vedlejší souboje dovolují jen dva současné útoky. Začátek každého dobrodružství má přeskočitelný minutový živý 3D průlet; pak čeká na tlačítko Hrát. Pokračování uložené hry intro neopakuje.

Na bezpečné tvořivé louce v lese lze stavět na 18 × 18 polí, do dvanácti kostek výšky a do 1 800 kostek celkem. K dispozici jsou i předlohy, řady, podlahy, krumpáč a historie úprav. Lesní poklad odemkne hvězdnou kostku. Vlk, zvířátka a Auri navštěvují výtvor. Jámy a stavby jsou vidět i během dobrodružství.

## Ovládání a zvuk

Na dotykové obrazovce: levé kolečko pro pohyb, meč pro úder či střelu, skok a LET/DOLE. Podržený meč opakovaně vyšle silný úder. Tažením po volném obrázku otáčíš pohled. Pauza ukrývá mapu, nastavení a návod.

Klávesnice: WASD nebo šipky, J meč, mezerník skok, K kouzlo, F chůze/let, Q/C otočení kamery, R pohled na sever, E interakce, M mapa, Escape pauza. Myší klikneš pro meč nebo táhneš pro kameru.

Při první návštěvě jsou efekty, hudba, hlasová pomoc a podrobná grafika zapnuté. Dříve uložené preference se respektují. Prohlížeč odemkne zvuk až po prvním klepnutí či stisku klávesy. Při pomalém vykreslování se může automaticky zapnout úsporná grafika. Hudba, efekty a hlasová pomoc mají vlastní přepínače.

## Ukládání a kompatibilita

Staré adresy a klíče úložiště zůstávají funkční: `vicky-forest-save-v1`, `vicky-desert-save-v1`, `vicky-creative-meadow-v1`, `vicky-forest-reward-v1` a `vicky-desert-reward-v1`. Lesní uložení bez pole `level` je stále kompatibilní. Změna názvu hry nemaže postup ani stavby. Každý svět se ukládá samostatně v daném prohlížeči; mezi zařízeními se postup nesynchronizuje.


## Grafická ukázka 3.0.1 — začátek Kouzelného lesa

Samostatná výtvarná zkouška pro vstupní cestu a jeskynní vodopád: zaoblená kamenná dlažba, prostorové papradiny a květy, tráva, drobné listy v korunách, mechové kameny, členitější skalní kulisa a voda s proudy, pěnou, odlesky a jemnou tříští. Nové rostliny jsou instancované; úsporné nastavení omezuje jejich počet. Terén, kolize, souřadnice cílů a ukládání se nemění. Druhý level používá původní vodní materiál.

Tato ukázka stále používá WebGLRenderer. Přechod na WebGPU není součástí této první výtvarné zkoušky. Před ním je potřeba převést vlastní shadery a postprocessing a porovnat výkon na skutečných zařízeních.


## Výběr postavy 3.0.2

V hlavním menu si dítě vybere Vikouška nebo slepici. Nová originální 3D slepice má velké oči, červený hřebínek, oranžový krk, zelenomodré peří a zakřivený ocas podle dodané vizuální reference. Má vlastní animace běhu, hlavy, křídel, skoku, letu a meče. Zvolená postava funguje v obou světech, v intru i na tvořivé louce. Volba se ukládá samostatně pod `vikousek-character-v1`; nemění uložený příběh, stavbu, rychlost, sílu ani kolize.

Aktuální náhled testovací větve: https://vicky-carovny-svet-git-upgrade-forest-art-slice-balazmarek-2201.vercel.app/

## Finální výtvarná a herní úprava lesa 3.1.0

Celá hlavní trasa nyní sdílí kamennou dlažbu, prostorové květiny, trávu a kapradiny. Drobné dekorace se vykreslují v okolních buňkách, zatímco vzdálený les používá jednodušší geometrii. Tři původní rodiny stromů a mechový kámen jsou vlastní modely GLB (glTF 2.0), dohromady 346 144 bajtů. Modely mají normalizované měřítko, počátek u země a dvě úrovně detailu; kolize a původní souřadnice cílů zůstávají autoritou. Při selhání stahování modelů zůstává jednoduchá místní náhradní geometrie. Zdroj modelů je v `scripts/forest-assets.mjs`; `npm run assets:build` je přegeneruje, `npm run test:assets` kontroluje strukturu a rozpočty. Žádné placené ani cizí modely.

Všechny hlavní vodopády používají proudy, pěnu a odlesky. Kamenné břehy, drobné zídky a opěry zámku doplňují kompozici. Oblaka mají zaoblené siluety. Vikoušek a vlk mají měkčí tvary; lesní skřítek a kostěný strážce mají nové prostorové modely s pohyblivými končetinami. Kamera kontroluje také kmeny, při změně rozehrané hry se správně přemístí. Simulace má vlastní frame hook oddělený od kamery.

Na zemi zahajuje útok jen jeden příběhový strážce nebo jedno okolní zvířátko; ve vzduchu mohou varovat nejvýše dva útočníci. Příběhoví strážci mají nejméně 1,1 s přípravu, po zranění je 2,2 s ochrany. Počty obyvatel, diamanty, svatyně, souboje s finálním strážcem, stavby, uložený postup i druhý level zůstávají zachovány. HUD má oddělené malé skupiny v horních rozích.

### Renderer a místní ověřování

Hlavní hra používá **WebGPURenderer** a při spuštění zkouší nativní WebGPU. Bez dostupného WebGPU nebo po ztrátě zařízení pokračuje přes jeho WebGL2 backend. Adresa `/?backend=webgl` umožňuje použít WebGL2 přímo. Pauza zobrazuje skutečný renderer. Voda, obloha, rozostřování překážek před kamerou, vegetace a bloom používají uzly TSL společné oběma backendům.

`/webgpu/` nabízí samostatné porovnání oázy včetně původního shaderu. `qa/engine-check.html` je místní vývojová zkouška infrastruktury rendereru a modelů GLB. Měření na fyzickém zařízení je potřeba pro posouzení výkonu celé hry.

`qa/playtest.html?qa=1` nabízí místní kontrolní stanoviště bez změn skutečných uložených her. Stránky v adresáři `qa/` jsou určené vývojovému serveru. `?qa=1` v hlavní hře zapíná pouze opt-in textový výpis FPS a počtů vykreslení. Běžná dětská adresa jej neobsahuje.

Cílová mobilní rychlost je stabilních 30 FPS; skutečný iPhone/iPad se Safari a delší zahřívání musí potvrdit test na zařízení. Responzivní náhled na stolním Chrome není náhradou tohoto měření. Po této verzi se mají řešit chyby a zkušenosti z dětského hraní, nikoli přidávat další povinné úkoly.

## Kamarádi 3.2.0

Každé osvobozené zvířátko zůstává natrvalo kamarádem. Sbírka má deset míst: sedm lesních zvířátek a tři pouštní (velbloud, pouštní liška, skarabeus). Ukládá se samostatně pod `vikousek-friends-v1`, takže ji nesmaže dokončení příběhu, restart levelu ani nové dobrodružství.

- První osvobození každého druhu ohlásí cedulka „Nový kamarád" a český hlas. Další zvířátka téhož druhu jen zvyšují počet v albu.
- Album Kamarádi je v hlavním menu i v pauze. Chybějící kamarádi jsou vidět jako siluety s otazníkem.
- Lesní kamarádi se trvale procházejí po tvořivé louce kolem stavební plochy. Dřívější tři návštěvníci stavby (zajíček, ovečka, kočička) přicházejí k postavené stavbě stejně jako dříve.
- Pouštní kamarádi jsou zatím jen v albu; na louku nechodí.

Příběh, souboje, počty obyvatel ani uložené hry se nemění. Verze 3.2.0 ověřovala 126 scénářů. Cedulka byla v prohlížeči ověřena přímým voláním herní logiky, ne skutečným soubojem; hraní dítětem na telefonu zůstává nutné.

## Dárky od kamarádů 3.3.0

Kamarádi nosí na tvořivou louku nové kostky, takže dobrodružství přímo rozšiřuje stavění.

| Kostka | Jak ji dítě získá |
| :--- | :--- |
| 💧 Voda | 1 kamarád |
| 🧱 Cihla | 2 kamarádi |
| ☁️ Mráček | 3 kamarádi |
| 🔮 Kouzlo | 5 kamarádů |
| 🪙 Zlato | 7 kamarádů |
| ☀️ Slunce | poklad Zlaté pouště |
| ⭐ Hvězda | Auriho poklad (beze změny) |

- Počítá se počet různých druhů v albu, ne počet osvobozených zvířátek.
- Cedulka „Nový kamarád" ukáže i darovanou kostku a český hlas ji pojmenuje.
- Paleta ukazuje jen odemčené kostky a jeden zabalený dárek s počtem chybějících kamarádů. Album říká, kolik kamarádů chybí do dalšího dárku.
- Na telefonu má paleta šest kostek v řadě, nejvýše dvě řady.
- Sluneční kostka se odemkne i hráčům, kteří poušť dokončili dříve. Dříve uložené stavby zůstávají platné.

Verze 3.3.0 ověřovala 128 scénářů. Paleta byla v prohlížeči zkontrolována na počítači a v mobilní šířce na výšku i na šířku s předvyplněnou sbírkou; skutečný telefon a hraní dítětem zůstávají nutné.

## Rychlý start, dotykové ovládání a otřesy 3.4.0

**Rychlý start**
- Tlačítko „Hrát hned" na úvodním filmu spustí hru okamžitě, bez mezikroku „Připravená?".
- Úvodní film se přehraje jen při první návštěvě každého světa (`vikousek-intro-seen-v1`). Další nové hry začínají rovnou hraním; film je dál dostupný tlačítkem „Úvodní film" v menu.
- Když film doběhne sám, dál čeká na tlačítko Hrát. Jeho poslední záběr stál 2,6 m od dvou kmenů uvnitř korun; nový stojí na cestě s 5 m volného místa.
- Návod začíná čtyřmi obrázkovými kartami a jednou radou. Původní podrobný text a klávesy zůstaly pod „Podrobný návod pro rodiče".

**Dotykové ovládání**
- Na dotykových zařízeních spouští joystick celý levý dolní roh (40 % šířky, 44 % výšky). Kroužek se objeví pod palcem a následuje ho, když palec ujede. Na počítači s myší se nic nemění.
- Telefony s podporou vibrací (Android) krátce zavibrují při zásahu, zranění, diamantu, osvobození, svatyni a výhře. iOS Safari vibrace nepodporuje.

**Dojem ze hry**
- Kamera se krátce zachvěje při osvobození, silném úderu, rozbití kořene, svatyni, proměně strážce, výhře, dopadu a jemně při diamantu. Otřes vždy do půl sekundy odezní.
- Otřesy i vibrace se vypnou, když má zařízení zapnuté omezení pohybu.

`npm test` ověřuje 130 scénářů. V prohlížeči byl ověřen návod, okamžitý start, druhý start bez filmu a plovoucí joystick simulovaným dotykem v mobilní šířce. Otřes kamery, vibrace a skutečný dotyk na telefonu ověřeny nebyly.

## Počasí a atmosféra 3.5.0

Les teď žije počasím. Vše je jen ozdoba: kolize, příběh, souboje ani uložené hry se nemění.

- **Jemný déšť** padá jen pod nejtěžšími mraky, asi minutu z každých pěti. Poprvé zhruba po minutě a čtvrt hraní. Neprší v poušti, v jeskyni, v menu, v úvodním filmu ani na tvořivé louce. K dešti patří tichý šum.
- **Duha** se objeví nad cestou před Vikouškem, když se déšť vyčasí a svítí slunce, a zůstane necelou minutu. Po výhře se malá duha vždy rozklene nad pokladem.
- **Večerní světlušky**: za denního světla poletuje kolem hrdinky šedesát světýlek jako dřív; za šera jich přibude čtyřicet, zvětší se a dostanou měkkou zář. Platí i v poušti.
- Na slabších zařízeních padá méně než polovina kapek.

`npm test` ověřuje 132 scénářů. V prohlížeči na počítači byl na stránce `qa/playtest.html` s ručně posunutým herním časem vidět déšť, duha nad lesem, světlušky za šera, malá duha nad pokladem a poušť bez deště. Neověřeno: zvuk deště poslechem, mobilní šířka na výšku, rychlost na skutečném telefonu a přirozený průběh počasí při běžném hraní bez posunu času.

## Obloha, barvy a drobné efekty 3.6.0

První krok ke krásnější grafice. Vše je jen ozdoba: kolize, terén, příběh, souboje ani uložené hry se nemění.

- **Obloha s hloubkou** (les): místo jedné barvy se nebe nad hlavou prohlubuje do modré, za šera do fialové a pod mraky šedne. U slunce je měkká záře. Obzor má dál barvu mlhy, takže se do něj vzdálené hory rozplývají jako dřív.
- **Pohádkové barvy** (jen podrobná grafika): o něco sytější obraz a jemné ztmavení k rohům. Bez rozostření.
- **Drobné částice**: prach od nohou při běhu a kroužek prachu po doskoku (podle povrchu: cesta, tráva, písek, kámen), šplíchance kapek na zemi za deště, jiskřičky nad diamanty a probuzenými svatyněmi, pyl ve slunci a padající lístky v lese. Nejvýše 240 částic najednou, v úsporné grafice polovina.
- **Déšť**: kapky těsně před kamerou se už nekreslí, takže nepůsobí jako tlusté bílé čáry.

`npm test` ověřuje 134 scénářů. V prohlížeči na počítači byla na stránce `qa/playtest.html` vidět obloha ve dne, za šera, při letu i v úsporné grafice, sytější barvy, prach od nohou a déšť bez tlustých čar. Neověřeno: šplíchance, jiskřičky, pyl a lístky nebyly na snímcích spolehlivě rozeznat; prach v poušti a v jeskyni; mobilní šířka a rychlost na skutečném telefonu. Skutečně členitější terén a nové modely tato verze nepřináší.

## Rozkvetlý les 3.7.0

První level se přibližuje pohádkové předloze: cesta lemovaná květy, teplé světlo a lucerny. Jen Kouzelný les; poušť se nemění. Vše je ozdoba: kolize, terén, příběh, souboje ani uložené hry se nemění.

- **Květinové lemy**: přes jedenáct tisíc kvítků v sedmi barvách ve shlucích podél celé cesty a na osmi loukách, s trsy trávy. Jemně se vlní ve větru, za deště víc. Nerostou na dlažbě, ve vodě, na stavební ploše, u diamantů, svatyní ani u pokladu.
- **Úspora**: květy jsou jeden malý model kreslený po dlaždicích 32 m; dlaždice dál než 105 m (v úsporné grafice 70 m) se nekreslí. Úsporná grafika má asi šestinu květů.
- **Lucerny**: každá lucerna u cesty má teplou záři, ve dne sotva znatelnou, za šera a pod mraky silnější.
- **Okvětní lístky** poletují lesem spolu s listím.
- **Teplejší barvy** v podrobné grafice.

`npm test` ověřuje 135 scénářů. V prohlížeči na počítači byly na stránce `qa/playtest.html` vidět květy u vstupu ve dne i za šera, záře luceren, pohled z letu a úsporná grafika; konzole bez chyb. Neověřeno: rychlost (měření FPS se na QA stránce tentokrát nenačetlo), mobilní šířka a skutečný telefon, květy na vzdálenějších částech cesty a na loukách zblízka, vlnění v pohybu. Předloze se tato verze blíží barvami a hustotou květů, ne úrovní modelů, postav ani osvětlení.

## Světlo, poklady a kvetoucí koruny 3.8.0

Další krok k pohádkové předloze, jen v Kouzelném lese. Vše je ozdoba: kolize, terén, příběh, souboje ani uložené hry se nemění.

- **Kvetoucí koruny**: asi dva z pěti stromů do 16 m od cesty mají v koruně růžové, bílé nebo fialkové květy.
- **Mech a popínavky**: stromy u cesty mají mechový polštář u paty; na těch nejbližších se po kmeni vine kvetoucí popínavka.
- **Sluneční paprsky**: mezi kmeny padají jemné pruhy světla. Naklánějí se podle slunce, stojí na místě a mizí pod mraky, za deště, za šera a při letu.
- **Diamanty** mají měkkou modrou záři a sloupek světla, takže jsou vidět z dálky.
- **Poklad** jiskří zlatě; **meč** při každém švihu odhazuje zlaté jiskry (světelná stopa meče byla už dřív).
- Úsporná grafika má asi šestinu ozdob korun, bez popínavek a méně paprsků.

`npm test` ověřuje 136 scénářů. V prohlížeči na počítači byly na stránce `qa/playtest.html` vidět květy v korunách, záře a sloupek světla diamantu a úsporná grafika; konzole bez chyb. Paprsky byly napoprvé příliš silné a zakrývaly výhled, proto jsou teď velmi jemné – po ztlumení jsem je na snímku spolehlivě nerozeznal. Neověřeno: jiskry meče a pokladu, mech a popínavky zblízka, rychlost (měření FPS se nenačetlo), mobilní šířka a skutečný telefon.

Z předlohy dál chybí: členitější terén, oblé postavy, nové modely stromů, zámek na skále s vodopády a kamenný most, odlesky na vodě.

## Zámek na skále a kamenný most 3.9.0

Jen Kouzelný les. Vše je ozdoba: kolize, terén, příběh, souboje ani uložené hry se nemění.

- **Skalní stěna za zámkem**: za Auriho zámkem se zvedá rozeklaná skála se zelenými čepicemi a dvěma vodopády s mlhou u paty. Stojí celá za hranicí světa, kam se nedá dojít.
- **Praporky**: na pěti věžích zámku vlají růžové a zlaté praporky.
- **Kamenný most**: most přes rokli má po stranách kamenné zídky, pod mostovkou tři kamenné oblouky a v rozích čtyři lucerny se září. Dřevěná mostovka i zábradlí zůstaly, šířka pro chůzi je stejná.

`npm test` ověřuje 137 scénářů. V prohlížeči na počítači byly na stránce `qa/playtest.html` vidět skála s oběma vodopády z letu, vodopád ze země, kamenné zídky a lucerny mostu; konzole bez chyb. Na stolním počítači v panelu prohlížeče ukázalo měření u mostu 81 FPS při 347 voláních vykreslení a 1,7 milionu trojúhelníků – to nic neříká o telefonu. Neověřeno: praporky a oblouky pod mostem jsem na snímcích nerozeznal, mlha u vodopádů zblízka, mobilní šířka a skutečný telefon. Stávající čtyři vodopády v údolí, vesnička a model zámku se neměnily.

## Oblejší postavy 3.10.0

Vikoušek, vlk a dráček Auri mají měkčí, pohádkovější tvary. Postavy jsou společné pro les i poušť, takže se změna projeví v obou světech. Pohyb, animace, kolize, souboje ani uložené hry se nemění.

- **Vikoušek**: ruce, nohy a trup jsou zaoblené téměř do válečků, hlava je o 14 % větší a oči o něco větší.
- **Vlk**: zaoblené tělo, tlapky a čenich, hlava o 12 % větší.
- **Auri**: tělo z oblých tvarů místo kostek, světlé bříško, velké přátelské oči a nozdry.
- Slepičí hrdinka, osvobozená zvířátka a strážci se neměnili.

`npm test` ověřuje 137 scénářů (beze změny; tvar postav testy nepokrývají). V prohlížeči na počítači byly na stránce `qa/playtest.html` vidět Vikoušek a vlk zepředu a Auri u pokladu; konzole bez chyb. Okno aplikace nebylo při kontrole otevřené, proto byly snímky pořízeny ručně spouštěným vykreslováním bez běžící hry – animace chůze, útoku a letu s novými tvary tedy ověřeny nebyly. Neověřeno také: postavy v poušti, mobilní šířka a skutečný telefon. Srst, vlasy z pramenů navíc ani nové modely zvířátek tato verze nepřináší.

## Členitější terén 3.11.0

Jen Kouzelný les. Lesní půda mimo cestu už není hladká: zvlní ji kopečky a prohlubně o šířce několika metrů a výšce do 3 m.

- **Co se mění**: jen výška země. Hrdinka, vlk, zvířátka, stromy, květy i kamera ji sledují automaticky.
- **Co zůstává**: kam se dá dojít. Sklon chůzi v této hře nikdy neblokoval a všech 3 697 stromů a skal stojí přesně tam, kde stály (rozmístění se dál řídí původním terénem). Uložené hry proto nepotřebují žádný převod.
- **Kde zůstává rovina**: cesta a pruh 4 m kolem ní, diamanty, svatyně, poklad, osm luk, stanoviště strážců, domečky a jejich pěšiny, jeskyně, tvořivá louka, most, vodopády a zámek.

`npm test` ověřuje 138 scénářů. Před změnou a po ní bylo porovnáno 24 339 bodů celé mapy: průchodnost se nezměnila v žádném z nich, výška ve třech čtvrtinách, nejvýše o 2,9 m. V prohlížeči na počítači byly na stránce `qa/playtest.html` vidět zvlněná půda mimo cestu se stromy správně na zemi a rovná cesta se svahem po straně. Okno aplikace nebylo otevřené, snímky jsou ze stojící scény – chůze přes kopečky, chování kamery ve svahu a zvířátka v pohybu ověřeny nebyly. Neověřeno také: drobné stavby mimo cestu (vyhlídky, kruhy kamenů na mýtinách) na nové půdě, mobilní šířka a skutečný telefon. Terasy, skalní stěny a rokle, které by chůzi omezovaly, tato verze nepřidává.

## Hrdinka v měřítku, lesk meče, srst a vlasy 3.12.0

- **Měřítko hrdinek**: Vikoušek i slepičí hrdinka jsou teď stejně vysoké, asi 1,9 m (slepice byla o desetinu menší). Lesní strážci mají asi 2,3 m a velký strážce pokladu asi 4 m, takže hrdinka je vždy o něco menší než ti, které osvobozuje. Vysoké květy u cesty jsou nižší (nejvýše asi 1 m), aby hrdince nesahaly po ramena.
- **Bližší kamera**: při chůzi stojí kamera asi o pětinu blíž a níž a dívá se víc dolů. Hrdinka zabírá zhruba čtvrtinu výšky obrazu místo šestiny a celá se vejde do záběru. Platí na výšku i na šířku; let, jeskyně, stavění a úvodní film se nemění.
- **Lesk meče**: čepel je lesklejší, každé dvě a půl vteřiny po ní přeběhne odlesk a na hrotu se třpytí hvězdička, při švihu trvale.
- **Srst vlka**: hustší kožich na hřbetě, límec kolem krku a chomáče na bocích.
- **Vlasy Vikouška**: téměř dvojnásobek tenčích pramenů na hlavě, v ofině i v culíku.
- **Strážce pokladu**: oblé tvary místo ostrých kostek.

Kolize, dosah úderů, souboje, příběh ani uložené hry se nemění. Platí pro les i poušť, protože postavy a kamera jsou společné.

`npm test` ověřuje 138 scénářů (beze změny; vzhled a kameru testy nepokrývají). V prohlížeči na počítači byly na stránce `qa/playtest.html` vidět: bližší kamera s celou hrdinkou, hustší srst vlka, slepičí hrdinka vedle lesního strážce a Vikoušek před oblým strážcem pokladu; konzole bez chyb. Okno aplikace nebylo otevřené, snímky jsou ze stojící scény. Neověřeno: odlesk a hvězdička meče (na snímku jsem je nezachytil), vlasy zblízka, bližší kamera při chůzi, v souboji a mezi stromy, zobrazení na výšku, poušť a skutečný telefon. Nové modely osvobozených zvířátek a lesních strážců tato verze nepřináší.

## Pohádkový obrázek na uvítanou 3.13.0

Vygenerovaná ilustrace Kouzelného lesa (dodaná autorem hry, oříznutá tak, aby na ní nebyla tlačítka) je teď první věc, kterou dítě uvidí.

- **Načítání**: místo zelené plochy „Svět se probouzí…" je ilustrace, která se pomalu přibližuje; text je dole na ztmaveném pruhu. Při omezení pohybu stojí.
- **Než se hra stáhne**: stejný obrázek je pozadím stránky, takže se ukáže ještě před spuštěním hry.
- **Sdílení odkazu**: náhled s obrázkem a popisem (Open Graph).
- Soubor `public/art/pohadkovy-les.jpg`, 1080 × 941, asi 430 kB. Na běh hry nemá vliv; menu se živou 3D hrdinkou zůstává.

`npm test` ověřuje 138 scénářů (beze změny). V prohlížeči na počítači byla načítací obrazovka vidět na šířku: zámek, drak i Vikoušek jsou v záběru, konzole bez chyb. Neověřeno: načítací obrazovka na výšku (výřez je nastaven výpočtem), skutečný telefon, rychlost stažení obrázku na pomalém připojení a náhled při sdílení v konkrétních aplikacích.

## Svět, který reaguje 3.14.0

- **Květy a tráva se rozhrnují**: když jimi Vikoušek nebo slepice proběhne, květy u cesty se ohnou od ní a přikrčí, za ní se zase narovnají.
- **Motýli a ptáčci**: mezi květy v lese sedí až deset motýlů a ptáčků (v úsporné grafice pět). Když se hrdinka přiblíží na necelé 3,5 m, vzlétnou a odletí.
- **Světlušky**: za šera se slétají blíž k hrdince.
- **Stopy v trávě**: při chůzi po trávě zůstávají za hrdinkou otisky, které za pár vteřin zmizí.

Jen ozdoba, kolize ani uložené hry se nemění. Motýli a ptáčci jsou jen v lese; ohýbání květů, světlušky a stopy jsou společné.

`npm test` ověřuje 138 scénářů (beze změny) a sestavení prošlo. **Tato verze byla na přání autora nasazena bez kontroly v prohlížeči.** Nic z ní tedy nebylo vidět v běžící hře: ani ohýbání květů (nový kód v shaderu, který se ověří až v prohlížeči), ani motýli, světlušky či stopy. Kruhy na vodě přidány nebyly, protože hrdinka do vody vstoupit nemůže.

## Odměna, kterou je vidět 3.15.0

- **Osvobození zvířátka nebo strážce**: záblesk světla, sprška barevných jisker a kolem dokola vyroste kroužek květin, které po pár vteřinách zase zmizí.
- **Diamant**: po sebrání přeletí obloukem z místa, kde ležel, do počítadla v rohu a počítadlo poskočí.
- **Výhra**: z truhly se sypou mince a odskakují po zemi, padají konfety a nad pokladem rozkvétá ohňostroj.
- **Meč**: zlatá stopa za čepelí trvá asi dvakrát déle, takže švih nakreslí celý oblouk.

Jen ozdoba, platí pro les i poušť. Úsporná grafika má polovinu částic.

`npm test` ověřuje 138 scénářů (beze změny) a sestavení prošlo. **Tato verze byla na přání autora nasazena bez kontroly v prohlížeči**, nic z ní tedy nebylo vidět v běžící hře. Přiběhnutí všech kamarádů k pokladu přidáno nebylo.

## Pohádkové světlo a noc 3.16.0

Jen Kouzelný les. Šestiminutový koloběh dne teď má i zlatou hodinku a noc.

- **Zlatá hodinka**: kolem západu a východu slunce svítí nad obzorem oranžový pruh a sluneční paprsky mezi stromy jsou až skoro dvakrát silnější.
- **Noc**: když je slunce nejníž, nebe ztmavne do indigové, vyjdou hvězdy a měsíc a občas přeletí padající hvězda. Svět je chladnější a asi o třetinu tmavší – cesta, postavy i varovné kruhy zůstávají vidět. Pod mraky je noc slabší.
- **Noční záře**: z domečků se line teplé světlo, probuzené svatyně září, velké houby na mýtinách svítí růžově a tyrkysově. Lucerny a světlušky svítily už dřív.

Hodiny hry, počasí, kolize ani uložené hry se nemění; noc je jen jiné vykreslení téhož času. V poušti a v jeskyni se nic nemění.

`npm test` ověřuje 138 scénářů a sestavení prošlo. **Tato verze byla na přání autora nasazena bez kontroly v prohlížeči.** Neověřeno je tedy všechno viditelné, hlavně jestli není noc příliš tmavá nebo naopak nevýrazná a jestli hvězdy, měsíc a záře sedí na svých místech. Odlesky na vodě a měkčí stíny přidány nebyly.

## Staré stromy a brány s růžemi 3.17.0

Jen Kouzelný les, podle pohádkové předlohy.

- **Staré stromy přes cestu**: na devíti místech se nad cestou klene mohutná větev mezi dvěma tlustými kmeny s kořeny. Na větvi jsou listy a květy, visí z ní kvetoucí liány a dvě lucerny, které za šera a v noci září.
- **Brány s růžemi**: asi jedenáct metrů před každou svatyní stojí přes cestu kamenný oblouk obrostlý růžemi.
- **Nic nového nepřekáží**: tlusté kmeny jsou nakreslené kolem stromů, které chůzi blokovaly už dřív. Sloupky bran jsou štíhlé jako sloupky luceren a stojí mimo dlažbu. Větve jsou nejméně 5,5 m nad zemí, lucerny nejméně 3,6 m.
- Úsporná grafika má polovinu listí a květů.

`npm test` ověřuje 139 scénářů a sestavení prošlo. **Tato verze byla na přání autora nasazena bez kontroly v prohlížeči.** Neověřeno je všechno viditelné: tvar větví a kmenů, jestli listí nezakrývá výhled kamery, jestli brány sedí napříč cestou, i rychlost. Zvonky a lupiny v popředí přidány nebyly.

## Živé nebe a pouštní počasí 3.18.0

Oba světy. Jen podívaná: pravidla, mapa, kolize ani uložené hry se nemění.

- **Živé nebe v lese i v poušti**: po obloze plují měkké mraky, které s počasím houstnou a při západu růžoví. Slunce má kotouč se září. Staré placaté mraky nad lesem jsou kulatější a světlejší.
- **Polární záře**: za jasné lesní noci se na severu pomalu vlní zelenofialová záře.
- **Poušť má hladké duny** místo schodovitých sloupců: jeden souvislý povrch s vlnkami od větru a třpytem písku. Nakreslený povrch se od země, po které se chodí, neliší o víc než 10 cm.
- **Pouštní počasí**: stálý vánek nese písek nad dunami a asi každé dvě minuty zesílí v měkký poryv, který zahalí dálku do teplého oparu. Hra začíná v klidu, první poryv přijde po víc než půl minutě. Za letu je opar slabší.
- **Písečné víry a stepní běžci**: tři malé víry bloudí vedle cesty a suché keře se kutálejí po větru kolem hrdinky. Jsou to jen ozdoby, dá se jimi projít.
- **Západ slunce a noc v poušti**: nebe zlátne a fialoví, vyjdou hvězdy a měsíc, lucerny podél cesty se rozsvítí. Voda v obnovených oázách se třpytí.
- **Duhová stopa**: za letu za hrdinkou zůstává stužka barevných hvězdiček, pár jich letí i za rychlým během.
- Úsporná grafika má méně písku, jednodušší mraky a řidší duny.

`npm test` ověřuje 141 scénářů a sestavení prošlo. V prohlížeči na počítači byly zkontrolovány: poušť ve dne, při poryvu, při západu a v noci, písečný vír zblízka, les ve dne a v noci s polární září. Neověřeno: fyzický iPhone/iPad a Safari, rychlost na slabším zařízení, úsporná grafika, úvodní film pouště a hraní dítětem.

## Oblá poušť 3.19.0

Jen Zlatá poušť. Jen podívaná: každý kaktus, skála i palma stojí přesně tam, kde stály, a překážejí stejně jako dřív.

- **Kaktusy** jsou oblé žebrované sloupy s rameny do pravého úhlu a květem na každém vrcholku místo zelených kvádrů.
- **Skály** jsou vrstvené pískovcové balvany s barevnými pruhy.
- **Palmy** mají nakloněný kroužkovaný kmen, korunu z prohnutých listů a kokosy. Koruny se kolébají ve větru, při poryvu víc. Vyschlá oáza má palmy svěšené, voda je zase narovná.
- **Hory na obzoru** jsou terasovité pískovcové stolové hory místo věží z kostek. Stojí na stejných místech a jsou stejně vysoké.
- **Voda v oázách**: jezírko s vlnitým břehem, kruhy na hladině, pěnou u kraje a odlesky. Po obnovení oázy kolem něj vyroste rákosí. Vyschlé jezírko je skvrna vlhkého písku.
- **Ohně a pyramida**: na šesti sloupech chrámu hoří ohňové mísy a špička pyramidy září; za šera obojí zesílí. Plameny se jen pomalu vlní, neblikají.
- Úsporná grafika má jednodušší kaktusy a listy.

`npm test` ověřuje 141 scénářů a sestavení prošlo; nové testy nepřibyly, protože jde jen o kreslení. V prohlížeči na počítači byly zkontrolovány: kaktusy a hory u vstupu, první oáza po obnovení s vodou a rákosím, skála zblízka a chrám s ohni za šera. Neověřeno: pyramida zblízka, zbylé dvě oázy, úsporná grafika, úvodní film pouště, fyzický iPhone/iPad a Safari.

### Načítání ve verzi 10.0.1

Čtyři kroky ukazují přípravu aplikace, světa a osvětlení. Tlačítko Hrát se zpřístupní po prvním vykreslení. Při pomalém připojení se podrobné modely načtou postupně. Herní postup a kvalita grafiky se nemění.

Pro kontrolu sestav hru pomocí `npm run build` a spusť `npm run preview`. Použij nový testovací profil Chromu s místním CDP na portu 9342. Příkaz `node qa/startup.mjs 4173 10` měří start lesa při 10 Mb/s a zpoždění 60 ms. Čas po klepnutí zahrnuje dvě vykreslovací příležitosti po odkrytí hry. Nejde o měření fyzického displeje.
