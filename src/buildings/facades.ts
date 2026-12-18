import * as T from 'three/webgpu'
import type {Part,Survey} from './village.ts'
import {local,type Grid} from '../terrain/grid.ts'

type V=T.Vector3
const stone=0xada591, coping=0xc4bda8, dark=0x272a29, cream=0xe6e3d4, wood=0x34423f
const up=new T.Vector3(0,1,0)

// Unindexed, flat-shaded details share a single draw call. Each elevation is
// expressed left to right as seen from outside, with heights in metres.
class Detail {
  xyz:number[]=[]
  rgb:number[]=[]
  colour=new T.Color()
  tri(a:V,b:V,c:V,tint:number){
    this.colour.setHex(tint)
    for(const v of [a,b,c]){
      this.xyz.push(v.x,v.y,v.z)
      this.rgb.push(this.colour.r,this.colour.g,this.colour.b)
    }
  }
  quad(a:V,b:V,c:V,d:V,tint:number){
    this.tri(a,b,c,tint);this.tri(a,c,d,tint)
  }
  finish(){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geom.computeVertexNormals()
    return new T.Mesh(geom,new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.8}))
  }
}

class Face {
  grade?:number[]
  timber=false
  length:number
  dir:V
  normal:V
  batch:Detail
  start:V
  height:number
  constructor(batch:Detail,start:V,end:V,height:number){
    this.batch=batch;this.start=start;this.height=height
    this.length=start.distanceTo(end)
    this.dir=end.clone().sub(start).normalize()
    this.normal=this.dir.clone().cross(up)
  }
  at(x:number,y:number,z:number){
    return this.start.clone().addScaledVector(this.dir,x).addScaledVector(up,y).addScaledVector(this.normal,z)
  }
  panel(x:number,y:number,w:number,h:number,z:number,tint:number,depth=0){
    const p=this.at(x-w/2,y,z),q=this.at(x+w/2,y,z)
    const r=q.clone().addScaledVector(up,h),s=p.clone().addScaledVector(up,h)
    this.batch.quad(p,q,r,s,tint)
    if(depth){
      const back=[p,q,r,s].map(v=>v.clone().addScaledVector(this.normal,-depth))
      const corners=[p,q,r,s]
      corners.forEach((v,i)=>{
        const j=(i+1)%4
        this.batch.quad(v,back[i],back[j],corners[j],tint)
      })
      this.batch.quad(back[3],back[2],back[1],back[0],tint)
    }
  }
  band(y:number,h=.14,tint=stone){
    this.panel(this.length/2,y,this.length+.13,h,.09,tint,.17)
  }
  disk(x:number,y:number,r:number,z:number,tint:number){
    const point=(i:number)=>this.at(x+r*Math.cos(i*Math.PI/16),y+r*Math.sin(i*Math.PI/16),z)
    for(let i=0;i<32;i++)this.batch.tri(this.at(x,y,z),point(i),point(i+1),tint)
  }
  sash(x:number,y:number,w=1,h=1.2,cols=3,rows=4){
    this.panel(x,y-.045,w+.15,h+.135,.028,0x514e45,.04)
    this.panel(x,y,w,h,.048,cream)
    this.panel(x,y+.06,w-.13,h-.12,.063,0x233139)
    this.panel(x,y+h*.51,w-.13,h*.49-.06,.068,0x415057)
    for(let i=1;i<cols;i++)this.panel(x+w*(i/cols-.5),y+.04,.032,h-.08,.085,cream)
    for(let i=1;i<rows;i++)this.panel(x,y+i*h/rows-.018,w,.04,.091,cream)
    if(this.timber){
      this.panel(x,y-.065,w+.09,.062,.105,cream,.108)
      return
    }
    this.panel(x,y-.12,w+.26,.11,.18,coping,.195)
    this.panel(x,y+h+.01,w+.32,.18,.11,stone,.12)
  }
  groundAt(x:number){
    const g=this.grade,t=x/this.length*((g?.length??2)-1),i=Math.floor(t)
    return g?g[i]+((g[i+1]??g[i])-g[i])*(t-i):0
  }
  door(x:number,w=1.04,h=2.12,tint=wood){
    const threshold=this.groundAt(x)
    h=Math.min(h+threshold,this.height-.24)
    this.panel(x,threshold-.42,w+.18,h+.46-threshold,.028,0x191b19,.035)
    this.panel(x,threshold-.31,w-.06,h+.22-threshold,.05,tint)
    for(let i=1;i<7;i++)this.panel(x+w*(i/7-.5),threshold-.25,.017,h+.15-threshold,.066,dark)
    for(const side of [-1,1])this.panel(x+side*(w/2+.085),threshold-.4,.15,h+.4-threshold,.12,stone,.13)
    this.panel(x,h,w+.55,.19,.16,coping,.17)
    this.panel(x,threshold-.32,w+.32,.38,.35,stone,.39)
    this.disk(x+w*.32,threshold+.98,.048,.09,0xc6aa70)
  }
  lamp(x:number,y:number){
    this.panel(x,y-.06,.12,.56,.22,dark,.24)
    this.panel(x,y,.22,.3,.34,0xe1ce92,.22)
    this.panel(x,y+.3,.32,.09,.39,wood,.31)
    this.panel(x,y-.05,.29,.065,.38,wood,.3)
  }
  // Pointed head with concentric stone reveals.
  lancet(x:number,y:number,w:number,h:number,z=.08,fill=0x243337){
    const spring=y+h-w*.85
    for(const [pad,ink,distance] of [[.14,coping,z],[.07,0x55524b,z+.018],[0,fill,z+.036]]){
      this.panel(x,y,w+pad*2,spring-y+.015,distance,ink)
      for(const side of [-1,1]){
        const point=(t:number)=>this.at(x+side*(w/2+pad)*(1-t*t),spring+(w*.85+pad)*t,distance)
        for(let i=0;i<8;i++){
          const a=point(i/8),b=point((i+1)/8)
          this.batch.tri(this.at(x,spring,distance),side>0?a:b,side>0?b:a,ink)
        }
      }
    }
  }
  gothic(x:number,y:number,w:number,h:number,bells=false){
    this.lancet(x,y,w,h)
    for(const sign of [-1,1]){
      const pos=x+sign*w*.23
      this.lancet(pos,y,w*.35,h*.78,.145,bells?0x191c1c:0x34454a)
      if(bells){
        for(let i=0;i<7;i++)this.panel(pos,y+.11+i*h*.088,w*.34,.1,.235,0x655f54,.08)
      }else{
        for(let i=1;i<4;i++)this.panel(pos,y+i*h*.16,w*.35,.04,.2,dark)
      }
    }
    this.panel(x,y,.12,h*.68,.22,stone,.12)
    this.disk(x,y+h*.81,w*.115,.19,coping)
    this.disk(x,y+h*.81,w*.075,.205,dark)
    this.panel(x,y-.16,w+.52,.16,.26,coping,.28)
  }
  clock(x:number,y:number){
    this.disk(x,y,1.08,.09,coping);this.disk(x,y,.97,.11,0x202825)
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6
      this.disk(x+.81*Math.sin(t),y+.81*Math.cos(t),.055,.13,0xe4d1a0)
    }
    this.panel(x,y,.052,.68,.16,cream)
    this.panel(x+.22,y-.028,.47,.056,.17,cream)
    this.disk(x,y,.09,.19,coping)
  }
}

