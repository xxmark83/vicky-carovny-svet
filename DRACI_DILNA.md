# Dračí dílna · BETA 8.0

Dračí dílna rozšiřuje Kouzelný les i Zlatou poušť. Původní příběh, deset diamantů a tři svatyně zůstávají. Stavby, pomocníci a hledání pokladů jsou dobrovolné.

## První výprava

1. Přistaň a klepni na **Stavět → Stavby**. Vyber třeba **Kolotoč**, otoč ho a klepni na **Postavit**. Náhled ukazuje i podstavec. Jedním krokem **Zpět** vrátíš celou stavbu, tlačítkem **Znovu** ji obnovíš.
2. Vyber **Krumpáč** a kopni třikrát do stejného volného políčka. Pro další nález si vyber nové místo. Každý ze šesti nálezů otevře jeden plán. Počítají se i dřívější objevy.
3. Po dvou nálezech otevři v **Pokladech** truhlu. Po čtyřech můžeš nechat vylíhnout dráčka. Když na tebe čeká odměna, tlačítko **Kouzla** se jmenuje **Poklad**.
4. V nabídce **Stavět → Kouzla → Pomocník** si vyber Dráčka, Obra, Robůtka, Pejska nebo Skřítka. Přepínej mezi pohádkovou podobou a vlastní kresbou z 9 × 9 kostek. Nakonec klepni na **Vložit srdce a oživit**. V nastavení lze přepnout postavy na **Pohádkové**.

## Co stavby umějí

| Stavby | Co se stane při návštěvě pěšky |
| --- | --- |
| Studna přání, Houbový domek, Cukrárna, Delfíní fontána | Doplní jedno chybějící srdíčko. |
| Dračí kovárna, Mašinka, Dům v koruně | Na tři sekundy tě ochrání štít. |
| Hvězdný glóbus, Hvězdárna, Kniha pohádek | Kouzlo pomůže proti blízkému protivníkovi. |
| Kolotoč, Vzducholoď | Kolotoč se otáčí a vzducholoď se vznáší. Při návštěvě zazní zvonkohra. |

Po návštěvě máš 12 sekund na další dobrodružství, než začne účinkovat další stavba. Získané plány jsou společné pro oba světy. Samotné stavby se ukládají do příslušného místa v prohlížeči. Přepnutím na jinou adresu webu se uložená hra nepřenese.

## Modely a výkon

Z 50 původních modelů z Tripo Studio vzniklo 12 staveb, 5 pomocníků, 14 strážců včetně Dubového a Slunečního krále, 6 průvodců u leteckých bran a 13 předmětů. Patří sem i dračí vejce, krumpáč a šest pokladů. Pohyb postav řídí hra pomocí 58 pohybových masek. Při zásahu má každý strážce vlastní změnu jasu.

Všech 50 upravených souborů GLB zabírá dohromady 11 905 020 bajtů a obsahuje 270 601 trojúhelníků. Jde o součet celé kolekce. Jedna scéna používá podle světa, činnosti a vzdálenosti jen část modelů. Každý soubor obsahuje jedinou síť a jednu vloženou texturu. Modely sdílejí geometrii a textury. Pro jeden typ stavby se vykresluje nejvýše 5 blízkých detailních instancí v úsporném režimu, jinak 12. Podstavec z kostek zůstává součástí světa. Při výpadku stahování označí umístění stavby náhradní krystal.

Běžné sestavení používá soubory v `public/cast` a hotový atlas `dream-album.webp`. Za běhu hra nepotřebuje přístup k Tripo. Zdrojové GLB jsou uložené v samostatném archivu. Pro případnou obnovu zkopíruj `scripts/pack-dreams.mjs` do oddělené pracovní složky s nástroji uvedenými v [Magic Kingdom](MAGIC_KINGDOM.md). Příklad pro tři modely ze složky `original` je `node pack-dreams.mjs original packed spark carousel oakking`.

## Ověření

- Spusť `npm ci`, `npm run lint`, `npm test`, `npm run test:assets`, `npm run build` a `npm run test:offline`.
- `dreams.test.ts` zkouší odemykání, opakované kopání, všech 12 plánů v lese, v poušti a v jeskyni, rotaci, uložení, opravu omylu, platnost dat, vlastní kresby a účinek studny.
- `qa/dreams.mjs` kontroluje jedinečnost všech modelů, velikost, souřadnice, textury, sdílení dat, pohybové masky a nezávislou reakci dvou postav na zásah.
- V prohlížeči zkus úzkou obrazovku i zobrazení na šířku, oba světy, přepínání grafiky, vytváření a mazání staveb, výběr pomocníka, let, přistání a pauzu. Ověř zvlášť skutečný iPhone a iPad včetně zahřátí během delší hry. Samotná simulace rozměrů a dotyku výkon těchto zařízení neprokazuje.
