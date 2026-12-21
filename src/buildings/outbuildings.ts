import {farmWall,farmRoof} from './farm.ts'
import {northWall,northRoof} from './north-barn.ts'
import {stockRoof,stockDoors} from './stock.ts'
import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const iron=0x414749,slate=0x535458,granite=0xada591

// Material and access estimates for the modern ranges. Indices are survey
// edges, so the abutting faces of the paired sheds need no doors.
const sheds:Record<string,[number,string[]]>={
  'Stock shed':[0x525856,['','','','']],
  'Upper east shed':[0x626769,['-b-b--','b','bbbbbb','']],
  'Upper west shed':[0x707775,['bbbb','b','--b--','']],
  'Upper east extension':[0x898e8c,['','','b-','']],
  'Upper south extension':[0x797978,['','','-b','']],
  'Paddock shed':[0x8a5340,['','','b','']],
  'Stock yard cabin':[0x756a58,['b','','','']],
  'Garden south shed':[0x655c50,['','b','','']],
  'Garden shed':[0x635d4f,['','','b','']],
  'Garden hut':[0x736555,['b','','','']],
  'Yard hut':[0x717570,['','b','','']],
  'Yard store':[0x777875,['b','','','']]
}

export function shed(f:Face,p:Part,i:number,reverse:boolean){
  if(farmWall(f,p,i,reverse)||northWall(f,p,i,reverse))return true
  const spec=sheds[p.name]
  if(!spec)return false
  const [colour,doors]=spec,l=f.length,h=f.height
  const base=Math.min(...(f.grade??[0]))-.57
  const high=(j:number)=>p.kind==='lean'&&j<2?p.rise:0
  const a=f.at(0,h+high(reverse?i:(i+1)%4),.018)
  const b=f.at(l,h+high(reverse?(i+1)%4:i),.018)
  f.batch.quad(f.at(0,base,.018),f.at(l,base,.018),b,a,colour)
  if(i%2&&p.kind==='gable')f.batch.tri(a,b,f.at(l/2,h+p.rise,.018),colour)
  const count=Math.ceil(l/.33)
  for(let j=0;j<count;j++){
    const t=(j+.5)/count
    const rise=p.kind==='gable'&&i%2?p.rise*(1-Math.abs(2*t-1)):0
    f.panel(t*l,base,.028,a.y*(1-t)+b.y*t-f.start.y+rise-base,.03,iron)
  }
  if(i%2===0){
    const y=h+high(i)
    f.panel(l/2,y-.14,l+.1,.14,.13,iron,.15)
    if(l>6)for(const x of [.14,l-.14])f.panel(x,base,.09,y-base-.12,.14,iron,.1)
  }
  if(p.name==='Stock shed'&&i===0){stockDoors(f);return true}
  const bays=doors[i]
  for(let j=0;j<bays.length;j++){
    if(bays[j]!=='b')continue
    const x=l*(j+.5)/bays.length,w=Math.min(l/bays.length-.38,l<5?1.23:3.45)
    const y=f.groundAt(x)-.52,top=Math.min(h-.23,y+4)
    f.panel(x,y,w,top-y,.046,0x242927)
    f.panel(x,top,w+.24,.12,.15,iron,.14)
    for(const side of [-1,1]){
      f.panel(x+side*w/4,y,w/2-.042,top-y-.06,.067,0x474d49)
      f.panel(x+side*w/2,y,.105,top-y,.13,iron,.11)
    }
    for(let k=1;k<9;k++)f.panel(x+w*(k/9-.5),y,.021,top-y-.06,.08,0x333835)
  }
  return true
}

export function shedRidge(f:Face,p:Part,corners:Vector3[]){
  if(farmRoof(f,p,corners)||northRoof(f,p,corners))return
  if(p.name==='Stock shed'||p.name==='Stock yard cabin')return stockRoof(f,p,corners)
  const vents:Record<string,number[]>={
    'Upper east shed':[.23,.49,.74],
  }
  for(const t of vents[p.name]??[]){
    const x=t*f.length,y=f.height+p.rise
    f.panel(x,y-.2,.46,.54,.23,iron,.46)
    f.panel(x,y+.28,.62,.12,.31,slate,.62)
  }
}