function tower(f:Face,edge:number,stair:boolean){
  const mid=f.length/2,h=stair?20.45:f.height+.65
  if(stair)f.panel(mid,f.height-.1,f.length,h-f.height+.1,0,0x928d80,f.length/2)
  f.band(h-.22,.23)
  const count=stair?2:5
  for(let i=0;i<count;i++){
    const x=.21+i*(f.length-.42)/(count-1)
    f.panel(x,h-.02,.48,.58,.045,stone,.44)
    f.panel(x,h+.54,.55,.095,.08,coping,.52)
  }
  if(stair){
    for(const y of [4,8,12,16])f.panel(mid,y,.17,.84,.04,dark)
    return
  }
  for(const y of [6.6,12.1,h-1.3])f.band(y,.2)
  f.gothic(mid,13.1,2.65,4.95,true)
  if(edge===0){
    f.lancet(mid,0,2.5,4.4,.13,0x161817)
    for(let j=-5;j<=5;j++)f.panel(mid+j*.2,0,.1,1.84,.2,wood,.08)
    f.lancet(mid,4.8,.65,1.35)
    f.clock(mid,9.4)
  }else if(edge!==2){
    f.lancet(mid,9,.5,1.9)
  }
}

function church(f:Face,name:string,edge:number){
  const l=f.length,mid=l/2
  if(name==='Church tower'||name==='Tower stair'){
    tower(f,edge,name==='Tower stair');return
  }
  if(name==='Vestry porch'){if(edge===0)f.door(mid,.87,1.96);return}
  f.band(2.04,.13);f.band(f.height-.23,.21)
  if(name==='St Helen’s nave'){
    if(edge===2)for(const x of [.16,.5,.84])f.gothic(l*x,2.27,1.66,4.08)
    if(edge===0)for(const x of [.16,.43])f.gothic(l*x,2.27,1.66,4.08)
    if(edge===3){
      for(const sign of [-1,1])f.lancet(mid+sign*.83,2.4,1.04,4.45)
      f.disk(mid,8.16,1.19,.06,coping);f.disk(mid,8.16,1,.09,0x666358)
    }
  }else if(name==='St Helen’s chancel'){
    if(edge===2){f.gothic(l*.27,2.26,1.42,3.79);f.lancet(l*.76,2.26,.91,3.5)}
    if(edge===1)f.sash(mid,3.24,2.39,2.86,3,5)
  }else if(edge===3)f.gothic(mid,2,1.48,3.23)
}

