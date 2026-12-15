# Vikoušek · Beta 1.1 offline

Hra vychádza z [fázy 5](../motion-phase5/README.md), commit `49f129f`. Nové sú dve možnosti stiahnutia. Webová verzia a samostatný súbor používajú rovnaké úrovne a hernú logiku.

## Telefón alebo tablet

1. Otvor hru s pripojením na internet. Ak chceš používať ikonu na ploche, najskôr ju pridaj cez ponuku prehliadača alebo cez **Zdieľať** v Safari a otvor hru z ikony.
2. V dolnej časti menu zvoľ **Stáhnout hru offline** a potom **Uložit do zařízení · 15 MB**. Nechaj stránku otvorenú.
3. Počkaj na **Hra je uložená**. Vypni pripojenie a vyskúšaj otvorenie z rovnakej ikony alebo adresy v rovnakom prehliadači.

Každá adresa Preview má vlastné úložisko. Niektoré zariadenia tiež oddeľujú aplikáciu na ploche od stránky v prehliadači. Pri zmene adresy, vymazaní dát webu alebo uvoľnení miesta systémom bude potrebné hru znova stiahnuť. Vymazaním dát webu môžeš stratiť postup.

| Menu | Výber stiahnutia | Uložená hra |
|---|---|---|
| ![Menu](home.png) | ![Stiahnutie](menu.png) | ![Potvrdenie](ready.png) |

Nezávislá vizuálna kontrola v rozlíšení 390 × 844 potvrdila čitateľnosť a dostupnosť ovládacích prvkov. Upozornila na potrebu overiť uloženie aj pri otvorení z ikony.

## Počítač

V rovnakej ponuke vyber **Stáhnout soubor pro počítač**. Súbor `vikousek-offline.html` má približne 19 MB. Uchovaj ho a otváraj ho v prehliadači s podporou WebGPU alebo WebGL2. Obsahuje aj modely, nahraté dialógy, obrázky a písma. Systémové čítanie ďalších rád závisí od hlasov dostupných v zariadení. Webový postup sa do súboru neprenáša. Ukladanie pri otvorení miestneho súboru závisí od prehliadača. Pri zablokovaní úložiska zostane postup len v otvorenej karte.

## Kontroly vydania

- `npm run build` vygeneroval 67 súborov balíka s celkovou veľkosťou 15 045 588 bajtov a prenosný súbor s veľkosťou 19 133 317 bajtov. Balík v prehliadači neukladá druhú kópiu hry v HTML. Vite naďalej upozorňuje na veľké časti JavaScriptu.
- Prešli `npm run lint`, `npm run test:assets`, `npm test` (260 testov) a `npm run test:offline`. Posledná kontrola porovnáva zoznam súborov s buildom, SHA-256 jednotlivých súborov a obsah 38 vložených súborov, písiem a ilustrácie.
- Pri úspešnej inštalácii sa aktivuje len úplný balík. Počas aktualizácie zostáva dostupná predošlá verzia až do zavretia jej kariet. Po kontrole kódu sme oddelili stav aktualizácie na pozadí od zobrazovaného stavu už nainštalovanej hry a pridali náhradné úložisko pre zablokované zápisy.
- V teste Chromia sme podsunuli chybnú nahrávku. Prehliadač ju odmietol, pri opakovaní načítal celý balík a následne doplnil aj ručne odstránenú nahrávku.

## Hra bez siete

Po inštalácii sme opustili stránku, zastavili lokálny server a v Chromiu vypli sieť i bežnú HTTP cache. Z novej navigácie sa podarilo otvoriť oba svety, prejsť do hrateľnej scény a načítať zvukový súbor bez chýb stránky. Test overuje štart oboch dobrodružstiev. Kompletný prechod príbehom offline ani inštaláciu na fyzickom telefóne sme netestovali.

| Kouzelný les | Zlatá poušť |
|---|---|
| ![Les bez siete](forest.png) | ![Púšť bez siete](desert.png) |

Prenosnú verziu sme načítali jedinou odpoveďou HTML a potom vypli server aj sieť. [Zlatá poušť sa spustila](portable.png) bez ďalších súborov a chýb stránky. Spravovaný Chromium nepovoľuje otvárať adresy `file://`, takže otvorenie dvojklikom na disku zostáva neoverené.

## Ako test zopakovať

Po produkčnom builde spusti Chromium s dočasným profilom, povolenou 3D akceleráciou a lokálnym CDP. Testy spúšťaj postupne, keďže skrytá karta pozastaví hru.

```sh
npm run build
npm run test:offline
export CDP_PORT=9382 QA_WAIT_ATTEMPTS=600
node qa/offline.mjs /tmp/web-pack
node qa/offline.mjs /tmp/single-file portable
```

Test vytvára vlastný dočasný server na náhodnom porte na 127.0.0.1. Pri zmene domény sa lokálne dáta neprenesú. Návrat k fáze 5 je možný cez jej pôvodnú adresu Preview. Pri návrate na rovnakej doméne treba najprv vyradiť service worker. Samotné odstránenie súboru `sw.js` zo servera nezruší existujúce inštalácie.
