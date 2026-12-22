import {raisedDeck} from './station-roofs.ts'
import type {Face} from './facades.ts'

const chalk=0xf3f5f4,metal=0x393d42,paint=0x328568

// The two flat roofs have different equipment patterns in the 2023 aerial.
export function engineRoof(f:Face,north:boolean){
  const h=f.height
  if(!north){
    // A pair of low, dark rectangular lights looking towards the headland.
    for(const x of [f.length*.31,f.length*.65]){
      f.panel(x,h,2.63,.29,-2.91,0xd0d0cd,1.78)
      f.panel(x,h+.29,2.61,.065,-2.92,metal,1.76)
      for(let j=-2;j<=2;j++)f.panel(x+j*.51,h+.355,.49,.014,-2.95,0x575962,1.7)
    }
    return
  }
  const round=(x:number,z:number,r:number,y:number,height:number,colour:number)=>{
    const at=(j:number,t:number)=>f.at(x+r*Math.cos(j*Math.PI/16),y+t,z+r*Math.sin(j*Math.PI/16))
    for(let j=0;j<32;j++){
      f.batch.quad(at(j,0),at(j,height),at(j+1,height),at(j+1,0),colour)
      f.batch.tri(f.at(x,y+height,z),at(j+1,height),at(j,height),colour)
    }
  }
  // Viewed from the sea, the raised deck stops short of the east edge.
  const span=f.length-2.67
  f.panel(f.length-span/2,h,span,.44,-.14,chalk,7.46)
  const left=f.length-span+.115,right=f.length-.115
  raisedDeck(f.batch,[f.at(left,h+.44,-7.47),f.at(right,h+.44,-7.47),
    f.at(right,h+.44,-.25),f.at(left,h+.44,-.25)])
  f.panel(2.64,h,.23,.55,-.04,chalk,7.58)
  const x=f.length-5.2
  round(x,-.52,1.92,h+.28,.73,chalk)
  round(x,-.52,1.76,h+1.01,.075,metal)
  for(const z of [-4.32,-6.31]){
    round(5.27,z,.51,h+.46,.2,chalk)
    round(5.27,z,.47,h+.66,.09,metal)
  }
  f.panel(x+1.58,h+.46,1.29,.18,-3.29,metal,1.06)
}

// East boundary wall starts at the two green-capped gateposts and steps
// down from the accommodation courtyard to the lower engine terrace.
export function northCourt(f:Face){
  const l=f.length
  for(const z of [.17,2.39]){
    f.panel(-3.37,-1.6,.63,3.14,z+.31,chalk,.62)
    f.panel(-3.37,1.54,.77,.1,z+.38,paint,.76)
    const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>f.at(-3.37+a*.38,1.64,z+b*.38))
    corners.forEach((v,i)=>f.batch.tri(v,corners[(i+1)%4],f.at(-3.37,1.85,z),paint))
  }
  for(const [a,b,start,end] of [[-3.1,l+1,1.24,1.24],[l+1,l+8,.15,-1.43],[l+8,l+20,-1.43,-1.43]]){
    const count=Math.ceil((b-a)/.89),step=(b-a)/count
    for(let j=0;j<count;j++){
      const x=a+step*(j+.5),top=start+(end-start)*(j+.5)/count
      f.panel(x,-4.6,step,4.6+top,2.61,0x75736d,.52)
      f.panel(x,top,step-.01,.11,2.65,0xaaa69c,.6)
    }
  }
  for(const x of [.2,l-.22]){
    f.panel(x,-.2,.11,f.height,.174,metal,.12)
    f.panel(x,f.height-.64,.18,.26,.205,metal,.16)
  }
  for(const x of [.95,1.6]){
    f.panel(x,-.15,.6,2.22,.55,chalk,.55)
    f.panel(x,2.07,.65,.07,.61,0xc6c9cd,.63)
  }
}
