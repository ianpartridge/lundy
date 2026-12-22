import {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'
import type {Part} from './village.ts'

const up=new Vector3(0,1,0)
const lead=0x777e85,iron=0x41464b
const keepSheets=[0x767a80,0x707679,0x74767a,0x787b7e]
const hutSheets=[0xbdbbb4,0xb8b7b0,0xbebeb9,0xc4c2bb]
const yardSheets=[0x54575c,0x5c6062,0x565859,0x595d61]

// Fold a projecting metal edge down past the wall head. Intersect the
// offsets at each corner so skewed eaves share one continuous mitre.
export function foldedEaves(batch:Detail,rim:Vector3[],width:number,tint:number){
  const normals=rim.map((v,i)=>up.clone().cross(rim[(i+1)%rim.length].clone().sub(v)).normalize())
  const edge=rim.map((v,i)=>{
    const a=normals[(i+rim.length-1)%rim.length],b=normals[i]
    return v.clone().addScaledVector(a.clone().add(b),width/(1+a.dot(b)))
  })
  const bottom=edge.map(v=>v.clone().addScaledVector(up,-.12))
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length
    batch.quad(edge[i],rim[i],rim[j],edge[j],tint)
    batch.quad(edge[i],edge[j],bottom[j],bottom[i],tint)
  }
}

// Coordinates run from the courtyard eave D–C up to the outer wall A–B.
// Keep East tapers by over half a metre. Split every flute on the A–C
// diagonal so both halves rest on the actual survey triangles.
export function corrugatedLeanTo(batch:Detail,p:Part,corners:Vector3[]){
  const castle=p.name.startsWith('Keep '),hut=p.name==='Castle cottage'
  const [a,b,c,d]=corners
  const along=c.clone().sub(d),rise=a.clone().sub(d)
  const skew=b.clone().sub(a).sub(along)
  const width=along.length(),run=rise.length()
  const at=(u:number,t:number,h:number)=>d.clone().addScaledVector(along,u)
    .addScaledVector(rise,t).addScaledVector(skew,Math.max(0,t+u-1))
    .setY(p.eave+p.rise*t+h)
  // Intersect each straight rib in plan with A–C. The change in slope
  // stays in the vertical plane of the rib, even across a skewed footprint.
  const diagonal=a.clone().sub(c)
  const crossing=(u:number,h:number)=>{
    const start=d.clone().lerp(c,u)
    const axis=a.clone().lerp(b,u).sub(start)
    const offset=start.sub(c)
    const t=(offset.x*axis.z-offset.z*axis.x)/(diagonal.x*axis.z-diagonal.z*axis.x)
    return c.clone().lerp(a,t).setY(p.eave+p.rise*t+h)
  }
  const palette=hut?hutSheets:castle?keepSheets:yardSheets
  const ribs=Math.round(width/(castle ? .148 : .115))
  const edge=-.078/run
  const wave=(i:number)=>.045+.016*(1-Math.cos(i*Math.PI/3))
  for(let i=0;i<ribs*6;i++){
    const u=i/(6*ribs),v=(i+1)/(6*ribs),h=wave(i),k=wave(i+1)
    const colour=palette[Math.floor(i/36)%palette.length]-[0,3,0,5,9,5][i%6]*0x010101
    const l=at(u,edge,h),r=at(v,edge,k),x=crossing(u,h),y=crossing(v,k)
    batch.quad(l,r,y,x,colour)
    const s=at(v,1,k)
    batch.tri(x,y,s,colour)
    if(i)batch.tri(x,s,at(u,1,h),colour)
    batch.quad(at(u,edge,.023),at(v,edge,.023),r,l,iron)
  }
  // Turn the flashing up against the inner face of the high wall.
  const inset=castle?(p.name==='Keep east' ? .41 : .54):0
  const ends=[a.distanceTo(d),b.distanceTo(c)].map(length=>1-inset/length)
  const [l,r]=ends
  const foot=.17/run
  batch.quad(at(0,l-foot,.091),at(1,r-foot,.091),at(1,r,.11),at(0,l,.11),lead)
  if(castle){
    batch.quad(at(0,l,.11),at(1,r,.11),at(1,r,.235),at(0,l,.235),0x646b72)
    batch.quad(at(0,l,.235),at(1,r,.235),at(1,1,.139),at(0,1,.139),lead)
  }else batch.quad(at(0,1,.11),at(1,1,.11),at(1,1,-.085),at(0,1,-.085),iron)
  for(const u of [0,1]){
    // Deeper turn-down where the two side ranges abut Keep East.
    const join=(u===1&&p.name==='Keep north')||(u===0&&p.name==='Keep south')
    const depth=join ? -.32 : -.09
    const low=u===0 ? depth : .087,high=u===0 ? .087 : depth
    batch.quad(at(u,edge,low),at(u,edge,high),at(u,1,high),at(u,1,low),iron)
    const band=(join ? .215 : .115)/width
    const x=u===0?0:1-band,y=u===0 ? band : 1
    batch.quad(at(x,edge,.087),at(y,edge,.087),at(y,1,.087),at(x,1,.087),lead)
  }
  // Half-round gutter along the low eave, with a closed fascia behind.
  batch.quad(at(0,edge,-.105),at(1,edge,-.105),at(1,edge,.023),at(0,edge,.023),iron)
  const gutter=(u:number,j:number)=>{
    const angle=Math.PI*j/6
    return at(u,edge-(.06+.06*Math.cos(angle))/run,-.027-.06*Math.sin(angle))
  }
  for(let j=0;j<6;j++){
    batch.quad(gutter(0,j),gutter(1,j),gutter(1,j+1),gutter(0,j+1),j<3?0x343a40:iron)
    batch.quad(gutter(0,j+1),gutter(1,j+1),gutter(1,j),gutter(0,j),iron)
  }
}

