import {bead,cloth,plume} from './finery';
import {assemble,sculpt} from './characterMesh';
import type {Coordinates} from './characterMesh';

const slate='#657c94', silver='#b2c5cf', cream='#f6ead9', dark='#392d42';

export const wolfBody=assemble(
 // A layered ruff frames the raised neck. Keep the shoulder pivots free.
 ...[-1,1].flatMap(side=>Array.from({length:6},(_,i)=>
  plume([side*(.248+.025*Math.sin(i)),.914-.027*i,.267-.1*i],[.106,.198,.103],
   i%2?'#7993aa':'#657c94',i<3?cream:'#e3ecf1',side*.46,.42))),
 ...[-1,1].flatMap(side=>Array.from({length:4},(_,i)=>
  plume([side*(.12+i*.048),1.002-i*.033,-.12-i*.074],[.078,.135,.155],slate,'#95adbf',side*.31,.79))),
 // Rose travel scarf with a gold edge and a turquoise clasp.
 cloth([[1.029,.254,.215,'#8e3758'],[.993,.306,.248,'#ed6379'],
  [.92,.364,.326,'#c73f65'],[.898,.371,.342,'#ffb25a'],[.873,.369,.35,'#94304f']],0,.017,.024,.274),
 bead([0,.863,.637],[.091,.108,.043],'#ba7425',0,0,'#ffda79'),
 bead([0,.866,.674],[.062,.076,.027],'#126784',0,0,'#a4ffe8'),
 ...[-1,1].flatMap(side=>[
  plume([side*.289,.945,.076],[.109,.206,.063],'#ef546c','#9e254d',side*.26,.24),
  bead([side*.367,.93,.236],[.023,.04,.043],'#ffce65')
 ]),
 sculpt([0,.73,-.08],[.34,.32,.61],silver,slate),
 sculpt([0,.76,.27],[.36,.36,.33],cream,silver),
 sculpt([0,.97,.29],[.245,.23,.25],silver,slate),
 sculpt([0,.911,.404],[.254,.051,.19],'#bb546d','#e68b9e'),
 sculpt([0,.854,.582],[.061,.079,.041],'#a07037','#ffcc82'),
 sculpt([0,.819,.613],[.026,.028,.018],'#27948b','#8cf2d5'),
 sculpt([0,.82,.22],[.30,.26,.38],cream,silver,(x,y,z)=>[x,y-.16*z,z]),
 ...[-1,1].flatMap(side=>[0,1,2].map(i=>sculpt(
  [side*(.244+i*.011),.82-i*.074,.47-i*.021],[.079,.077,.134],
  silver,cream,(x,y,z)=>[x+side*.22*(1-z),y+.23*z,z]))),
);

export const wolfUpperLeg=sculpt([0,-.116,-.014],[.12,.166,.133],silver,slate);
export const wolfLowerLeg=sculpt([0,-.111,.012],[.082,.144,.093],cream,silver);
export const wolfPaw=assemble(
 sculpt([0,-.03,.076],[.12,.074,.149],cream,'#fff5dc'),
 ...[-1,0,1].map(i=>bead([i*.066,-.055,.179-.012*Math.abs(i)],[.051,.045,.066],'#c4b5a2',0,0,'#fff7dd'))
);

export const wolfHead=assemble(
 ...[-1,1].flatMap(s=>[
  ...[0,1,2].map(i=>plume([s*(.299+.019*i),.065-.057*i,.23-.05*i],
   [.092,.152,.108],i===0?slate:silver,cream,s*.77,.41)),
  ...[0,1,2].map(i=>bead([s*(.129+.03*i),-.04-(i%2)*.037,.717-.028*i],
   [.009,.009,.009],'#846767')),
  bead([s*.048,.006,.79],[.022,.013,.01],'#281f34')
 ]),
 ...[-1,0,1].map(i=>plume([i*.057,.374,.207],[.073,.107,.094],'#8ba4ba','#c8dce2',i*.36,-.4)),
 bead([-.025,.05,.767],[.038,.009,.013],'#c0a49a'),
 sculpt([0,.116,.173],[.321,.303,.331],silver,slate),
 sculpt([0,-.105,.451],[.224,.119,.237],'#b48f84',cream),
 sculpt([0,-.086,.558],[.203,.049,.153],'#87596a','#a46c77'),
 sculpt([0,-.048,.527],[.235,.118,.232],cream),
 sculpt([0,.002,.719],[.116,.074,.077],dark,'#5e4d59'),
 ...[-1,1].flatMap(side=>[
  sculpt([side*.219,-.026,.344],[.148,.154,.219],cream,silver),
  sculpt([side*.182,.213,.374],[.118,.038,.113],slate,silver),
  sculpt([side*.29,-.075,.228],[.103,.091,.157],cream,silver,(x,y,z)=>[x+side*(1-z)*.3,y+(z-1)*.26,z]),
 ]),
);

const pointed=(x:number,y:number,z:number):Coordinates=>[
 x*(.82-y*.46)+y*.22,y,z*(.86-y*.28),
];
export const wolfEar=assemble(
 sculpt([0,.162,0],[.177,.245,.097],slate,silver,pointed),
 sculpt([.016,.181,.064],[.103,.169,.049],'#9c6578','#e7afb1',pointed),
);

export const wolfEye=assemble(
 sculpt([0,0,0],[.095,.105,.044],'#c9b197',cream),
 sculpt([0,0,.033],[.069,.083,.035],'#612f30','#a96735'),
 sculpt([0,.007,.06],[.044,.062,.025],dark,'#251e29'),
 sculpt([-.022,.04,.078],[.018,.021,.012],'#fff4df'),
 sculpt([.025,-.03,.08],[.009,.01,.006],'#e1ba91'),
);

export const wolfTail=assemble(
 ...[-1,1].flatMap(s=>[0,1,2,3].map(i=>plume(
  [s*(.103-.009*i),.109+.027*i,-.268-.133*i],[.087,.166,.117],
  i<2?slate:silver,i<2?'#a1b7c8':cream,s*.29,1.15))),

 sculpt([0,.105,-.395],[.19,.175,.46],slate,cream,(x,y,z)=>[
  x*(.9+z*.20),y*(.95+z*.15)+.37*z*z-.3*z,z,
 ],(_x,_y,z)=>Math.max(0,Math.min(1,(-z-.42)*2.1))),
);