function tavern(f:Face){
  const l=f.length
  // North elevation, left to right from the green.
  for(const [u,w] of [[.092,1.03],[.23,.83],[.49,1.14],[.84,1.22]])f.sash(l*u,.91+Math.max(0,f.groundAt(l*u)*.75),w,1.27,w>1?4:3)
  for(const u of [.273,.489])f.sash(l*u,4.13,.85,1.15,3,3)
  for(const u of [.33,.683]){f.door(l*u,.97,2.17,0x262e2b);f.lamp(l*u,2.58+f.groundAt(l*u))}
  f.panel(l*.23,.08,.72,.91,.26,0x202725,.17)
  for(let i=0;i<5;i++)f.panel(l*.23,.32+i*.095,.32+.12*(i%2),.018,.27,0xb7b6a2)
  for(const x of [.06,l-.06])f.panel(x,-.25,.11,f.height+.25,.14,dark,.13)
}

function shop(f:Face){
  const step=f.length/3
  for(let i=0;i<3;i++){
    const x=step*(i+.5),w=step-.59,h=f.height-.94
    const base=f.groundAt(x)-.65
    f.panel(x,base,w,h-base,.045,0x292723)
    for(let j=0;j<12;j++){
      const dx=w*((j+.5)/12-.5),rise=.27*(1-(dx*2/w)**2)
      f.panel(x+dx,h-.015,w/12+.01,rise+.025,.06,0x292723)
      f.panel(x+dx,h+rise,w/12-.012,.28,.14,0x945d44,.15)
    }
    for(const a of [-1,1]){
      const centre=x+a*w*.24
      f.panel(centre,base,w*.47,h-base-.09,.082,0x45433c)
      for(let j=-3;j<=3;j++)f.panel(centre+j*w*.06,base,.015,h-base-.1,.09,0x242420)
    }
    f.panel(x-w/2-.23,base,.47,h-base+.02,.5,stone,.52)
    if(i<2)f.panel(x+w/2+.25,h+.39,.59,.43,.073,dark)
  }
}

