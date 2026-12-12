import {CanvasTexture} from 'three';

export function halo(star=false){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d')!;
 ctx.translate(48,48);
 const glow=ctx.createRadialGradient(0,0,0,0,0,48);
 glow.addColorStop(0,'rgba(255,255,255,1)');
 glow.addColorStop(.24,'rgba(255,255,255,.52)');
 glow.addColorStop(.52,'rgba(255,255,255,.16)');
 glow.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=glow;
 ctx.fillRect(-48,-48,96,96);
 if(star){
  ctx.fillStyle='#fff';
  ctx.beginPath();
  ctx.moveTo(0,-45);
  ctx.quadraticCurveTo(3,-4,30,0);
  ctx.quadraticCurveTo(3,4,0,45);
  ctx.quadraticCurveTo(-3,4,-30,0);
  ctx.quadraticCurveTo(-3,-4,0,-45);
  ctx.fill();
 }
 return new CanvasTexture(canvas);
}

// The outer ring follows the original spell radius. Each petal frames a little star.
export function spellSigil(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d')!;
 ctx.translate(256,256);
 const wash=ctx.createRadialGradient(0,0,110,0,0,254);
 wash.addColorStop(0,'rgba(255,224,121,0)');
 wash.addColorStop(.8,'rgba(255,200,76,.32)');
 wash.addColorStop(1,'rgba(255,204,86,0)');
 ctx.fillStyle=wash;ctx.fillRect(-256,-256,512,512);
 ctx.shadowColor='#ffad36';
 ctx.shadowBlur=8;
 ctx.lineWidth=3;
 ctx.strokeStyle='#fff1a7';
 for(const r of [169,215,221]){
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
 }
 for(let i=0;i<16;i++){
  ctx.rotate(Math.PI/8);
  ctx.beginPath();ctx.moveTo(-33,166);ctx.quadraticCurveTo(-6,188,0,211);
  ctx.quadraticCurveTo(6,188,33,166);ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,205);ctx.lineTo(8,222);ctx.lineTo(0,247);ctx.lineTo(-8,222);
  ctx.fillStyle=i%2?'#9cfff1':'#fffce2';ctx.fill();
 }
 return new CanvasTexture(canvas);
}
