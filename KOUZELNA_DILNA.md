# Kouzelná dílna · BETA 9.0

## Co si vyzkoušet

1. V lese nebo v poušti zvol **Stavět → Dílky**. Na klávesnici otevře stavění také B. Jedním klepnutím vyber předmět a druhým ho polož na volné políčko. Krumpáčem můžeš díl odebrat.
2. V dolní části nabídky najdeš **Domek s růžemi**, **Vláčkodráhu**, **Hřiště** a **Zvířecí farmu**. Uprav polohu a otočení, pak zvol **Postavit** a **Hotovo**.
3. Přijď ke kolejím a zvol **Jet vlakem**. Dotykem **Vystoupit**, pohybem nebo skokem se vrátíš na bezpečné místo. Na počítači můžeš použít E. Rovné koleje i zatáčky musí navazovat na stejné výšce.
4. U domku zkus projít dveřmi, posadit se a rozsvítit lampu. Na hřišti vyzkoušej houpačku, skluzavku a trampolínu. U krmítka se dvěma díly plotu můžeš přivolat králíčka.
5. Otevři **Dílky → Moje předlohy → Uložit stavbu**. Uloží se až 360 dílů v okolí 9 × 9 políček u poslední úpravy. V prohlížeči zůstanou poslední tři různé předlohy. Zkopírovaná stavba musí mít oporu a volný prostor. Zamčené odměny je třeba nejdřív získat.

## Obsah a přehrávání

- Původní čísla stavebních dílů 0 až 35 zůstala zachována. Přibylo 85 položek v sedmi skupinách. V nabídce jsou obrázky stejných modelů jako ve hře.
- Tripo Studio dodalo 84 použitelných modelů. Houpacího koníka tvoří geometrie v `creatorGeometry.ts`. Střešní díly, komíny, cimbuří a koleje mají vlastní úpravu tvaru podle mřížky. Pro obnovu se používá `scripts/pack-creator.mjs` a následně `scripts/fit-creator.mjs` v samostatném pracovním adresáři s glTF Transform, meshoptimizer a sharp. Hotové soubory v `public/cast` stačí k sestavení hry.
- Stejný typ předmětu využívá sdílenou geometrii. Skupina přejde na jednoduchý tvar, když jsou všechny její díly dál než 43 jednotek. Podrobnosti se vrátí do 34 jednotek nebo při úpravě stavby. V jednom okamžiku svítí skutečným bodovým světlem nejbližší rozsvícená lampička.
- Ve hře je 286 českých nahrávek vytvořených pomocí umělé inteligence OpenAI. Zahrnují 246 krátkých rad, názvů a reakcí, 22 příběhových replik a 18 alternativ pro Marka a slepičku. Hra načítá pouze hotové soubory. Vypnutí hlasu najdeš v nastavení. Některé další zprávy může přečíst český systémový hlas. Bez něj se zobrazí jako text.
- Dialogy využívají čas scény a údaje o hlasitosti každých 40 ms. Krátké rady se přehrávají s ohledem na pauzu a změnu hry. Hudba se při řeči ztiší. Zdroje a hlasy najdeš v [přehledu](public/voices/CREDITS.txt).

## Ověření

Po `npm ci` spusť `npm run lint`, `npm test`, `npm run test:assets`, `npm run build` a `npm run test:offline`. Přenosná hra je v `dist/vikousek-offline.html`. Součástí zdrojů jsou hotové nahrávky a modely. Pro sestavení ani hraní nepotřebuješ API klíč.

Při testování na konkrétním telefonu ověř hlas po prvním klepnutí, otočení telefonu s otevřenou nabídkou, průjezd zatáčkou, sesednutí z houpačky, chůzi dveřmi a znovunačtení uložené stavby. Zkouška v počítačovém prohlížeči sama o sobě neověří výkon ani zvuk na iOS.
