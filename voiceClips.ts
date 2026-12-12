// The envelope contains one hex amplitude every 40 ms, sampled from
// the decoded Czech audio. Subtitles are the stable keys for both worlds.
export type Clip={file:string;start:number;seconds:number;envelope:string};
export const voices:Record<string,Clip>={
 'Míra: Z oblohy mi spadla hvězda!':{file:'star0',start:0,seconds:1.442,envelope:'2454cf6cffdffff842ef89dd84ee742aa6210'},
 'Vlk: Haf! Cítím hvězdný prach.':{file:'star1',start:1.6,seconds:1.385,envelope:'02efb22114cd27fedaff48ee8dff5222110'},
 'Míra: Běž za vlkem po třech stopách.':{file:'star2',start:3.12,seconds:1.519,envelope:'69ffc865ff6c84bfb2c945f7632fc0aea85221'},
 'Míra: Moje hvězda! Poletíme spolu?':{file:'star3',start:0,seconds:1.638,envelope:'cfffef94bda435b620003fffd33eefc430dfba951'},
 'Vikoušek: Nad dunami svítí drak!':{file:'star4',start:2.1,seconds:1.194,envelope:'7ffd57feffddd7335d817fe49feb50'},
 'Vikoušek: Mezi listy svítí drak!':{file:'star5',start:2.1,seconds:1.284,envelope:'dffd5ffcf841de5448b716cd7bdfc6110'},
 'Míra: Vlku, tahle hvězdička je pro tebe.':{file:'star6',start:4.4,seconds:1.833,envelope:'36fd13efc20ff9bfc6bfc55fa653ffed828f70ad467420'},
 'Cink: Jsem Cink. Ztratil jsem tři zvonky!':{file:'bells0',start:0,seconds:1.73,envelope:'55ffc746d97200542ff83eeb47fb35ff6bfba5594111'},
 'Vlk: Haf! Já je vyčenichám!':{file:'bells1',start:1.88,seconds:1.826,envelope:'018fff5224327efffddff8cc248fded434ddb887511000'},
 'Vikoušek: Poběž za vlkem a dotkni se zvonků.':{file:'bells2',start:3.86,seconds:1.791,envelope:'9fbeff855fbbd63afedb2db5d443ff649b59f86225521'},
 'Cink: Všechny tři! Teď poslouchej…':{file:'bells3',start:0,seconds:1.499,envelope:'49ff44ff249d70000ff934fb43ffd438c86420'},
 'Vikoušek: Slyším déšť v písku!':{file:'bells4',start:2.1,seconds:1.402,envelope:'455eff97fffedffe96277204da64307c5110'},
 'Vikoušek: Slyším, jak se budí les!':{file:'bells5',start:2.1,seconds:1.442,envelope:'555fffa8dfefef664bfd5ad49ceceb5433100'},
 'Cink: Tuhle písničku už znáš i ty.':{file:'bells6',start:4.2,seconds:1.34,envelope:'cfffc0bd63fe56297995affc866a328720'},
 'Vikoušek: Slyšíš to?':{file:'duck0',start:0,seconds:0.651,envelope:'244ff9af961dfc710'},
 'Pírko: Mami, už plavu!':{file:'duck1',start:1.6,seconds:0.71,envelope:'bffdfa48744fe95830'},
 'Vikoušek: Jsou zase spolu! Vlku, to zlaté pírko je pro tebe.':{file:'duck2',start:3.6,seconds:2.658,envelope:'55efeb5fa4ea42dfe97420046ffd13dfa3d7bff5affa4ffa4effa1be82de4474310'},
 'Vikoušek: Slyšíš? Písek zpívá!':{file:'lily0',start:0,seconds:1.745,envelope:'354fffa77a75576510000fff94af45426ebadfc85111'},
 'Vikoušek: Za lekníny je tajná zahrada!':{file:'lily1',start:0,seconds:1.593,envelope:'66ffff843dcbbbbace40ffe9ccb6bf87afc4a630'},
 'Vlk: Haf! Mám na šátku celé sluníčko!':{file:'lily2',start:2.5,seconds:3.15,envelope:'1007efb3222100000000008effedca8ce9769ff91312cd71357feffff84449dffffc25732a72100'},
 'Vlk: Zlatý paprsek na můj šátek!':{file:'lily3',start:2.5,seconds:2.986,envelope:'257bdffa102aeca10ef913ffb455cffa1022127bdffddfefed6665ffffd4018b40002210000'},
 'Vlk: Jé, z leknínu je svítící přívěsek!':{file:'lily4',start:2.5,seconds:3.152,envelope:'12bfffffd711245aff123cfffeeedb6100005df554aeb128e72469fd4366ffadfe5667b30023210'},
};
