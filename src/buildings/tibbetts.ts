import * as T from 'three/webgpu'
import {local,type Grid} from '../terrain/grid.ts'
import {Masonry,type Site} from './landmarks.ts'
import {Face} from './facades.ts'
import {Detail} from './detail.ts'

const ashlar=0xffffff, dress=0xc3bcac, edge=0xd1caba, metal=0x45413b
type Opening=[centre:number,width:number,kind?:'pair'|'door'|'kitchen']

export function tibbetts(grid:Grid,site:Site,stone:T.Texture){
  const masonry=new Masonry(),solid=new Detail(),detail=new Detail()
  const [x,z]=local(grid,site.west,site.north)
  const base=site.parts[0].ground
  // Landmark Trust 2018 plan in pixels, north to the right. Fit its north
  // parapet and longitudinal axis to the 2023 orthophoto in survey metres.
  const scale=.0152,angle=.229
  const east=new T.Vector3(Math.cos(angle),0,Math.sin(angle))
  const north=new T.Vector3(east.z,0,-east.x)
  const at=(u:number,v:number,h=0)=>new T.Vector3(x+23.42,base+h,z+17.36)
    .addScaledVector(north,(u-649)*scale).addScaledVector(east,(v-285)*scale)
  const path=[[649,513],[649,57],[449,57],[388,118],[60,118],[60,452],[388,452],[449,513]]
  const openings:Opening[][]=[
    [[285,1.84,'pair']],[[540,.8]],[[418.5,.78]],[[286,.86]],
    [[250,.86]],[[186,1.6,'kitchen'],[342,.91,'door']],[[418.5,.78]],[[540,.8]]
  ]
  const deck=3.39
  for(const [i,[u,v]] of path.entries()){
    const [s,t]=path[(i+1)%path.length]
    const a=at(u,v),b=at(s,t)
    const wall=new Face(masonry,a,b,deck),f=new Face(detail,a,b,deck)
    const l=f.length
    // Leave actual openings through the outer skin for deep granite reveals.
    const block=(left:number,right:number,low:number,high:number)=>{
      if(right>left)wall.panel((left+right)/2,low,right-left,high-low,0,ashlar,.24)
    }
    let last=0
    for(const [centre,w,kind] of openings[i]){
      const m=l*(centre-(u===s?v:u))/(u===s?t-v:s-u)
      const door=kind==='door',kitchen=kind==='kitchen'
      const sill=door ? .25 : kitchen ? 1.1 : .94
      const head=door||kitchen?2.39:2.74
      const left=m-w/2,right=m+w/2
      block(last,left,-2,deck)
      block(left,right,-2,sill)
      block(left,right,head,deck)
      last=right
      // Dressed jamb stones extend back to the recessed joinery.
      const courses=Math.round((head-sill)/.31)
      for(let row=0;row<courses;row++){
        const h=(head-sill)/courses
        const width=row%2?.16:.21
        for(const sign of [-1,1]){
          f.panel(m+sign*(w+width)/2,sill+row*h,width,h-.008,.016,
            row%2?0xbab3a5:0xc1bbaf,.19)
        }
      }
      f.panel(m,head,w+.42,.24,.045,dress,.26)
      f.panel(m,head-.032,w+.1,.032,.049,0x756f61,.22)
      f.panel(m,sill-.13,w+.2,.13,door ? .38 : .115,edge,door ? .63 : .35)
      f.panel(m,sill,w,head-sill,-.18,0x292b29)
      if(door){
        for(let j=0;j<7;j++)f.panel(left+.04+(j+.5)*(w-.08)/7,sill,(w-.08)/7-.009,head-sill-.05,-.142,0x988671)
        f.disk(m-.3,1.22,.042,-.12,metal)
        f.panel(m,.04,1.25,.12,.64,dress,.56)
      }else{
        const count=kind==='pair'?2:kitchen?3:1
        const width=w/count,h=head-sill
        for(let j=0;j<count;j++){
          const mid=left+(j+.5)*width
          const frame=0xb8ad97
          f.panel(mid,sill+.02,width-.02,h-.04,-.145,frame)
          f.panel(mid,sill+.09,width-.14,h-.18,-.135,0x283238)
          f.panel(mid,sill+h/2,width-.14,h/2-.09,-.13,0x39444b)
          const cols=kitchen?2:3
          for(let k=1;k<cols;k++)f.panel(mid+(k/cols-.5)*(width-.14),sill+.08,.022,h-.16,-.115,frame)
          for(let k=1;k<4;k++)f.panel(mid,sill+h*k/4-.016,width-.12,k===2?.052:.025,-.11,frame)
        }
        if(kind==='pair')f.panel(m,sill,.15,h,.018,dress,.2)
      }
    }
    block(last,l,-2,deck)
    // Continuous low parapet above a projecting cornice.
    wall.panel(l/2,deck,l,.29,0,ashlar,.28)
    const trim=new Face(solid,a,b,deck)
    trim.panel(l/2,deck-.11,l+.12,.055,.036,0x746e61,.09)
    trim.panel(l/2,deck-.055,l+.18,.105,.093,dress,.18)
    trim.panel(l/2,deck+.29,l+.11,.092,.053,edge,.39)
    solid.tri(at(350,285,deck),a.clone().setY(base+deck),b.clone().setY(base+deck),0x969994)
    // Alternating long and short quoins at the four square corners.
    if(i!==2&&i!==6){
      for(const side of i===0||i===4?[0,1]:i===1||i===5?[0]:[1]){
        for(let j=-2;j<11;j++){
          const w=(j+i)%2?.31:.47
          f.panel(side?l-w/2:w/2,j*.3,w,.292,.021,j%2?0xb6b0a1:0xbdb8ad,.03)
        }
      }
    }
    if(i===0||i===4){
      for(const pos of [.17,l-.17]){
        f.panel(pos,-.55,.075,3.59,.108,metal,.085)
        f.panel(pos,2.98,.18,.21,.16,metal,.17)
        for(const y of [.45,1.7,2.86])f.panel(pos,y,.11,.048,.12,0x77736b,.12)
      }
    }
  }

  // Standing seams terminate at the splays. Two raised rooflights over
  // the service end are visible from above in the coastal survey.
  const roof=new Face(solid,at(60,118),at(649,118),deck)
  for(let v=85;v<505;v+=24){
    const start=v<137||v>433?Math.max(388,449-Math.min(v-57,513-v)+25):77
    const end=632
    roof.panel(((start+end)/2-60)*scale,deck,(end-start)*scale,.034,(v-118)*scale,0x737874,.032)
  }
  for(const [u,v,w,d] of [[279,285,.56,2.52],[158,322,.65,1.51]]){
    const m=(u-60)*scale,r=(v-118)*scale+d/2
    roof.panel(m,deck,w,.24,r,metal,d)
    roof.panel(m,deck+.24,w+.09,.047,r+.04,0xa8aaa2,d+.08)
    roof.panel(m,deck+.287,w-.1,.018,r-.06,0x647374,d-.12)
  }
  const stack=(406-60)*scale
  const shaft=new Face(masonry,roof.start,at(649,118),deck)
  shaft.panel(stack,deck,.77,1.19,2.37,ashlar,.83)
  roof.panel(stack,deck+1.16,.85,.12,2.41,edge,.91)
  const pot=(j:number,r:number,y:number)=>{
    const a=j*Math.PI/8
    return roof.at(stack+r*Math.cos(a),deck+y,1.95+r*Math.sin(a))
  }
  for(let j=0;j<16;j++){
    for(const [lo,hi,r,t] of [[1.28,1.38,.19,.19],[1.38,1.42,.19,.16],[1.42,2.21,.16,.12],[2.21,2.23,.12,.135],[2.23,2.32,.135,.135],[2.32,2.32,.135,.09]]){
      solid.quad(pot(j,r,lo),pot(j,t,hi),pot(j+1,t,hi),pot(j+1,r,lo),0x563e33)
    }
    solid.tri(pot(j,.09,2.32),pot(j,0,2.32),pot(j+1,.09,2.32),0x221c18)
  }

  // The enclosure follows the westward fall of the moor. Leave the
  // eastern path open and vary the size and height of individual capstones.
  const ring=(a:number)=>new T.Vector3(x+23.45+10.3*Math.cos(a),base+.38*Math.cos(a)-.1*Math.sin(a),z+21.45+10.15*Math.sin(a))
  const count=216
  for(let j=0;j<count;j++){
    const angle=(k:number)=>.31+k*(2*Math.PI-.13)/count
    const a=ring(angle(j)),b=ring(angle(j+1))
    b.y=a.y
    const face=new Face(masonry,a,b,1.18),m=face.length/2
    face.panel(m,-1.6,face.length+.009,2.74,.24,0xd9d2c6,.48)
    const rough=Math.sin(79*j)*.037
    face.panel(m,1.13,face.length-.005,.15+rough,.286+rough,0xf5eedf,.57)
  }
  return {walls:masonry.textured(stone),roof:solid.finish(),details:detail.finish()}
}
