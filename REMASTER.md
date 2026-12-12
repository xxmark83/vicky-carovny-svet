# Vikoušek a kouzelný svět · 3.20.0

## Co si vyzkoušet

Od lesní brány sledujte cestu k malému vodopádu. Vstupte dovnitř a dojděte k tyrkysovému jezírku. Na břehu použijte E, tlačítko akce na displeji nebo B na gamepadu. Popojděte na prkna a postup opakujte. Třetí díl rozsvítí jeskyni, doplní zdraví na pět srdíček a obnoví kouzlo. Na druhé straně seberte věneček. Kdo chce, může po obou březích projít i bez stavění. V pauze lze vybrat grafiku, obtížnost a klidné efekty.

## Výchozí stav a rozhodnutí

Výchozí revize `b89dbcd` obsahovala kompletní dětské dobrodružství ve třetí osobě. V obou světech je hlavní smyčkou sběr deseti diamantů, osvobozování třinácti strážců, obnovení tří míst a otevření pokladu. Tvořivá louka, stavění, let a tajemství působí jako dobrovolné odbočky. Zachoval jsem rychlost chůze, ovládání meče i obou postav, vlka, český příběh, původní rozsah map, intro, vítězství a oddělené ukládání světů. Inspiraci velkými hrami jsem omezil na práci se světlem, kompozici, odezvu a technickou kvalitu. Všechny nové tvary a povrchy vznikají přímo v projektu. Bez externího generování postav nebo převzatých herních assetů.

| Oblast | Před úpravou | Rozhodnutí a ověření |
| --- | --- | --- |
| Architektura | React 19, React Three Fiber 9, Three.js r180, TypeScript, Vite 7. Hra v `Game`, vykreslení v komponentách, uložení v localStorage. | Bez změny formátu hlavního uložení. Volitelné pole `moments.boards` má rozsah 0–3. Test obnovy i staré pozice uprostřed nového jezírka. |
| Renderer | Hlavní stránka již volila WebGPU s WebGL2 jako zálohou. Samostatná ukázka na `/webgpu/` neslouží k ověření hlavní hry. | Asynchronní start hlavní scény, předkompilace scény na WebGPU, měření první kresby, kontrola limitů a TSL výpočty. Ve verzi r180 je třídou pro obrazový řetězec `PostProcessing`. |
| Les a rokle | Dlouhý stoupající výlet od rozcestí k zámku, mýtiny a kaskády. Vstup se ztrácel mezi velmi sytými zelenými plochami. Nákladný počet větví, květin, dlaždic a vzdálených postav. | Brána s drahokamem a třemi znaky ukazuje postup. Odstupňované koruny, méně vzdálených detailů, sdílené sady dílců mostů, výraznější kresba dřeva a kamene. Zachované kolize hlavní cesty a mostů ověřují testy trasy. |
| Zlatá poušť | Duny, ruiny, tři oázy a chrám, velké otevřené plochy. První stavidlo učí návrat vody. | Odlišně natočená a zbarvená brána, struktura písku, měnící se zákal a zvuk vody v obnovených oázách. Zůstává delší cesta k západnímu medailonu. |
| Jeskyně a louka | Jeskyně bývala holou kamennou místností s věnečkem. Stavění bylo soustředěné na louce. | Samostatná krystalová výzdoba, tůň, zářící oblouk, houby, most a odměna. Stávající volné stavění a ukládání na louce zůstává samostatné. |
| Světlo a materiály | Směrové světlo, stíny, základní záře, denní cyklus a počasí již existovaly. | Barevné přisvětlení od země a nebe, adaptace expozice podle prostředí, měkké stíny, hloubkový opar, jasový práh záře, lehká úprava barev. Procedurální mapy normál a drsnosti s mipmapami, moknutí, lesk krystalů a kovové lemování. |
| Efekty a animace | Částice v instancích, procedurální klouby, zásahy a náznaky útoků. Ochrana po zásahu skrývala postavu i při zastavení. | Světlušky nad terénem, lokální světelný impuls, rozpínající se vlna, doznění a odlišné dopady. Kruh u nohou ukazuje ochranu. Meč má reakci trupu, prkna se při položení usadí. Ve videu se po první kontrole změnila poloha cedule i síla záblesku. |
| Pohyb, souboje, AI | Vlastní fyzika, držení meče pro zlatý úder, kouzlo, let a pomoc vlka. Ztráty času při delším snímku, příliš přesný přehled strážců o hráčce. | Nanejvýš tři kroky po 50 ms, krátká paměť stisku skoku, test viditelnosti nad kolizní mapou, poslední viděná pozice na 2,4 s, návrat domů. Pohádka prodlužuje varování o 40 % a ochranu z 2,2 s na 3,6 s. |
| Zvuk a ovládání | Web Audio, hudba, hlasové vedení, dotyková páčka, klávesy, myš, citlivost a pauza. | Prostorově směrovaná voda podle polohy a kamery, filtrování za překážkou, odlišná ozvěna a kroky pro dřevo, trávu, kámen a písek. Standardní gamepad, explicitní volba jemnějších efektů a obtížnosti. |
| Technický dluh | Dlouhé soubory hry a rozhraní, složité scény a vysoká cena prvního vykreslení. | Rozdělení nové logiky do menších modulů. Produkční sestavení stále hlásí dva velké balíky. Části Three a Hero mají přibližně 897 a 949 kB před gzipem. |

