import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const steel=0x626662,edge=0x97978e,shadow=0x303533
const main='North barn',annex='North barn porch'

// The track runs past the east elevation into the apron to the south.
// Cladding, bay spacing and access are inferred from that layout.
export function northWall(f:Face,p:Part,i:number,_reverse:boolean):boolean{
  if(p.name!==main&&p.name!==annex)return false
  const porch=p.name===annex,gable=!porch&&i%2===1
  const l=f.length,h=f.height,base=Math.min(...(f.grade??[0]))-.55
  const head=(x:number)=>h+(gable?p.rise*(1-Math.abs(2*x/l-1)):0)
  const plinth=porch?.45:.98
  f.panel(l/2,base,l,plinth-base,.036,0x939083)
  f.panel(l/2,plinth,l,h-plinth,.033,0x858980)
  if(gable)f.batch.tri(f.at(0,h,.033),f.at(l,h,.033),f.at(l/2,h+p.rise,.033),0x858980)
  const count=porch?14:76
  for(let j=1;j<count;j++){
    const x=j*l/count
    f.panel(x,plinth,.036,head(x)-plinth,.047,steel)
  }
  f.panel(l/2,plinth-.06,l,.08,.072,steel,.05)
  for(let j=0;j<=(porch?1:4);j++){
    if(gable&&i===1&&j===2)continue
    const x=.06+(l-.12)*j/(porch?1:4)
    f.panel(x,base,.12,head(x)-base,.095,edge,.087)
  }
  if(!gable){
    f.panel(l/2,h-.13,l+.12,.15,.145,steel,.15)
    if(!porch)for(const x of [.19,l-.19]){
      f.panel(x,base,.11,h-.12-base,.14,steel,.11)
      for(const y of [.82,1.91])f.panel(x,y,.135,.05,.155,edge,.1)
    }
  }
  const gate=(x:number,w:number,top:number)=>{
    const y=f.groundAt(x)-.37
    f.panel(x,y,w,top-y,.112,shadow)
    for(const side of [-1,1]){
      const u=x+side*w/4
      f.panel(u,y,w/2-.06,top-y-.05,.13,0x515b58)
      for(let j=-4;j<=4;j++)f.panel(u+w*j/20,y,.025,top-y-.05,.144,shadow)
      for(const v of [y+.59,top-.24])f.panel(u,v,w/2-.06,.085,.157,edge)
      f.panel(x+side*w/2,y,.12,top-y,.17,steel,.16)
      f.panel(x+side*.078,y+1.34,.048,.22,.18,edge,.04)
    }
    f.panel(x,top,w+.35,.13,.21,steel,.19)
  }
  if(porch&&i===2)gate(l/2,1.47,h-.2)
  if(!porch&&i===0)gate(l*.375,3.7,h-.35)
  if(!porch&&i===1)gate(l/2,4.58,h+.86)
  return true
}

// Aerial SS 13638 44303. A faded band about two metres wide straddles
// the ridge, bounded by long runs of pale, regularly lapped sheeting.
export function northRoof(f:Face,p:Part,corners:Vector3[]):boolean{
  if(p.name!==main&&p.name!==annex)return false
  const [a,b,c,d]=corners.map(v=>v.clone().setY(p.eave+.042))
  const porch=p.name===annex
  const tones=[0xd5dfea,0xd9e1eb,0xd5dce6,0xd8dfe9,0xd6dee8]
  function slope(u:Vector3,v:Vector3,w:Vector3,x:Vector3){
    const point=(s:number,t:number,z:number)=>{
      const r=u.clone().lerp(v,s).lerp(x.clone().lerp(w,s),t)
      r.y+=z
      return r
    }
    const patch=(s:number,end:number,t:number,to:number,z:number,tint:number)=>{
      f.batch.quad(point(s,t,z),point(s,to,z),point(end,to,z),point(end,t,z),tint)
    }
    const n=porch?4:19
    for(let j=0;j<n;j++){
      const s=j/n,end=(j+1)/n
      patch(s,end,-.015,1,0,tones[j%tones.length])
      if(!porch)patch(s,end,.895,1,.014,[0xb9b7b9,0xc0bdc1,0xbbb9bd][j%3])
      patch(s,s+.038/n,-.015,1,.023,0xbfc6cc)
    }
    for(const s of [0,1])patch(s-.06/n,s+.06/n,-.015,1,.03,edge)
    if(!porch){
      for(const t of [.315,.615,.895])patch(0,1,t,t+.005,.032,0xc3cdd9)
      patch(0,1,.982,1,.039,0xc7ced3)
    }
  }
  if(porch)slope(a,b,c,d)
  else{
    const north=a.clone().lerp(d,.5).setY(p.eave+p.rise+.042)
    const south=b.clone().lerp(c,.5).setY(north.y)
    slope(a,b,south,north)
    slope(c,d,north,south)
  }
  return true
}
