// Input comes from the existing cooldown. These values never feed back into combat.
export function spellMotion(cooldown:number,reduced:boolean){
 const age=12-cooldown;
 if(age<0||age>=2)return null;
 const fade=Math.min(1,(2-age)*1.6);
 return {age,radius:1+4*age,opacity:fade*(reduced?.36:.84),turn:reduced?0:age*.46};
}
export function sparkleEnvelope(age:number){
 if(age<0||age>=1.35)return 0;
 return Math.min(1,age*8)*(1-age/1.35)**1.35;
}
