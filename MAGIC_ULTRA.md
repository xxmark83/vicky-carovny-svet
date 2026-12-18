# Magic Ultra 7.0 · záznam z testování

Výchozí verze je [BETA FINAL 2.2](https://github.com/xxmark83/vicky-carovny-svet/commit/99afcb0724dbc760dd45b8c41ac666fa6ed09059). Oba světy používají stejný formát uložené hry a původní ovládání. Náhled má vlastní doménu, takže na ní prohlížeč automaticky neuvidí postup z hlavní adresy.

## Co se změnilo

- Les dostal členitější siluety hor, proměnlivější koruny stromů, odlesky a pěnu na vodě. V poušti přibyly pískovcové útvary, agáve a kvetoucí rostliny. Při letu se vzdálené koruny zjednoduší a záhony hluboko pod kamerou se skryjí.
- Diamanty mají nový brus, světelný odlesk a společné vykreslování. Upravili jsme také nasvícení meče, pohyb vlasů, vlčí uši a stíny pod postavami. Modely zůstaly původní.
- Dřevo, kámen a cihly mají nové povrchy. Lucerny osvětlují okolní kostky, při práci odlétají úlomky. U hotových staveb se slučují souvislé plochy stejných neprůhledných bloků se shodným osvětlením. Úpravy, průhledné díly a pohled dovnitř si ponechají jednotlivé kostky. Plný testovací kvádr z 1 800 stejných kostek má 12 vnějších trojúhelníků. Skutečné domy s otvory, základy a lampami mají více.
- Svatozář využívá čtyři opakovaně používané barevné textury bez hloubkového bufferu. Po změně rozměrů se přepočtou. Ukončená scéna uvolní své vlastní zařízení WebGPU. Původní režim, jednodušší profily i cesta přes WebGL2 zůstávají dostupné. Laboratorní měření nejsou součástí herní smyčky v produkci.

## Srovnání WebGPU

MacBook Pro s M4 Pro, Chrome 158, 896 × 504, DPR 1, profil `high`. Pořadí běhů bylo původní, nová, nová, původní. Každý záběr měl 22 zahřívacích snímků a 120 měřených snímků na běh. Porovnávali jsme shodné matice kamery a projekce. Animace používala pevný krok, intervaly snímků vycházejí ze skutečného času prohlížeče. Současně běžel samostatný test stability. Čísla jsou orientační pro tuto konfiguraci.

Časy jsou v ms. Sloupce s trojicí hodnot udávají p50 / p95 / p99 ze 240 snímků na scénu a verzi. Ostatní sloupce ukazují mediány před změnou a po ní. CPU je interval uvnitř snímku React Three Fiber včetně odesílání příkazů.

| Scéna | 2.2 | 7.0 | CPU | Vykreslovací volání | Trojúhelníky | Průchody |
|---|---|---|---|---|---|---|
| Lesní brána | 8.2 / 9.7 / 10.2 | 8.3 / 9.9 / 10.3 | 6.4 → 6.2 | 505 → 460 | 1463571 → 1462463 | 15 → 7 |
| Let nad lesem | 8.3 / 9.9 / 17.7 | 8.2 / 9.9 / 10.3 | 5.9 → 5.5 | 342 → 318 | 1049656 → 905221 | 15 → 7 |
| Vodopád | 8.2 / 10 / 10.1 | 8.2 / 9.7 / 10.1 | 5.3 → 5.1 | 377 → 349 | 1117941 → 1117765 | 16 → 8 |
| U vody | 8.2 / 9.8 / 10.1 | 8.2 / 10 / 10.1 | 6.5 → 6.3 | 486 → 453 | 1611112 → 1610580 | 16 → 8 |
| Chůze lesem | 8.3 / 9.9 / 10.2 | 8.3 / 10 / 10.2 | 7.2 → 7 | 505 → 461 | 1479769 → 1478619 | 15 → 7 |
| Vstup do pouště | 8.2 / 10 / 10.2 | 8.1 / 10 / 10.3 | 3.4 → 3.2 | 312 → 270 | 585379 → 623271 | 15 → 7 |
| Let nad pouští | 8.3 / 9.8 / 18.1 | 8.2 / 9.9 / 10.4 | 5 → 4.5 | 322 → 300 | 642697 → 708791 | 15 → 7 |

Součet mediánů počtu vykreslovacích volání se snížil z 2 849 na 2 611 (o 8,4 %). Let nad lesem vyžaduje o 13,8 % méně trojúhelníků. Detailnější poušť přidala při letu 10,3 % trojúhelníků. Medián intervalů snímků se prakticky nezměnil. Výsledky nelze přepočítat na výkon jiného zařízení.

### Kontrolní vzorky GPU a paměti

Dvě hodnoty na verzi jsou součty dostupných časových značek průchodů GPU ze dvou běhů. Vzorky mohou zahrnovat sdílení GPU a čekání. Jsou příliš řídké pro percentily GPU i odhad FPS. Počty textur a geometrií jsou ze snímku v prvním běhu obou verzí. Přenosy zahrnují měřená volání writeBuffer.

| Scéna | GPU 2.2 (ms) | GPU 7.0 (ms) | Textury | Geometrie | Bajty na snímek |
|---|---|---|---|---|---|
| Lesní brána | 10.748 / 17.629 | 4.391 / 8.454 | 81 → 76 | 366 → 331 | 128524 → 127352 |
| Let nad lesem | 14.09 / 12.517 | 4.588 / 3.342 | 91 → 86 | 494 → 441 | 284496 → 291848 |
| Vodopád | 7.34 / 10.945 | 4.325 / 4.653 | 85 → 80 | 402 → 367 | 103280 → 103628 |
| U vody | 11.993 / 10.748 | 5.046 / 5.112 | 85 → 80 | 386 → 351 | 123516 → 122612 |
| Chůze lesem | 15.991 / 20.054 | 6.619 / 7.471 | 85 → 80 | 404 → 369 | 196632 → 195620 |
| Vstup do pouště | 15.008 / 9.83 | 3.67 / 4.129 | 43 → 38 | 167 → 134 | 65304 → 65200 |
| Let nad pouští | 12.321 / 6.685 | 1.638 / 2.294 | 45 → 40 | 214 → 179 | 114072 → 122368 |

Čtyři textury svatozáře při daném rozlišení zabírají podle rozměrů a formátu celkem 1 199 744 bajtů. Test zařízení počítá požadované bajty bufferů a odhaduje textury podle formátu, mipů a počtu vzorků. Nezahrnuje vyrovnání, skryté alokace ovladačů ani celkovou fyzickou paměť GPU.

## Ověření a omezení

- 311 automatických testů prošlo, stejně jako kontrola typů, modelů, produkční sestavení, 71 souborů offline balíčku a 41 vložených herních prostředků. Oba světy se spustily i bez serveru.
- Při šesti načteních finálního laboratorního sestavení vždy zůstalo jediné aktivní zařízení WebGPU, pět předchozích se řádně ukončilo. Nečekané ztráty zařízení ani chyby prohlížeče se neobjevily. Dvacetiminutový test proběhl na dřívějším sestavení rendereru před závěrečnými úpravami vegetace, pouště, staveb a uvolňování paměti. Trval 1 200 s, dokončil osm načtení a nezachytil chybu prohlížeče ani nečekanou ztrátu zařízení.
- Stavění bylo ověřeno na WebGPU i WebGL2, včetně umístění chaloupky v obou světech. Dotykové ovládání a rozložení obrazovky byly zkoušeny v Chromu. Fyzický iPhone a iPad zůstávají k ověření, včetně zahřívání a výdrže baterie.
- V režimu WebGL2 při přeletu lesa docházelo v některých bězích k zásekům už v původní hře (p95 58 ms). V novém sestavení měly dva delší běhy p95 50 a 9 ms. Příčina kolísání není potvrzena. Na WebGPU byl p95 v obou verzích 9,9 ms.
- Zůstává Three.js r180. Nejsou začleněny experimentální změny z [#35943](https://github.com/mrdoob/three.js/pull/35943) ani [#35941](https://github.com/mrdoob/three.js/pull/35941). Plošná světla s odšumováním, plná virtualizace geometrie a nový textový renderer nebyly pro tuto verzi použity. Ovládací prvky jsou v HTML. Žádné nové povinné rozšíření GPU.

## Opakované načítání a paměť

Při doplňkovém testu se ukázalo, že r180 po ukončení rendereru ponechává u sdílených geometrií a textur obsluhy událostí odkazující na minulou scénu. Oprava odstraňuje jen obsluhy příslušného rendereru. Nevynucuje zánik textur jiných scén. Je omezená na r180 a po změně řady Three.js je nutné test zopakovat.

Porovnání před opravou a po ní vychází z oddělených běhů bety 7.0. Chrome po každém přepnutí v testovací kartě provedl úklid paměti. V každém druhém kroku se načetlo stejné místo v poušti. Hodnoty v MB pocházejí z CDP Runtime.getHeapUsage. Sloupec backingStorageSize zahrnuje externí úložiště včetně ArrayBufferů a nevyjadřuje celkovou spotřebu hry.

| Načtení | JS před opravou | JS po opravě | backingStorageSize před | backingStorageSize po |
|---|---|---|---|---|
| 2 | 51,5 | 41,1 | 171,4 | 60,6 |
| 4 | 70,4 | 44,4 | 301,7 | 59,1 |
| 8 | 102,5 | 44,6 | 566,7 | 59,1 |
| 12 | 135,0 | 47,2 | 828,7 | 59,1 |
| 16 | 167,1 | 46,4 | 1093,7 | 59,1 |

Výkonnostní tabulky výše vznikly před touto opravou. Následně jsme po opravě paměti zopakovali všech sedm tras se stejnou kamerou a samostatný test 16 načtení. Dvacetiminutový běh na finálním sestavení ani měření fyzického iPhonu neproběhly.

## Volba postavy při pomalém připojení

Při rychlém přepínání postav se dvě malé textury triček nově uvolní až s celou postavou hráče. V oddělené kartě jsme ověřili šest přepnutí s blokovaným stahováním modelů postav a spuštění hry. Pro opakování spusťte `CDP_PORT=9361 node qa/hero-switch.mjs 4320` s produkčním sestavením na lokálním portu 4320. Uvedené tabulky měření pocházejí z doby před touto opravou přepínače.

## Opakování

Spusťte z kořene projektu. Pro poslední tři příkazy použijte samostatný viditelný Chrome s testovacím profilem a místním ladicím portem 9361. Statický server nechte běžet v dalším terminálu.

```sh
npm ci
npm test && npm run test:assets && npm run lint
npm run build && npm run test:offline
VICKY_LAB=1 npx vite build --outDir ../lab --emptyOutDir
python3 -m http.server 4318 --bind 127.0.0.1 --directory ../lab
export CDP_PORT=9361 WIDTH=896 HEIGHT=504 SAMPLES=120 WARM=22
SHOTS=gate,pool,falls,walk,flight node qa/frame-audit.mjs 4318 ../qa-forest forest high webgpu
SHOTS=gate,flight node qa/frame-audit.mjs 4318 ../qa-desert desert high webgpu
node qa/ultra-soak.mjs 4318 1200 8 webgpu
CHECK_RETENTION=1 node qa/ultra-soak.mjs 4318 0 16 webgpu
```

Pro rychlou kontrolu přepnutí šesti scén použijte `node qa/ultra-soak.mjs 4318 0 6 webgpu`. Parametr 0 vynechá delší intervaly hraní. Při porovnání obou verzí měřte stejnou trasu s totožným nastavením a kontrolujte matice kamery. Srovnání nepoužívá synchronní čtení snímků z GPU.
