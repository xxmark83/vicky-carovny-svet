# Mobilný výkon a opakovanie testov

## Stav overenia

V testovacom prostredí je Chromium 156.0.8078.79 a softvérový SwiftShader bez dostupného fyzického adaptéra. MacBook Pro M4 Pro, iPhone 17 Pro Max, ďalšie iPhony, Safari, Android GPU a desktopová dedikovaná karta neboli dostupné. Pre tieto zariadenia ostávajú FPS, podpora časových dotazov, spotreba aj výkon po 10, 20 a 30 minútach nezmerané. Emulácia dotyku slúži iba na kontrolu ovládania a rozmerov. Výsledok behu na CPU je v [reporte](GPU_OPTIMIZATION_REPORT.md).

## Režimy

V pauze zostáva samostatný výber grafického profilu a spôsobu riadenia výkonu.

| Voľba | Čo sa mení |
|---|---|
| Original Quality | Pevný profil, pôvodný spôsob zápisu uniformných polí v Three. Ostatné opravy vetvy sú spoločné. Presnú historickú verziu poskytuje git revízia uvedená v audite. |
| Optimized Quality | Predvolený pevný profil, porovnanie bitov a zápis zmeneného rozsahu na r180 WebGPU. |
| Adaptive Performance | Výslovná voľba hráča. Hysteréza ResolutionBudget vyhodnocuje okná po zahriatí. Ak výkon dlhšie nestačí ani na minime, môže požiadať o nižší profil. Chráni filmové zábery a Cinematic Extreme. |
| Benchmark Mode | Odkaz otvorí vlastnú kartu s pevnou simuláciou, bez ovládania postavy, automatického znižovania mierky, nahrávania či prepisovania uloženého príbehu. |

Pôvodné hranice DPR sú 1 / 1,25 / 1,5 / 2 / 2,5 pre Performance, Balanced, High, Ultra a Cinematic Extreme. Maximálnu veľkosť plátna ďalej obmedzujú rozmery zariadenia, maxTextureDimension2D a pôvodný pixelový rozpočet. Kontrolovať treba skutočné rozmery plátna v exporte. Pevná kvalita môže na slabom telefóne spotrebovať viac energie ako predchádzajúca automatika.

## Postup na fyzickom zariadení

1. Pripraviť rovnakú verziu prehliadača, nabitie, režim napájania, jas, orientáciu a obnovovaciu frekvenciu. Použiť HTTPS alebo localhost. Zapísať verziu OS, GPU, backend, profil a reálne rozlíšenie. Nechať zariadenie medzi sériami vychladnúť.
2. Prvý štart s prázdnou vyrovnávacou pamäťou odmerať zvlášť. Na zahriatom prehliadači striedať poradie porovnávaných zostáv, aspoň trikrát na každej. Vylúčiť prepnutie backendu, viditeľnosti alebo zmenu orientácie. Na meranie celých zostáv použiť rovnakú QA vrstvu na oboch revíziách.
3. Na krátky samostatný beh otvoriť `/?engine=benchmark&world=forest&profile=ultra&frames=1200&hz=60`. Zvoliť `world=desert` aj druhýkrát. Predvolené je 300 intervalov, povolených 30 až 10 000. Prvých 12 simulačných krokov sa nezapočíta. Pri 300 intervaloch nebude k dispozícii 0,1 % low. Parameter hz vyberá hodnotenie rozpočtu, nemení frekvenciu displeja.
4. Pre trvalú záťaž použiť `/?engine=benchmark&world=forest&profile=high&minutes=30&hz=60`. Povolených je 10, 20 alebo 30 skutočných minút. Čas meria performance.now, simulačný krok je 1/60 s. Scéna strieda smer, skoky, kúzla a päť dávok častíc. Je to rovnaký vstup podľa čísla snímky. V rovnakom počte minút rýchlejší stroj spracuje viac krokov. Nastaviť neuspávanie displeja. Po skončení použiť Uložit JSON. Skontrolovať valid, frames, cpuMs a windows. CPU časy zahŕňajú odoslania, počet intervalov je o jeden menší ako počet volaní snímky. Výber adaptívneho výkonu nie je súčasťou tohto merania.
5. Pre rozbor samostatne zapnúť panel cez F8, tlačidlo v pauze alebo `?perf=1`. Zaznamenať JSON pri bráne, pri vode a v pohybe. Pri rýchlostnom teste nech je panel vypnutý. Pri `?qa=1` vlastní dotazy samotný Three a panel ich neprepisuje.
6. V externom systémovom profiléri overiť teplotu, takt, energiu, čítanie a zápis z pamäte. V exporte porovnať okná po 10, 20 a 30 minútach vrátane p95, p99, nízkych percentilov, veľkosti JS heapu, ak je k dispozícii, a počtov zdrojov. Pokles FPS sám osebe nepreukazuje tepelný limit.
7. Pri inom behu prepnúť aplikáciu na pozadie a späť, obnoviť hru cez gamepad, otočiť telefón počas pauzy, zmeniť profil a znovu vstúpiť do oboch svetov. Vyskúšať aj `?backend=webgl`. Pri skutočnej strate zariadenia má zostať rovnaký Game a prepnúť sa vykresľovanie na WebGL2. Samotné vynútenie WebGL2 netestuje stratu zariadenia.

| Hz | 60 | 90 | 120 | 144 | 240 |
|---|---:|---:|---:|---:|---:|
| Rozpočet ms | 16,67 | 11,11 | 8,33 | 6,94 | 4,17 |

## Pamäť a energia

Na dlaždicových GPU je dôležitý pohyb dát medzi priechodmi. Regresné testy kontrolujú rovnaký počet a veľkosti cieľov. Hĺbku číta aj kompozícia, preto by zahodenie depth attachmentu poškodilo obraz. Menšie zápisy do buffera odľahčujú vstup do frontu aj pri zdieľanej pamäti. Každé uložené porovnávacie pole pritom stojí CPU pamäť veľkosti jeho dát. Zásah je obmedzený na CPU uniformné polia od 256 bajtov s rovnakou veľkosťou cieľa a podporovaným použitím. Ďalšie kompresie, zmeny formátov a znižovanie rozlíšenia mimo adaptívnej voľby si vyžadujú samostatné porovnanie obrazu a výkonu.