export function folly(f:Face,p:Part,i:number){
  const l=f.length,m=l/2,h=f.height,top=h+p.rise,shadow=0x292828
  const sandstone=[0xb6a388,0xa3947d,0x978975,0xb2a28e,0x928373]
  // MNA103168 describes iron gates on the west and north elevations.
  function grille(x:number,y:number,w:number,height:number,arched=false,window=false){
    const head=y+height
    const spring=(t:number)=>arched ? .215*(1-t*t) : 0
    f.panel(x,y,w,height,.04,shadow)
    for(let j=0;j<=8;j++){
      const t=j/4-1
      f.panel(x+t*(w-.045)/2,y,.036,height+spring(t),.097,iron,.044)
    }
    for(const dy of [.11,height-.09])f.panel(x,y+dy,w,.069,.132,iron,.065)
    if(!window){
      f.panel(x+w*.36,y+.96,.22,.056,.155,iron,.091)
      f.panel(x+w*.36,y+.86,.083,.122,.185,0x907f57,.049)
    }
    f.panel(x,y-.13,w+.24,.14,.235,granite,.27)
    if(!arched)return
    // The raised keystone projects beyond the other arch stones.
    for(let j=0;j<11;j++){
      const a=j/5.5-1,b=(j+1)/5.5-1
      const edge=(t:number,dy:number,z:number)=>f.at(x+t*(w/2+dy*.84),head+spring(t)+dy,z)
      f.batch.tri(f.at(x,head-.02,.043),edge(b,0,.043),edge(a,0,.043),shadow)
      const z=j===5 ? .26 : .179,dy=j===5 ? .37 : .277
      f.batch.quad(edge(a+.003,0,z),edge(b-.003,0,z),edge(b-.003,dy,z),edge(a+.003,dy,z),
        j===5?0xc5b397:sandstone[j%5])
    }
    for(const side of [-1,1])for(let j=0;j<7;j++){
      const width=j%2 ? .33 : .24
      f.panel(x+side*(w+width)/2,y+j*height/7,width,height/7-.01,.166,sandstone[(j+side+1)%5],.18)
    }
  }
  if(i%2){
    f.panel(m,top+.13,l+.1,.1,.085,slate,.49)
    for(const x of [.31,m,l-.31]){
      for(let j=0;j<2;j++)f.panel(x,top+.22+.22*j,.61,.214,.042,sandstone[j+1],.41)
      f.panel(x,top+.65,.72,.093,.09,slate,.51)
    }
    if(i===3)grille(m,.035,1.37,1.98,true)
    else{
      const y=f.groundAt(m)
      f.panel(m,y-.18,1.04,2.24,.047,shadow)
      for(let j=0;j<4;j++)f.panel(m+(j-1.5)*.23,y-.09,.22,2.1,.074,0x645446)
      for(const dy of [.22,1.68]){
        f.panel(m-.215,y+dy,.51,.063,.108,iron,.04)
        f.panel(m-.444,y+dy-.094,.06,.24,.112,iron,.05)
      }
      f.panel(m+.36,y+1,.26,.06,.121,iron,.05)
      f.panel(m,y+2.05,1.34,.215,.139,granite,.16)
      f.panel(m,2.35,.28,.31,.059,shadow)
      f.disk(m+.83,1.45,.115,.057,iron)
      f.disk(m+.83,1.45,.079,.068,shadow)
    }
  }else{
    f.band(h-.085,.086,slate)
    if(i===0){
      grille(l*.25,-1.1,1.13,2.49)
      grille(l*.7,.15,1.14,1.08,false,true)
    }
  }
}
// Shared by the surveyed roof, curved wall and the short eaves sections.
export function roundhouseArc([a,b,c,d]:Vector3[]){
  const centre=a.clone().lerp(b,.5),edge=b.clone().sub(centre)
  const radius=d.clone().lerp(c,.5).sub(centre)
  const arc=Array.from({length:17},(_,j)=>{
    const t=j*Math.PI/16
    return centre.clone().addScaledVector(edge,-Math.cos(t)).addScaledVector(radius,Math.sin(t))
  })
  return {centre,arc}
}

// The Rocket Shed museum faces south across the lane. Survey name retained
// so the stone base mesh and aerial roof still share the survey footprint.
export function rocketShed(f:Face,p:Part,i:number){
  const l=f.length,m=l/2,h=f.height,plaster=0xf3eed7,white=0xeeeef0,blue=0xa1b6d3
  f.panel(m,-.9,l+.036,h+.9,.022,plaster)
  if(i%2===0){
    f.panel(m,h-.12,l+.18,.14,.14,slate,.17)
    return
  }
  f.batch.tri(f.at(0,h,.022),f.at(l,h,.022),f.at(m,h+p.rise,.022),plaster)
  // Painted bargeboards below a thin dark weathering strip.
  const edge=(x:number,dy:number,z:number)=>f.at(x,h+p.rise*(1-Math.abs(x-m)/m)+dy,z)
  for(const [a,b] of [[-.14,m],[m,l+.14]]){
    for(const [bottom,top,z,c] of [[-.21,.015,.11,blue],[.015,.08,.12,iron]]){
      f.batch.quad(edge(a,bottom,z),edge(b,bottom,z),edge(b,top,z),edge(a,top,z),c)
    }
    f.batch.quad(edge(a,.08,.12),edge(b,.08,.12),edge(b,.08,-.12),edge(a,.08,-.12),iron)
  }
  if(i!==1)return
  const base=f.groundAt(m),w=l*.56,head=base+1.88
  f.panel(m,base-.18,w+.18,2.64,.057,white,.05)
  f.panel(m,base-.15,w,2.55,.075,0x19222f)
  // One folding leaf stands open at the left. Leave the shadow visible.
  const pitch=w/4
  for(let j=1;j<4;j++){
    const x=m+(j-1.5)*pitch
    f.panel(x,base-.08,pitch-.018,1.93,.095,blue,.018)
    for(let k=1;k<5;k++)f.panel(x+pitch*(k/5-.5),base-.08,.012,1.93,.102,0x60738b)
  }
  f.panel(m,head,w+.09,.12,.126,white,.06)
  for(let j=1;j<5;j++)f.panel(m+w*(j/5-.5),head+.12,.042,.41,.11,white)
  f.panel(m,head+.53,w+.54,.17,.165,blue,.15)
  f.panel(m,head+.81,.82,.25,.09,iron,.07)
  f.panel(m,head+.85,.76,.17,.104,white)
  f.panel(m,base-.15,w+.25,.17,.33,granite,.35)
  // Timber bench against the closed leaves.
  const seat=m+.31,oak=0x805238
  for(const dx of [-.78,.78]){
    f.panel(seat+dx,base-.16,.09,.99,.24,oak,.09)
    f.panel(seat+dx,base-.16,.09,.57,.62,oak,.09)
  }
  for(const y of [.53,.71])f.panel(seat,base+y,1.85,.14,.29,oak,.06)
  f.panel(seat,base+.39,1.86,.07,.68,oak,.41)
}
