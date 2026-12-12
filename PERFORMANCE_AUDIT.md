# Audit výkonu hry Vikoušek a kouzelný svět

Revízia `2f71b004283e80a406f3422283847c4acde1473f`, balík 3.39.0. Na začiatku bola pracovná kópia čistá. Vetva `perf/webgpu-frame-budget` nemení vydanie na hlavnej vetve. Rozsah inventúry tvorilo 301 verziovaných súborov vrátane médií a testov. Podrobná ručná kontrola sa sústredila na vykonávané cesty od štartu po odoslanie snímky.

## Verzie a hranice integrácie

Lockfile a `npm ls --depth=0` potvrdili Three 0.180.0, @types/three 0.180.0, @react-three/fiber 9.8.1, React a React DOM 19.3.0, lucide-react 0.468.0, Vite 7.3.7, plugin React 5.2.0, TS 5.9.3 a tsx 4.23.15. Testy používajú Node 24.22.3. Závislosti sa nemenili. Referencia nemala vlastný lint skript ani GitHub Actions workflow. Vite vytvára hlavnú hru a samostatný vstup webgpu/index.html. QA stránka sa zostavuje len pri VICKY_LAB=1. Nasadenie na Vercel je mimo merania.

Overené zdroje pre túto verziu

- [Renderer r180](https://github.com/mrdoob/three.js/blob/r180/src/renderers/common/Renderer.js) a [WebGPUBackend r180](https://github.com/mrdoob/three.js/blob/r180/src/renderers/webgpu/WebGPUBackend.js) pre inicializáciu, funkcie zariadenia, poradie vykreslenia a počítadlá.
- [WebGPUBindingUtils r180](https://github.com/mrdoob/three.js/blob/r180/src/renderers/webgpu/utils/WebGPUBindingUtils.js), [Buffer.update](https://github.com/mrdoob/three.js/blob/r180/src/renderers/common/Buffer.js), [InstanceNode](https://github.com/mrdoob/three.js/blob/r180/src/nodes/accessors/InstanceNode.js) a [WebGPUAttributeUtils](https://github.com/mrdoob/three.js/blob/r180/src/renderers/webgpu/utils/WebGPUAttributeUtils.js) pre pôvod a rozsahy prenosov.
- [BloomNode r180](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/tsl/display/BloomNode.js) pre rozlíšenia, opätovné použitie cieľov a uvoľnenie zdrojov.
- [WebGPU, zápis do buffera](https://www.w3.org/TR/webgpu/#dom-gpuqueue-writebuffer) a [časové dotazy](https://www.w3.org/TR/webgpu/#timestamp). Posun cieľa je v bajtoch, posun a počet pri poli Uint32Array v prvkoch. Dotazy vyžadujú funkciu timestamp-query na vytvorenom zariadení.

## Kto riadi snímku

1. `main.tsx → App.tsx → Scene.tsx` zostaví jeden Canvas. WebGPURenderer.init prebehne asynchrónne, pri strate zariadenia sa vymení renderer a použije WebGL2. Samostatná stránka oázy nezdieľa túto slučku. Výber benchmarku vytvára samostatnú návštevu stránky bez zápisu do uloženej hry.
2. Fiber riadi snímky. Simulation pri priorite −4 číta ovládač a volá stepGame. Ten obmedzí časový skok na 150 ms a rozdelí ho na kroky najviac 50 ms. Ide o existujúci variabilný krok. Pohyb, kolízie, vnímanie protivníkov, úlohy, zásahy, vlk a prehrávanie animácií zostali na pôvodnom čase. V benchmarku jediný ovládač nahradí vstup aj simulačný krok.
3. CameraRig aktualizuje pohľad, počasie, expozíciu, smer slnka a svetelnú kameru. Viditeľnosť, skupiny inštancií, kostry, častice a materiály sa pripravia pred odoslaním. `renderWork.ts` zdieľa aktualizáciu svetových matíc pre synchrónne prechody. Táto úspora bola už v referencii.
4. `CinematicFinish.tsx` pri priorite 1 je jediný vlastník výstupu. Vyberá chain.output.render alebo priame renderer.render. R3F pri kladnej priorite nevykreslí ďalší automatický výstup. RenderMetrics (2) a dočasný panel (3) iba odčítavajú údaje. V aplikácii nie je setAnimationLoop ani druhá kresliaca slučka. Ďalšie requestAnimationFrame v App riadi zvuk. HUD používa 120 ms interval a počas stabilnej pauzy prestane obnovovať React.
5. Tab bez viditeľnosti nespúšťa odoslanie scény ani roj. Pri pauze a dialógu ostáva posledná snímka. Zmena rozmerov alebo pohľadu vynúti nový výstup. Vstupy vrátane návratu gamepadom zostávajú aktívne. Pozorovatelia a dočasné zásahy profilera sa pri odpojení odstránia. Aplikácia nepoužíva vlastný Worker na prípravu snímky.

## Rozpis prechodov

Kontrolný pohľad brány lesa, Ultra, 640 × 360, jedna diagnostická snímka základnej verzie. Rozlíšenia sú rozmery cieľov. Vnorené volania sa môžu do zoznamu zapísať pred prácou, na ktorú čakajú.

| Úloha | Počet | Cieľ | Dôvod |
|---|---:|---|---|
| Slnko | 1 | 3072 × 3072 | Ortografická hĺbka, pri bráne 55 kreslení. `shadowLight.ts` stabilizuje posun na texelovej mriežke. |
| Hlavný pohľad | 1 | 640 × 360 | Farba a hĺbka prostredia, pri bráne 452 kreslení. Bez ďalšieho hĺbkového predprechodu. |
| Odraz | 0 alebo 1 | samostatný zmenšený cieľ | `PondMirror.tsx` vyberie lokálnu hladinu a vrstvu 3. V teste pri vode sa potvrdil jeden odrazený pohľad. |
| Jasné miesta | 1 | 320 × 180 | Izolácia jasných plôch pred rozostrením. |
| Bloom X a Y | 10 | 320 × 180 až 20 × 12 | Päť úrovní, dva kolmé filtre na úroveň, po jednom trojuholníku. |
| Zloženie bloomu | 1 | 320 × 180 | Znovu použije cieľ h0. Druhý výskyt názvu h0 má iný vstup aj shader. |
| Výstup | 1 | 640 × 360 | Jeden trojuholník spája hĺbkové zosvetlenie a zatienenie okrajov, hmlu, bloom, farbu a prevod výstupu. |
| Roj | 1 compute v aktívnej vzorke | storage buffer | `MagicLight.tsx` vypočíta polohu raz pre každú časticu. Alternatíva WebGL ju vypočíta vo vrcholoch. Počíta sa zvlášť. |

Brána má 15 renderovacích prechodov, jazierko 16. Na kontrolu fyzických príkazov slúži počítadlo beginRenderPass. V každom logickom prechode QA osobitne porovnáva ID objektu, geometrie, materiálu, rozsahu, počtu inštancií a strany. Opačné steny transparentného materiálu sleduje zvlášť. Jedna kontrolná snímka na scenár nemôže vylúčiť všetky možné duplicity.

## Úzke miesta a rozhodnutia

- Veľké zoznamy inštancií. Three r180 vie poslať celé uniformné polia pri opakovaných aktualizáciách. Pri bráne sa opakovali bloky s tisícmi bajtov v hlavnom aj tieňovom pohľade. Preto bola prvým zásahom presná kontrola dát, potom prázdne skupiny a priestorové hranice. Znížené bajty na fronte nemerajú priepustnosť pamäte čipu.
- Tiene. Jedno pohyblivé smerové svetlo, slnko a centrum mapy sa menia, v dosahu sú živé postavy aj vietor. Bodové svetlá nepridávajú šesťstenné mapy. Zostáva jeden aktualizovaný tieň pri hre, nula v stabilnej pauze. Vynechať každý druhý tieň alebo použiť pohľad hráča na odstránenie vrhačov mimo obrazovky by poškodilo tiene. Atlas ani delenie statických vrstiev nemá podklad v počte prechodov.
- Shadery. Three generuje WGSL a GLSL z uzlov TSL. V tejto ceste nie je samostatný autorský súbor WGSL. `VolumeLight.ts` používa vzorkovanie podľa profilu. Les na Ultra má 8 krokov, púšť 5. Štyri páry hĺbkových vzoriek v zloženom výstupe zdieľajú existujúcu hĺbku. Nie sú tu samostatné SSR, časová história, motion blur ani DoF. Presun rozmazania na plné rozlíšenie by zvýšil prevádzku. Register pressure, textúrová cache a zakryté fragmenty sa zo SwiftShadera nedajú priradiť konkrétnemu hardvéru.
- Prekrytie. Hmla, číre vrstvy, svetlá a častice sú viditeľné v aditívnom diagnostickom zobrazení. Geometrické pokrytie bez hĺbkového testu je horný vizuálny odhad. Nevypovedá o skutočnom počte spustených fragmentových shaderov. Zmena poradia priesvitných vrstiev, vypnutie zadných stien či agresívne zahadzovanie podľa hĺbky sa bez dôkazu o zhode nepoužili.
- Geometria a animácie. Svet už využíva inštancie, zdieľané GLB a LOD. `forestBatch.ts` a `groveBatch.ts` prepočítajú skupiny podľa pohľadu. Nové hranice sa aktualizujú pri zmene obsahu. Nevznikla nová povinná kópia geometrie ani dodatočný GPU readback počas hry. Pre úlohy a zrážky zostáva autoritou Game. Prenesenie týchto 160 krátkodobých častíc na GPU nemá na dostupnom zariadení preukázaný čistý prínos.
- Zdrojové dáta. GLB postáv v partyModels a lesné modely sa opakovane využívajú. Shadery hlavnej scény sa v pôvodnom r180 asynchrónne pripravujú cez compileAsync. Ďalšie varianty môžu vzniknúť pri prvom zobrazení skrytých objektov. Meria sa čas čakania na prípravu a CPU čas zadania nových pipeline. Latenciu všetkých skompilovaných shaderov ovládač neposkytuje. Nezmenili sa formáty textúr ani filtrovanie.
- CPU. Pohyb pri kontakte so stromami prechádzal nadbytočné prekážky. Viditeľnosť, svetlá a počasie opakovali tú istú trigonometrickú prácu. Izolované párové testy potvrdili obidva prípady. Vstup, AI, fyzika a animácie sa kontrolujú prehratím. Počet materiálov a zmien pipeline pri bráne je stále vysoký. Triedenie, priame GPU vykresľovanie a nepriamy výber viditeľnosti by vyžadovali profil na fyzickom GPU a kontrolu transparentnosti.
- Úzke miesto laboratória je softvérové vykresľovanie na CPU vrátane čakania na ovládač. Skutočnú hranicu fill rate, počtu príkazov, shaderov, priepustnosti, streamovania ani prehrievania konkrétneho telefónu z tohto behu nemožno určiť.

Podrobné merania a obmedzenia obsahujú [výsledky](GPU_OPTIMIZATION_REPORT.md), [obrazový audit](VISUAL_REGRESSION_REPORT.md), [dáta](PERFORMANCE_BENCHMARKS.json) a [mobilný protokol](MOBILE_PERFORMANCE.md).
