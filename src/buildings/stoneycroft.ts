import type {Part} from './village.ts'
import type {Face} from './facades.ts'
import {rearDrop} from './cottage-roofs.ts'

// Landmark Trust 2018 plan (778 × 554, north down). Register the south
// wall to the surveyed frontage and use one scale for both axes.
function plan(x:number,y:number):[number,number]{
  const east=(720-x)/482,north=(y-60)/482
  return [12.2+10.2*east-2.4*north,24.4-2.4*east-10.2*north]
}

const valley=143.55,rearEave=142.39
export function stoneyParts(p:Part):Part|Part[]{
  if(p.name==='Stoneycroft')return {...p,rise:1.55,
    points:[plan(720,312),plan(238,312),plan(238,60),plan(720,60)]}
  if(p.name==='Stoneycroft rear')return {...p,eave:rearEave,rise:valley+rearDrop-rearEave,
    points:[plan(238,312),plan(720,312),plan(720,494),plan(238,494)]}
  if(p.name!=='Stoneycroft porch')return p
  // Continuous lean-to plane, stepped back at the lobby door.
  const bath={...p,points:[plan(238,422),plan(238,258),plan(115,258),plan(115,422)]}
  const rise=p.rise*(238-154)/(238-115)
  const lobby={...p,name:'Stoneycroft lobby',rise,eave:p.eave+p.rise-rise,
    points:[plan(238,494),plan(238,422),plan(154,422),plan(154,494)]}
  return [bath,lobby]
}

export const frontBays=[
  {u:(720-615)/482,width:1.18,depth:.18},
  {u:(720-478)/482,width:1.02,depth:.36},
  {u:(720-344)/482,width:1.18,depth:.18}
]
const white=0xf5f5ec,render=0xf3f1e9,iron=0x333939

// Painted joinery without projecting stone heads.
export function cottageWindow(f:Face,x:number,y:number,w:number,h:number,cols:number,rows:number,vent=false){
  f.panel(x,y,w,h,.038,white,.035)
  f.panel(x,y+.06,w-.12,h-.12,.046,0x374451)
  for(let i=1;i<cols;i++)f.panel(x+w*(i/cols-.5),y,.049,h,.071,white,.028)
  for(let i=1;i<rows;i++)f.panel(x,y+h*i/rows-.026,w,.052,.08,white,.035)
  if(vent)f.panel(x,y+h*.68,w/3,.045,.08,white,.035)
  f.panel(x,y-.086,w+.15,.098,.16,white,.17)
}

export function stoneyFront(f:Face){
  const l=f.length,h=f.height
  let edge=0
  for(const [i,{u,width:w,depth}] of frontBays.entries()){
    const x=l*u,left=x-w/2,right=x+w/2
    const door=i===1,y=door?f.groundAt(x)+.19:.96,top=door?y+2.16:2.76
    f.panel((edge+left)/2,-1.8,left-edge,h+1.8,.012,render)
    // The granite tread already fills the door reveal up to the threshold.
    if(!door)f.panel(x,-1.8,w,y+1.8,.012,render,depth+.015)
    f.panel(x,top,w,h-top,.012,render,depth+.015)
    for(const sign of [-1,1]){
      const at=(v:number,z:number)=>f.at(x+sign*w/2,v,z)
      if(sign>0)f.batch.quad(at(y,.012),at(top,.012),at(top,-depth),at(y,-depth),0xdedbd1)
      else f.batch.quad(at(y,-depth),at(top,-depth),at(top,.012),at(y,.012),render)
    }
    edge=right
    const z=-depth+.022
    if(door){
      f.panel(x,y,w,top-y,z,0x534f44)
      for(let j=0;j<8;j++)f.panel(x+(j-3.5)*w/8,y+.02,w/8-.009,top-y-.04,z+.01,0x968f79)
      f.disk(x-.36,y+1.02,.047,z+.058,0xbda056)
      for(let j=0;j<2;j++)f.panel(x,y-.48,1.19-j*.1,.35+j*.13,.56-j*.29,0x998f7f,.93-j*.29)
    }else{
      f.panel(x,y,w,top-y,z,white)
      f.panel(x,y+.07,w-.14,top-y-.14,z+.01,i===0?0x263342:0x52606b)
      f.panel(x,y+.06,.032,top-y-.12,z+.03,white)
      f.panel(x,y+.86,w,.075,z+.05,white,.04)
      f.panel(x,y-.09,w+.12,.11,.13,white,.32)
    }
  }
  f.panel((edge+l)/2,-1.8,l-edge,h+1.8,.012,render)
  f.panel(l*.22,.083,.176,.126,.027,0x43403b)
  f.panel(l/2,h-.17,l+.11,.17,.139,0x67665e,.16)
  f.panel(l/2,h-.079,l+.28,.095,.223,iron,.116)
  f.panel(l-.116,-.52,.079,h+.388,.122,iron,.098)
  f.panel(l-.116,h-.172,.079,.084,.212,iron,.146)
}

// Hollow buff chimney pot with a rolled rim on the western stack.
export function westPot(f:Face,x:number,y:number){
  const rings=[[.135,0],[.111,.242],[.137,.252],[.137,.294],[.087,.294],[.087,.21]]
  for(let i=0;i<16;i++){
    const point=(j:number,k:number)=>{
      const [radius,height]=rings[j],angle=k*Math.PI/8
      return f.at(x+radius*Math.cos(angle),y+height,radius*Math.sin(angle))
    }
    for(let j=0;j<rings.length-1;j++){
      f.batch.quad(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),j===4?iron:0xe0bc7d)
    }
    f.batch.tri(point(5,i+1),point(5,i),f.at(x,y+.21,0),iron)
  }
}