const felt=[0x888d91,0x8d9194,0x868b8e,0x8b9093,0x898e92]
// The links run downhill from a–b to d–c. Give level decks a very shallow
// crossfall, keeping seams low enough to clear vents and rooflight kerbs.
export function sheetDeck(batch:Detail,[a,b,c,d]:Vector3[],tones=felt,fall=.047){
  const width=a.distanceTo(b),length=a.distanceTo(d),count=Math.ceil(width/.93)
  const at=(u:number,v:number,h:number)=>a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),v)
    .addScaledVector(up,.024+fall*(1-v)+h)
  for(let i=0;i<count;i++){
    const x=i/count,y=(i+1)/count
    batch.quad(at(x,0,0),at(x,1,0),at(y,1,0),at(y,0,0),tones[i%tones.length])
    // Offset the end laps of long membrane runs between adjacent strips.
    if(length>8){
      const v=i%2 ? .41 : .59
      batch.quad(at(x,v,.009),at(x,v+.036/length,0),at(y,v+.036/length,0),at(y,v,.009),0x747a81)
      batch.quad(at(x,v-.036/length,0),at(x,v,.009),at(y,v,.009),at(y,v-.036/length,0),tones[i%tones.length])
    }
    if(i){
      const w=.023/width
      batch.quad(at(x-w,0,0),at(x-w,1,0),at(x,1,.013),at(x,0,.013),0x696e74)
      batch.quad(at(x,0,.013),at(x,1,.013),at(x+w,1,0),at(x+w,0,0),tones[i%tones.length])
    }
  }
}


export function yardDeck(batch:Detail,p:Part,corners:Vector3[]){
  const office=p.name==='Yard office'
  const deck=corners.map(v=>v.clone().setY(p.eave))
  const fall=office ? .032 : .026
  sheetDeck(batch,deck,office?felt:yardSheets,fall)
  // The existing metal edge trim stands about 7 cm above each wall.
  const lip=deck.map((v,i)=>v.clone().addScaledVector(up,.024+(i<2?fall:0)))
  const cap=deck.map(v=>v.clone().addScaledVector(up,.083))
  const inner=cap.map((v,i)=>{
    const j=(i+1)%4
    const u=cap[i].clone().lerp(cap[(i+3)%4],.11/cap[i].distanceTo(cap[(i+3)%4]))
    return u.addScaledVector(cap[j].clone().sub(v).normalize(),.11)
  })
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    batch.quad(lip[i],lip[j],cap[j],cap[i],iron)
    batch.quad(cap[i],inner[i],inner[j],cap[j],office?0xb6b9b6:0x919ba4)
  }
}