## Grafické profily

| Profil | Strop DPR | Dolní mez při adaptaci | Strana mapy stínů | Světlušky | Intenzita záře |
| --- | ---: | ---: | ---: | ---: | ---: |
| Performance | 1 | 0,65 | 768 | 64 | vypnuta |
| Balanced | 1,25 | 0,75 | 1024 | 128 | 0,12 |
| High | 1,5 | 0,85 | 2048 | 224 | 0,16 |
| Ultra | 2 | 1 | 3072 | 384 | 0,19 |
| Cinematic Extreme | 2,5 | pevné | 4096 | 640 | 0,22 |

Strop omezuje i hustota displeje, počet pixelů a dostupný rozměr textury. Po dvou pomalých intervalech sníží hra rozlišení. Návrat vyžaduje čtyři rychlé intervaly. Při dlouhých propadech na minimu může snížit profil jen pro aktuální běh. Klidné efekty omezí počet světlušek na 48 a vypnou postprocessing, otřesy kamery a rázový kruh. Podporovaný WebGPU při 224 a více světluškách počítá polohy do storage bufferu. Menší počty a WebGL2 používají výpočet ve vertex shaderu. Dráhy jsou analytické, částice nemají obecnou GPU simulaci kolizí.

## Výkon a vizuální kontrola

Hlavní měření proběhlo v Chromiu 156 na Linuxu ve sdíleném prostředí se čtyřmi CPU a softwarovým adaptérem SwiftShader. Prohlížeč umí skutečný backend WebGPU, ale stroji chybí fyzická grafická karta. Do cíle 16,67 ms má v tomto prostředí velmi daleko. Časy tedy nemohou předpovědět výkon M4 Pro, iPhonu, Androidu ani herního PC.

### Počet vykreslovacích volání a trojúhelníků

Stejné pozice hráčky, směr kamery, herní čas 4 s, 896 × 504, DPR 1, vysoká kvalita, WebGL2 pro obě verze. Počítadla zahrnují průchody stínů a obrazové efekty. Zachycují poslední vzorek u daného záběru. Vzdálenost, pozice doprovodu, asynchronně načtené modely a živé částice mohou mírně měnit výsledky.

| Pohled | Volání před → po | Trojúhelníky před → po | Geometrie | Textury |
| --- | ---: | ---: | ---: | ---: |
| Lesní brána | 1 836 → 1 289 (−29,8 %) | 3 821 170 → 2 421 130 (−36,6 %) | 765 → 585 | 70 → 76 |
| Hlavní most | 1 141 → 898 (−21,3 %) | 2 697 972 → 2 195 316 (−18,6 %) | 775 → 603 | 70 → 76 |
| Jeskyně | 154 → 186 (+20,8 %) | 135 455 → 165 197 (+22,0 %) | 59 → 75 | 17 → 17 |
| Zlatá poušť | 639 → 462 (−27,7 %) | 554 775 → 539 691 (−2,7 %) | 207 → 188 | 25 → 25 |

Zátěž kreslení venkovních scén klesla. V jeskyni přibyla geometrie a světla. U vstupu do lesa přibylo šest textur. Počty objektů jsou z `renderer.info.memory`, nejde o bajty obsazené videopaměti. Při prvním porovnání původní blikání postavy v režimu ochrany zkreslilo počet volání. Záběr bez postavy byl vyřazen.

### Časování vstupu do lesa

| Backend | Intervaly | Průměr FPS | 1% low FPS | P95 ms | P99 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL2 před | 15 | 0,611 | 0,536 | 1 866,6 | 1 866,6 |
| WebGL2 po | 15 | 0,805 | 0,714 | 1 399,9 | 1 399,9 |
| WebGPU po | 15 | 0,622 | 0,541 | 1 849,9 | 1 849,9 |

