import {assemble} from './characterMesh';
import {bead,cloth,plume} from './finery';

const deep='#13445e',jade='#208987',sea='#46c3b0',mint='#b7ffe1';
const brass='#e69a36',gold='#ffd77b',cream='#fff0ce',berry='#ab4281',pink='#ff86ae';

export const travelCoat=assemble(
 // Open bolero, collar and a flared, two-layer peplum. Leave the shirt legible.
 cloth([[1.52,.23,.17,deep],[1.44,.39,.255,jade],[1.24,.425,.29,jade],
  [.94,.4,.289,deep],[.87,.392,.274,jade]],.84,.018),
 cloth([[1.556,.155,.16,deep],[1.55,.235,.21,sea],[1.48,.382,.284,jade],
  [1.435,.43,.305,deep],[1.413,.43,.307,gold],[1.402,.42,.3,brass]],0,.026,.067),
 cloth([[.84,.375,.235,deep],[.72,.431,.28,berry],[.59,.48,.325,pink],
  [.565,.486,.333,cream],[.548,.466,.326,berry]],0,.033,.052),
 cloth([[.88,.386,.267,jade],[.77,.426,.297,sea],[.651,.48,.34,jade],
  [.632,.484,.345,deep],[.605,.49,.35,gold],[.585,.467,.34,deep]],.59,.036,.035),
 cloth([[.922,.379,.261,gold],[.907,.39,.272,brass],[.874,.399,.28,'#774039'],
  [.818,.412,.293,'#8e4d3e'],[.799,.413,.293,gold],[.792,.411,.28,brass]]),
 ...[-1,1].flatMap(side=>[
  bead([side*.299,1.14,.193],[.024,.272,.035],gold,-side*.035),
  bead([side*.287,.86,.216],[.061,.083,.061],'#743933',-.23*side,0,'#ba7348'),
  bead([side*.288,.885,.272],[.017,.017,.013],gold),
  ...[0,1,2].map(j=>bead([side*.306,1+j*.104,.208],[.021,.021,.022],gold))
 ]),
 bead([0,.851,.295],[.077,.068,.025],brass,0,0,gold),
 bead([0,.854,.314],[.048,.043,.018],jade,0,0,mint),
 bead([0,1.428,.29],[.073,.081,.028],brass,0,0,gold),
 bead([0,1.437,.312],[.041,.051,.021],jade,0,0,mint)
);
export const shoulder=assemble(
 cloth([[.064,.084,.089,jade],[.037,.156,.186,sea],[-.033,.18,.219,jade],
  [-.109,.185,.217,deep],[-.136,.186,.218,gold],[-.145,.165,.206,brass]],0,.034),
 cloth([[-.17,.145,.181,cream],[-.202,.136,.164,pink],[-.22,.127,.146,berry]])
);
export const wrist=assemble(
 cloth([[-.103,.118,.128,gold],[-.118,.127,.141,deep],[-.18,.136,.143,jade],[-.197,.135,.14,gold]],0,.01,0,.03),
 bead([0,-.16,.172],[.033,.03,.017],cream)
);
export const boot=assemble(
 cloth([[.255,.144,.151,deep],[.25,.17,.176,cream],[.202,.17,.176,gold],
  [.184,.156,.168,berry],[.093,.165,.166,'#924b7e'],[.012,.178,.174,'#7c3d6c']]),
 ...[-1,1].map(s=>bead([s*.048,.135,.207],[.064,.021,.033],cream,s*.39)),
 bead([0,.145,.218],[.027,.023,.027],gold)
);
export const ribbon=assemble(
 ...[-1,1].flatMap(s=>[
  bead([s*.153,-.049,-.157],[.162,.125,.061],deep,s*.44,0,sea),
  bead([s*.154,-.05,-.206],[.115,.071,.02],jade,s*.44,0,mint),
  plume([s*.172,-.216,-.168],[.087,.177,.037],sea,deep,s*.49,-.13),
  bead([s*.298,.028,-.166],[.023,.024,.048],gold),
 ]),
 bead([0,-.072,-.211],[.089,.091,.069],brass,0,0,gold),
 bead([0,-.072,-.264],[.052,.057,.032],jade,0,0,mint)
);
export const hairPin=assemble(
 ...[-1,1].flatMap(s=>[
  ...Array.from({length:6},(_,i)=>{
   const a=i*Math.PI/3;
   return bead([s*.328+Math.sin(a)*.049,.135+Math.cos(a)*.049,.216],[.032,.053,.024],
    i%2?pink:cream,-a);
  }),
  bead([s*.328,.135,.245],[.032,.032,.024],brass,0,0,gold),
  ...[0,1,2].map(i=>{
   const x=.171+i*.024,y=-.082-.015*(i%2);
   return bead([s*x,y,.35*Math.sqrt(1-(x/.37)**2-(y/.415)**2)+.003],[.008,.007,.006],'#b86d59');
  })
 ])
);
