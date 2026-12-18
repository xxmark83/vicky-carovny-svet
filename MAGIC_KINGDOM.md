# Vikoušek a kouzelný svět · BETA 7.1 · Magic Kingdom

Aktualizace navazuje na verzi 7.0. Oba světy používají původní uložené pozice, postup, stavby a pravidla. V nabídce je zkrácené označení **BETA 7.1**. Celý název je při načítání, v titulku stránky a v nabídce **Další**.

## Co vyzkoušet

- V Kouzelném lese dojdi od lampionů k bráně pod rozkvetlými stromy. U cesty se zastav u zajíce a ježka. Ve Zlaté poušti hledej želvu. Když se přiblížíš, zvířátko se otočí a krátký oblouček jisker ukáže směr k nejbližšímu nezískanému diamantu. Jiskry jsou vypnuté při omezení pohybu.
- Vzleť a otoč se. Drak má vlastní dráhu a zpožděný pohyb křídel a ocasu. Nezasahuje do boje ani do průletů branami. Sova a fénix dál pomáhají s řízením.
- Prohlédni si domek, mlýn, vodopády a zámecké zahrady. V poušti jsou dva paláce, jeden na pyramidě a druhý za slunečním chrámem. Když se podíváš na dominantu, kamera ji zespodu lépe zabere. Při stavění se úhel nemění.
- Vyzkoušej úder i nabíjení meče, probuzení svatyně a otevření truhly. Víko a spodní díl používají shodnou texturu a společný okraj. Po dokončení se víko otočí kolem zadního pantu.
- Nová zvířátka a drak patří k volbě **Postavy → Pohádkové**. V režimu **Původní** zůstávají stavby, výzdoba i předměty. Nové budovy a schody jsou součástí scenérie. Nemají přístupné interiéry.

## Nároky a sestavení

Šestnáct modelů z Meshy tvoří po úpravách 6 292 696 bajtů a 120 075 trojúhelníků před opakováním objektů v krajině. Původní GLB mají 58 152 204 bajtů. Hra stahuje hotové soubory z vlastní domény. Za běhu nepotřebuje klíč, účet ani připojení k Meshy. Zdrojové GLB jsou v samostatném archivu. Běžné sestavení používá hotové soubory v public/cast.

Dekorace stejného druhu sdílejí geometrii a texturu. Do seznamu pro vykreslení vstupují podle vzdálenosti a zorného pole. Šetrnější režim snižuje hustotu doplňků, dosah a počet stínů. Kód při uvolnění úrovně odděleně uklízí vlastní instance a sdílené zdroje. Meč používá jas vypočítaný ze souřadnic plochy, aby při výměně hrdiny nezůstal aktivní odkaz na zrušenou texturu.

Pro volitelnou obnovu modelů z původních dat zkopíruj scripts/pack-kingdom.mjs do samostatné pracovní složky, v ní nainstaluj uvedené nástroje a spusť příkaz s cestou ke zdrojům a s novou výstupní složkou. Ořez brány, mlýna a masky pohybu jsou určené přesně pro tyto verze modelů.

```sh
npm install --no-save @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0 sharp@0.35.6
node pack-kingdom.mjs original packed arch chest cottage dragon hare hedgehog lantern mill palace pink rock shrine sword tortoise tower tree
```

## Ověření

- `npm run lint`, `npm test`, `npm run test:assets`, `npm run build` a `npm run test:offline`. Test qa/kingdom.mjs kontroluje 16 souborů GLB, rozpočet, sdílení dat, 13 pohybových masek, obě křídla, šev truhly a nápovědu.
- Ve zkušebním Chromiu s CDP spusť `node qa/hero-switch.mjs 4320 detailed` a `node qa/hero-switch.mjs 4320` nad lokální kopií dist. Druhý běh simuluje nedostupné detailní modely obou lidských hrdinů.
- WebGPU na Macu, WebGL2 v úsporném profilu, přepínání postav, stavba domečku v obou světech, dotyková gesta, vzlet, přistání, pauza, obnova offline balíčku a samostatný HTML soubor. Kontrola rozměrů od 320 × 568 po 1280 × 720 včetně orientace na šířku.
- Pro opakované přechody mezi světy slouží laboratorní sestavení a `CHECK_RETENTION=1 node qa/ultra-soak.mjs 4321 0 16 webgpu`. Tento test provádí 16 načtení s kontrolou uvolňování paměti. Dlouhodobý výkon ani skutečný iPhone nebo iPad se tím neměří.

V krátkých záběrech v Chromiu na Macu s WebGPU (896 × 504, vysoký profil, 120 snímků na záběr) zůstal medián intervalu mezi snímky kolem 8,3 ms. Detaily zvyšují objem geometrie a počet textur. U vstupu do lesa vzrostl počet vykreslených trojúhelníků přibližně z 1,46 na 1,67 milionu. Jde o orientační srovnání v průběhu ladění. Není z něj možné odvozovat rychlost na telefonu nebo po delším zahřátí zařízení.
