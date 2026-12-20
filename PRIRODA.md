# Podklady pro otázky o přírodě

Následující odkazy slouží k redakční kontrole. Ve hře nejsou externí odkazy ani žádná volání vzdálených služeb pro otázky. Všechny repliky a ilustrace jsou vytvořené pro tento projekt.

| Téma | Prameny |
| --- | --- |
| Vlčí smečka, dorozumívání | [San Diego Zoo – Wolf](https://animals.sandiegozoo.org/animals/wolf) |
| Panda, ovce, brouci a motýli | San Diego Zoo – [Giant Panda](https://animals.sandiegozoo.org/animals/giant-panda), [Goat and Sheep](https://animals.sandiegozoo.org/animals/goat-and-sheep), [Beetle](https://animals.sandiegozoo.org/animals/beetle), [Dung Beetle](https://animals.sandiegozoo.org/animals/dung-beetle), [Butterfly, Moth, and Skipper](https://animals.sandiegozoo.org/animals/butterfly-moth-and-skipper) |
| Fenek a velbloud | San Diego Zoo – [Fennec Fox](https://animals.sandiegozoo.org/animals/fennec-fox), [Camel](https://animals.sandiegozoo.org/animals/camel) |
| Jetel a trávy v potravě zajíce | [Studie o zajíci polním, úvod](https://www.tandfonline.com/doi/full/10.1080/01652176.2023.2273887), [People’s Trust for Endangered Species](https://ptes.org/get-informed/facts-figures/brown%20hare/) |
| Zajíc a kočka | [Agriculture Victoria – European hare](https://agriculture.vic.gov.au/biosecurity/pest-animals/established-pest-animal-species/european-hare), [Cats Protection – Whiskers](https://www.cats.org.uk/cats-blog/why-do-cats-have-whiskers) |
| Kráva a prase | [Oregon State University – Chewing](https://forages.oregonstate.edu/regrowth/how-does-grass-regrow/animal-habits/chewing), [University of Missouri – Pigs in hot weather](https://extension.missouri.edu/news/pigs-cant-sweat-to-cool-off-give-them-help-on-hot-days) |
| Voda v krajině, vodopád, eroze | [USGS – Water cycle](https://www.usgs.gov/water-science-school/water-cycle), [USGS – Streamflow](https://www.usgs.gov/water-science-school/science/streamflow-and-water-cycle), [NPS – Weathering and Erosion](https://www.nps.gov/articles/000/weathering-erosion.htm) |
| Poušť a zahrádka | [National Geographic – Oasis](https://education.nationalgeographic.org/resource/oasis/), [National Park Service – Dunes](https://www.nps.gov/subjects/dunes/index.htm), [University of Minnesota – Watering the vegetable garden](https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/watering-the-vegetable-garden) |

Modrý kamarád je pohádková postava, a proto se jeho otázky týkají proměn vody. U skarabea se popisované chování týká některých druhů brouků. Poznatky o pouštní lišce jsou specificky o fenkovi.

## Technická kontrola

Číslování témat v `nature.ts` a pořadí otázek v `natureCards.ts` musí zůstat stálé. Identifikátor vyřešené otázky je trojnásobek čísla tématu plus stupeň obtížnosti od 0 do 2. Při doplňování témat na konec seznamu vždy zachovej stávající identifikátory.

Příkazy `npm test`, `npm run lint`, `npm run build` a `npm run test:offline` ověří logiku, stav sestavení a dostupnost dat bez sítě. Při ruční zkoušce zkontroluj také návrat z otázky do rozehrané hry, pauzy a alba. Po přechodu z lesa do pouště se má měnit nabídka témat a zůstat počet hvězd.