function stack(f:Face,x:number,y:number){
  f.panel(x,y-.5,.82,1.33,.4,0x918675,.81)
  f.panel(x,y+.79,1,.18,.49,coping,.99)
  f.panel(x,y+.96,.31,.43,.15,0x8f513a,.31)
  f.panel(x,y+1.32,.38,.1,.19,0x593d32,.38)
}

// Positions below are fractions of individual wall runs. The manor and pub
// have bespoke elevations. Secondary ranges use estimated bay patterns.
function openings(f:Face,pattern:string,upper=false){
  const width=f.length/pattern.length
  for(let i=0;i<pattern.length;i++){
    const x=(i+.5)*width,kind=pattern[i]
    if(kind==='-')continue
    if(kind==='d')f.door(x,Math.min(1.08,width*.66),Math.min(f.height-.38,2.1))
    if(kind==='w')f.sash(x,.86,Math.min(1.1,width*.6),Math.min(1.31,f.height-1.26))
    if(kind==='s')f.sash(x,1,.72,.87,2,2)
    if(kind==='b'){
      const h=Math.min(3.15,f.height-.21),w=Math.min(width-.45,3.25)
      f.panel(x,-1,w,h+1,.035,dark,.045)
      for(let j=0;j<10;j++)f.panel(x+(j-4.5)*w/10,-.7,w/10-.021,h+.64,.07,wood)
      f.panel(x,h,w+.31,.16,.13,stone,.14)
    }
    if(upper)f.sash(x,f.height-1.81,.89,1.26,3,3)
  }
}

function manor(f:Face,side:number){
  f.band(f.height-.42,.19,coping)
  if(side===0||side===2){
    f.band(3.06,.15)
    for(const u of [.1,.9])f.sash(f.length*u,.94,1.17,1.68,3,4)
    for(const u of [.34,.66])f.sash(f.length*u,1.08,.92,1.43,2,3)
    for(const u of [.1,.34,.5,.66,.9])f.sash(f.length*u,3.74,.94,1.46,2,3)
    f.door(f.length/2,1.31,2.45)
  }else if(side===1){
    f.sash(f.length*.5,.94,1.1,1.68,3,4)
    f.sash(f.length*.5,3.74,.94,1.46,2,3)
    f.panel(f.length*.5,-.54,.99,.61,.04,dark)
  }
}

// Wall IDs follow the roof polygon in config/village/roofs.json. See the
// elevation register in docs/village-stage-2.md for evidence and uncertainty.
function boarding(f:Face,part:Part,i:number,blue=false,horizontal=false){
  const l=f.length,h=f.height,base=part.bottom-part.ground
  f.timber=true
  const palette=horizontal?[0x272931,0x252731,0x2b2e37]:blue?[0x386197,0x315889,0x3b659b]:[0x807569,0x766e62,0x72685d,0x8c8275]
  if(blue)f.panel(l/2,base,l,.11-base,.027,0x8b8270,.05)
  const count=Math.ceil((horizontal?h-base:l)/(blue ? .105 : .185))
  for(let j=0;j<count;j++){
    const tint=palette[(j*17+Math.floor(j/5))%palette.length]
    if(horizontal)f.panel(l/2,base+j*(h-base)/count,l,(h-base)/count,.017,tint)
    else f.panel((j+.5)*l/count,base,l/count,h-base,.017,tint)
  }
  if(part.kind==='gable'&&i%2){
    f.batch.tri(f.at(0,h,.017),f.at(l,h,.017),f.at(l/2,h+part.rise,.017),palette[1])
  }
  for(const x of [.05,l-.05])f.panel(x,base,.1,h-base,.038,palette[1],.06)
  if(i%2===0)f.panel(l/2,h-.14,l+.14,.14,.115,blue?0x294a78:dark,.16)
}

