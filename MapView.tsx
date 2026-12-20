import {bank} from './livingWorld';
import {brook,springs} from './lilies';
import {nest,shore} from './featherTrail';
import {stalls} from './lanternFair';
import {glades} from './wolfSong';
import {FOREST_COTTAGES,FOREST_GARDENS,VILLAGE_TRAILS} from './forestPlaces';
import {groundHeight} from './game';
import {BRIDGE,CASCADES,VALLEY_FOOTBRIDGES,CASTLE} from './valleyLayout';
import type {Game} from './game';
import {CAVE} from './adventure';
function landmarks(game:Game){
 const marks:Vec[]=[];
 for(const p of game.craft.fields[game.level].cells){
  if(!marks.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<15))marks.push(p);
 }
 if(!game.desert&&game.craft.fields.cave.cells.length)marks.push(CAVE.entry);
 return marks;
}
import type {Vec} from './map';
export function MiniMap({game,large=false}:{game:Game;large?:boolean}){const {gems:GEMS,shrines:SHRINES,chest:CHEST,path:PATH,scenes:SCENES,rings:FLIGHT_RINGS}=game.layout;const b=game.bounds,w=b.maxX-b.minX,d=b.maxZ-b.minZ,x=(v:number)=>(v-b.minX)/w*180+10,z=(v:number)=>(v-b.minZ)/d*335+15;const MAP_HILLS=Array.from({length:22},(_,j)=>Array.from({length:13},(_,i)=>({x:i*16,z:j*16,h:groundHeight({x:b.minX+i/12*w,z:b.minZ+j/21*d})}))).flat();const px=x(game.player.x),pz=z(game.player.z),angle=game.cameraYaw*180/Math.PI;return <svg viewBox={large?'0 0 200 365':`${px-50} ${pz-50} 100 100`} role="img" aria-label={`Mapa: ${game.info.title}`} className={large?'large-map':'mini-map'}><defs><pattern id="mapforest" width="14" height="18" patternUnits="userSpaceOnUse"><path d="m7 3-4 8h8Z" fill="#738e6d" opacity=".25"/></pattern></defs><rect x="-300" y="-300" width="760" height="965" fill="#294c3d"/><g transform={large?undefined:`rotate(${angle} ${px} ${pz})`}><rect width="200" height="365" rx="12" fill={game.desert?'#e9c68e':'#e9edce'}/>{MAP_HILLS.map(p=><rect key={`${p.x}:${p.z}`} x={p.x} y={p.z} width="16" height="16" fill={game.desert?(p.h>4?'#d7ab78':'#efca8a'):p.h>8?'#4f7e49':p.h>4?'#78a563':'#a7c280'}/>)}<rect width="200" height="365" fill="url(#mapforest)"/>{!game.desert&&<><path d={`M0 ${z(BRIDGE.z)}h200`} stroke="#8cbbb1" strokeWidth="8"/><path d={CASCADES.map((p,i)=>`${i?'L':'M'}${x(p.x)},${z(p.z)}`).join(' ')} stroke="#70bdc6" strokeWidth="3" fill="none"/>{VALLEY_FOOTBRIDGES.map(p=><rect key={p.z} x={x(p.x)-4} y={z(p.z)-.8} width="8" height="1.6" fill="#a77b4c"/>)}<g transform={`translate(${x(CASTLE.x)} ${z(CASTLE.z)})`}><title>Auriho zámek · 95 metrů nad údolím</title><path d="M-5 3V-3H-2V0H2V-3H5V3Z" fill="#fff0cf" stroke="#a07868" strokeWidth=".5"/><path d="M-6 -3L-3.5 -7L-1 -3M1 -3L3.5 -7L6 -3" fill="#d786ba"/></g></>}<path d={PATH.map((p,i)=>`${i?'L':'M'}${x(p.x)},${z(p.z)}`).join(' ')} stroke="#c9ad77" strokeWidth="3" fill="none" strokeLinejoin="round"/>{!game.desert&&<>{VILLAGE_TRAILS.map(([a,b],i)=><path key={`trail${i}`} d={`M${x(a.x)} ${z(a.z)}L${x(b.x)} ${z(b.z)}`} fill="none" stroke="#bda46f" strokeWidth="1.5"/>)}{FOREST_COTTAGES.map((p,i)=><g key={`house${i}`} transform={`translate(${x(p.x)} ${z(p.z)})`}><title>{p.name+(large?' · '+stalls[i].place:'')}</title>
 {large&&<g transform="translate(-8 -7)">
  <path d="M7 6L0 0" stroke="#3c4230" strokeWidth="1.5"/>
  <rect x="-5" y="-6" width="10" height="12" rx="4" fill={game.fair.stars.has(i)?'#ffe068':'#24473e'} stroke={stalls[i].color} strokeWidth="1.6"/>
  <path d={game.fair.stars.has(i)?'M-2 -7H2M-2 7H2M-2 0L0 2L3 -2':'M-2 -7H2M-2 7H2M0 -3V3'} stroke={game.fair.stars.has(i)?'#304338':stalls[i].color} fill="none" strokeWidth="1.4"/>
 </g>}<rect x="-3"  y="-1" width="6" height="4" fill="#fff0ce" stroke="#755d40" strokeWidth=".6"/><path d="M-4 -1L0 -4L4 -1Z" fill={p.roof}/></g>)}{FOREST_GARDENS.map((p,i)=><rect key={`garden${i}`} x={x(p.x)-3} y={z(p.z)-2} width="6" height="4" fill="#769d49" stroke="#f3ce7d" strokeWidth=".8"><title>Zahrádka k zalití</title></rect>)}</>}{GEMS.map((p,i)=><rect key={i} x={x(p.x)-2} y={z(p.z)-2} width="4" height="4" transform={`rotate(45 ${x(p.x)} ${z(p.z)})`} fill={game.gems.has(i)?'#b8c0a0':'#409f9e'}/>)}{SHRINES.map((p,i)=><circle key={i} cx={x(p.x)} cy={z(p.z)} r="3.5" fill={game.shrines.has(i)?'#5f9b66':'#b89ac7'}/>)}{SCENES.map((p,i)=><circle key={`scene${i}`} cx={x(p.x)} cy={z(p.z)} r="5" fill={p.color} opacity={game.visitedScenes.has(i)?.8:.3}/>)}{FLIGHT_RINGS.map((p,i)=><circle key={`ring${i}`} cx={x(p.x)} cy={z(p.z)} r="4" fill="none" stroke={game.flightRings.has(i)?'#a3eeaf':'#dbaf43'} strokeWidth="1.5"/>)}<path d={`M${x(game.desert?-61:CAVE.entry.x)-3},${z(game.desert?-113:CAVE.entry.z)}l3 -4 3 4z`} fill="#8c7cb0"/><rect x={x(CHEST.x)-4} y={z(CHEST.z)-3} width="8" height="6" rx="1" fill="#b79542"/> {large&&!game.desert&&!game.trail.complete&&<>
  <path d={`M${x(nest.x)} ${z(nest.z)} L${x(shore.x)} ${z(shore.z)}`} fill="none" stroke="#ffe879" strokeWidth="2" strokeDasharray="2 2"/>
  <g transform={`translate(${x(game.trail.point.x)} ${z(game.trail.point.z)})`}><title>Ztracené káčátko</title>
   <path d="M-5 -3Q0 0 0 -3A3 3 0 1 1 5 -1L8 0L5 1Q0 7 -5 1Z" stroke="#794023" fill="#ffda59"/>
   <circle cx="3" cy="-3" r=".8" fill="#302031"/></g></>}
 {large&&!game.desert&&glades.map((p,i)=><g key={i} transform={`translate(${x(p.x)},${z(p.z)})`}>
 <title>{p.place+(game.song.notes.has(i)?' · zazpíváno':' · vlčí píseň')}</title>
 <path d="M0 0l7 -5" stroke="#255b4b" strokeWidth="1.4"/>
 <circle cx="9" cy="-6" r="6.1" fill={game.song.notes.has(i)?p.color:'#143e40'} stroke={p.color} strokeWidth="1.2"/>
 <path d="M9 -4v-5l3 1M9 -4a1.2 1 0 1 1-2.4 0a1.2 1 0 1 1 2.4 0" fill="none" stroke={game.song.notes.has(i)?'#143e40':p.color} strokeWidth="1.4" strokeLinecap="round"/></g>)}
 {large&&(game.desert?springs:[brook]).map((p,i)=>(game.desert?game.shrines.has(i):game.fair.stars.size>0)&&<g key={'lily'+i} transform={`translate(${x(p.x)+6},${z(p.z)+4})`}>
  <title>{game.lilies.solved.has(i)?'Rozkvetlá zahrada':'Zpívající lekníny'}</title>
  <path d="M-6 -4L0 0M0 5Q-6 4 -6 -3L-2 -1Q-2 -5 0 -7Q2 -5 2 -1L6 -3Q6 4 0 5Z" fill={game.lilies.solved.has(i)?'#ffdd66':'#ff92ba'} stroke="#314540" strokeWidth="1.1"/>
 </g>)}
 {large&&game.chimes.step<5&&<g transform={`translate(${x(game.chimes.target(game).x)},${z(game.chimes.target(game).z)})`}>
  <title>{game.chimes.step>0&&game.chimes.step<4?'Cinkův zvonek':'Lišáček Cink'}</title>
  <path d="M0 0L-12 9" stroke="#674622" strokeWidth="1.5"/>
  <path d="M-18 12Q-16 11 -16 8A4 4 0 0 1 -8 8Q-8 11 -6 12ZM-13 14h2" stroke="#543525" strokeWidth="1.4" fill="#ffdb64"/>
 </g>}
 {large&&landmarks(game).map((p,i)=><g key={'house'+i} transform={`translate(${x(p.x)} ${z(p.z)})`}>
  <title>Moje stavba</title><path d="M0 0L6 -8" stroke="#183831" strokeWidth="1.5"/>
  <path d="M1 -10L6 -13L11 -10V-5L6 -2L1 -5Z" fill="#ffda60" stroke="#153634" strokeWidth="1.3"/>
  <path d="M1 -10L6 -7L11 -10M6 -7V-2" stroke="#8c5122" fill="none"/>
 </g>)}
 {large&&!game.desert&&!game.living.rescued&&<g transform={`translate(${x(bank.x)} ${z(bank.z)})`}>
  <title>Zajíčci na ostrůvku</title>
  <path d="M0 0L-14 -14" stroke="#413857" strokeWidth="1.5"/>
  <g transform="translate(-16 -15)">
   <circle r="9" fill="#16415b" stroke="#ffda71" strokeWidth="2"/>
   <path fill="#fff3cd" d="M-4 -1Q-7 -8 -4 -7Q-2 -7 -1 -2H1Q2 -7 4 -7Q7 -8 4 -1A5 4 0 1 1 -4 -1Z"/>
   <circle cx="-2" cy="1" r=".8"/><circle cx="2" cy="1" r=".8"/>
  </g>
 </g>}
 <path d={`M${px},${pz}l-14 -26h28z`} fill="#fff4b4" opacity=".28" transform={`rotate(${-angle} ${px} ${pz})`}/><path d={`M${px},${pz-6}l-4 10 4 -2 4 2z`} fill="#fffde5" stroke="#255b4b" transform={`rotate(${game.player.yaw*180/Math.PI+180} ${px} ${pz})`}/><circle cx={x(game.player.x)} cy={z(game.player.z)} r={large?2:1.5} fill="#f9f5d7" stroke="#255b4b" strokeWidth="2"/>{large&&<><text x="100" y="355" textAnchor="middle">VSTUP DO SVĚTA</text><text x="100" y="12" textAnchor="middle">ZLATÝ POKLAD</text></>}</g></svg>;}
