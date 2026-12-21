import type {Vector3} from 'three/webgpu'
import type {Part} from './village.ts'
import type {Face} from './facades.ts'

const red='Garden shed',grey='Garden south shed'
const trim=0xbebcaf,iron=0x434949

// The 2023 aerial shows a pale rim on the rust roof and a narrow ridge on
// the smaller grey roof. The weatherboarding and entrances are inferred.
export function gardenWall(f:Face,p:Part,i:number,_reverse:boolean):boolean{
  if(p.name!==red&&p.name!==grey)return false
  const south=p.name===grey,l=f.length,m=l/2,h=f.height
  const base=Math.min(...(f.grade??[0]))-.46
  const gable=south&&i%2===1
  const tint=south?[0x72685b,0x776d60,0x70675c]:[0x8c8981,0x949187,0x918f85]
  f.panel(m,base,l,h-base,.018,0x453f39)
  const plinth=south ? .14:.27
  f.panel(m,base,l,plinth-base,.055,0x888479)
  // Overlapping boards stop at the two raking verges.
  const rows=Math.ceil((h+p.rise-plinth)/.149)
  const dy=(h+p.rise-plinth)/rows
  for(let j=0;j<rows;j++){
    const y=plinth+j*dy
    if(!gable&&y>=h)break
    const inset=(z:number)=>gable?Math.max(0,z-h)*m/p.rise:0
    const top=Math.min(y+dy-.011,h+(gable?p.rise:0))
    if(top<=y)continue
    const low=inset(y),high=inset(top)
    f.batch.quad(f.at(low,y,.052),f.at(l-low,y,.052),
      f.at(l-high,top,.029),f.at(high,top,.029),tint[(j+i)%3])
  }
  for(const x of [.058,l-.058])f.panel(x,plinth,.115,h-plinth,.092,trim,.068)
  if(gable){
    for(const x of [0,m]){
      const y=x===0?h:h+p.rise,z=x===0?h+p.rise:h
      f.batch.quad(f.at(x,y-.115,.112),f.at(x+m,z-.115,.112),
        f.at(x+m,z+.027,.112),f.at(x,y+.027,.112),trim)
    }
  }else{
    f.panel(m,h-.123,l+.22,.156,.114,trim,.15)
    if(i===2||south){
      f.panel(m,h-.12,l+.19,.087,.176,iron,.086)
      const x=l-.22
      f.panel(x,base,.077,h-base-.116,.161,iron,.076)
      for(const y of [plinth+.1,h-.32])f.panel(x,y,.106,.044,.182,0x777a76,.122)
    }
  }
  // Keep the east gable door narrow enough to clear the low eaves.
  if(i!==(south?1:2))return true
  const x=south?m:l*.56,y=f.groundAt(x)-.19,w=south ? .91:1.32
  const head=south?h+p.rise*.49:h-.34
  f.panel(x,y,w+.12,head-y,.078,0x292826)
  for(const side of [-1,1])f.panel(x+side*(w/2+.042),y,.094,head-y,.136,trim,.089)
  f.panel(x,head,w+.185,.091,.143,trim,.096)
  const count=south?7:10
  for(let j=0;j<count;j++){
    const pos=x+w*((j+.5)/count-.5)
    f.panel(pos,y,w/count-.012,head-y-.024,.099,j%2?0x52605b:0x576661)
  }
  for(const side of south?[-1]:[-1,1]){
    for(const level of [head-.225,head-1.36]){
      f.panel(x+side*(w/2-.143),level,.324,.044,.143,iron,.028)
      f.panel(x+side*w/2,level-.04,.036,.13,.162,iron,.032)
    }
  }
  f.panel(x+(south ? .318:0),head-.94,.168,.05,.17,0xada89c,.07)
  return true
}

export function gardenRoof(f:Face,p:Part,corners:Vector3[]):boolean{
  if(p.name!==red&&p.name!==grey)return false
  const [a,b,c,d]=corners
  const point=(s:number,t:number,lift:number)=>a.clone().lerp(b,s)
    .lerp(d.clone().lerp(c,s),t).setY(p.eave+p.rise*(1-Math.abs(2*t-1))+lift)
  const sheet=(u:number,v:number,t:number,z:number,h:number,colour:number)=>{
    f.batch.quad(point(u,t,h),point(u,z,h),point(v,z,h),point(v,t,h),colour)
  }
  if(p.name===red){
    for(let j=0;j<6;j++){
      const u=j/6
      sheet(u,u+1/6,0,1,.04,[0xc38979,0xbe8172,0xc58677][j%3])
      sheet(u,u+.009,0,1,.052,0x9c5c4b)
    }
    for(const x of [-.026,.974])sheet(x,x+.052,-.032,1.032,.064,trim)
    for(const y of [-.032,.966])sheet(.026,.974,y,y+.066,.064,trim)
  }else{
    for(const [start,end] of [[-.024,.5],[.5,1.024]]){
      for(let j=0;j<5;j++){
        const u=j*.21-.025
        sheet(u,u+.21,start,end,.046,[0xa2adbf,0xa8b3c2,0xabb7c6][j%3])
        sheet(u,u+.009,start,end,.061,0x8b8987)
      }
      for(const x of [-.029,.994])sheet(x,x+.035,start,end,.069,trim)
    }
    f.panel(f.length/2,f.height+p.rise-.053,f.length+.226,.124,.083,0xc6c4bd,.166)
  }
  return true
}
