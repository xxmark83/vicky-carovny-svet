export type CharacterKind='vicky'|'chicken'|'marek';
export const CHARACTER_SAVE='vikousek-character-v1';
export function characterKind(value:unknown):CharacterKind{
 return value==='chicken'||value==='marek'?value:'vicky';
}
export const heroName={vicky:'Vikoušek',chicken:'Slepice',marek:'Marek'};
export const vocative={vicky:'Vikoušku',chicken:'Slepičko',marek:'Marku'};
export const team=(who:CharacterKind)=>heroName[who].toUpperCase()+(who==='marek'?' A JEHO':' A JEJÍ')+' VĚRNÝ VLK';
// Leave the original dialogue keys intact for lip sync and recorded clips.
export function heroLine(who:CharacterKind,text:string){
 if(who==='vicky')return text;
 const line=text.replaceAll('VIKOUŠEK A JEJÍ VĚRNÝ VLK',team(who))
  .replaceAll('Vikoušku',vocative[who]).replaceAll('Vikoušek',heroName[who]);
 return who==='marek'?line.replaceAll('a její vlk','a jeho vlk').replaceAll('Připravená','Připravený')
  .replaceAll('svou hrdinku','svého hrdinu').replaceAll('naše hrdinka','náš hrdina').replace(/(dokázal|vrátil|otevřel)a jsi/gi,'$1 jsi'):line;
}
