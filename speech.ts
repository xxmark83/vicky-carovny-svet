export function spokenText(text:string){return text.replace(/^(Vikoušek|Auri|Vlk):\s*/,'').replace(/\b10\b/g,'deset').replace(/\b3\b/g,'tři').replace(/\b13\b/g,'třináct');}
export function milestoneSpeech(sound:string,gems:number){return ['shrine','secret','win','boss','takeoff','story'].includes(sound)||sound==='gem'&&(gems===1||gems===10);}
