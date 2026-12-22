import {sheetDeck} from './sheet-roofs.ts'
import {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'
import type {Part} from './village.ts'
import {pitchedRoof} from './roofing.ts'

const up=new Vector3(0,1,0)
const paleDeck=[0xc6c9ca,0xced0d1,0xc9cdce,0xc7cbce]
const lead=[0x717784,0x7f858d,0x767c85,0x797e86]

// The raised North engine platform has an exposed edge above the cornice.
export function raisedDeck(batch:Detail,corners:Vector3[]){
  sheetDeck(batch,corners,paleDeck,.032)
  const edge=corners.map((v,i)=>v.clone().addScaledVector(up,i<2 ? .056 : .024))
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    batch.quad(corners[j],corners[i],edge[i],edge[j],0x979da3)
  }
}

function stationDeck(batch:Detail,p:Part,corners:Vector3[]){
  const link=p.kind==='lean',old=p.name==='Old passage'
  const deck=corners.map((v,i)=>v.clone().setY(p.eave+(i<2?p.rise:0)))
  // The North link is traced in the opposite winding to the other roofs.
  const [a,b,c,d]=deck
  const plan=b.clone().sub(a).cross(d.clone().sub(a)).y>0?[b,a,d,c]:deck
  const fall=link ? 0 : old ? .019 : .047
  sheetDeck(batch,plan,old?lead:undefined,fall)
  const [nw,ne,se,sw]=plan
  const dx=(link ? .089 : old ? .115 : .222)/nw.distanceTo(ne)
  const dz=(link ? .06 : old ? .115 : .222)/nw.distanceTo(sw)
  const inner=[[dx,dz],[1-dx,dz],[1-dx,1-dz],[dx,1-dz]].map(([x,z])=>
    nw.clone().lerp(ne,x).lerp(sw.clone().lerp(se,x),z))
  // Close the inside of the cornice with flashing and a projecting cap.
  const height=link ? .145 : old ? .117 : .278
  const top=(v:Vector3)=>v.clone().addScaledVector(up,height)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const l=top(inner[i]),r=top(inner[j]),x=top(plan[i]),y=top(plan[j])
    batch.quad(inner[i],inner[j],r,l,old?0x565c64:0x777e82)
    batch.quad(plan[j],plan[i],x,y,old?0x696e75:0xe6e7e2)
    batch.quad(x,l,r,y,old?0x9499a0:0xf0f1eb)
  }
}

const rag=[0x595e68,0x6c707a,0x606673,0x737581,0x676975,0x616671]

// Cut each diminishing course to the two hips. The final row on the
// triangular end terminates at a single point rather than a zero-area quad.
function ragSlates(batch:Detail,a:Vector3,b:Vector3,c:Vector3,d:Vector3){
  const rows=21
  const point=(x:number,t:number,h:number)=>a.clone().lerp(b,x).lerp(d.clone().lerp(c,x),t).addScaledVector(up,h)
  const course=(j:number)=>1-Math.pow(1-j/rows,1.16)
  batch.quad(a,b,point(1,0,.048),point(0,0,.048),0x45484c)
  for(let j=0;j<rows;j++){
    const v=course(j),w=course(j+1)
    const width=point(0,v,0).distanceTo(point(1,v,0))
    const n=Math.ceil(width/(.38-j*.005))
    batch.quad(point(0,v,.048),point(1,v,.048),point(1,v,.068),point(0,v,.068),0x42474e)
    for(let i=0;i<n+j%2;i++){
      const x=Math.max(0,(i-j%2*.5)/n),y=Math.min(1,(i+1-j%2*.5)/n)
      const hash=Math.imul(i+1,73856093)^Math.imul(j+1,19349663)
      const colour=rag[(hash>>>0)%rag.length]
      const l=point(x,v,.068),r=point(y,v,.068),t=point(y,w,.048)
      batch.tri(l,r,t,colour)
      if(c!==d||j<rows-1)batch.tri(l,t,point(x,w,.048),colour)
    }
  }
}

function leadRoll(batch:Detail,a:Vector3,b:Vector3){
  const side=b.clone().sub(a).cross(up).normalize()
  const at=(v:Vector3,i:number)=>v.clone().addScaledVector(side,.099*Math.cos(i*Math.PI/8))
    .addScaledVector(up,.026+.107*Math.sin(i*Math.PI/8))
  for(let i=0;i<8;i++){
    batch.quad(at(a,i),at(b,i),at(b,i+1),at(a,i+1),0x858a92)
    batch.tri(b,at(b,i+1),at(b,i),0x636972)
  }
}

export function stationRoof(batch:Detail,p:Part,corners:Vector3[]){
  if(p.name==='Old keepers'){
    const [a,b,c,d]=corners.map(v=>v.clone().setY(p.eave))
    const ridge=a.clone().lerp(d,.5).setY(p.eave+p.rise)
    const hip=ridge.clone().lerp(b.clone().lerp(c,.5).setY(ridge.y),.71)
    ragSlates(batch,d,c,hip,ridge)
    ragSlates(batch,b,a,ridge,hip)
    ragSlates(batch,c,b,hip,hip)
    for(const end of [ridge,b,c])leadRoll(batch,hip,end)
  }else if(p.kind==='gable')pitchedRoof(batch,p,corners)
  else stationDeck(batch,p,corners)
}
