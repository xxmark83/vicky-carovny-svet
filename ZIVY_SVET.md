# Živý svět · BETA 10.0

## Co si vyzkoušet

- **Most pro tři zajíčky.** Od startu v lese jdi rovně a před prvními kamennými sloupy zahni doleva. Vlk ucítí zajíčky. Na břehu klepni na **Zachránit zajíčky**. Vyber pět barev nebo stiskni klávesy **1–4**. Každá kostka hraje jiný tón podle barvy. Po mostě přeskáčou zajíčci a mezi stromy se objeví duha. Kamera a hudba se na chvilku přizpůsobí dění. Oslavu lze přeskočit.
- **Stavění.** Křížkem nebo klávesou **Esc** můžeš odejít i od rozestavěného mostu. Kostky zůstanou v běžné dílně. Pokud cestu blokuje věž nebo jáma, v dílně místo uprav. Hra nikdy sama nezbourá tvoji stavbu.
- **Noví sousedé.** Zvol **Za zajíčky na louku** nebo otevři na zemi v lese mapu klávesou **M** a vyber **Na královskou louku**. Postav domek s dveřmi, postelí nebo zahrádkou. Nech cestu od plotu volnou. Zajíčci přicházejí od východního kraje louky, otevírají dveře a odpočívají. Po úpravě stavby hledají novou cestu.
- **Dračí let.** Klepni na **LET** nebo stiskni **F**. S Aurim ve vzduchu zkus **OTOČKA** nebo mezerník. Můžeš dál mířit, střílet a prolétat branami. V klidném režimu Auri místo přetočení jen vystoupá.
- **Vlčí poklady.** V obou světech tě vlk dovede k jedné ukryté truhle. Poklad doplní až jedno srdíčko a okamžitě připraví kouzlo.
- **Sedm věží.** Každý úspěch přidá jednu věž za loukou. Zachraň zajíčky, otevři oba vlčí poklady, zvládni otočku, postav dvanáct dílů a dokonči oba světy. Pořadí je na tobě. Postup zůstává v tomto prohlížeči i po restartu příběhu. Starší odměny za dokončení světů se započítají.
- **Příroda.** Po dešti zem postupně osychá, drobné rostliny a spadané listy reagují na pohyb. Z blízkosti právě probuzené svatyně se můžeš na chvíli rozhlédnout. Pohyb postavy krátký záběr zruší.

Nové aktivity jsou dobrovolné. Hlavní příběh, deset diamantů, tři svatyně a původní uložené stavby zůstávají. Nové pokyny jsou v češtině s hudbou a zvukovými efekty. Hra používá původní sadu 609 hlasových nahrávek.

## Výkon

Porovnání s verzí 9.1 v revizi `4f20afb` proběhlo na Apple M4 Pro v bezhlavém Chromiu přes WebGPU a Metal. Každý svět a každá verze absolvovaly tři běhy po 1 200 snímcích, vždy 1920 × 1080, profil Cinematic, bez limitu snímkové frekvence. Test v režimu `?engine=benchmark&world=forest&profile=cinematic&frames=1200&backend=webgpu` používá opakovatelný pohyb, boj, skoky a částice. Pro poušť se přepne parametr world na desert. FPS je 1 000 děleno průměrným časem všech snímků v milisekundách. P95 a P99 zahrnují i začátky měření.

| Svět | Verze | FPS | P50 v ms | P95 v ms | P99 v ms |
|---|---|---:|---:|---:|---:|
| Les | 9.1 | 152,96 | 6,4 | 8,1 | 10,1 |
| Les | 10.0 | 153,90 | 6,4 | 8,1 | 10,0 |
| Poušť | 9.1 | 318,98 | 3,0 | 4,4 | 5,8 |
| Poušť | 10.0 | 328,46 | 3,0 | 4,3 | 5,7 |

Rozdíly jsou menší než rozptyl jednotlivých běhů. Měření ukazuje srovnatelnou plynulost na testovaném počítači. Nezaručuje stejný výsledek na telefonu nebo po delším zahřátí. První kratší série ukázala pokles v poušti, proto se před konečným měřením odstranily dočasné alokace při vzorkování terénu. Regresní test porovnává výšku povrchu v 32 671 bodech.

Samostatná kontrola v režimu VICKY_LAB při 1280 × 720 ověřila vstup do lesa, chůzi, jezero, let a stavbu mostu. Každý kontrolovaný snímek měl jeden hlavní průchod a jeden průchod pro stíny. U jezera zůstal původní odraz. V těchto průchodech nebylo zjištěno žádné opakované vykreslení stejného objektu se stejnou geometrií, materiálem a stranou. Záběr rozestavěného mostu měl 203 hlavních a 67 stínových volání. Změna úhlu kamery za letu ukáže víc terénu a může přidat viditelné objekty. Nová záchrana v 9.1 neexistovala, proto nemá přímé srovnání FPS.
