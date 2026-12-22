import {foldedEaves} from './sheet-roofs.ts'
import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

// The apron is east of the long shed. Keep the threshold of each pair
// independent as the ground falls towards the cross range.
export function stockDoors(f:Face){
  for(let j=0;j<4;j++){
    const x=f.length*(j+.5)/4,y=f.groundAt(x)-.47,h=f.height-.25-y
    f.panel(x,y,3.62,h,.055,0x222629)
    f.panel(x,y+h,4.1,.11,.185,0x878986,.14)
    for(const side of [-1,1]){
      const mid=x+side*.9
      f.panel(mid,y,1.76,h-.05,.082,0x636e69)
      for(let i=-4;i<=4;i++)f.panel(mid+i*.18,y,.024,h-.05,.094,0x434d4b)
      for(const level of [h-.19,h*.46])f.panel(mid,y+level,1.76,.076,.119,0x333c3b)
      f.panel(x+side*1.82,y,.11,h,.15,0x888c84,.12)
      f.panel(x+side*.12,y+h*.49,.044,.27,.147,0xb6b6a4,.04)
    }
  }
}

// Four circular tank tops are visible immediately north of the shed in
// the 2023 orthophoto. Heights, lid profiles and fittings are inferred.
function tank(f:Face,centre:Vector3){
  const ring=(i:number,r:number,y:number)=>{
    const angle=i*Math.PI/10
    return centre.clone().set(centre.x+r*Math.cos(angle),centre.y+y,centre.z+r*Math.sin(angle))
  }
  const profile=[
    [1.5,-.9,0x465b61],[1.5,1.98,0x354a50],[1.55,2.02,0x48646b],
    [1.55,2.13,0x587983],[.29,2.48,0x34494f],[.29,2.61,0x82959a]
  ]
  for(let i=0;i<20;i++){
    for(let j=0;j<profile.length-1;j++){
      const [r,y,c]=profile[j],[s,h]=profile[j+1]
      f.batch.quad(ring(i,r,y),ring(i,s,h),ring(i+1,s,h),ring(i+1,r,y),c)
    }
    f.batch.tri(ring(i,.29,2.61),ring(i,0,2.61),ring(i+1,.29,2.61),0x65787a)
  }
}

export function stockRoof(f:Face,p:Part,corners:Vector3[]){
  const [a,b,c,d]=corners,cabin=p.name==='Stock yard cabin'
  const at=(u:number,v:number,lift:number)=>a.clone().lerp(d,v).lerp(b.clone().lerp(c,v),u)
    .setY(p.eave+p.rise*(1-Math.abs(2*v-1))+lift)
  const count=cabin?6:32
  for(let j=0;j<count;j++){
    const u=j/count,w=(j+1)/count
    for(const v of [0,.5]){
      if(!cabin){
        const tint=[0x4b5871,0x4c5972,0x495672][j%3]
        f.batch.quad(at(u,v,.04),at(u,v+.5,.04),at(w,v+.5,.04),at(w,v,.04),tint)
      }
      f.batch.quad(at(u,v,.041),at(u,v+.5,.041),at(u+.05/count,v+.5,.064),at(u+.05/count,v,.064),cabin?0xd2ccbd:0x606e82)
    }
  }
  if(cabin){
    // The flat sheet shares its four vertices with the fascia under the ribs.
    const rim=corners.map(v=>v.clone().setY(p.eave+.04))
    f.batch.quad(rim[0],rim[3],rim[2],rim[1],0xc5cdd7)
    foldedEaves(f.batch,rim,.15,0xa1a9af)
    return
  }
  // Match each sheet boundary along the eaves and turn up both gables.
  const rim:Vector3[]=[]
  for(let j=0;j<=count;j++)rim.push(at(j/count,0,.04))
  rim.push(at(1,.5,.04))
  for(let j=count;j>=0;j--)rim.push(at(j/count,1,.04))
  rim.push(at(0,.5,.04))
  foldedEaves(f.batch,rim,.15,0x505561)
  const y=f.height+p.rise,x=.91*f.length
  f.panel(f.length/2,y-.024,f.length,.113,.115,0x505561,.23)
  f.panel(x,y,.32,.45,.16,0x393e42,.32)
  f.panel(x,y+.42,.48,.09,.24,0xaaa9a1,.48)
  for(const dx of [-6.8,-2.3])for(const dz of [-5.9,-2.32]){
    tank(f,a.clone().set(a.x+dx,a.y,a.z+dz))
  }
}
