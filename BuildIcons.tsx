export function ToyBlocks(){
 return <svg className="toy-blocks" viewBox="0 0 56 50" fill="none" aria-hidden="true">
  <ellipse cx="28" cy="42" rx="25" ry="5" fill="#84401b" opacity=".23"/>
  {[[4,22,'#ffb549','#ffdd67','#bc6124'],[27,22,'#22c0af','#76fcbb','#188278'],[15,5,'#ff6a74','#ffb68f','#c23854']].map(([x,y,lid,top,side],i)=>
   <g key={i} transform={'translate('+x+' '+y+')'} stroke="#723820" strokeWidth="1.6" strokeLinejoin="round">
    <path d="M1 6 12 1 23 6 12 11Z" fill={String(top)}/><path d="M1 6 12 11V23L1 18Z" fill={String(lid)}/>
    <path d="M12 11 23 6V18L12 23Z" fill={String(side)}/><path d="M4 10V14M6 5 12 2.8" stroke="#fff9cd" strokeWidth="2" strokeLinecap="round"/>
   </g>)}
  <path d="M45 2 47 8 53 10 47 12 45 18 43 12 37 10 43 8Z" fill="#fffdd5" stroke="#a05628"/>
 </svg>;
}
export function ToyPick(){
 return <svg viewBox="0 0 44 44" className="toy-pick" aria-hidden="true" stroke="#482637" strokeWidth="2.2" strokeLinejoin="round">
  <path d="M4 36 29 10 35 15 9 41H4Z" fill="#bf7737"/><path d="M6 36 30 12" stroke="#ffd274" strokeWidth="3"/>
  <path d="M9 5Q19 2 28 8L37 17Q42 26 39 36L29 21 22 15Z" fill="#53d6da"/>
  <path d="M14 6 25 9 35 19 39 29" stroke="#c3ffed" strokeWidth="2.8" fill="none"/>
  <path d="M23 13 30 6 38 14 31 21Z" fill="#ffc33b"/><path d="M26 13 30 9 34 13" stroke="#fff4b6" fill="none"/>
  <path d="M8 14 10 19 15 21 10 23 8 28 6 23 1 21 6 19Z" fill="#ffe572" strokeWidth="1"/>
 </svg>;
}
export function FirstBlockHand(){
 return <div id="first-block-hand" aria-hidden="true"><svg viewBox="0 0 48 52">
  <path d="M4 9 1 7M10 5V1M15 7 19 4" stroke="#fff4a8" strokeWidth="3.5" strokeLinecap="round"/>
  <path d="M12 33 6 15Q5 8 12 10L20 24Q21 17 27 21Q30 16 35 21Q40 17 43 25L45 31Q46 40 38 44L25 49Q17 50 12 44L3 36Q-1 29 6 29Z" fill="#fff9e7" stroke="#60381f" strokeWidth="2.3" strokeLinejoin="round"/>
  <path d="M22 49 40 42" stroke="#ffb02c" strokeWidth="6" strokeLinecap="round"/>
 </svg></div>;
}

export function DepthMeter({depth}:{depth:number}){
 return <span className="depth-meter" role="img" aria-label={'Hloubka '+depth+' ze 3'}>
  {[1,2,3].map(d=><i key={d} className={depth>=d?'dug':''}/>)}<span aria-hidden="true">{depth===3?'🌈':'✦'}</span>
 </span>;
}
