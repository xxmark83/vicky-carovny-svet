// The order of unlocks and the names of saved models are part of the save format.
export const dreamFriends=['spark','golem','bot','pup','pixie'] as const;
export const treasures=['prism','leafgem','icegem','amethyst','goldgem','heartgem'] as const;
export const skyFriends=[['whale','pegasus','koi'],['firewing','ray','skyback']] as const;
export const deposits={forest:'jade',desert:'honey',cave:'geode'} as const;
export const wonders={
 well:{name:'Studna přání',icon:'🪣',height:2.4},
 forge:{name:'Dračí kovárna',icon:'🔥',height:2.05},
 carousel:{name:'Kolotoč',icon:'🎠',height:2.7},
 housecap:{name:'Houbový domek',icon:'🍄',height:2.75},
 orrery:{name:'Hvězdný glóbus',icon:'🌍',height:2.18},
 skiff:{name:'Vzducholoď',icon:'🎈',height:2.55},
 loco:{name:'Mašinka',icon:'🚂',height:1.75},
 candy:{name:'Cukrárna',icon:'🍭',height:2.18},
 treehut:{name:'Dům v koruně',icon:'🌳',height:3.1},
 scope:{name:'Hvězdárna',icon:'🔭',height:1.98},
 dolphin:{name:'Delfíní fontána',icon:'🐬',height:1.8},
 storybook:{name:'Kniha pohádek',icon:'📖',height:1.85}
} as const;
export type Wonder=keyof typeof wonders;
export const wonderIds=Object.keys(wonders) as Wonder[];
export const isWonder=(id:unknown):id is Wonder=>typeof id==='string'&&Object.hasOwn(wonders,id);
export const needed=(id:Wonder)=>Math.max(0,wonderIds.indexOf(id)-5);
export const guardNames={
 acorn:'Žaludík',badger:'Mýval Hvězdík',bloom:'Květinka',moth:'Měsíční můra',boar:'Kančí rytíř',toad:'Žabí čaroděj',oakking:'Dubový král',
 cactus:'Kaktusík',scarab:'Zlatý skarabeus',jackal:'Šakal Safír',ibis:'Ibis Červánek',ember:'Plamínek',dune:'Písečný pásovec',sunking:'Sluneční král'
} as const;
export type Guard=keyof typeof guardNames;
export const isGuard=(role:string):role is Guard=>Object.hasOwn(guardNames,role);
const casts: (Guard|null)[][]=[
 ['acorn',null,'bloom','moth',null,'toad','acorn','badger',null,'moth','boar','toad','oakking'],
 ['cactus',null,'ember','ibis',null,'jackal','cactus','scarab','ember','ibis','dune','jackal','sunking']
];
export const guardAt=(desert:boolean,index:number)=>casts[+desert][index]??null;
export function guardLabel(desert:boolean,index:number){
 const kind=guardAt(desert,index);return kind?guardNames[kind]:undefined;
}
export const propRoles=[...wonderIds,...treasures,...Object.values(deposits),'egg','pick','berry','tonic'] as const;
export const dreamRoles=[...dreamFriends,...propRoles,...skyFriends.flat(),...Object.keys(guardNames) as Guard[]] as const;
export type DreamRole=typeof dreamRoles[number];
const decor=new Set<string>(propRoles);
export const isDreamProp=(name:string)=>decor.has(name);
