import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const hut='Yard hut',store='Yard store',iron=0x424a4c,zinc=0xaeb7be
const matches=(p:Part)=>p.name===hut||p.name===store

// The open approaches are east of both buildings. The aerial does not
// resolve the door construction, boarding or ventilation details.
export function hutWall(f:Face,p:Part,i:number,_reverse:boolean){
  if(!matches(p))return false
  const gabled=p.name===hut,l=f.length,h=f.height,m=l/2
  const base=Math.min(...(f.grade??[0]))-.54
  const gable=gabled&&i%2===1
  if(gabled){
    // The hut has metal upper walls on a low masonry base.
    f.panel(m,.53,l,h-.53,.023,iron)
    if(gable)f.batch.tri(f.at(0,h,.023),f.at(l,h,.023),f.at(m,h+p.rise,.023),iron)
    const n=Math.ceil(l/.22)
    for(let k=0;k<n;k++){
      const t=(k+.5)/n,y=h+(gable?p.rise*(1-Math.abs(2*t-1)):0)
      f.panel(t*l,.53,l/n-.015,y-.53,.041,[0x79858a,0x737e81,0x768286][k%3])
    }
    f.panel(m,.48,l,.082,.068,iron,.071)
  }
  if(!gable){
    f.panel(m,h-.14,l+.16,.147,.131,iron,.146)
    f.panel(m,h-.033,l+.21,.105,.163,zinc,.24)
    if(i===2||(!gabled&&i===0)){
      f.panel(.16,base,.08,h-.14-base,.144,iron,.09)
      for(const y of [.3,1.44])f.panel(.16,y,.109,.05,.168,zinc,.137)
    }
  }
  if(gabled&&i===0){
    // Red rectangular enclosure with a smaller raised lid in the aerial.
    const x=l*.24
    f.panel(x,base,1.73,1.43-base,2.61,0x9d4640,2.41)
    f.panel(x,1.43,1.81,.105,2.65,0xc56b62,2.49)
    f.panel(x,1.535,.91,.115,1.92,0xb15e58,.89)
  }
  if(i!==(gabled?1:0))return true
  const x=l*(gabled ? .54:.39),w=gabled?1.13:1.88,y=f.groundAt(x)-.23
  const head=Math.min(h-.21,y+2.34)
  f.panel(x,y,w+.174,head-y+.082,.076,iron,.065)
  const n=gabled?7:12
  for(let j=0;j<n;j++){
    f.panel(x-w/2+w*(j+.5)/n,y,w/n-.017,head-y,.097,gabled?0x55625f:0x645c4d)
  }
  f.panel(x,head+.016,w+.38,.111,.219,zinc,.205)
  for(const side of [-1,1]){
    if(!gabled)f.panel(x+side*.023,y,.035,head-y,.129,iron,.043)
    if(!gabled||side===-1)for(const v of [.32,1.61]){
      f.panel(x+side*(w/2-.166),head-v,.39,.059,.146,iron,.036)
    }
  }
  f.panel(x+(gabled ? .422:.087),head-1.13,.038,.176,.161,zinc,.054)
  const vent=gabled?m:l*.802,level=gabled?h+.095:h-.753
  f.panel(vent,level,.762,.343,.087,iron)
  for(let j=0;j<4;j++)f.panel(vent,level+.036+j*.077,.731,.031,.123,zinc,.054)
  return true
}

export function hutRoof(f:Face,p:Part,corners:Vector3[]){
  if(!matches(p))return false
  // Keep the photographic texture of the flat store, including its
  // uneven mottling. Its perimeter flashing is modelled on the walls.
  if(p.name===store)return true
  const [a,b,c,d]=corners
  const at=(u:number,v:number,lift:number)=>a.clone().lerp(b,u)
    .lerp(d.clone().lerp(c,u),v).setY(p.eave+p.rise*(1-Math.abs(2*v-1))+lift)
  const patch=(u:number,end:number,v:number,last:number,lift:number,tint:number)=>{
    f.batch.quad(at(u,v,lift),at(u,last,lift),at(end,last,lift),at(end,v,lift),tint)
  }
  // The south pitch has a dark panel at its west end and a small
  // fitting beside it. The latter is interpreted as a capped flue.
  for(const side of [0,.5]){
    const tones=[0xc1cee0,0xcbd5e2,0xc6d1dc,0xd0dbe3]
    const v=side===0?-.024:.5,last=side===0 ? .5:1.024
    for(let j=0;j<10;j++){
      const dark=side===.5&&j<2
      patch(j/10,(j+1)/10,v,last,.043,dark?0x616977:tones[j%4])
      for(let k=0;k<4;k++){
        const u=j/10+k/40
        patch(u,u+.004,v,last,.056,dark?0x525967:0xa7b3c3)
      }
    }
    for(const u of [-.014,.996])patch(u,u+.018,v,last,.069,zinc)
    patch(0,1,side===0 ? .476:.5,side===0 ? .5:.524,.073,0xe1e4e2)
  }
  patch(.25,.35,.555,.698,.085,0x797d80)
  const x=f.length*.3,y=f.height+p.rise
  f.panel(x,y-.31,.288,.59,.73,iron,.288)
  f.panel(x,y+.28,.419,.082,.796,zinc,.419)
  return true
}