Časování vychází z rozdílů značek requestAnimationFrame ve stojící scéně po vykreslení prvních snímků. Oba kontrolní průchody WebGL2 běžely postupně, ve stejném prohlížeči a bez paralelního nahrávání. V nich bylo 1 832 a 1 287 volání, 3 821 186 a 2 421 126 trojúhelníků. Průměrná délka intervalu se změnila z 1 637,7 na 1 242,2 ms (−24,2 %). Je to krátká kontrola vykreslování, ze které nelze odvodit stabilitu FPS při hraní. Pro 15 intervalů se P95 i P99 rovnají nejdelšímu intervalu a 1% low jej vyjadřuje převráceně. WebGPU je oddělený běh, který se při spouštění překrýval s mobilní kontrolou. Nepoužívám ho ke srovnání rychlosti API.

- U lesního vstupu na WebGPU hlásil prohlížeč limit textury 8 192 a maximální vazbu storage bufferu 134 217 728 bajtů. Potvrdil režim `compute` a dostupnost dotazů na čas. První snímek od začátku navigace byl zaznamenán za 29 004 ms, měřená asynchronní příprava scény trvala 12 748 ms. Jde o čas do odeslání první kresby v laboratoři. Samostatnou dobu kompilace každého shaderu nelze ze vzorku oddělit.
- Poslední okno měření u brány na WebGPU hlásilo 41,15 ms pro CPU od vstupu do renderovacího cyklu do předání kresby a 1 488,74 ms pro poslední dostupný renderovací dotaz. V jeskyni to bylo 5,77 ms a 577,17 ms. Dotaz se zpracovává asynchronně, může zahrnout více průchodů a není měřením fyzického čipu.
- V režimu High byla průměrná absolutní odchylka mezi obrazy WebGL2 a WebGPU na mřížce 32 × 18 v lese 0,185 % a v jeskyni 0,284 %. Při změně světa test odhalil chybějící vazbu indexového bufferu u písečného víru na WebGL2. Po přechodu na neindexovanou geometrii tohoto efektu opakovaný přechod jeskyně → poušť prošel bez chyby.
- Test telefonu prošel v Chromiu s emulací 390 × 844 a dotykovými událostmi. Pokryl start na WebGPU, páčku, pauzu, pět profilů v nabídce, změnu obtížnosti, stavění na louce, výběr pouště, přeskočení filmu a návrat do hry. Fyzické iOS, Android, Safari ani bezdrátový ovladač nebyly k dispozici.

## Testy a záznam

- `npm run build` dokončil kontrolu TypeScriptu i produkční sestavení. `npm run test:assets` ověřil čtyři původní GLB modely o celkové velikosti 346 144 bajtů.
- `npm test` prošlo 153 ze 153 případů. Dva automatizované průchody dokončily les i poušť s deseti diamanty a třinácti osvobozenými strážci. Další testy kontrolují stará uložení, lety, dotyková gesta, kolize, viditelnost a reakční dobu, obnovu grafické kvality a směrování zvuku. Ve dvou testech je zahrnuto 200 průchodů jeskyní s různým krokem a 240 kontrol břehů, rozestavěného mostu a limitu efektů. Nejde o 440 dohrání celé kampaně.
- Video má 112 skutečně vykreslených snímků z herní scény bez HUD, 896 × 504, profil Cinematic Extreme, WebGL2. Simulace běží po krocích 50 ms a export má 20 snímků za sekundu. Čtyři zvukové události hry jsou znovu syntetizované přes OfflineAudioContext a synchronizované na tři díly mostu a získání věnečku. Exportovaný zvuk je mono AAC 24 kHz, špička −6,7 dB a průměr −21,2 dB podle FFmpeg. Video ukazuje průběh akcí, ne skutečnou rychlost zařízení ani živý prostorový mix.

## Hodnocení před a po

Jde o kritický odborný odhad na požadované stupnici, ne o nezávislé hodnocení hráči. Body 31–50 označují základní funkční indie hru, 51–65 kvalitní indie, 66–79 pokročilé AA, 80–89 přiblížení k AAA a od 90 mimořádný výsledek. Celkový dojem je samostatný úsudek s důrazem na soudržnost a stabilitu.

