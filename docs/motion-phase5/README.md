# Fáza 5 · Pohyb postáv a spoločníkov

Porovnanie s [fázou 4](../light-water-phase4/README.md) na commite `2e34414`. Vetva `dev/motion-phase5` ponecháva existujúce modely, úrovne, ovládanie a uložený postup.

**[Pozrieť porovnávacie video](motion.mp4)** · Vľavo je fáza 4, vpravo výsledok fázy 5. Záznam je krátka nemá ukážka rozbehu, otočky a zastavenia. Obe strany majú 38 po sebe idúcich snímok z prehliadača pri rovnakom vstupe. Na jednu pózu pripadajú tri kroky simulácie po 1/60 s. Offline prehrávanie 20 póz za sekundu nevypovedá o skutočnom FPS. Laboratórne hodiny niektorých okolitých efektov postupujú o 1/60 s na snímku v oboch verziách.

| Záber | Pred úpravami | Po úpravách |
|---|---|---|
| Zátoka | ![Zátoka pred](before-cove.png) | ![Zátoka po](after-cove.png) |
| Otočka | ![Otočka pred](before-turn.png) | ![Otočka po](after-turn.png) |
| Zastavenie | ![Zastavenie pred](before-stop.png) | ![Zastavenie po](after-stop.png) |

## Zmeny

- Hrdinka sa pri zrýchlení nakloní a pri brzdení prenesie váhu späť. Pohľad a ramená sledujú smer otočky. Pri došľape odhadujeme polohu päty a špičky oboch topánok podľa kostí modelu. Výška sa koriguje voči sklonu vykresleného povrchu vrátane dlažby a mostov.
- Vlk reaguje na skutočný smer pohybu, v zákrute vyvažuje pohyb chvostom a pri zastavení sa obzerá za hráčkou. Výšková korekcia vychádza z existujúcich klipov chôdze, prechodu a behu. Vo fáze odrazu zostáva vo vzduchu.
- Kačica čaká pod oblúkom a pri príchode káčatka pláva bližšie. Odrazy, vlnky aj kamera pri stretnutí používajú tú istú dráhu. Natočenie hlavy má plynulý priebeh, aj keď hráčka prejde poza kačicu.
- Míra uvoľní výhľad pri prechode hráčky popod ňu. Tieň sleduje jej polohu. Kruh a miesto rozhovoru zostávajú pevné. Svietiace sklo lampáša zdieľa pravidlo viditeľnosti s rámom, aby po zmiznutí rámu nezostal pred kamerou žltý kváder.

