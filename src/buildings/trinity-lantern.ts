import type {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'

type Point=(angle:number,radius:number,y:number)=>Vector3
type Rod=(a:Vector3,b:Vector3,r:number,tint:number)=>void
type Ring=(bottom:number,top:number,r1:number,r2:number,tint:number)=>void
const white=0xf7f8f4,tau=2*Math.PI

// The 2024 photographs show different maintenance platforms on the two lights.
export function trinityLantern(batch:Detail,point:Point,rod:Rod,ring:Ring,north:boolean,
  deck:number,h:number,glass:number,rim:number,details:boolean){
  const sill=deck+1.2,head=h-(north?2.12:2.63),cap=head+.18
  if(!details){
    ring(deck,sill,glass,glass,white)
    // Slight variation in reflection between the narrow panes.
    for(let i=0;i<48;i++){
      const a=tau*i/48,b=tau*(i+1)/48
      batch.quad(point(a,glass,sill),point(a,glass,head),point(b,glass,head),point(b,glass,sill),
        [0x263647,0x314452,0x2b3b4c,0x36495b][Math.floor(i/2)%4])
    }
    ring(head,cap,glass+.15,glass+.15,white)
    const radius=north ? .36 : .76
    if(north){
      const rad=(j:number)=>(glass+.15)*Math.cos(j*1.41/8)
      const y=(j:number)=>cap+1.29*Math.sin(j*1.41/8)
      for(let j=0;j<8;j++)ring(y(j),y(j+1),rad(j),rad(j+1),white)
    }else ring(cap,cap+.06,glass+.15,radius,white)
    ring(north?h-.76:cap,h-.21,radius,radius,white)
    ring(h-.21,h-.14,radius+.07,radius+.07,white)
    ring(h-.14,h-.01,radius+.07,.012,white)
    return
  }
  // Helical glazing bars run across two diamond pitches without a mid-rail.
  for(let i=0;i<16;i++)for(const sign of [-1,1]){
    const at=(j:number)=>point(tau*(i+sign*j/4)/16,glass+.026,sill+(head-sill)*j/8)
    for(let j=0;j<8;j++)rod(at(j),at(j+1),.022,white)
  }
  for(const y of [deck+.17,sill-.09,head-.04])ring(y,y+.085,glass+.052,glass+.052,white)
  ring(deck-.31,deck-.06,rim+.015,rim+.015,0xd6c09e)
  function guard(radius:number,base:number,height:number,count:number){
    for(let i=0;i<count;i++){
      const a=i*tau/count,b=(i+1)*tau/count
      rod(point(a,radius,base),point(a,radius,base+height+.12),.032,white)
      for(const t of [.5,1])rod(point(a,radius,base+height*t),point(b,radius,base+height*t),.024,white)
    }
  }
  if(north){
    guard(1.06,h-.86,1.06,12)
    // Bent ladder uprights lead over the dome to the smaller upper guard.
    const nodes=[[2.52,deck],[2.52,cap],[2.36,h-1.15],[1.68,h-.37],[.97,h-.02]]
    const rail=(i:number,side:number)=>point(-.58+side*.29/nodes[i][0],nodes[i][0],nodes[i][1])
    for(let k=1;k<nodes.length;k++){
      const at=(side:number,t:number)=>rail(k-1,side).lerp(rail(k,side),t)
      for(const side of [-1,1])rod(at(side,0),at(side,1),.038,white)
      const n=Math.ceil(rail(k-1,1).distanceTo(rail(k,1))/.34)
      for(let j=0;j<n;j++)rod(at(-1,j/n),at(1,j/n),.023,white)
    }
    // Semi-circular hoops and longitudinal rails form the outer ladder cage.
    const cage=(j:number,y:number)=>{
      const angle=j*Math.PI/8,r=2.52+.47*Math.sin(angle)
      return point(-.58+.35*Math.cos(angle)/r,r,y)
    }
    for(let j=0;j<=8;j++){
      if(j%2===0)rod(cage(j,deck+1.51),cage(j,cap),.024,white)
      if(j<8)for(let i=0;i<5;i++){
        const y=deck+1.51+(cap-deck-1.51)*i/4
        rod(cage(j,y),cage(j+1,y),.029,white)
      }
    }
    // Broad pale diagonal visible across the landward glazing.
    const pane=(j:number,side:number)=>point(.86-.07*j+side*.32,glass+.016,sill+(head-sill)*j/10)
    for(let j=0;j<10;j++)for(let i=-2;i<2;i++){
      batch.quad(pane(j,i/2),pane(j+1,i/2),pane(j+1,(i+1)/2),pane(j,(i+1)/2),0xe4e8e7)
    }
  }else{
    guard(2.02,cap,1.04,12)
    for(const a of [0,2.1,4.2])rod(point(a,2,cap),point(a,2,h-.25),.025,white)
    for(let j=0;j<3;j++){
      const y=cap+.53+j*.61
      rod(point(-.18,.68,y),point(-.18,1.04,y),.23,white)
      rod(point(-.18,1.04,y),point(-.18,1.06,y),.16,0x889096)
    }
  }
}
