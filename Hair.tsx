import {useEffect,useMemo} from 'react';
import {BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,Vector3} from 'three';

type HairSection='scalp'|'bangs'|'top'|'middle'|'tip';
type Point=[number,number,number];
const amber=['#99502c','#ba7138','#ce904f','#a66034','#d29957'];

function makeHair(kind:HairSection){
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const steps=12,sides=9;
 function lock(points:Point[],width:number,depth:number,tone:string,taper=.76){
  const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
  const frames=curve.computeFrenetFrames(steps,false);
  const base=positions.length/3,shade=new Color(tone),color=new Color();
  for(let i=0;i<=steps;i++){
   const t=i/steps,center=curve.getPointAt(t);
   const envelope=.04+.96*Math.pow(Math.sin(Math.PI*t),.55)*(1-t*taper*.44);
   for(let j=0;j<sides;j++){
    const a=2*Math.PI*j/sides;
    const p=center.clone()
     .addScaledVector(frames.normals[i],Math.cos(a)*width*envelope)
     .addScaledVector(frames.binormals[i],Math.sin(a)*depth*envelope);
    positions.push(...p.toArray());
    const glint=Math.max(0,Math.cos(a+.4+t*.81))**8;
    color.copy(shade).multiplyScalar(.87+.19*Math.cos(a+.5)+.085*Math.sin(t*5)+.38*glint);
    colors.push(...color.toArray());
    if(i===steps)continue;
    const a0=base+i*sides+j,a1=base+i*sides+(j+1)%sides;
    indices.push(a0,a1,a1+sides,a0,a1+sides,a0+sides);
   }
  }
 }
 if(kind==='scalp'){
  for(let i=0;i<14;i++){
   const a=.79+i/13*(Math.PI*2-1.58),x=Math.sin(a),z=Math.cos(a);
   lock([[.07,.407,-.06],[x*.21,.365,z*.19],[x*.367,.15,z*.322],
    [x*.373,-.06,z*.312],[x*.313,-.245,z*.281]],.073,.054,amber[i%5]);
  }
 }else if(kind==='bangs'){
  for(let i=0;i<8;i++){
   const x=-.313+i*.084;
   const tipY=.104+Math.pow(Math.abs(x+.11),.85)*.26;
   lock([[x*.52+.06,.381,.13],[x*.84+.082,.294,.259],[x+.053,.21,.329],
    [x+.022,tipY,.336-Math.abs(x)*.20]],.071,.041,amber[(i+2)%5]);
  }
 }else{
  const tip=kind==='tip', middle=kind==='middle';
  const length=middle?.58:tip?.43:.59;
  for(let i=0;i<9;i++){
   const a=i/9*Math.PI*2,r=tip?.084:.113;
   const x=Math.sin(a)*r,z=Math.cos(a)*r;
   const bend=middle?.075:tip?-.035:-.035;
   lock([[x, .10,z],[x+bend,-length*.27,z-.047],
    [x*.86+bend,-length*.64,z-.076],[x*(tip?.16:.66),-length,z-.043]],.066,.062,amber[i%5],tip?1:.45);
  }
 }
 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 return geometry;
}

export function HairLocks({kind}:{kind:HairSection}){
 const geometry=useMemo(()=>makeHair(kind),[kind]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry} castShadow>
  <meshStandardMaterial vertexColors roughness={.66}/>
 </mesh>;
}
