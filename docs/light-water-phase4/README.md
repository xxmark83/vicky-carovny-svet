# Fáza 4 · Svetlo pod korunami a voda

Vetva `dev/light-water-phase4` vychádza z [fázy 3](../webgpu-phase3/README.md), commit `c4996a3`. Grafické úpravy nemenia postup príbehom, kolízie, uložené pozície ani pravidlá interakcií. Značka `beta-1.0` zostáva na svojom mieste.

## Zábery z hry

| Pohľad | Fáza 3 | Prvý pokus | Druhý pokus |
|---|---|---|---|
| Brána | ![Brána pred](before-gate.png) | ![Brána 1](first-gate.png) | ![Brána 2](after-gate.png) |
| Vchod do jaskyne | ![Zátoka pred](before-cove.png) | ![Zátoka 1](first-cove.png) | ![Zátoka 2](after-cove.png) |
| Dolný vodopád | ![Vodopád pred](before-falls.png) | ![Vodopád 1](first-falls.png) | ![Vodopád 2](after-falls.png) |
| Brána v noci | ![Noc pred](before-dusk.png) | ![Noc 1](first-dusk.png) | ![Noc 2](after-dusk.png) |

Pri práci so svetlom sme vychádzali zo snímok vydavateľa hry Kena: Bridge of Spirits. Na [plošine v korunách](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1954200/ss_7feb4670b784a76432c818a87f58590de9c5b8ac.1920x1080.jpg) sa vzdialené kmene strácajú v chladnom vzduchu. Na [čistine](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1954200/ss_ded6a9c622877392edb15be991dd0160abd33135.1920x1080.jpg) svetlo vyčleňuje hrateľnú cestu. Použili sme statické snímky. Hra neobsahuje materiály z referencie.

## Dve kolá hodnotenia

Prvý nezávislý kritik videl štyri dvojice v náhodnom poradí bez označenia verzie. Pri bráne vybral pôvodný obraz, lebo nová svetlá plocha napravo odvádzala pozornosť od postáv. Pri jaskyni mierne uprednostnil nový obraz. Pri veľkom vodopáde ocenil prirodzenejšie odrazy a v noci výraznejšie lampáše. Všimol si aj mriežku vo vodopáde, príliš rovnú hranicu brehu, veľkú žiaru lampáša a trávu cez postavu Miry.

V druhom kole sme vrátili pôvodné medzery medzi korunami a ponechali jemnejšie tiene lístkov. Zmenšili sme žiaru blízkych lampášov, presvetlili vzdialenú nočnú hmlu, uvoľnili priestor okolo Miry, zjemnili vzor padajúcej vody a rozložili kamene pri brehu. Po nezávislej kontrole kódu sme obmedzili výšku odrazu podľa vrcholu konkrétneho vodopádu a upravili poradie vykresľovania vodnej triešte. Pri vstupe do jaskyne sa na nižších profiloch dá vypnúť prízemná hmla bez prestavby celého reťazca efektov.

## Čo sa počíta počas hry

- **Hladina** odvodzuje sklon vĺn vo svetových súradniciach. V režimoch Balanced a Performance sa odraz vodopádu odhaduje priesečníkom lúča s rovinou padajúcej vody. Je ohraničený šírkou a výškou konkrétnej kaskády. Plný odraz okolitej scény zostal na vyšších nastaveniach WebGPU.
- **Triešť** má jednu spoločnú geometriu a jednu textúru s dvoma maskami. Kvapky sa pohybujú po oblúku a pri vzdialení miznú. Pri obmedzenom pohybe zostáva pomalá hmla bez kvapiek. Najviac 14 alebo 36 štvoruholníkov na kaskádu nahrádza 16 alebo 42. Textúra narástla z 32 × 32 na 64 × 64 a každá inštancia má navyše dve váhy.
- **Osvetlenie** plynule prechádza k chladnejším nočným farbám. Tiene lístia na tráve aj dlažbe používajú pôvodnú veľkosť masky 256 × 256. Pri zapnutom spracovaní obrazu bez objemovej hmly využíva nová prízemná vrstva už dostupnú hĺbku a výšku kamery nad terénom. Počas letu a v jaskyni je vypnutá.

Druhý, nový kritik dostal štyri dvojice z fázy 3 a druhého pokusu, opäť bez označenia. Na Preview odporučil 1A, 2B, 3A, 4B. Všetky štyri boli z druhej úpravy. Pri bráne videl lepšie Miru a jej kruh, v noci vynikli lampáše a na hladine jemnejšie odrazy. Pri vodopáde ocenil v pôvodnom zábere väčšiu hĺbku hmly. Pri jaskyni v oboch verziách splýva vtáčik s vlkom. Hodnotenie sa týka statických pohľadov, nedokladá kvalitu animácie.

## Kontrola nákladov

Chromium na dvoch virtuálnych CPU, WebGPU so softvérovým adaptérom SwiftShader, Balanced, 640 × 360, DPR 1. Na pohľad pripadá deväť zahrievacích snímok, jedna diagnostická a štyri merané. Skript porovnal matice kamery, pozície, renderovacie ciele a poradie prechodov. Pri všetkých štyroch pohľadoch ostalo 15 prechodov. Najviac 396 geometrií a 79 textúr v oboch verziách. Počty nevyjadrujú skutočnú spotrebu pamäte.