function millcombe(f:Face,i:number,front:boolean){
  const l=f.length,m=l/2,h=f.height,render=0xf4f1e3,trim=0xdedccd
  // The rear section meets the front block along edge 2.
  if(!front&&i===2)return
  f.panel(m,-1.6,l,1.6+h+.56,.014,render,.06)
  f.band(.02,.27,trim);f.band(h-.34,.14,trim);f.band(h+.52,.12,trim)
  function blind(x:number,y:number,w:number){
    f.panel(x,y,w,1.46,.032,0xb4b0a3)
    f.panel(x,y,w-.08,1.39,.044,render)
    f.panel(x,y-.08,w+.15,.1,.13,trim,.12)
  }
  if(front&&i===2){
    const span=l*.45
    f.batch.tri(f.at(m-span/2,h+.6,.11),f.at(m+span/2,h+.6,.11),f.at(m,h+1.79,.11),render)
    for(const side of [-1,1]){
      const a=f.at(m+side*span/2,h+.6,.13),b=f.at(m,h+1.79,.13)
      const [p,q]=side<0?[a,b]:[b,a]
      f.batch.quad(p,q,q.clone().addScaledVector(up,.14),p.clone().addScaledVector(up,.14),trim)
      for(const y of [.74,3.78]){
        f.sash(m+side*l*.36,y,1.42,1.69,4,4)
        f.sash(m+side*1.85,y,.81,1.69,2,4)
      }
      f.panel(m+side*.79,.08,.19,2.6,.24,trim,.24)
    }
    blind(m,3.78,1.3)
    f.door(m,1.22,2.42,0x385678)
    f.panel(m,2.67,2.08,.18,.44,render,.45)
    f.panel(m,2.85,2.28,.1,.49,trim,.52)
  }else if(front&&i%2){
    f.sash(m,.74,1.42,1.69,4,4);blind(m,3.78,1.42)
  }else if(!front){
    if(i===0)openings(f,'wdw',true)
    else if(i===1){f.sash(m,.74,1.42,1.69,4,4);f.sash(m,4,.59,.8,1,2)}
    else for(const u of [.22,.5,.78]){
      f.sash(l*u,.74,.81,1.69,2,4)
      if(u===.5)f.sash(m,3.78,.81,1.69,2,4)
      else blind(l*u,3.78,.81)
    }
  }
}

function barn(f:Face,i:number){
  const l=f.length
  if(i===1){
    const x=l*.76
    // Raised southern entrance, descending away from the gable.
    const landing=.27
    f.panel(x,landing,1.38,2.37,.06,dark,.08)
    for(let j=0;j<8;j++)f.panel(x+(j-3.5)*.15,landing,.143,2.25,.09,wood)
    f.panel(x,landing+2.35,1.73,.19,.14,stone,.16)
    for(let j=0;j<6;j++)f.panel(x,-1.45,1.75,1.72-j*.17,.84+j*.33,stone,j===0 ? .9 : .34)
    f.sash(l*.52,4.02,.76,1.43,2,1)
  }else if(i===2){
    f.sash(l*.77,.8,1.24,1.42,4,1)
    f.door(l*.48,1.25,2.13)
    f.sash(l*.23,1.47,.92,1.22,4,1)
  }else if(i===0)f.door(l*.12,1.38,2.72)
}

