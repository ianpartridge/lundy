import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const main='Upper east shed',north='Upper east extension',south='Upper south extension'
const edge=0x979c9e,shadow=0x303638,frame=0x454d51
const matches=(p:Part)=>p.name===main||p.name===north||p.name===south

export function eastWall(f:Face,p:Part,i:number,_reverse:boolean):boolean{
  if(!matches(p))return false
  const long=p.name===main,gable=i%2===1,l=f.length,h=f.height
  const y=Math.min(...(f.grade??[0]))-.55
  const top=(x:number)=>h+(gable?p.rise*(1-Math.abs(2*x/l-1)):0)
  const colour=long?0x727980:0xb5bdbe,plinth=long?1.08:.89
  f.panel(l/2,y,l,plinth-y,.026,0x938e83)
  f.panel(l/2,plinth,l,h-plinth,.026,colour)
  if(gable)f.batch.tri(f.at(0,h,.026),f.at(l,h,.026),f.at(l/2,h+p.rise,.026),colour)
  f.panel(l/2,plinth-.055,l,.075,.064,frame,.05)
  const count=Math.ceil(l/.28)
  for(let k=1;k<count;k++){
    const x=l*k/count
    f.panel(x,plinth,.026,top(x)-plinth,.039,long?frame:edge)
  }
  const spans=long&&!gable?8:1
  for(let k=0;k<=spans;k++){
    const x=.05+(l-.1)*k/spans
    f.panel(x,y,.093,h-y,.073,edge,.054)
  }
  if(!gable){
    f.panel(l/2,h-.13,l+.16,.148,.163,frame,.19)
    for(const x of [.15,l-.15])f.panel(x,y,.094,h-y-.13,.156,frame,.102)
  }
  // Two paths cross the verge to the long west side, a quarter of
  // the way in from each end. The openings and louvres are inferred.
  const door=(x:number,w:number)=>{
    const foot=f.groundAt(x)-.28,head=Math.min(h-.21,foot+2.46)
    f.panel(x,foot,w+.16,head-foot+.08,.092,shadow,.06)
    f.panel(x,foot,w,head-foot,.105,0x485855)
    for(let j=1;j<8;j++)f.panel(x-w/2+w*j/8,foot,.021,head-foot,.12,shadow)
    f.panel(x,head,w+.31,.086,.2,edge,.14)
    f.panel(x+w*.38,foot+1.18,.047,.21,.158,edge,.051)
  }
  if(long&&i===2){
    for(const t of [.25,.75])door(l*t,1.27)
    for(const t of [.125,.375,.625,.875]){
      f.panel(l*t,h-.82,1.42,.54,.086,shadow)
      for(let j=0;j<6;j++)f.panel(l*t,h-.8+j*.086,1.41,.039,.118,edge,.056)
    }
  }
  if(!long&&i===2)door(l*(p.name===north?.43:.68),1.35)
  return true
}

export function eastRoof(f:Face,p:Part,corners:Vector3[]):boolean{
  if(!matches(p))return false
  const [a,b,c,d]=corners,long=p.name===main
  const at=(u:number,v:number,lift:number)=>a.clone().lerp(d,v).lerp(b.clone().lerp(c,v),u)
    .setY(p.eave+p.rise*(1-Math.abs(2*v-1))+lift)
  const patch=(s:number,t:number,l:number,r:number,y:number,colour:number)=>{
    f.batch.quad(at(s,l,y),at(s,r,y),at(t,r,y),at(t,l,y),colour)
  }
  const n=long?40:9
  for(const side of [0,.5]){
    const sheet=long?[0x929fb0,0x96a2b2,0x93a0b1]:[0xdce2ec,0xe1e6ed,0xd6dde6]
    for(let j=0;j<n;j++){
      patch(j/n,(j+1)/n,side,side+.5,.044,sheet[j%3])
      patch(j/n,(j+.043)/n,side,side+.5,.065,long?0x788392:0xb8c2ce)
    }
    patch(0,1,side===0?.477:.5,side===0?.5:.523,.072,long?0x8a97a6:0xb8bec3)
  }
  if(!long)return true

  // 2023 orthophoto: three east stacks, a fourth on the opposite
  // pitch in the centre, two smaller fittings on the west pitch.
  for(const [u,v,r] of [[.24,.30,.337],[.49,.30,.337],[.745,.30,.337],
    [.50,.59,.337],[.245,.65,.115],[.75,.65,.115]]){
    const du=r*1.45/f.length,dv=r*1.45/8
    patch(u-du,u+du,v-dv,v+dv,.087,0xc0c6ce)
    const centre=at(u,v,0),height=r*2.05
    const point=(j:number,y:number,radius:number)=>{
      const t=j*Math.PI/8
      return centre.clone().set(centre.x+radius*Math.cos(t),centre.y+y,centre.z+radius*Math.sin(t))
    }
    for(let j=0;j<16;j++){
      const low=point(j,-.09,r),high=point(j,height,r),next=point(j+1,height,r)
      f.batch.quad(low,high,next,point(j+1,-.09,r),0x4a5057)
      const inner=point(j,height,r*.8),other=point(j+1,height,r*.8)
      f.batch.quad(high,inner,other,next,edge)
      f.batch.tri(inner,point(j,height,0),other,0x191c20)
    }
  }
  return true
}
