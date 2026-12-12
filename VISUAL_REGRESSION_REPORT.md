# Kontrola výsledného obrazu

Skutočné PNG pochádzajú z plátna hry po poslednom meranom odoslaní každého scenára. Základom je 2f71b00 so spoločnou meracou vrstvou. Výstup používa vykresľovaciu cestu 14b34d8. Neskoršia oprava udalostí v App nemení scénu v laboratóriu. Zachovali sa profil Ultra, interných 640 × 360, DPR 1, shaderové nastavenia, textúry, modely, pomer odrazu a veľkosť tieňov. Obrazový test má tieto hranice rozlíšenia a použitého softvérového backendu.

## Metóda

- V oboch zostavách sa používa rovnaké poradie úloh a rovnaké vstupy. Pevný krok pre pohyb je 1/60 s, počas prípravy pohľadu 1/10 s. Mimo úlohy sa čas kamery zastaví. Herný generátor má seed 339. Globálne prepisovanie náhody počas tvorby Three uzlov v skorom experimente spôsobilo kolízie UUID. Ďalšie behy obmedzili seed na synchrónnu simuláciu a pôvodný neplatný beh je vyradený.
- Kontroluje sa matica sveta aj projekcie kamery na konci záberu, predpísané parametre, každá vzorka X/Z a počet častíc udalostí, rozmery a vrstvy jednotlivých prechodov. Pri pohybe sa zachytáva konečná PNG snímka scenára. Drobné náhodné zdroje ako poletujúce listy a častice mimo Game zostali nezávislé. Počasie používa rovnaký čas. Časť vizuálnej variability môže súvisieť aj s asynchrónnou prípravou modelov.
- `qa/visual-compare.py` porovnáva RGB kanály 0 až 255 v pôvodnom rozlíšení bez posunu a úprav. Zhoda znamená rovnaké všetky tri kanály. Tolerancia 8 znamená odchýlku najviac 8 v každom z nich. MAE je priemer absolútnych odchýlok kanálov. P99 je 99. percentil týchto odchýlok. SSIM8 je priemer lokálneho SSIM na neprekrývajúcich sa blokoch 8 × 8, jas s váhami 0,2126 / 0,7152 / 0,0722 a konštanty 6,5025 a 58,5225.
- Prvé kontrolné porovnanie s voľne bežiacou kamerou počas inicializácie malo pri bráne lesa SSIM8 0,829606. Ukázalo riziko porovnávania odlišných počiatočných stavov. Obe zostavy preto prešli rovnakou novou kontrolou. Nasledujúce dáta používajú zamknutý čas pri čakaní. Rozdiely sa neodstraňovali orezaním ani rozmazaním.

| Záber | Zhodné % | V tolerancii %¹ | MAE | P99 | SSIM8 |
|---|---:|---:|---:|---:|---:|
| Les · Brána | 100,0000 | 100,0000 | 0,00000 | 0,0 | 1,0000000 |
| Les · Chôdza | 99,9093 | 99,9102 | 0,06754 | 0,0 | 0,9978438 |
| Les · Jazierko | 99,6059 | 99,6068 | 0,35715 | 0,0 | 0,9932145 |
| Les · Dážď | 99,8533 | 99,8537 | 0,15576 | 0,0 | 0,9953475 |
| Les · 5 dávok | 99,6897 | 99,6901 | 0,08952 | 0,0 | 0,9990855 |
| Les · Skupina | 99,9779 | 99,9818 | 0,01729 | 0,0 | 0,9987465 |
| Les · Kúzlo | 70,8759 | 98,6944 | 0,63190 | 5,0 | 0,9937380 |
| Les · Let | 99,9996 | 99,9996 | 0,00008 | 0,0 | 1,0000000 |
| Les · Prázdna scéna | 100,0000 | 100,0000 | 0,00000 | 0,0 | 1,0000000 |
| Púšť · Brána | 100,0000 | 100,0000 | 0,00000 | 0,0 | 1,0000000 |
| Púšť · Chôdza | 99,8984 | 99,8989 | 0,03449 | 0,0 | 0,9992198 |
| Púšť · 5 dávok | 99,7491 | 99,7491 | 0,07735 | 0,0 | 0,9996461 |
| Les, opakovanie · Brána | 99,9987 | 99,9987 | 0,00121 | 0,0 | 0,9998800 |
| Les, opakovanie · Chôdza | 99,8168 | 99,8168 | 0,15951 | 0,0 | 0,9950894 |
| Lúka · Lampáše | 100,0000 | 100,0000 | 0,00000 | 0,0 | 1,0000000 |
| Púšť, dlhý beh · Brána | 100,0000 | 100,0000 | 0,00000 | 0,0 | 1,0000000 |

¹ Percento pixelov s maximálnou odchýlkou 8 úrovní na kanál.

## Vizuálna kontrola

Zo 16 párov mali štyri herné pohľady a jedna kontrola prázdnej scény presnú pixelovú zhodu. Najnižšia podobnosť SSIM8 bola 0,9932145 pri jazierku. Rozsah sledovaných snímok nepokrýva všetky možné kombinácie efektov.

- Pri bráne lesa aj púšte bol prvý párový záber úplne zhodný. V opakovaní lesa je malý rozdiel v okolitých časticiach. Na kontrolovaných pároch zostávajú detaily trávy, korún a kostýmov, smer svetla, tienenie a ostrosť hrán.
- Jazierko zachovalo samostatný pohľad aj odraz. V lete zostala viditeľná silueta krajiny. Nulový výstup v pauze vyhodnocujú počítadlá odoslaní. Prázdny svet používa skrytý koreň scény ako kontrolu ceny zloženia obrazu.
- Pri kúzle sa zhoduje poloha postáv a čitateľnosť kruhu aj žiary. Menia sa polohy drobných iskier a jas okolo nich. V tomto zábere stačí malá odchýlka kanála na zníženie percenta presnej zhody. Pri skupine, daždi a piatich súbežných dávkach sa vo vizuálnej kontrole nestratila žiadna celá vrstva.
- Priame porovnanie jedného obrazu v každom bode nedokazuje stabilitu pri otočke na 120 Hz, bezchybné správanie všetkých animácií ani zhodu pri inom GPU. Plynulosť tienenia a odrazov má byť pred zlúčením overená aj pri reálnom pohybe na cieľovom zariadení.

## Opakovanie

Použiť rovnakú dvojicu priečinkov ako pre `qa/frame-compare.mjs`. Najprv overiť zhodu stavov. Python potrebuje knižnice Pillow a NumPy. Voliteľný limit SSIM má zmysel kalibrovať na opakovanom zábere tej istej zostavy na tom istom adaptéri.

```sh
node --import tsx qa/frame-compare.mjs "$OUT/base" "$OUT/final"
python qa/visual-compare.py "$OUT/base" "$OUT/final"
```

Dáta v PERFORMANCE_BENCHMARKS.json používajú kľúč series[].images. V balíku dôkazov sú príslušné PNG pred a po, neskrátené záznamy audit.json a zostrih comparison.jpg s pôvodným obrazom vľavo.
