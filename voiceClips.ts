// Envelope contains 25 amplitude samples per second, in hexadecimal.
export type Clip={file:string;start:number;seconds:number;envelope:string};
export const voices:Record<string,Clip>={
 "Míra: Z oblohy mi spadla hvězda!": {
  "file": "star0",
  "start": 0,
  "seconds": 1.536,
  "envelope": "2432401ef2eff53bccd7001de4aa347d6016200"
 },
 "Vlk: Haf! Cítím hvězdný prach.": {
  "file": "star1",
  "start": 1.6,
  "seconds": 1.44,
  "envelope": "2cf5110009f45ffc40038affadfe8cfc3110"
 },
 "Míra: Běž za vlkem po třech stopách.": {
  "file": "star2",
  "start": 3.12,
  "seconds": 1.626,
  "envelope": "11affff5771f9f819fed2af315f4116f3da421100"
 },
 "Míra: Moje hvězda! Poletíme spolu?": {
  "file": "star3",
  "start": 0,
  "seconds": 2.038,
  "envelope": "7fffffffed9899fff7144b73000cffff04ffdec3111becff800"
 },
 "Vikoušek: Nad dunami svítí drak!": {
  "file": "star4",
  "start": 2.1,
  "seconds": 2.236,
  "envelope": "09ffffc1631ffffffffffdda0000011afff801ffffb8fffa30022100"
 },
 "Vikoušek: Mezi listy svítí drak!": {
  "file": "star5",
  "start": 2.1,
  "seconds": 2.125,
  "envelope": "8ffffffb78eefdde911104a400000001b9ff704ff75ffd51011000"
 },
 "Míra: Vlku, tahle hvězdička je pro tebe.": {
  "file": "star6",
  "start": 4.4,
  "seconds": 2.141,
  "envelope": "13c8023631008ff846a83246bb31751206975651189507b5663100"
 },
 "Cink: Jsem Cink. Ztratil jsem tři zvonky!": {
  "file": "bells0",
  "start": 0,
  "seconds": 1.824,
  "envelope": "21cfa541000ff311100008fc1ff81af7112e92ffb17500"
 },
 "Vlk: Haf! Já je vyčenichám!": {
  "file": "bells1",
  "start": 1.88,
  "seconds": 1.912,
  "envelope": "02fffa1100001434cffffebfff639f239dab518a76433100"
 },
 "Vikoušek: Poběž za vlkem a dotkni se zvonků.": {
  "file": "bells2",
  "start": 3.86,
  "seconds": 1.887,
  "envelope": "bfedff424faff17ffff200afe9f722ff15f79fff4dfc7100"
 },
 "Cink: Všechny tři! Teď poslouchej…": {
  "file": "bells3",
  "start": 0,
  "seconds": 2.04,
  "envelope": "0145ac01457641000002c731008f61111ff110cfe2149521100"
 },
 "Vikoušek: Slyším déšť v písku!": {
  "file": "bells4",
  "start": 2.1,
  "seconds": 2.044,
  "envelope": "01112ffffb85eba86100fccffff876431001111fff7113cf7100"
 },
 "Vikoušek: Slyším, jak se budí les!": {
  "file": "bells5",
  "start": 2.1,
  "seconds": 2.038,
  "envelope": "00118ffe5554ecb94046ff63311ff75bff6fffffffa21111100"
 },
 "Cink: Tuhle písničku už znáš i ty.": {
  "file": "bells6",
  "start": 4.2,
  "seconds": 1.526,
  "envelope": "dffeff468513a641fe0cf5737fff433b21fe500"
 },
 "Vikoušek: Slyšíš to?": {
  "file": "duck0",
  "start": 0,
  "seconds": 1.226,
  "envelope": "00119ffff6676ffff675109fefd8100"
 },
 "Pírko: Mami, už plavu!": {
  "file": "duck1",
  "start": 1.6,
  "seconds": 1.49,
  "envelope": "6dfffffffea841009fff564306efff5bd75200"
 },
 "Vikoušek: Jsou zase spolu! Vlku, to zlaté pírko je pro tebe.": {
  "file": "duck2",
  "start": 3.6,
  "seconds": 2.738,
  "envelope": "7711bf99a63f3095019fb63026ff31a6105fc3ff6ffb9ffc09fd305cfd1ff6eeb9200"
 },
 "Vikoušek: Slyšíš? Písek zpívá!": {
  "file": "lily0",
  "start": 0,
  "seconds": 1.976,
  "envelope": "0017ffe454dd74421000ffff311ff7121110ffff8ffc973000"
 },
 "Vikoušek: Za lekníny je tajná zahrada!": {
  "file": "lily1",
  "start": 0,
  "seconds": 2.436,
  "envelope": "4414fffdea118edddcddb71003afe80000efedeffffee82cfa55ab9394100"
 },
 "Vlk: Haf! Mám na šátku celé sluníčko!": {
  "file": "lily2",
  "start": 2.5,
  "seconds": 3.004,
  "envelope": "025fff811100004affffffffffb53ffff9111fffa4100000bffffffb214ffffff7421bd51000"
 },
 "Vlk: Zlatý paprsek na můj šátek!": {
  "file": "lily3",
  "start": 2.5,
  "seconds": 2.258,
  "envelope": "22167f80076510c9149a205c601000036afedeec463dffb3152001000"
 },
 "Vlk: Jé, z leknínu je svítící přívěsek!": {
  "file": "lily4",
  "start": 2.5,
  "seconds": 3.237,
  "envelope": "1258dfaa9aaa7420006938afd502ffffffffa0006ffa2117bfff71bff801ffb227ffffff11b921100"
 }
};
