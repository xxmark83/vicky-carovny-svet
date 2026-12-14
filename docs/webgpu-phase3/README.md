# Fáza 3 · WebGPU a simulácia

Referenčný bod je [Beta 1.0](https://github.com/xxmark83/vicky-carovny-svet/tree/beta-1.0) (`0a1e949`). Vývoj prebieha vo vetve `dev/webgpu-phase3`. Značka Beta 1.0 aj produkčná vetva zostávajú samostatné.

## Čo sa mení

- Pri zmene výberu stromov a kríkov sa predtým opakovane posielali celé polia. Napríklad 3 150 dubov zaberalo 201 600 bajtov matíc a 37 800 bajtov farieb. WebGPU po výbere viditeľných objektov delí dáta na stránky do 1 000 položiek. Časť bez zmien zostáva na mieste. Pri diaľkovom pohľade môže byť potrebných viac kreslení. WebGL2 si ponecháva pôvodné veľké atribúty.
- Dlažba a porast pri ceste používajú v rámci tej istej dávky menšie úseky po 16 objektoch. Každý úsek má vlastnú ohraničujúcu guľu. Poradie, dosah a pôvodný bod pre kontrolu vzdialenosti zostávajú zachované.
- Prvá úroveň rozostrenia svetelnej žiary na optimalizovanej ceste WebGPU využíva lineárne filtrovanie. Na jeden pixel v každom z dvoch smerov stačí 6 vzoriek oproti 11. Pri 640 × 360 je to teoreticky o 576 000 vzoriek menej na snímku. Nižšie úrovne zmenšujú obraz a nepoužívajú rovnakú mriežku. Tie sa nemenia. Úprava je lokálna pre Three r180.
- Simulácia používa opakovane využiteľné zoznamy susedov v priestorovej mriežke. Zachováva poradie pohybu, rozdelenie zvierat na pozemné a lietajúce aj kontroly prekážok.

## Simulácia zvierat

[Údaje a kontrolné súčty](crowd.json) pochádzajú z párového testu v Node. Každý scenár má dve zahrievacie a štyri merané dvojice, striedavé poradie a 240 krokov na beh. Kontrola stavu každých 60 krokov sa zhodovala v oboch verziách.

| Scenár | Beta 1.0, µs/krok | Fáza 3, µs/krok |
|---|---:|---:|
| Les, chôdza | 544 | 313 |
| Les, let | 618 | 315 |
| Púšť, chôdza | 548 | 264 |
| Púšť, let | 601 | 307 |
| Medián všetkých meraní | 578 | 304 |

Čas tohto podsystému klesol o 47,5 %. Tento test nemeria vykresľovanie ani FPS.

## WebGPU v prehliadači

Chromium 156, SwiftShader, 2 virtuálne CPU, rozlíšenie 640 × 360, DPR 1, Balanced. Oba buildy bežali postupne bez súbežných testov. Každý pohľad má osem meraných snímok po zahriatí a jednu osobitnú diagnostickú snímku. Skript overil zhodu matíc kamery, trasy hráča, rozlíšenia a renderovacích prechodov. Pôvodný build a kandidát sú zo samostatných zostavení. Prepínač Original v aplikácii nie je náhradou za Beta 1.0, keďže ovplyvňuje zápisy uniformných dát a rozostrenie, ale nemení simuláciu ani výber vegetácie.

| Pohľad | Bajty do bufferov/snímku | Úspora | Kreslenia/snímku | Medián CPU vrátane čakania (ms) |
|---|---:|---:|---:|---:|
| Brána | 412 995 → 173 952 | 57,9 % | 446,13 → 445,13 | 22,80 → 48,60 |
| Chôdza | 293 747 → 178 700 | 39,2 % | 449 → 449 | 77,00 → 63,60 |
| Jazierko | 356 255 → 133 737 | 62,5 % | 381,50 → 381,50 | 1 639,55 → 18,40 |

Spolu klesol objem zápisov o 54,2 %. Počet prechodov zostal 15 na záber. V oboch zostaveniach bolo na konci najviac 359 geometrií a 78 textúr. Počty objektov neudávajú spotrebu VRAM. Prvé odoslanie pri tomto štarte trvalo 11,23 s a 10,97 s. [Podrobné výsledky](paired.json)

Pri bráne sa čas od začiatku prípravy po odoslanie zhoršil. Extrémny rozdiel pri jazierku sa nedá interpretovať ako zrýchlenie. Prehliadač môže vopred zaradiť viac snímok a čakať až v ďalšom zábere. Preto sme zopakovali chôdzu v opačnom poradí s čakaním na dokončenie predchádzajúcich príkazov cez WebGPU. V tomto [diagnostickom režime](serialized.json) klesol medián práce CPU vrátane odoslania zo 41,50 na 23,25 ms. Priemerný interval šiestich spätných volaní bol prakticky rovnaký, 1 573,55 a 1 577,78 ms. Prvý interval zahŕňa diagnostickú snímku, posledné odoslanie sa dokončí po meranom okne. Takto serializovaný beh nepredstavuje bežné FPS. Skutočnú plynulosť, GPU čas, prekresľovanie pixelov a VRAM na M4 Pro alebo telefóne treba ešte overiť.

## Obrazová kontrola

| Pohľad | Beta 1.0 | Kandidát | Zhodné pixely |
|---|---|---|---:|
| Brána | ![Beta](beta-gate.png) | ![Kandidát](current-gate.png) | 99,92 % |
| Chôdza | ![Beta](beta-walk.png) | ![Kandidát](current-walk.png) | 99,87 % |
| Jazierko | ![Beta](beta-pool.png) | ![Kandidát](current-pool.png) | 99,76 % |

Nezávislý kritik pri náhodnom poradí A/B nedal prednosť žiadnej verzii. Pri bráne zábery nerozoznal, pri chôdzi a jazierku si všimol malé posuny častíc pri nohách. Nenašiel chýbajúcu vegetáciu ani viditeľné zmeny svetla. [Porovnanie pixelov](visual.json) používa rovnaké PNG. Po tomto meraní pribudla ochrana pre WebGL2, ktorá zachováva pôvodné veľké atribúty namiesto 64 kB uniformných blokov. Výber na WebGPU zostáva rovnaký.

[Model viditeľnosti dlažby](trail.json) prechádza 200 pohľadov na každom pomere strán. Počet odoslaných kameňov klesol o 28,2 % pri 16:9 a 34,5 % pri 390:844. Cenou sú častejšie aktualizácie matíc pri zmene výberu, zo 44 na 181 a zo 40 na 173. Ide o simuláciu cesty na CPU. V troch snímkach pri bráne a jazierku bol rozdiel celkového počtu trojuholníkov zanedbateľný.

## Overenie a zopakovanie

Produkčný build, kontrola typov a renderovania, validácia herných súborov a všetkých 254 testov prešli. Vite naďalej upozorňuje na veľké časti balíka. V emulácii 390 × 844 na WebGPU aj WebGL2 prešiel vstup do lesa, dotyk joysticku, pauza, uloženie náročnosti, vstup na lúku a spustenie púšte. Ide o automatizovaný test vo virtuálnom prehliadači.

V oboch pracovných priečinkoch s nainštalovanými závislosťami spustite `VICKY_LAB=1 npm run build` a potom `npm run preview -- --port 4210` pre Beta 1.0 alebo port 4211 pre kandidáta. Na samostatnom profile Chromium s WebGPU a lokálnym CDP portom 9355 spustite z vetvy kandidáta tieto príkazy. Premenná BETA označuje cestu k pracovnému priečinku Beta 1.0.

```sh
export CDP_PORT=9355 READBACK=1 WIDTH=640 HEIGHT=360 QA_WAIT_ATTEMPTS=800
export SAMPLES=8 SHOTS=gate,walk,pool
node qa/frame-audit.mjs 4210 /tmp/p3before forest balanced
node qa/frame-audit.mjs 4211 /tmp/p3after forest balanced
node --import tsx qa/frame-compare.mjs /tmp/p3before /tmp/p3after
python3 qa/visual-compare.py /tmp/p3before /tmp/p3after
export SERIAL_GPU=1 SAMPLES=6 SHOTS=walk
node qa/frame-audit.mjs 4211 /tmp/p3serial-after forest balanced
node qa/frame-audit.mjs 4210 /tmp/p3serial-before forest balanced
node --import tsx qa/frame-compare.mjs /tmp/p3serial-before /tmp/p3serial-after
node --import tsx qa/crowd-perf.mjs "$BETA"
node --import tsx qa/trail-culling.mjs
```

Produkčnú zostavu bez VICKY_LAB obsluhujte na porte 4212. Na kontrolu dotyku použite `CDP_PORT=9355 BACKEND=webgl node qa/mobile.mjs 4212` a pre predvolený režim vynechajte BACKEND. Test mení lokálne nastavenia v testovacom profile.

## Ďalšie kroky a návrat

1. Na reálnom telefóne a M4 Pro zmerať dlhší priechod cez bránu, jazierko a hranice skupín stromov. Porovnať 95. a 99. percentil trvania snímky, GPU čas a pamäť. Osobitne preveriť spomalenie pri bráne a prínos delenia dlažby.
2. Pred ďalšou zmenou rozlíšenia alebo detailov preveriť vzdialené pohľady za letu, noc, jaskyňu a púšť. Zaznamenať pohyb aj so zvukom.
3. Pre návrat na pôvodný stav použiť značku `beta-1.0`. Jednotlivé zmeny možno vrátiť od najnovšej cez `git revert`. Zmeny rozostrenia a dlažby sú v `2cacd5e`, ochrana WebGL2 v `e4a75fc`, stránky vegetácie v `0a6850a` a simulácia v `72ae5e3`.
