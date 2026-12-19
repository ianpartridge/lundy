import {CylinderGeometry,Mesh,MeshStandardNodeMaterial,Vector3} from 'three/webgpu'
import {local,type Grid} from '../terrain/grid.ts'
import {Detail} from './detail.ts'
import {oldenburg} from './oldenburg.ts'

// Chainage runs north from the apron to the ferry berth. Centreline traced
// from the 2023 SWCM orthophoto. Dimensions from Grimes & Hearn, fig. 4.
export function landingJetty(grid:Grid){
  const [x,z]=local(grid,214507.8,143743)
  const angle=Math.atan2(3.2,90),sin=Math.sin(angle),cos=Math.cos(angle)
  const at=(u:number,s:number,y:number)=>new Vector3(x+u*cos+s*sin,y,z+u*sin-s*cos)
  const deck=(s:number)=>5.8-Math.max(0,s-45)*4.8/45
  const solid=new Detail(), fittings=new Detail()
  const steel=0x484746, timber=0x745b43, rubber=0x282b2b
  function beam(batch:Detail,u:number,w:number,a:number,b:number,h:number,depth:number,
                colour:number,end=h,panels=1){
    const left=u-w/2,right=u+w/2
    const corners=(d:number)=>[at(left,a,h-d),at(right,a,h-d),at(right,b,end-d),at(left,b,end-d)]
    const top=corners(0),base=corners(depth)
    for(let j=0;j<panels;j++){
      const l=left+w*j/panels,r=left+w*(j+1)/panels
      batch.quad(at(l,a,h),at(r,a,h),at(r,b,end),at(l,b,end),colour-0x010101*((j*7)%10))
    }
    batch.quad(base[3],base[2],base[1],base[0],colour)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      batch.quad(base[i],base[j],top[j],top[i],colour)
    }
  }
  function post(batch:Detail,u:number,s:number,r:number,low:number,high:number,colour:number){
    const point=(i:number,y:number)=>at(u+r*Math.cos(i*Math.PI/6),s+r*Math.sin(i*Math.PI/6),y)
    for(let i=0;i<12;i++){
      batch.quad(point(i,low),point(i+1,low),point(i+1,high),point(i,high),colour)
      batch.tri(at(u,s,high),point(i,high),point(i+1,high),colour)
    }
  }

  // Retaining walls under the shed and the hardstanding linking it to the road.
  const yard=[[-5,-8],[-4,-18],[25,-29],[29,-17],[6.8,-8]]
  const edge=yard.map(([u,s])=>at(u,s,5.88))
  for(let i=0;i<edge.length;i++){
    const a=edge[i],b=edge[(i+1)%edge.length]
    solid.tri(at(6,-14,5.88),a,b,0xc4baa6)
    solid.quad(a.clone().setY(-3),b.clone().setY(-3),b,a,0x908776)
  }
  beam(solid,-.7,15,-8,0,6.05,7,0xc4baa6,5.8)
  for(let a=0;a<90;a+=15){
    const b=a+15
    beam(solid,0,7,a,b,deck(a),1,0xd5cdbb,deck(b),17)
    for(const side of [-1,1]){
      beam(fittings,side*3.35,.2,a+.08,b-.08,deck(a)+.18,.18,timber,deck(b)+.18)
    }
    const s=b-.85,h=deck(s)
    beam(solid,0,6.8,s-.36,s+.36,h-.94,.44,steel)
    for(const side of [-1,1]){
      post(solid,side*2.55,s,.5,-6,h-1.3,steel)
      const u=side*3
      post(fittings,u,s,.16,h,h+.42,rubber)
      post(fittings,u,s,.23,h+.42,h+.51,0xe9b641)
    }
  }
  for(let s=24;s<90;s+=5){
    const h=deck(s)
    beam(solid,-3.7,.48,s-.28,s+.28,h-.25,.65,rubber)
    beam(solid,-4,.45,s-.225,s+.225,h+.25,h+3,timber)
    beam(fittings,-4.24,.04,s-.22,s+.22,h+.2,h+2.9,0x353534)
  }
  for(const s of [36,66]){
    for(const d of [-.27,.27])post(fittings,3.74,s+d,.045,-3,deck(s)+.8,0xc6c6bd)
    for(let y=deck(s);y>-3;y-=.32)beam(fittings,3.74,.06,s-.27,s+.27,y,.06,0x99998f)
    for(const d of [-.27,.27])beam(fittings,3.56,.4,s+d-.04,s+d+.04,deck(s)-.25,.08,steel)
  }
  post(fittings,2.6,89.6,.12,1,5,0xf0eee0)
  post(fittings,2.6,89.6,.25,4.3,4.9,0xba4332)
  const structure=solid.finish(),details=fittings.finish()
  const ship=oldenburg()
  for(const mesh of [ship.hull,ship.details]){
    mesh.position.copy(at(-8.43,66,0))
    mesh.rotation.y=-angle
  }
  structure.add(ship.hull)
  details.add(ship.details)

  const rope=new CylinderGeometry(.043,.043,1,6)
  const fibre=new MeshStandardNodeMaterial({color:0xc7ad7e})
  const vertical=new Vector3(0,1,0)
  const lines=[[16.8,2,44.15],[-18,3,89.15]].map(([z,u,s])=>{
    const line=new Mesh(rope,fibre)
    details.add(line)
    return {line,shipEnd:at(-8.43+u,66-z,3.8),pierEnd:at(-3,s,deck(s)+.35)}
  })
  let previous=NaN
  function setLevel(level:number){
    if(level===previous)return
    previous=level
    ship.hull.position.y=ship.details.position.y=level
    for(const {line,shipEnd,pierEnd} of lines){
      shipEnd.y=level+3.8
      line.position.lerpVectors(shipEnd,pierEnd,.5)
      const span=new Vector3().subVectors(shipEnd,pierEnd)
      line.scale.y=span.length()
      line.quaternion.setFromUnitVectors(vertical,span.normalize())
    }
    structure.updateMatrixWorld()
  }
  setLevel(0)
  return {structure,details,setLevel}
}