| Pohľad | Kreslenia/snímku | Trojuholníky/snímku | Zápis do bufferov v bajtoch/snímku | Medián CPU po odoslanie v ms |
|---|---:|---:|---:|---:|
| Brána | 446 → 445 | 910 318 → 910 150 | 175 095 → 174 839 | 35,55 → 28,65 |
| Zátoka | 347 → 347 | 775 260 → 775 268 | 143 984 → 144 576 | 58,75 → 25,35 |
| Vodopád | 297 → 296 | 591 434 → 591 394 | 99 845 → 99 461 | 15,75 → 36,80 |
| Noc | 457,50 → 458,25 | 935 282 → 935 216 | 131 014 → 131 927 | 44,60 → 31,10 |

[Prvý pokus](first.json) · [Druhé meranie](paired.json) · [Rozdiely snímok](visual.json)

Čas zahŕňa čakanie na prehliadač. Pri pôvodnom meraní bežal spočiatku súbežne aj druhý testovací prehliadač a neskôr zostavovanie prvého pokusu. Namerané časy preto neslúžia na odhad zrýchlenia. Pri vodopáde sa čas do odoslania zvýšil aj napriek podobnému objemu práce podľa počítadiel.

[Samostatná kontrola vodopádu](serialized.json) prebehla po ukončení ostatných testov, najprv na kandidátovi, potom na fáze 3. V šiestich meraných snímkach s čakaním cez `queue.onSubmittedWorkDone()` sa pôvodný nárast času CPU nezopakoval. Medián klesol z 22,05 na 16,50 ms. Priemerný interval medzi spätnými volaniami sa naopak zvýšil z 1 248,27 na 1 304,40 ms (+4,5 %). Priemerný počet kreslení bol 296,33 v oboch verziách. Prvý interval obsahuje prácu diagnostickej snímky, posledné odoslanie dobieha po meranom okne. Tento režim nedokazuje zrýchlenie ani nezodpovedá bežným FPS na fyzickom GPU. Pred zlúčením preveriť zvýšenie celkového intervalu na hardvéri.

## Kontrola vyššej kvality

![High so samostatným odrazom](high.png)

Samostatný test WebGPU High pri 512 × 288 potvrdil 16 prechodov vrátane odrazu 154 × 86. Iná východisková poloha kamery a rozlíšenie vylučujú priame porovnávanie s tabuľkou Balanced.

## Zopakovanie

Použite dve pracovné kópie s nainštalovanými závislosťami, na `c4996a3` a na tejto vetve. V oboch spustite `VICKY_LAB=1 npm run build` a obsluhujte priečinky dist na 127.0.0.1, portoch 4230 a 4232. Zo súčasnej vetvy spustite testy s izolovaným profilom Chromium s WebGPU na lokálnom CDP porte 9367. Dotykový test mení lokálne nastavenia v testovacom profile.

```sh
export CDP_PORT=9367 READBACK=1 WIDTH=640 HEIGHT=360 QA_WAIT_ATTEMPTS=800
export SHOTS=gate,cove,falls,dusk SAMPLES=4
node qa/frame-audit.mjs 4230 /tmp/p4ref forest balanced
node qa/frame-audit.mjs 4232 /tmp/p4two forest balanced
node --import tsx qa/frame-compare.mjs /tmp/p4ref /tmp/p4two
python3 qa/visual-compare.py /tmp/p4ref /tmp/p4two
SHOTS=falls WIDTH=512 HEIGHT=288 SAMPLES=2 node qa/frame-audit.mjs 4232 /tmp/p4high forest high
BACKEND=webgl node qa/mobile.mjs 4232
export SERIAL_GPU=1 SAMPLES=6 SHOTS=falls
node qa/frame-audit.mjs 4232 /tmp/p4finalserial forest balanced
node qa/frame-audit.mjs 4230 /tmp/p4refserial forest balanced
node --import tsx qa/frame-compare.mjs /tmp/p4refserial /tmp/p4finalserial
```

## Čo ďalej

- Na skutočnom telefóne a M4 Pro overiť plynulosť pri otáčaní nad hladinou a pri prechode z lesa do jaskyne. Zmerať GPU čas, rozptyl trvania snímok, prekresľovanie a VRAM. Ciele 60 a 120 FPS ostávajú neoverené.
- V ďalšej fáze zachytiť pohyb postáv v lese, pri zátoke a v púšti. Oddeliť siluety spoločníkov, overiť došľap počas chôdze, rozbehu a otáčania. Preveriť pohyb triešte pri prepnutí obmedzeného pohybu.
- Návrat na stav pred fázou 4 je možný nasadením `c4996a3` alebo vrátením commitov tejto vetvy v opačnom poradí cez `git revert`. Produkčná vetva a Beta 1.0 sa nemenili.

## Regresné kontroly

Prešlo všetkých 257 testov, `npm run build`, `npm run lint` a `npm run test:assets`. Nové kontroly pokrývajú výšku lúčov kamery pri širokom aj úzkom zábere, farebný priebeh svetla, priestor okolo Miry a výšku kaskády na prijímajúcej hladine. Po druhom vizuálnom kole pôvodný test zeleného kanála nezodpovedal svetlejšej nočnej hmle. Nová kontrola porovnáva jas naprieč RGB a overuje aj presné hodnoty zeleného kanála pre deň a noc. Vite naďalej hlási veľké časti balíka.

Chromium s emulovaným dotykom pri 390 × 844 na WebGL2 zvládol les, dotyk joysticku, pauzu, zmenu náročnosti, lúku a spustenie púšte. Test prebehol na zostave s lokálnym QA vstupom. Produkčné zostavenie tento vstup nezahŕňa.