Ako vizuálnu referenciu pre náklon tela, prácu ramien a čitateľnosť behu sme použili vzorky približne od 00:30 z oficiálneho traileru **Kena Spirit Guide Trailer** na [Steame](https://store.steampowered.com/app/1954200/Kena_Bridge_of_Spirits/). Referenčné zábery nie sú súčasťou hry.

## Meranie kontaktu so zemou

[Topánky hrdinky](boots.json) pokrývajú 960 póz na dvoch úrovniach detailov. V každej póze sme na rovnakom animovanom modeli vyhodnotili 1 074 vrcholov topánok pri pôvodnom a novom umiestnení postavy. Čísla udávajú absolútnu zvislú odchýlku najnižšieho bodu od povrchu v centimetroch. Pri behu je časť vzdialenosti úmyselná, lebo obe nohy na okamih opustia zem.

| Terén a pohyb | Medián pred → po | 95. percentil pred → po |
|---|---:|---:|
| Les, chôdza | 1,33 → 0,13 | 2,71 → 0,42 |
| Les, beh | 1,91 → 0,98 | 8,40 → 6,60 |
| Púšť, chôdza | 4,60 → 0,72 | 13,46 → 1,46 |
| Púšť, beh | 4,82 → 1,85 | 9,95 → 7,98 |

[Meranie vlka](paws.json) použilo 48 póz pri každej z piatich rýchlostí. Pri chôdzi klesla priemerná absolútna vzdialenosť najnižšieho bodu modelu od rovnej podlahy z 20,42 na 2,89 mm. Pri rýchlom behu sa maximálne zaborenie zmenšilo z 50 na 13 mm, výška odrazu zostala 123 mm. Test nezahŕňa dodatočný sklon postavy v teréne. Ani jeden test nemeria vodorovný sklz.

## Nezávislé hodnotenie

Prvý kritik v piatich náhodne zoradených dvojiciach uprednostnil novú zátoku a pri štyroch záberoch pohybu nerozhodol. Upozornil na zakrytú líšku, Míru pred hrdinkou a výrazný lampáš pri zastavení. V nasledujúcom kole sme upravili Mírinu polohu a sklo lampáša. Kontrola kódu odhalila prudkú zmenu smeru pohľadu kačice a prepínanie výšky topánok pri zmene pózy hornej časti tela. Obe zmeny sú zapracované.

Druhý nezávislý kritik po úpravách uprednostnil fázu 5 v troch dvojiciach. V zátoke sa kačica oddelila od uší vlka. Pri prechode okolo Míry aj pri zastavení zostala hrdinka viditeľná. Pri rozbehu a otočke bola remíza. Poradie novej verzie bolo B, B, A, B, B a voľby hodnotiteľa B, remíza, remíza, B, B. Z obrázkov sa nedá posúdiť plynulosť animácie.

Vlk ešte pri otočke na chvíľu zakryje líšku a Míra sa môže prekrývať s jeleňom. Keď Míra uhne, kruh zostáva na mieste interakcie, takže opticky pôsobí oddelene. V ďalšom kole treba preveriť tieto miesta počas pohybu kamery.

## WebGPU v prehliadači

[Porovnanie snímok a počítadiel](paired.json) vzniklo v Chromiu cez softvérový adaptér SwiftShader, pri dvoch virtuálnych CPU, v režime Balanced pri 640 × 360 a DPR 1. V zátoke sme odobrali 4 snímky a na trase 38. Test porovnal polohy, smer, rýchlosť a fázu kroku hrdinky, trasu vlka, výsledné matice kamery a rozmery cieľov renderovania. Všetky kontroly zhody prešli. V oboch scénach zostalo 15 vykresľovacích prechodov.

| Priemer na snímku, okrem mediánu CPU | Zátoka pred → po | Pohyb pred → po |
|---|---:|---:|
| Vykresľovacie volania | 340,75 → 340,75 | 452,39 → 452,39 |
| Trojuholníky | 776 345 → 776 357 | 932 972 → 932 922 |
| Zapísané bajty | 151 226 → 151 365 | 190 757 → 190 911 |
| Medián CPU v ms | 60,50 → 37,00 | 43,10 → 30,85 |
| Interval snímok v ms | 1 374,95 → 1 095,77 | 2 613,93 → 1 522,31 |

Počty textúr a geometrií zostali rovnaké. Zátoka používala 74 textúr a 347 geometrií, trasa 78 a 360. Na trase pribudlo približne 155 bajtov zápisov na snímku. Ukladanie snímok z GPU a súbežné úlohy počas pôvodného merania ovplyvnili časovanie. Z rozdielu časov sa nedá vyvodiť zrýchlenie hry. Zostáva zmerať výkon, pamäť a časy GPU priamo na telefóne a Macu s M4 Pro.

## Regresie

- Prešli produkčný aj laboratórny build, `npm test` (259/259), `npm run lint` (220 produkčných modulov) a `npm run test:assets` vrátane kontroly 1 080 póz deviatich postáv. Vite stále upozorňuje na balíky väčšie než 500 kB po minifikácii.
- [Štyri záznamy vstupov](replay.json) po 360 krokoch v lese a púšti na oboch náročnostiach dali zhodné kontrolné súčty sledovaného herného stavu.
- [Úloha s káčatkom](feathers.json) sa skončila platným uložením a obnovením odmeny v 24 z 24 simulácií pri 15, 30, 60 a 120 krokoch za sekundu. Polovica scén sa prehrala a polovicu sme preskočili.
- [Dotykový test](../../qa/feather-touch.mjs) v Chromiu prešiel bez chýb aplikácie. V emulácii 390 × 844 sme obnovili hru [pri brehu](breh.png), spustili [stretnutie](stretnutie.png), overili uloženie odmeny, preskočili scénu a otvorili [mapu](mapa.png) klávesom M. Pri 812 × 375 sme dotykom scénu [zopakovali](opakovanie.png) a preskočili. Obe dĺžky titulkov sa zmestili vedľa postáv.


## Zopakovanie

Použili sme Node 24, FFmpeg a Chromium s povoleným WebGPU a lokálnym CDP na porte 9376. V samostatnom pracovnom strome základnej verzie treba pred laboratórnym buildom nahradiť iba merací súbor. Z koreňa fázy 5 spustite nasledujúce príkazy.

```sh
git worktree add --detach ../base5 2e34414
cp qa/frameAudit.ts ../base5/qa/frameAudit.ts
(cd ../base5 && npm ci && VICKY_LAB=1 npm run build)
npm ci && VICKY_LAB=1 npm run build
python3 -m http.server 4250 --bind 127.0.0.1 --directory ../base5/dist &
python3 -m http.server 4253 --bind 127.0.0.1 --directory dist &
export CDP_PORT=9376 READBACK=1 WIDTH=640 HEIGHT=360 SAMPLES=4 SHOTS=stride,cove QA_WAIT_ATTEMPTS=900
node qa/frame-audit.mjs 4250 /tmp/p5ref forest balanced
node qa/frame-audit.mjs 4253 /tmp/p5release forest balanced
node --import tsx qa/frame-compare.mjs /tmp/p5ref /tmp/p5release
node qa/motion-reel.mjs /tmp/p5ref /tmp/p5release /tmp/motion.mp4
node --import tsx qa/replay.mjs ../base5
node --import tsx qa/wolf-gait.mjs ../base5
node --import tsx qa/vicky-boots.mjs
node --import tsx qa/feathers.mjs
node --import tsx qa/feather-touch.mjs 4253 /tmp/p5mobile
```

## Návrat a ďalší krok

Pre návrat k fáze 4 vytvorte nové Preview z commitu `2e34414` bez laboratórnych zmien. Stabilná vetva a značka `beta-1.0` zostávajú na pôvodných commitoch. Fáza 6 sa zameria na prostredie púšte. Pri testovaní dún treba pridať meranie vodorovného sklzu počas došľapu a overiť výkon na skutočných zariadeniach.