| Kategorie | Před | Po | Podklad a omezení |
| --- | ---: | ---: | --- |
| Grafika | 54 | 62 | Záběry vstupu a jeskyně mají jasnější dominantu. Siluety a rostliny stále vykazují aliasing. |
| Nasvícení | 49 | 61 | Prostorové oddělení plánů u mostu, odstíny krystalů, čitelnější přechod do dálky. Barva mlhy místy oslabuje kontrast. |
| Materiály | 43 | 53 | Na cestě je patrná struktura dlažby a na dunách vlnky. Mnohé drobné modely mají jednobarevný povrch. |
| Geometrie | 51 | 58 | Oblouky a členění jeskyně získaly hloubku. Les má úspornější geometrii, vzdálené koruny se opakují. |
| Atmosféra | 56 | 65 | Teplá poušť, slunečný les a chladná jeskyně se výrazně liší. Voda reaguje na obnovení oáz. |
| VFX | 47 | 59 | Ve videu se po každém dílu oddělí světelný impuls, vlna a úlomky. Světlušky mají prostorové trajektorie. Chybí měkké průniky částic. |
| Animace | 49 | 53 | Usazení prken, odezva trupu a trvale viditelná hrdinka. Při chůzi nemají chodidla přesný kontakt s každým svahem. |
| Fyzika | 46 | 50 | Ověřené různé časové kroky a hranice tůně. Kontakty jsou stále založené hlavně na výšce a půdorysu. |
| Hratelnost | 60 | 65 | Simulace obou světů, možnost obejít tůň i získat odměnu za stavbu. Tempo zatím neposoudily děti. |
| Odezva meče a kouzel | 52 | 56 | Odlišný pohyb při silném úderu, krátké světlo, existující zvuky. Bez nového systému animací. |
| AI protivníků | 44 | 53 | Zkouška zakrytí, ztráty stopy a návratu. Vnímání pracuje s půdorysem a při přesunu se může krátce opozdit. |
| Level design | 57 | 62 | Nové značky u vstupů a smysluplná volitelná odbočka. Dlouhé přesuny po poušti zůstávají. |
| Audio | 48 | 55 | Otestovaný směr vody, změny povrchů a ozvěna. Kontrola videa pokrývá efekty, ne celý živý mix. |
| UI a UX | 54 | 60 | Mobilní snímky nabídky a pauzy, přepínač obtížnosti, klidné efekty. Na nízkých displejích je nutné posouvat nastavení. |
| Výkon | 42 | 44 | Méně vykreslovacích volání venku, více v jeskyni. Softwarové vykreslení nestačí k závěru o zrychlení na fyzických GPU. |
| Mobilní optimalizace | 46 | 51 | Emulovaný dotyk, limity rozlišení, hystereze a návrat kvality. Chybí test teplot a dlouhé zátěže na telefonu. |
| Technická stabilita | 53 | 58 | Sada simulací, migrace pozice, start obou backendů a oprava chyby indexu při přechodu do pouště. Ztrátu GPU zařízení a dlouhodobý růst paměti je třeba prověřit samostatně. |
| Originalita | 61 | 64 | Most využívá známé stavění přímo na výpravě s vlkem a Aurim. Hlavní struktura úkolů je stejná. |
| Celkový AAA dojem | 49 | 57 | Ucelenější stylizované indie dobrodružství. Pro vyšší známku chybí zejména konzistentní animace, obraz bez třepotání hran, rozmanitější setkání a měření na cílových zařízeních. |

## Zbývající práce podle priority

1. Na fyzickém Macu M4 Pro, iPhonu a Androidu zaznamenat aspoň deset minut chůze, letu, soubojů, přechodů mezi světy a návratu z pozadí. Oddělit chladný start od zahřátého běhu. Vyhodnotit P95/P99, 1% low, teplotu, paměť a ztrátu zařízení. Pro cíl 60 FPS je rozpočet 16,67 ms.
2. Omezit počet samostatně kreslených částí postav, slučovat neměnné modely a měřit dopad. Dále dělit velké vstupní balíky. Přidat test opakovaného přepínání grafických profilů s kontrolou GPU prostředků. Sledovat i cenu nových světel a počet průchodů stínů v jeskyni.
3. Na skutečném hardwaru ověřit vyhlazení hran, kontaktní stínování a odrazy vody. Rozšíření o časové vyhlazování vyžaduje správné vektory pohybu i pro instancovanou vegetaci. Tento build nepoužívá TRAA, SSR, SSGI, MRT, fyzikální objemovou mlhu, externí HDR IBL, hardwarové sledování paprsků ani streamování velkých KTX2 textur.
4. Pozorovat děti při první návštěvě vodopádu, zjistit srozumitelnost interakce a délku cesty k první oáze. Ověřit náročnost obou obtížností, přístupnost bez čtení, fyzický gamepad, zvuk na sluchátkách i reproduktorech a oba pohledy na úzkém displeji.
5. Rozšířit výraz obličeje a kontakt chodidel s terénem. Ověřit průchody kolem dekorativních sloupů, krystalů a hub, které nemají samostatné plné kolize. Případné další úpravy držet v rámci rodinné hry. Realistické střelné zbraně, přebíjení a destrukce města nemají v tomto příběhu herní úlohu.

