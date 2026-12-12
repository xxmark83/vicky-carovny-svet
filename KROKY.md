# Pohyb a stopy ve verzi 3.22.0

## Co změnu prozradí ve hře

V poušti se rozběhni k bráně, skoč a otoč kameru zpět k výchozímu bodu. V řadě otisků uvidíš mezeru po skoku. Vlk zanechává stopy i během tvého skoku. Na podrážkách Vikouška je srdíčko. Slepice otiskne prsty. V lese se tráva postupně narovná. Dřevo a kamenná cesta si otisky neponechají.

## Porovnání se sestavením fd30a17

Ve dvou samostatných sestaveních proběhl stejný začátek cesty v poušti. Prohlížeč Chromium vykreslil hru přes WebGPU na softwarovém adaptéru SwiftShader, v profilu Ultra při 960 × 540. Skript zadával jeden krok simulace po 50 ms na snímek. Pro srovnání používá prvních 38 snímků, vzdálenost vlka měří až po deseti úvodních snímcích rozběhu.

| Měření | 3.21.0 | 3.22.0 |
| --- | ---: | ---: |
| Medián vzdálenosti mezi vlkem a hráčkou v rozběhnuté dvojici | 4,07 m | 1,94 m |
| 95. percentil vzdálenosti | 4,10 m | 1,96 m |
| Počet shodných poloh hráčky ve srovnávaném úseku | 38 z 38 | 38 z 38 |
| Způsob časování zvuku chůze | časovač po 300 ms | okamžik došlapu podle ušlé vzdálenosti |

Poloha hráčky zahrnuje X, Z i výšku skoku. Srovnání platí pro tento průchod. Při hledání tajemství, ukazování cesty a hlídání má vlk dál vlastní cíl. Snímek z laboratoře má skryté ovládací prvky. Přiložený záznam používá herní zvukové události převedené přes OfflineAudioContext. Neobsahuje hudbu, hlas ani okolní zvuky. Přehrávání při 20 snímcích za sekundu určuje scénář. Výkon telefonu ani počítače se z něj nedá odvodit.

## Ověření došlapu

`qa/footing.mjs` počítá polohu kotníku při přímém plném kroku na dunách. Porovnává staré rovnice z revize `fd30a17` s novým řešením. V každém z 1 600 vzorků na postavu měří absolutní odchylku od požadované vzdálenosti kotníku k rovině místního trojúhelníku. Zahrnuje čtyři směry a obě hustoty sítě. Pro obě verze používá stejnou část cyklu, ve které má být noha na zemi.

| Model | 95. percentil chyby dříve | 95. percentil chyby nyní |
| --- | ---: | ---: |
| Vikoušek | 12,09 cm | pod 0,01 cm |
| Vlk | 13,95 cm | 0,02 cm po zaokrouhlení nahoru |

Toto je kontrola geometrického výpočtu jedné opěrné nohy. Při změně směru se tělo postupně natáčí, zatímco stopa už zůstává na místě. Omezený dosah nohou, prudké zlomy svahu, přechody mezi kroky a pózy při radosti nebo mazlení mohou způsobit krátký posun nebo nadzvednutí. Dlažba má vyhlazené spáry, aby kamera neposkakovala mezi jednotlivými kameny.

## Zpracování a náklady

- `walkSurface.ts` zohledňuje opačné úhlopříčky trojúhelníků lesního a pouštního terénu, rozměry prken a výšku dlažby. Původní pravidla pohybu, rychlost hráčky i formát uložených her zůstávají zachované.
- `groundPose.ts` počítá polohu těla a úhly nohou. `footsteps.ts` určuje fázi kroku podle skutečně uražené vzdálenosti. Otisky a zvuk používají shodný bod došlapu.
- Stopy a měkké kontaktní stíny sdílejí jednu geometrii a jednu procedurální texturu 512 × 128. Kapacita je 72 otisků a dva stíny, tedy nejvýše 148 trojúhelníků. Performance a Balanced zobrazují nejvýše 32 otisků. Klidné efekty zkracují jejich trvání.
- Na skutečném mobilu zbývá změřit delší běh se zahříváním, otočky na šikmé hraně mostu a čitelnost postav při rychlém otáčení kamery. Vite stále upozorňuje na části JavaScriptu větší než 500 kB.

## Oprava přepínání grafiky ve verzi 3.22.1

Test původní verze 3.22.0 v jeskyni zachytil po přechodu z Balanced na Performance pokus o navázání uvolněné barevné a hloubkové textury 1024 × 1024. Při změně rozlišení stínů React nově nahradí směrové světlo. Textura stop zůstává stejná, jen se použijí vrcholy odpovídající hustotě terénu. Oprava nemění herní krok ani průchod z videa ve verzi 3.22.0.

Test `qa/switch.mjs` přepne profil při hře na Performance a poté vrátí původní profil. Kontroluje zachování instance hry, aktivní vykreslovací backend, chyby konzole a ve WebGL2 také opakované použití odstraněných textur. V každém bodě ukládá snímek.

## Reprodukce

Z kořene projektu spusť testy a sestavení. Testovací stránka se přidá jen při výslovném použití proměnné `VICKY_LAB`.

```sh
npm test
npm run test:assets
npm run build
node --import tsx qa/footing.mjs
VICKY_LAB=1 npx vite build --outDir dist-lab
python -m http.server 3036 --bind 127.0.0.1 --directory dist-lab
```

V dalším terminálu použij místní testovací Chromium s povoleným CDP na portu 9361. Předchozí sestavení lze otevřít ze samostatného pracovního stromu na portu 3031. Pro test mobilu použij produkční `dist` na samostatném portu a čistý profil prohlížeče.

```sh
CDP_PORT=9361 node qa/trail.mjs /tmp/pred 3031 desert webgpu 38
CDP_PORT=9361 node qa/trail.mjs /tmp/po 3036 desert webgpu 116
node --import tsx qa/footing.mjs /tmp/pred/run.json /tmp/po/run.json
CDP_PORT=9361 node qa/switch.mjs /tmp/jeskyne 3036 webgl balanced cave
CDP_PORT=9361 node qa/switch.mjs /tmp/most-gl 3036 webgl ultra bridge
CDP_PORT=9361 node qa/switch.mjs /tmp/most-gpu 3036 webgpu ultra bridge
CDP_PORT=9361 OUT=/tmp/mobil node qa/mobile.mjs 3038
ffmpeg -framerate 20 -i /tmp/po/%03d.jpg -f f32le -ar 24000 -ac 1 -i /tmp/po/sound.raw -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -af volume=14dB -shortest -movflags +faststart /tmp/kroky.mp4
```

K návratu k předchozí verzi stačí znovu nasadit revizi `fd30a17`. Stopy jsou dočasné a do uložených pozic se nezapisují.
