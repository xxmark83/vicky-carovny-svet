// Original little paper landscapes. All layers share a single SVG viewport.
function Animal({id,joy}:{id:number;joy:boolean}){
 const long=id===5,camel=id===7,fox=id===8,cat=id===6,point=fox||cat||id===10;
 const panda=id===1,pig=id===3,cow=id===0,sheep=id===4;
 const fur=['#fff5dc','#fffdf2','#54cfef','#ffa4ab','#875643','#dfaa74','#ee9346','#ecaa58','#f7bd78','#228674','#93b3cc'][id];
 const dark='#34233c',cream='#fff0ce';
 return <g transform={'translate(200 '+(long?94:83)+')'}>
  <ellipse rx="48" ry="37" cy="50" fill={fur} stroke={dark} strokeWidth="3"/>
  {id===10&&<path d="M-42 32Q0 45 42 32L39 49Q0 58-39 49Z" fill="#ec538f" stroke={dark} strokeWidth="3"/>}
  {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
   {cow&&<path d="M23-29Q42-28 43-46Q54-17 26-11Z" fill="#ffdd8f" stroke={dark} strokeWidth="3"/>}
   {point?<g transform={fox?'scale(1 1.24)':''}><path d="M16-21Q46-60 49-46L40 0Z" fill={fur} stroke={dark} strokeWidth="3"/><path d="M25-20L43-40 38-9Z" fill="#ff9991"/></g>:
    long?<g transform="rotate(13 23 -16)"><ellipse rx="12.5" ry="36" cx="21" cy="-47" fill={fur} stroke={dark} strokeWidth="3"/><ellipse rx="6" ry="28" cx="21" cy="-48" fill="#ffb5ab"/></g>:
    <g transform={panda||camel?'translate(33 -26)':'translate(42 -12) rotate(63)'}>
     <ellipse rx={camel?10:17} ry={panda||camel?17:23} fill={panda?dark:fur} stroke={dark} strokeWidth="3"/>
     {!panda&&<ellipse rx={camel?5:10} ry={camel?10:14} fill="#fb857e"/>}
    </g>}
  </g>)}
  <path d="M-45 3Q-46-34-5-35H5Q46-34 45 3C52 47-52 47-45 3Z" fill={fur} stroke={dark} strokeWidth="3"/>
  {point&&<path d="M0 12Q18-13 44 1L49 13 41 12 41 17Q0 54-41 17L-41 12-49 13-44 1Q-18-13 0 12" fill={cream}/>}
  {cow&&<path d="M-38-16Q-15-40 0-32C-13-24 5 16-38 10Z" fill="#67463e"/>}
  {cat&&<path fill="#ba532c" d="M-20-30 -10-15-11-33ZM-6-34 0-14 6-34ZM12-33 10-15 20-30Z"/>}
  {sheep&&<path stroke={dark} strokeWidth="3" fill="#fff5df" d="M-43-13Q-57-32-37-35Q-36-54-16-47Q0-60 14-48Q38-52 38-35Q55-30 43-13Q34-5 25-13Q9-6 0-15Q-10-6-25-13Q-37-3-43-13"/>}
  {camel&&<path d="M-21-26 Q-4-55 2-36Q21-48 21-27" fill="#c4763b"/>}
  {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
   {panda&&<ellipse cx="22" cy="0" rx="14" ry="17" transform="rotate(-27 22 0)" fill="#332f47"/>}
   <ellipse cx="31" cy="12" rx="8" ry="4" fill="#f88586" opacity=".8"/>
   {joy?<path d="M13 3Q20-7 27 3" fill="none" stroke={panda?'white':dark} strokeLinecap="round" strokeWidth="4"/>:
    <g><ellipse cx="20" cy="0" rx="6" ry="8" fill={dark} stroke={panda?'#fdfaf4':'none'} strokeWidth="1.5"/><circle cx="18" cy="-3" r="2.4" fill="white"/></g>}
   {(cat||long)&&<path d="M23 14L52 10M24 18L50 22" fill="none" stroke={dark} strokeWidth="1.8" strokeLinecap="round"/>}
  </g>)}
  {pig||cow?<g><ellipse rx="20" ry="12" cy="15" fill="#ff9596" stroke={dark} strokeWidth="2.5"/>{[-7,7].map(x=><ellipse key={x} cx={x} cy="15" rx="3" ry="4.5" fill="#963748"/>)}</g>:
   <g><ellipse rx={camel?25:17} ry={camel?14:11} cy="17" fill={cream}/><path d="M-7 10Q-7 7 0 7Q7 7 7 10Q0 21-7 10" fill={cat?'#e26f75':dark}/>
   <path d="M-9 19Q-4 24 0 17Q4 24 9 19" stroke={dark} strokeWidth="2.5" strokeLinecap="round" fill="none"/></g>}
 </g>;
}
function Blossom({x,y,scale}:{x:number;y:number;scale:number}){
 return <g transform={'translate('+x+' '+y+') scale('+scale+')'}>
  <path d="M0 60V0M0 39Q-19 41-22 23Q-6 23 0 39M0 33Q17 31 16 15Q3 18 0 33" fill="#73bc53" stroke="#286847" strokeWidth="3"/>
  {[0,72,144,216,288].map(a=><ellipse key={a} transform={'rotate('+a+')'} cy="-13" rx="9" ry="12" fill={x%2?'#fff5d5':'#ff829e'}/>)}
  <circle r="10" fill="#ffca48"/><circle cx="-3" cy="-4" r="3" fill="#ffed99"/>
 </g>;
}
function Insect({beetle}:{beetle:boolean}){
 return <g transform="translate(200 66)" stroke="#242144" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
  {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
   <path d="M5-19Q7-36 17-39" fill="none"/><circle cx="17" cy="-39" r="3" fill="#ffb953"/>
   {beetle?<path d="M21-4L38-19 40-30M24 8H48M22 18L40 28 41 40" fill="none" strokeWidth="6"/>:
    <g><path d="M5 8Q28-74 65-42Q81-17 46 5Q64 37 40 42Q22 51 5 8Z" fill="#ff9952"/>
     <path d="M9 10Q26-20 46 5" fill="#ffe44b"/><circle cx="49" cy="-23" r="10" fill="#ffe593"/><circle cx="34" cy="22" r="8" fill="#fff3ca"/></g>}
  </g>)}
  <ellipse rx={beetle?31:9} ry="32" cy="10" fill={beetle?'#29b2a1':'#4d315a'}/>
  {beetle&&<path d="M0-12V40M-27-5Q0 2 27-5" fill="none"/>}
  <circle r="16" cy="-16" fill="#32274b"/>
  {[-6,6].map(x=><circle key={x} cx={x} cy="-17" r="3.4" stroke="none" fill="#fff"/>)}
 </g>;
}
export function NatureArt({id,desert,joy}:{id:number;desert:boolean;joy:boolean}){
 const sand=id===7||id===8||id===9||id===14||id===16||desert&&(id===10||id===12);
 return <svg className={'nature-art'+(joy?' celebrate':'')} viewBox="0 0 400 148" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
   <linearGradient id="skyTrail" x1="0" x2="0" y1="0" y2="1">
    <stop stopColor={sand?'#ad76bc':'#399cbc'}/><stop offset="1" stopColor={sand?'#ffe392':'#c3f5d6'}/>
   </linearGradient>
  </defs>
  <rect width="400" height="148" fill="url(#skyTrail)"/>
  <circle cx="312" cy="38" r="34" fill="#fff2b0" opacity=".23"/>
  <circle cx="312" cy="38" r="23" fill="#fff1a9"/>
  <path d="M27 32Q25 23 39 24C36 7 71 4 72 22Q95 19 96 32ZM220 26Q221 17 232 19C232 3 260 3 261 18Q279 14 279 26Z" fill="#fff6de" opacity=".76"/>
  {sand?<g>
   <path d="M0 85Q80 13 184 68T400 46V148H0Z" fill="#ffca75"/>
   <path d="M400 49Q329 118 196 85T0 106V148H400Z" fill="#e99155"/>
   <path d="M0 82Q84 47 175 96T400 82V148H0Z" fill="#ffdf91"/>
   {[83,295].map(x=><g key={x} transform={'translate('+x+' 111)'}>
    <path d="M0 0Q-3-31 13-52" stroke="#7b413b" fill="none" strokeWidth="9"/>
    <path d="M13-51Q-20-66-29-34Q-10-48 13-51Q-9-33 6-17Q10-36 16-48Q45-45 48-26Q51-53 20-54Q40-62 41-69Q19-75 13-57Q-9-81-23-61Q-4-65 13-51" fill="#237861"/>
   </g>)}
  </g>:<g>
   <path d="M0 67L71 32 132 82 210 8 250 51 274 34 394 101H0Z" fill="#6486a4"/>
   <path d="M169 47L210 8 245 46 219 35 212 43 198 30Z" fill="#fff5df"/>
   <path d="M0 66Q117 30 180 78T400 47V148H0Z" fill="#378c76"/>
   <path d="M0 79Q78 116 238 78T400 85V148H0Z" fill="#75ba68"/>
   {[10,52,101,313,351,398].map((x,i)=><path key={x} fill={i%2?'#196054':'#174e50'} transform={'translate('+x+' '+(125-i%3*12)+') scale('+(i%2?.92:.65)+')'} d="M0-100 24-59H15L33-31H22L45 2H-45L-22-31H-33L-15-59H-24Z"/>)}
  </g>}
  {(id===13||id===14||id===15||id===2)&&<g>
   {id===13&&<><path d="M111 73L131 48H246L276 118H112Z" fill="#505e7e"/><path d="M139 50H234L253 116H125Z" fill="#89eaff"/><path d="M152 50L144 103M181 57V85M219 50L225 98" fill="none" stroke="#eafff8" strokeWidth="6" strokeLinecap="round"/></>}
   <ellipse cx="200" cy="115" rx="115" ry="21" fill="#36b6cf" stroke="#a2efe0" strokeWidth="4"/>
   <path d="M124 111H159M198 124H231M245 110H269" stroke="white" opacity=".8" strokeLinecap="round" strokeWidth="3"/>
   {id===2&&<path d="M200 14Q135 102 200 102Q265 102 200 14" stroke="#1b6387" strokeWidth="3" fill="#48dcfb"/>}
  </g>}
  <g className="nature-friend">
   {id===9||id===12?<Insect beetle={id===9}/>:id<=10&&id!==2?<Animal id={id} joy={joy}/>:id===11?<Blossom x={200} y={65} scale={1.4}/>:null}
  </g>
  <path d="M0 103Q84 117 174 126T400 98V148H0Z" fill={sand?'#cd734a':'#236557'}/>
  <path d="M0 120Q85 147 207 130T400 116V148H0Z" fill={sand?'#fabc5e':'#41854d'}/>
  {(!sand||id===14)&&[24,55,80,312,343,374].map((x,i)=><Blossom key={x} x={x} y={116+i%3*9} scale={.65-i%3*.1}/>)}
  {joy&&[95,142,268,318].map((x,i)=><path key={x} fill="#ffed74" stroke="#fff5ce" strokeWidth="2" transform={'translate('+x+' '+(41+i%2*34)+')'} d="M0-12 4-4 12 0 4 4 0 12-4 4-12 0-4-4Z"/>)}
 </svg>;
}
