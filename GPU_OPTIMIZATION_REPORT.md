# Výsledky optimalizácie WebGPU

**Objem zápisov do bufferov klesol o 72,7 %. Vyššie FPS na fyzickej grafickej karte zatiaľ nie sú preukázané.** V hlavnej sérii klesol medián práce CPU vrátane odoslania z 28,25 na 26,70 ms. Priemerná frekvencia snímok v softvérovom prehliadači klesla o 0,007 FPS. Na tom istom adaptéri bola raz rýchlejšia jedna a raz druhá verzia pri bráne. Pri chôdzi v lese vyšla pôvodná verzia v oboch krátkych behoch rýchlejšie. Za najspoľahlivejšie výsledky preto považujem počty operácií a bajtov, reprodukovateľný obsah obrazu a porovnanie logiky.

Referenčná revízia je `2f71b004283e80a406f3422283847c4acde1473f`. Vykresľovacia cesta kontrolovaného buildu zodpovedá `14b34d8`. Pri starom kóde sa nahradila len meracia vrstva v samostatnej pracovnej kópii. Neskoršia oprava vstupu v `29f3487` je v produkčnom builde otestovanom cez F8 a dotyk. Zmeny zostávajú v samostatnej [vetve a návrhu PR](https://github.com/xxmark83/vicky-carovny-svet/pull/1).

## Čo sa odmeralo

Chromium 156.0.8078.79, WebGPU na SwiftShaderi, 640 × 360, DPR 1, Ultra. Pevná mierka. Hlavná séria má 11 aktívnych scén po 6 intervaloch v oboch verziách, teda 66 proti 66. Dva samostatné záznamy pauzy, prázdna scéna, opakovaný les, osvetlená lúka a dlhšia púšť sú vyhodnotené oddelene. Prechody, prázdne požiadavky a zmeny pipeline sa sčítali z jednej oddelenej diagnostickej snímky v každej z 11 scén. Pri ostatných priemeroch sa používa všetkých 66 intervalov. Počty geometrií a textúr sú maximá z koncov záberov. Celkový počet geometrií v Three nevyjadruje veľkosť alokovanej pamäte.

| Metrika | Pred | Po |
|---|---:|---:|
| FPS z intervalov rAF na SwiftShaderi | 0,969 | 0,962 |
| Priemer CPU vrátane odoslania (ms) | 29,609 | 28,417 |
| Medián CPU vrátane odoslania (ms) | 28,25 | 26,70 |
| P50 / P95 / P99 intervalu (ms) | 1 300,0 / 1 516,6 / 1 666,6 | 1 316,6 / 1 499,9 / 1 549,9 |
| Hardvérový čas GPU (ms) | — | — |
| Kreslenia / snímka | 494,30 | 493,59 |
| Trojuholníky / snímka | 1 256 460 | 1 251 387 |
| Zápisy do bufferov / snímka | 749,15 | 592,03 |
| Bajty zápisov / snímka | 1 264 220 | 345 522 |
| Zápisy textúr / snímka | 0 | 0 |
| Renderovacie prechody v 11 kontrolách spolu | 166 | 166 |
| Z toho tiene | 11 | 11 |
| Z toho odrazy | 1 | 1 |
| Z toho postprocessing | 143 | 143 |
| Zmeny pipeline spolu vrátane prvej väzby | 4 412 | 4 405 |
| Prázdne požiadavky zachytené pred kresbou | 145 | 1 |
| Najvyšší zaznamenaný počet geometrií | 568 | 562 |
| Najvyšší zaznamenaný počet textúr | 90 | 90 |
| VRAM (bajty) | — | — |
| Špičky nad max(50 ms, 2 × P50) | 0 | 0 |
| Nad rozpočtom 60 Hz | 65 | 66 |
| Medián prepnutia sveta po prvé odoslanie (ms) | 11 881,0 | 11 166,5 |
| Púšť, 120 intervalov, FPS | 2,282 | 2,512 |
| Púšť, 120 intervalov, 1 % low FPS | 1,008 | 1,319 |
| Púšť, 120 intervalov, 0,1 % low FPS | — | — |
| Púšť, 120 intervalov, P50 / P95 / P99 (ms) | 399,9 / 766,6 / 983,3 | 400,0 / 466,7 / 733,3 |
| Púšť, 120 intervalov, špičky | 6 | 0 |

- FPS je 1000 delené aritmetickým priemerom intervalov requestAnimationFrame. Meria doručenie callbackov, skutočné fyzické zobrazenie panelom sa nekontroluje. CPU interval od začiatku prípravy po skončenie odoslania zahŕňa možné čakanie na ovládač. Hodnoty z procesného CPU mikrotestu sú uvedené osobitne.
- GPU hardvér je označený pomlčkou. WebGPU na tomto softvérovom zariadení poskytlo aj skutočné časové dotazy. Stĺpec SW nižšie je súčet dvojíc začiatok a koniec renderovacích a výpočtových prechodov jednej diagnostickej snímky. Nezahŕňa všetku prácu frontu či prezentáciu. Nejde o čas dedikovanej karty ani o FPS. Pri súbehu ďalších profilerov alebo chýbajúcej funkcii sa dotazy neprepisujú.
- P50, P95 a P99 používajú najbližšie vyššie poradie. Pri 66 vzorkách je P99 maximum. Minimum pre 1 % a 0,1 % low je 100 a 1000 vzoriek, výsledok sa počíta ako 1000 delené priemerom najdlhších príslušných intervalov so zaokrúhlením počtu nahor. Na dlhší beh sa použilo samostatných 120 intervalov v každej verzii. Chýbajúce hodnoty ostávajú null. Žiadny výsledok nepredstavuje overenie na mobilnom zariadení.
- Špičky sú relatívne k mediánu pomalej softvérovej implementácie. Malý počet špičiek nie je dôkazom hladkého vykresľovania. Krátke intervaly okolo 16 ms uprostred rádovo sekundových intervalov ovplyvňujú najmä malé vzorky. Všetky ostali zahrnuté.

## Scény

V každej bunke je poradie pred → po. CPU je medián, objem zápisu a kreslenia sú priemery. SW je jednorazová vzorka s meraním prechodov. Všetky ostatné čísla sú z teplého okna mimo tejto snímky.

| Pohľad | FPS | CPU ms | KiB/snímku | Kreslenia | SW dotazy ms |
|---|---:|---:|---:|---:|---:|
| Les · Brána | 0,711 → 0,889 | 33,25 → 29,40 | 1 602,6 → 440,9 | 520,0 → 518,0 | 1 342,3 → 1 480,1 |
| Les · Chôdza | 0,855 → 0,716 | 30,30 → 35,90 | 1 373,0 → 231,7 | 523,2 → 522,2 | 1 453,7 → 1 385,8 |
| Les · Jazierko | 0,776 → 0,687 | 27,10 → 26,50 | 1 540,8 → 348,1 | 511,3 → 510,3 | 1 298,9 → 1 424,5 |
| Les · Dážď | 0,691 → 0,845 | 31,20 → 29,15 | 2 024,3 → 784,9 | 517,5 → 515,7 | 1 553,3 → 1 404,1 |
| Les · 5 dávok | 0,857 → 0,872 | 36,65 → 20,35 | 1 467,7 → 305,3 | 529,8 → 528,8 | 1 302,8 → 1 501,2 |
| Les · Skupina | 0,702 → 0,695 | 35,85 → 32,45 | 1 381,3 → 154,0 | 718,0 → 717,0 | 1 324,0 → 1 429,9 |
| Les · Kúzlo | 0,696 → 0,705 | 33,70 → 41,20 | 1 613,7 → 441,7 | 731,5 → 730,5 | 1 503,1 → 1 483,2 |
| Les · Let | 1,233 → 0,940 | 37,35 → 46,80 | 1 599,5 → 693,0 | 489,2 → 489,2 | 947,1 → 965,4 |
| Les · Prázdna scéna | 7,827 → 8,182 | 7,45 → 6,95 | 5,0 → 2,9 | 13,0 → 13,0 | 120,8 → 112,6 |
| Púšť · Brána | 2,553 → 2,384 | 13,00 → 10,60 | 311,4 → 80,7 | 297,0 → 298,0 | 354,8 → 364,6 |
| Púšť · Chôdza | 2,572 → 2,572 | 13,40 → 10,85 | 340,3 → 111,5 | 298,8 → 298,8 | 440,4 → 381,1 |
| Púšť · 5 dávok | 2,369 → 2,518 | 13,45 → 11,45 | 325,9 → 119,8 | 301,0 → 301,0 | 413,9 → 346,0 |
| Les, opakovanie · Brána | 0,859 → 0,742 | 23,40 → 30,50 | 1 600,1 → 441,6 | 519,0 → 519,0 | 1 411,7 → 1 358,2 |
| Les, opakovanie · Chôdza | 0,900 → 0,752 | 28,10 → 26,90 | 1 370,5 → 231,0 | 522,2 → 521,2 | 1 303,8 → 1 232,4 |
| Lúka · Lampáše | 0,717 → 0,707 | 22,65 → 31,10 | 1 676,8 → 475,4 | 413,7 → 413,7 | 1 338,6 → 1 468,7 |
| Púšť, dlhý beh · Brána | 2,282 → 2,512 | 10,25 → 9,85 | 311,9 → 71,2 | 299,2 → 299,4 | 399,6 → 352,3 |

Prvé poradie bolo stará verzia lesa, nová verzia lesa, nová púšť, stará púšť. Opakovanie lesa použilo opačné poradie. Konkrétne mediány dvoch behov sú v `repeatedMedians`. Ostatné krátke situácie majú len jednu dvojicu. Počiatočné experimenty s paralelným behom testovacích prehliadačov sa do výsledkov nezapočítali. Pri chôdzi v lese bol medián intervalu v prvom páre 1 374,9 → 1 399,9 ms a v druhom 1 316,6 → 1 341,6 ms. V oboch referenčných sériách sa objavil jeden nezvyčajne krátky interval. Oproti priemeru FPS vychádza z mediánu menej výrazná regresia. Na cieľovom GPU treba túto trasu zmerať znova.

Samostatný test brány na púšti mal po 120 intervaloch priemer 2,282 → 2,512 FPS, 1 % low 1,008 → 1,319 FPS a medián intervalu 399,9 → 400,0 ms. Zlepšili sa najmä dlhé intervaly. Vzorka 1 % low je tu priemer dvoch najdlhších intervalov, takže ide o predbežné pozorovanie. Na lúke s lampášmi sa naopak zvýšil medián CPU z 22,65 na 31,10 ms aj pri zhodnom obraze. Tieto dve scény sú dobrými kandidátmi na porovnanie s vypnutou cache uniformných polí na cieľovom hardvéri.

## Štart, pamäť a životný cyklus

Prvé odoslanie od začiatku navigácie zahŕňa načítanie, inicializáciu scény aj čakanie na compileAsync. Samostatný stĺpec prípravy uvádza trvanie tohto prísľubu. Každá dvojica opäť používa poradie pred / po. Prehliadač sa medzi navigáciami nezatváral, preto tieto štarty nemožno označiť za čistý studený štart hardvérového ovládača.

| Séria | Prvé odoslanie ms | Príprava ms |
|---|---:|---:|
| Les | 13 002 / 10 739 | 5 242 / 4 769 |
| Púšť | 4 573 / 4 765 | 1 384 / 1 277 |
| Les, opakovanie | 10 735 / 10 257 | 4 657 / 4 334 |
| Lúka | 11 953 / 12 841 | 4 759 / 5 468 |
| Púšť, dlhý beh | 5 485 / 5 477 | 1 673 / 1 436 |

Test prepínania sveta meria čas od voľby druhého sveta po prvé odoslanie z nového plátna pri rovnakom profile. V každej verzii sa striedajú púšť, les, púšť a les. Dáta `load` obsahujú jednotlivé merania a oddelené časy kompilácie. Počet alokácií GPUBuffer, požadované bajty, textúry, prechody, časové dotazy a počty kreslených objektov sú v detailoch JSON. Tento pohľad nepokrýva privátnu pamäť prehliadača, rezidenciu VRAM ani fragmentáciu.

`qa/endurance.mjs` vykonal 108 000 krokov po 1/60 s, 30 obnovení uloženej hry a 30 blokov po jednej simulačnej minúte so striedaním svetov. Maximum živých častíc udalostí bolo 160. Beh na Node trval 127,26 s. Po vynútenom GC mal proces v prvej a poslednej snímke 19 059 752 a 19 674 264 bajtov obsadenej JS haldy. Vzorky pochádzajú z rôznych svetov. Tento test potvrdzuje dokončenie a platné stavy logiky. Nevylučuje únik VRAM ani neoveruje 30 minút skutočného vykresľovania.

## Rozhodnutia podľa zistení

| Problém a miesto | Zmena a merateľný výsledok | Obraz, riziko a kontrola |
|---|---|---|
| `uniformWrites.ts`, `CinematicFinish.tsx`. r180 pri CPU uniformných poliach opakoval aj celé nezmenené matice. | Porovnanie slov Uint32 vrátane znamienka nuly a bitov NaN, WeakMap podľa GPUBuffer, najviac jeden spojitý úsek. Celý súbor úprav znížil priemerné zápisy z 1 264 220 na 345 522 B. | Extra kópia a CPU porovnanie veľkých polí. Len REVISION 180, presný typ využitia a veľkosť. Pri výmene zdroja plný zápis. Storage, WebGL a neznámy formát idú pôvodnou cestou. 1 800 mutácií, náhrady bufferov a porovnanie snímok. |
| `instanceWork.ts`, `Scene.tsx`, moduly častíc, `PopulationView.tsx`. Nulové dávky vstupovali do spracovania materiálov. | Zviditeľnenie podľa platného počtu a vynechanie zápisov pri nule. V 11 vzorkách 145 → 1 odmietnutých prázdnych požiadaviek. Zvyšná je v lete. | Časť prázdnych požiadaviek by Three aj predtým odmietlo pred GPU draw. Test reaktivácie, 160 častíc a let. |
| `forestBatch.ts`, `groveBatch.ts`. Po zmene skupín boli hranice pre ďalšie kamery nevhodné. | Obnova gule len po zmene obsahu, s rezervou pre vietor. V celom lesnom súbore klesol priemer trojuholníkov z 1 508 193 na 1 501 127. | Počty sú za všetky zmeny. Cieľ tieňa a odraz ostali rovnaké. Test presunu a záber vody. Ostré otočky treba preveriť na zariadení. |
| `Sword.tsx`. Jediný bod farebnej stopy posielal prázdnu dvojstrannú geometriu. | Počkať na prvú dvojicu, explicitné normály zhodné s predvolenou hodnotou, aktualizácia len použitého rozsahu. Dva nulové pokusy z trasovania sa v hernej scéne už nevyskytli. | Zhodná trajektória a čas. Pôvodný prehliadač hlásil nulový vertex count, nový v hernom behu žiadny. Diagnostické prepisy materiálov môžu pri inej geometrii ešte vypísať upozornenie o normále. |
| `CinematicFinish.tsx`, `MagicLight.tsx`. Pôvodné ciele bloomu sa uvoľňovali bez siedmich vlastných materiálov filtrov. | Doplnené uvoľnenie materiálov r180 pri výmene reťazca. Skrytá karta preskočí odoslanie a roj. Stabilná pauza mala v oboch verziách 0 render a compute prechodov. | Uvoľnenie je lokálne a kontroluje existenciu polí. Čistá úspora VRAM nezmeraná. Zmena profilov a návrat zo skutočnej straty GPU vyžadujú fyzický test. |
| `game.ts` a `qa/cpu-cost.mjs`. Posun pri zablokovaní stromom prechádzal nadbytočné prekážky. | Index buniek 8 × 8 s okrajom kmeňa a zachovaním poradia. Medián 800 kontaktov 15,388 → 3,233 ms procesného CPU. | Rovnaký výsledok pohybu, okrajové prípady a štyri zhodné prehratia. Po zmene rozmerov prekážok treba prispôsobiť aj index. |
| `weather.ts`. Viac spotrebiteľov počítalo tie isté hodnoty neba a dažďa. | Slabá referencia na svet, invalidácia podľa času, režimu, sveta, jaskyne a portálu. Medián 40 000 párov čítaní 9,845 → 1,723 ms. | Identický kontrolný súčet. Test prechodov, lejak aj púšť. Oba CPU mikrotesty majú 9 párov po 2 zahrievacích, čas nedelíme ako získané FPS. |
| `RenderMetrics.tsx`, `engineMode.ts`, `App.tsx`. Automatická zmena mierky komplikovala porovnanie. | Pevný predvolený režim, adaptácia len na želanie. Všetky páry zachovali rovnaké plátno, ciele a kamery. | Na pomalých zariadeniach môže byť pevná kvalita náročnejšia. Pôvodné profily a voľba adaptácie zostávajú dostupné. |

## Profiler

`PerformancePanel.tsx` je načítaný len na požiadanie. Režimy Frame time a Pass inspection poskytujú graf, počty a časy. Wireframe a Overdraw menia materiál iba počas diagnostiky. Shadow casters premieta hranice vrhačov zo svetelnej kamery. Culling zobrazuje polohy a odoslanie do hlavného pohľadu. Material complexity odhaduje náročnosť podľa dĺžky vygenerovaného shaderu. Work heatmap zobrazuje hustotu trojuholníkov podľa premietnutých hraníc. Ani jedna z máp neposkytuje počítadlo inštrukcií alebo presné per-pixel meranie GPU.

`profileCapture.ts` dočasne obalí metódy konkrétneho zariadenia, backendu a renderera, pri zatvorení obnoví pôvodné funkcie. V HUD sa `gpuTimer.ts` pokúša o vzorku každú dvadsiatu snímku. Používa najviac 64 párov a jedno čakajúce asynchrónne mapovanie. Pri konflikte s cudzími dotazmi, vyčerpaní párov alebo bez podpory nezobrazuje čiastočný súčet ako platnú novú vzorku. Meranie samo spotrebuje čas. Pri zmene zobrazenia sa história zruší. Stĺpec CPU v rozpise odpočítava vnorené prechody. Životnosť zdrojov sledujú počty geometrií, textúr a nových alokácií. Častice z Game a inštancie sprite sa uvádzajú oddelene.

## Technické hodnotenie

Odborné hodnotenie dôkazov na stupnici 0 až 100. Body sú úsudkom, nie percentami zrýchlenia.

| Oblasť | Pred | Po | Odôvodnenie |
|---|---:|---:|---|
| Efektivita GPU | 61 | 67 | Výrazne menej zápisov, vzhľadom na takmer rovnaké kreslenia a chýbajúcu fyzickú kartu len mierny posun. |
| Efektivita CPU | 62 | 69 | Párové mikrotesty a nižší celkový medián. Niektoré pohľady sú pomalšie. |
| Shadery | 66 | 66 | Zdieľaná hĺbka a existujúci warmup, bez merateľnej zmeny nákladov hlavných shaderov. |
| Mobilná optimalizácia | 54 | 54 | Overené rozloženie a dotyk v emulácii. Chýba meranie tepla aj Safari. |
| Správa pamäte | 60 | 65 | Ošetrené vlastníctvo materiálov a menší počet geometrií. Za cache sa platí ďalšou CPU pamäťou. |
| Rovnomernosť snímok | 47 | 47 | Rozptyl softvérového behu a regresia pri chôdzi vylučujú záver o stabilnejšom FPS. |
| Architektúra vykresľovania | 69 | 75 | Kontrola jedného výstupu, rozpis prechodov a opakovateľnosť. Súkromné rozhranie r180 vyžaduje kontrolu pri aktualizácii. |
| Zachovanie obrazu | 85 | 85 | Zhodné nastavenia a vysoká podobnosť. Ide o zhodu s referenciou pri testovanom rozlíšení. |
| Celková technická pripravenosť | 63 | 69 | Lepšia merateľnosť, overená logika a prenosy. Na schválenie cieľov FPS je potrebný hardvér. |

## Ďalšie rozhodnutie

Pred zlúčením preveriť hlavne les pri chôdzi, vodu a profil so stálymi 3072 tieňmi na fyzickej karte. Porovnať v rovnakom builde Original Quality a Optimized Quality, čím sa izoluje cena presného porovnávania uniformných polí. Ak sa na zariadení opakovane zhorší medián alebo P99, pre danú cestu použiť pôvodné zápisy. Na izoláciu celého balíka slúži samostatná referenčná revízia. Kód sa dá vrátiť po jednotlivých commitoch. Main zostáva nedotknutý.

## Kontrola funkčnosti

- `npm run build` dokončil produkčný build. Vite upozorňuje na veľké časti Three a Hero nad 500 kB. Ovládanie F8 načíta samostatný dynamický modul. QA stránka nie je v produkčnom výstupe.
- `npm run lint` zahŕňa tsc a vlastné kontroly AST cez TypeScript, vrátane kontroly dvoch výlučných ciest výstupu, ďalšej slučky a syntaxe QA. Pôvodný projekt nemal ESLint. Prešlo 211 produkčných modulov. `git diff --check` prešiel.
- `npm test` prešlo 243 testov. `npm run test:assets` overilo dodané modely, počty trojuholníkov a animácie. `qa/replay.mjs` porovnalo 4 × 360 krokov na oboch obťažnostiach v lese a na púšti. Zhodovali sa kontrolné súčty polôh, pohybu, vlka, protivníkov, projektilov a stavu hry.
- `qa/perf-panel.mjs` dokončilo samostatný benchmark na 30 intervalov. Po odhalení udalostí z window bez Element.closest prešla opravená zostava všetkými ôsmimi pohľadmi, opätovnou aktiváciou F8 aj zatvorením tlačidlom. Diagnostické prepisy materiálov hlásili chýbajúcu normálu pri niektorých tvaroch. Chromium tiež hlásilo obmedzenie automatického zvuku pri syntetickej udalosti a zlyhanú externú požiadavku s nedôveryhodným certifikátom. Bežné herné zábery nemali validačné chyby WebGPU.
- `qa/dragon-touch.mjs` na produkčnom WebGL2 prešlo dotyk, dialóg s Mírou, preskočenie repliky, smer stopy, pauzu, otočenie, zmenu strany joysticku a let. Rozmery 390 × 844 aj 844 × 390 predstavujú desktopovú emuláciu.
- GitHub Actions `Performance invariants (CPU only)` vykonáva statické kontroly, testy, kontrolu assetov a build bez simulovania hardvérovej certifikácie. Beh [49023949186](https://github.com/xxmark83/vicky-carovny-svet/actions/runs/49023949186) prešiel na revízii ee0da5e.

## Reprodukcia merania

Použiť čisté pracovné kópie, Node 24, Python s Pillow a NumPy, samostatný testovací profil Chromia s lokálnym CDP a bez ďalších záťažových testov. Príkazy predpokladajú Bash v koreňovom priečinku optimalizovanej vetvy. Vzniknú dva dočasné lokálne buildy a tretí priečinok s výsledkami. Kópie spoločného profilera idú len do laboratórnej zostavy staršej revízie.

```bash
set -eu
npm ci
ROOT="$PWD"
OLD=$(mktemp -d)
OUT=$(mktemp -d)
REF=2f71b004283e80a406f3422283847c4acde1473f
git archive "$REF" | tar -x -C "$OLD"
ln -s "$ROOT/node_modules" "$OLD/node_modules"
cp qa/{playtest.tsx,frameAudit.ts} "$OLD/qa/"
cp gpuTimer.ts profileCapture.ts "$OLD/"
(cd "$OLD" && VICKY_LAB=1 ./node_modules/.bin/vite build)
VICKY_LAB=1 ./node_modules/.bin/vite build --outDir "$OUT/lab"
python -m http.server 3424 --bind 127.0.0.1 --directory "$OLD/dist" & P1=$!
python -m http.server 3425 --bind 127.0.0.1 --directory "$OUT/lab" & P2=$!
trap 'kill "$P1" "$P2"' EXIT
export WIDTH=640 HEIGHT=360 QA_WAIT_ATTEMPTS=600 CDP_PORT=9365
node --import tsx qa/cpu-cost.mjs "$OLD" > "$OUT/cpu.json"
node --import tsx qa/replay.mjs "$OLD" > "$OUT/replay.json"
node --expose-gc --import tsx qa/endurance.mjs > "$OUT/simulation.json"
capture_world(){
  SHOTS="$4" SAMPLES="${5:-6}" node qa/frame-audit.mjs "$1" "$OUT/$2" "$3" ultra webgpu
}
FOREST=gate,pause,walk,pool,storm,burst,crowd,combat,flight,empty
capture_world 3424 base forest "$FOREST"
capture_world 3425 final forest "$FOREST"
capture_world 3425 sandFinal desert gate,pause,walk,burst
capture_world 3424 sandBase desert gate,pause,walk,burst
capture_world 3425 finalRepeat forest gate,pause,walk
capture_world 3424 baseRepeat forest gate,pause,walk
node --import tsx qa/level-load.mjs 3424 "$OUT/lightBase"
node --import tsx qa/level-load.mjs 3425 "$OUT/lightFinal"
capture_world 3424 steadyBase desert gate 120
capture_world 3425 steadyFinal desert gate 120
compare_worlds(){
  node --import tsx qa/frame-compare.mjs "$OUT/$1" "$OUT/$2" > "$OUT/$3.json"
  python qa/visual-compare.py "$OUT/$1" "$OUT/$2" > "$OUT/$3-images.json"
}
compare_worlds base final forest
compare_worlds sandBase sandFinal desert
compare_worlds baseRepeat finalRepeat repeat
compare_worlds lightBase lightFinal light
compare_worlds steadyBase steadyFinal steady
node --import tsx qa/perf-report.mjs "$OUT" "$REF" "$(git rev-parse HEAD)" > "$OUT/PERFORMANCE_BENCHMARKS.json"
echo "$OUT"
```

Stav lampášov využíva deväť zdrojov na lúke, z ktorých hra v CreativeMeadow vyberá tri najbližšie dynamické bodové svetlá. Ide o limit tohto systému. `crowd` rozmiestni 13 existujúcich protivníkov blízko hráča. `flight` posúva postavu na trase dĺžky približne 290 jednotiek. `empty` skryje koreň pre odoslanie, CPU svet zostane pripojený. Záťažové scény sa preto neinterpretujú ako meranie fyzikálne prázdnej miestnosti.

V archíve výsledkov sú pôvodné snímky, lokálne merania, prehľad zmien a samostatný interaktívny súbor porovnanie.html. Kompletný zoznam úprav v histórii poskytne `git diff --name-status 2f71b00...HEAD`.

## Zmenené súbory

```text
A	.github/workflows/performance.yml
M	AdventurePolish.tsx
M	App.tsx
A	Benchmark.tsx
M	CinematicFinish.tsx
M	CombatVisuals.tsx
M	DesertWorld.tsx
M	ForestShowpieces.tsx
M	ForestVillage.tsx
A	GPU_OPTIMIZATION_REPORT.md
A	MOBILE_PERFORMANCE.md
M	MagicLight.tsx
M	MomentScenery.tsx
A	PERFORMANCE_AUDIT.md
A	PERFORMANCE_BENCHMARKS.json
A	PerformancePanel.tsx
M	PopulationView.tsx
M	RenderMetrics.tsx
M	Scene.tsx
M	Scenery.tsx
M	SingingPools.tsx
M	Sword.tsx
A	VISUAL_REGRESSION_REPORT.md
A	engineMode.ts
M	forestBatch.ts
M	game.ts
A	gpuTimer.ts
M	groveBatch.ts
A	instanceWork.ts
M	main.tsx
M	package.json
A	perfStats.ts
A	performance.test.ts
A	profileCapture.ts
A	profileViews.ts
A	qa/cpu-cost.mjs
A	qa/endurance.mjs
M	qa/frame-audit.mjs
M	qa/frame-compare.mjs
M	qa/frameAudit.ts
A	qa/level-load.mjs
A	qa/lint-render.mjs
A	qa/perf-panel.mjs
A	qa/perf-report.mjs
M	qa/playtest.tsx
A	qa/visual-compare.py
M	style.css
A	uniformWrites.ts
M	weather.ts
```