function cladElevation(f:Face,part:Part,i:number){
  const name=part.name,l=f.length,m=l/2
  if(name==='Eastern house front'||name==='Eastern house rear'){
    millcombe(f,i,name.endsWith('front'))
  }else if(name==='Lane cottage'||name==='Lane cottage return'){
    boarding(f,part,i,true)
    if(name==='Lane cottage'&&i===0){
      for(const u of [.19,.81])f.sash(l*u,1.04,1.14,1.06,4,3)
      // Projecting blue entrance porch, facing east.
      f.panel(m,-.55,1.58,3.06,1.1,0x31588b,1.12)
      f.panel(m,.02,1.02,2.16,1.13,0x234772)
      f.batch.tri(f.at(m-.9,2.5,1.15),f.at(m+.9,2.5,1.15),f.at(m,3.09,1.15),0x31588b)
      for(const s of [-1,1]){
        const a=f.at(m+s*.92,2.5,1.22),b=f.at(m,3.12,1.22)
        const [p,q]=s<0?[a,b]:[b,a]
        f.batch.quad(p,q,q.clone().addScaledVector(f.normal,-1.25),p.clone().addScaledVector(f.normal,-1.25),dark)
      }
      for(let j=0;j<4;j++)f.panel(m,-1,1.32,1-j*.14,1.4+j*.31,stone,.32)
    }else if(name.endsWith('return')&&i===2){
      for(const u of [.24,.76])f.sash(l*u,1,.64,.72,2,2)
    }
  }else if(name.startsWith('Woodland ')){
    boarding(f,part,i)
    if(name==='Woodland house'&&i===0){
      for(const side of [-1,1]){
        f.door(m+side*.87,.85,2.08)
        for(const x of [m+side*.52,m+side*2.3])f.panel(x,-.45,.11,2.94,1.45,wood,.12)
        f.panel(m+side*1.41,.86,1.87,.095,1.46,wood,.12)
      }
      f.panel(m,-.46,4.74,.54,1.56,0x766958,1.59)
      f.panel(m,2.43,4.74,.13,1.54,0x625951,1.57)
    }else if(name!=='Woodland house'&&i===1)f.sash(m,.92,1.46,1.19,2,1)
    else if((name.includes('south')&&i===0)||(name.includes('north')&&i===2)){
      for(const u of [.24,.75])f.sash(l*u,1,1.28,1.12,2,1)
    }
  }else if(name.startsWith('Lower road')){
    boarding(f,part,i,false,true)
    if(name.endsWith('wing')){
      if(i===1)f.door(m)
      if(i===0)for(const u of [.21,.5,.79])f.sash(l*u,.79,.65,1.58,1,2)
    }
  }else if(name.startsWith('Long range')||name==='Rear cottages'){
    boarding(f,part,i)
    if(name==='Long range'&&i===2){
      // Church side of the front block. Leave the porch junction blank.
      for(const u of [.036,.11,.173,.241,.317,.391,.456,.525,.59,.652,.72,.9,.963]){
        f.sash(l*u,1.01,u===.11?1.78:1.23,1.16,u===.11?3:2,1)
      }
    }else if(i===0&&name==='Long range')openings(f,'wdwwdwwdwwdwwdww')
    else if(name==='Rear cottages')openings(f,['wswwswswws','s','wdwwwdwwwdw','s'][i])
    else if(name.endsWith('porch'))openings(f,['w','d','s',''][i])
  }else return false
  return true
}

const secondary:Record<string,string[]>={
  'Tavern rear':['s','','sds','s'],
  'Tavern annex':['-d-','','','s'],
  'West hall':['s--b--s','b','--b--','b'],
  'Range corner':['wdwww','','wdwww',''],
  'Barn flats':['wdw','w','wwd','w'],
  'Road store':['sw','d','ws',''],
  'Farm east':['b-b-b-b','b-b','',''],
  'Farm west':['','b-b','-b-b-',''],
  'Farm cross range':['b-b-b','','',''],
  'Stock shed':['bbbb','','',''],
  'Upper east shed':['-b-b--','b','bbbbbb',''],
  'Upper west shed':['bbbb','b','--b--',''],
  'North barn':['-b-','b-b','-b-',''],
  'Lane shed':['--b--','b','b-b-b',''],
  'Bend store':['sd','','',''],
  'Yard west':['wd','s','',''],
  'Yard east':['dw','s','',''],
  'Yard office':['wwd','','','']
}

