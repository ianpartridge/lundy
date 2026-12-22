import type {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

// Pair of half-hips with a small shingled gable above the front slopes.
// Match the survey's hip planes, raising the shingle skin above the base roof.
export function brambleRoof(mesh:Detail,part:Part,corners:Vector3[]){
  const [a,b,c,d]=corners.map(v=>v.clone().setY(part.eave+.055))
  const start=a.clone().lerp(d,.5),end=b.clone().lerp(c,.5)
  const inset=Math.min(.5,a.distanceTo(d)/2/start.distanceTo(end))
  const p=start.clone().lerp(end,inset).setY(start.y+part.rise)
  const q=end.clone().lerp(start,inset).setY(start.y+part.rise)
  const wing=part.name!=='Woodland house'
  const t=wing ? .33 : 0
  const left=q.clone().lerp(b,t),right=q.clone().lerp(c,t)
  const peak=left.clone().lerp(right,.5).setY(q.y)
  function slope(u:Vector3,v:Vector3,w:Vector3,x:Vector3){
    const rows=Math.max(1,Math.round((x.y-u.y)/.078))
    for(let j=0;j<rows;j++){
      const r=j/rows,s=(j+1)/rows
      const A=u.clone().lerp(x,r),B=v.clone().lerp(w,r)
      const C=v.clone().lerp(w,s),D=u.clone().lerp(x,s)
      const shade=[0x878588,0x8f8b8c,0x858383,0x939090,0x898788][j%5]
      mesh.tri(A,B,C,shade)
      if(C.distanceToSquared(D)>.0001)mesh.tri(A,C,D,shade)
    }
  }
  slope(a,d,p,p)
  slope(c,b,left,right)
  slope(b,a,p,q)
  slope(d,c,q,p)
  if(!wing)return
  mesh.tri(left,q,peak,0x888487)
  mesh.tri(q,right,peak,0x888487)
  mesh.tri(right,left,peak,0x67534a)
  // Capped metal flue and splayed flashing on each wing.
  const origin=p.clone().lerp(q,part.name.includes('south') ? .73 : .51)
  const ring=(y:number,r:number,i:number)=>{
    const angle=i*Math.PI/6
    const v=origin.clone()
    v.x+=r*Math.cos(angle);v.z+=r*Math.sin(angle);v.y+=y
    return v
  }
  for(const [low,high,r,s,tint] of [
    [-.23,.1,.26,.14,0xadb1b1],[.1,.65,.113,.113,0x525459],
    [.65,.69,.23,.23,0x3e4044],[.69,.79,.176,.176,0x232527],[.79,.87,.26,0,0x646771]
  ]){
    for(let i=0;i<12;i++){
      const u=ring(low,r,i),v=ring(high,s,i),w=ring(high,s,i+1),x=ring(low,r,i+1)
      if(s)mesh.tri(u,v,w,tint)
      mesh.tri(u,w,x,tint)
    }
  }
}

export function brambleWall(f:Face,part:Part,i:number){
  const l=f.length,m=l/2,h=f.height,base=part.bottom-part.ground
  const southern=part.name.includes('south'),wing=part.name!=='Woodland house'
  f.panel(m,base,l,.04-base,.028,0xada593)
  const count=Math.ceil(l/.143)
  const colours=[0x695b58,0x716360,0x695b57,0x796c68,0x6e615d]
  for(let j=0;j<count;j++)f.panel((j+.5)*l/count,.04,l/count,h-.04,.024,colours[(j*3+Math.floor(j/7))%5])
  f.panel(m,h-.09,l+.16,.1,.116,0xb8bcbc,.135)
  if(!wing)return
  function casement(x:number,width:number,vent=false){
    const cream=0xe3d6bf,y=h-1.65
    f.panel(x,y,width,1.32,.055,cream,.044)
    for(const side of [-1,1])f.panel(x+side*width*.24,y+.066,width*.5-.094,1.19,.068,0x334044)
    if(vent)f.panel(x-width*.24,y+.95,width*.47,.066,.081,cream)
    f.panel(x,y-.045,width+.1,.065,.144,cream,.13)
  }
  if(i===1){
    casement(l*(southern ? .51 : .39),1.36)
    const x=l*(southern ? .085 : .865)
    f.panel(x,.04,.078,h-.08,.12,0xced2d2,.089)
    for(const y of [.21,h*.52,h-.27])f.panel(x,y,.109,.043,.14,0x929597,.12)
  }else if(i===(southern?2:0)){
    casement(l*.34,1.21,true)
    casement(l*.715,1.68)
  }
}