## Jak změny zopakovat a zkontrolovat

Použité prostředí má Node.js 24 a Chromium 156. V kořeni projektu spusťte následující příkazy.

```sh
npm ci
npm test
npm run test:assets
npm run build
npm run preview
```

Produkční Vite sestavení obsahuje hlavní hru a stávající stránku `/webgpu/`. Volba `/?qa=1` zobrazí měření. `/?backend=webgl` vynutí kompatibilní backend. Pro samostatný lokální test obrázků použijte zvláštní výstupní adresář. Spusťte servery v samostatných terminálech. Pro testy použijte prázdný profil Chromia. Mobilní scénář mění lokální pozici a nastavení.

```sh
VICKY_LAB=1 npx vite build --outDir dist-lab
python -m http.server 3017 --bind 127.0.0.1 --directory dist-lab
python -m http.server 3018 --bind 127.0.0.1 --directory dist
chromium --user-data-dir=/tmp/vikousek-qa --remote-debugging-address=127.0.0.1 --remote-debugging-port=9342
```

```sh
CDP_PORT=9342 node qa/capture.mjs /tmp/obrazky 3017 webgl
CDP_PORT=9342 REFERENCE=/tmp/obrazky node qa/capture.mjs /tmp/opakovani 3017 webgl cave desert
CDP_PORT=9342 PROFILE=high node qa/capture.mjs /tmp/gpu 3017 webgpu entrance cave
CDP_PORT=9342 OUT=/tmp/mobil node qa/mobile.mjs 3018
CDP_PORT=9342 node qa/movie.mjs /tmp/film 3017
ffmpeg -framerate 20 -i /tmp/film/%03d.jpg -f f32le -ar 24000 -ac 1 -i /tmp/film/sound.raw -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -af volume=16dB -shortest /tmp/vikousek.mp4
```

Skript `capture.mjs` ověřuje vybraný backend, kresbu, chyby běhu a volitelně odchylku obrazu na mřížce 32 × 18. Výchozí práh průměrné absolutní odchylky barevných kanálů je 0,045. Animace a načítání modelů mohou jednotlivé pixely měnit. Pro delší měření lze nastavit `SAMPLES=600`. Laboratorní stránka se sestavuje pouze s `VICKY_LAB=1`.

Původní stav je v revizi `b89dbcd`. Návrat lze provést opětovným nasazením původní revize. Před návratem doporučuji zachovat lokální postup, starší hra neumí zapisovat rozestavěný most.

## Technické zdroje

- [Three.js r180](https://github.com/mrdoob/three.js/releases/tag/r180) a [průvodce migrací](https://github.com/mrdoob/three.js/wiki/Migration-Guide)
- [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html), [ukázka výpočtů částic](https://github.com/mrdoob/three.js/blob/r180/examples/webgpu_compute_particles.html) a [ukázka bloom](https://github.com/mrdoob/three.js/blob/r180/examples/webgpu_postprocessing_bloom.html)
- [Specifikace WebGPU](https://www.w3.org/TR/webgpu/) a rozhraní nainstalované verze Three.js

## Změněné a přidané soubory (43)

- `App.tsx`
- `Audio.ts`
- `AuthoredForest.tsx`
- `ChickenHero.tsx`
- `CinematicFinish.tsx`
- `CrystalCave.tsx`
- `DesertWeather.tsx`
- `Forest.tsx`
- `ForestLook.tsx`
- `Ground.tsx`
- `Hero.tsx`
- `MagicLight.tsx`
- `README.md`
- `REMASTER.md`
- `RenderMetrics.tsx`
- `Scene.tsx`
- `Scenery.tsx`
- `SunGate.tsx`
- `ValleyWorld.tsx`
- `Wolf.tsx`
- `combat.ts`
- `combatBudget.ts`
- `controls.ts`
- `crystalBridge.ts`
- `game.ts`
- `graphics.ts`
- `index.html`
- `package-lock.json`
- `package.json`
- `perception.ts`
- `population.ts`
- `qa/capture.mjs`
- `qa/chromium.mjs`
- `qa/mobile.mjs`
- `qa/movie.mjs`
- `qa/playtest.html`
- `qa/playtest.tsx`
- `remaster.test.ts`
- `renderNodes.ts`
- `soundscape.ts`
- `style.css`
- `surfaceDetail.ts`
- `vite.config.ts`