function decorate(f:Face,part:Part,i:number){
  const name=part.name,l=f.length
  if(/^(St Helen|Church tower|Tower stair|Vestry)/.test(name)){
    church(f,name,i);return
  }
  if(cladElevation(f,part,i))return
  if(i%2===0&&part.kind!=='lean'){
    f.panel(l/2,f.height-.11,l+.06,.11,.13,dark,.17)
    if(l>6)f.panel(.14,-.5,.087,f.height+.43,.11,0x414440,.12)
  }
  if(name==='Tavern'){
    if(i===0)tavern(f)
    return
  }
  if(name==='Tavern wing'){
    if(i===3){
      f.sash(l*.28,3.32,.93,1.32,3,4)
      f.sash(l*.82,2.68,.79,.85,3,2)
    }
    if(i===0)openings(f,'s-w')
    return
  }
  if(name==='Old House'){manor(f,i);return}
  if(name==='Barn'){barn(f,i);return}
  if(name==='Radio Room'){
    if(i===0){
      f.door(l*.48,.94,2.08)
      for(const u of [.2,.79])f.sash(l*u,1,1.12,1.08,4,3)
    }else if(i===3)f.sash(l*.5,1.18,.56,.65,2,2)
    return
  }
  if(name==='Square Cottage'){
    if(i===2){
      f.sash(l*.23,1.63,1.03,1.09,4,3)
      f.sash(l*.23,4.18,.86,.79,2,2)
    }
    if(i===0)f.door(l*.24)
    if(i<3){
      const x=l*[.67,.53,.63][i]
      for(const y of [1,3.86])f.sash(x,y,1.06,1.67,3,4)
    }
    return
  }
  if(name==='East cottages'){
    f.band(f.height-.22,.18,coping)
    if(i===0){
      for(const u of [.074,.2,.326,.436,.564,.674,.8,.926])f.sash(l*u,.55,1.05,1.66,3,4)
      f.door(l*.5,1,2.18,cream)
    }else if(i===2)openings(f,'wwdwwwdww')
    return
  }
  if(name.startsWith('Shop ')){
    if(i===0)shop(f)
    if(i===2)openings(f,'s--s')
    return
  }
  const pattern=secondary[name]?.[i]
  if(pattern)openings(f,pattern,name.startsWith('Eastern house'))
  else if(!secondary[name]&&i===0&&l>2.8&&f.height>1.96&&part.kind!=='lean')openings(f,'d')
}

export function facadeGeometry(survey:Survey,grid:Grid){
  const batch=new Detail()
  const [west,top]=local(grid,survey.west,survey.north)
  for(const part of survey.parts){
    if(part.kind==='bay')continue
    const corners=part.points.map(([x,z])=>new T.Vector3(west+x,part.ground,top+z))
    const [a,b,c,d]=corners
    const reverse=(b.x-a.x)*(d.z-a.z)-(d.x-a.x)*(b.z-a.z)<0
    for(let i=0;i<4;i++){
      const first=corners[i],last=corners[(i+1)%4]
      const f=new Face(batch,reverse?first:last,reverse?last:first,part.eave-part.ground)
      f.grade=part.grade?.[i]
      decorate(f,part,i)
    }
    const ridge=new Face(batch,a.clone().lerp(d,.5),b.clone().lerp(c,.5),part.eave-part.ground)
    const h=ridge.height+part.rise
    if(part.name==='Tavern wing')stack(ridge,.47,h)
    if(part.name==='East cottages'){
      const inset=a.distanceTo(d)/2
      for(const x of [inset,ridge.length-inset])stack(ridge,x,h)
    }
    if(part.name==='Barn')stack(ridge,.41,h)
    if(part.name==='Lower road wing'){
      const x=ridge.length-1.8
      ridge.panel(x,h-.45,1.02,2,.42,0xae9278,.85)
      for(const dx of [-.25,.25])ridge.panel(x+dx,h+1.55,.27,.29,.14,coping,.29)
    }
    if(part.name==='Old House'){
      for(const x of [.66,ridge.length-.66])stack(ridge,x,h)
    }
    if(part.name==='Square Cottage')stack(ridge,ridge.length*.5,h)
    if(part.name==='Tavern')ridge.panel(ridge.length/2,h-.04,ridge.length,.12,.09,0x885540,.18)
  }
  return batch.finish()
}
