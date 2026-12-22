import {corrugatedLeanTo,foldedEaves,yardDeck} from './sheet-roofs.ts'
import {cottageRoof,schoolPorch} from './cottage-roofs.ts'
import {stationRoof} from './station-roofs.ts'
import {pitchedRoof} from './roofing.ts'
import {quartersWall,quartersFlue} from './quarters-ranges.ts'
import {officeWall} from './yard-office.ts'
import {flatsRoof,flatsWall} from './barn-flats.ts'
import {serviceRange} from './millcombe-range.ts'
import {roundRoof,roundDoor} from './roundhouse.ts'
import {quartersFront} from './quarters.ts'
import {blackShed,blackShedRoof} from './black-shed.ts'
import {squareWall,squareRoof,courtWall} from './square.ts'
import {brambleRoof,brambleWall} from './bramble.ts'
import {hanmersWall,hanmersRoof} from './hanmers.ts'
import {siteParts} from './parts.ts'
import {radioRoof,radioWall} from './radio.ts'
import {stJohns} from './st-johns.ts'
import {shed,shedRidge,folly,roundhouseArc,rocketShed} from './outbuildings.ts'
import {church,churchRoof} from './church.ts'
import {Detail} from './detail.ts'
import {islandWall,islandRidge,beacon,type Site} from './landmarks.ts'
import * as T from 'three/webgpu'
import type {Part,Survey} from './village.ts'
import {local,type Grid} from '../terrain/grid.ts'

type V=T.Vector3
const stone=0xada591, coping=0xc4bda8, dark=0x272a29, cream=0xe6e3d4, wood=0x34423f
const up=new T.Vector3(0,1,0)

export class Face {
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
  sash(x:number,y:number,w=1,h=1.2,cols=3,rows=4,sill=coping){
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
    this.panel(x,y-.12,w+.26,.11,.18,sill,.195)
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
}

// Segmental heads with individually angled stones above the opening.
function arch(f:Face,x:number,y:number,w:number,rise:number,brick=false){
  const n=brick?21:11
  const point=(j:number,outer:boolean)=>{
    const t=2*j/n-1
    return f.at(x+t*(w/2+(outer?.12:0)),y+rise*(1-t*t)+(outer?.24:0),.175)
  }
  for(let j=0;j<n;j++){
    const a=j+.026,b=j+.974
    f.batch.quad(point(a,false),point(b,false),point(b,true),point(a,true),
      brick?[0x995c41,0xa26950,0x884e37][j%3]:j%2?stone:coping)
  }
}

function graniteStack(f:Face,x:number,y:number,w:number,depth:number){
  f.panel(x,y-.72,w,1.87,depth/2,0x948977,depth)
  f.panel(x,y+.88,w+.21,.18,depth/2+.1,coping,depth+.2)
  f.panel(x,y+1.15,w*.6,.025,depth*.31,dark,depth*.62)
}

function gableCoping(f:Face,rise:number){
  const top=(j:number,z:number)=>f.at(f.length*j/2,f.height+(j===1?rise:0)+.14,z)
  for(let i=0;i<2;i++){
    const a=top(i,.1),b=top(i+1,.1)
    f.batch.quad(a,b,top(i+1,-.24),top(i,-.24),coping)
    f.batch.quad(a.clone().addScaledVector(up,-.22),b.clone().addScaledVector(up,-.22),b,a,stone)
  }
}

function tavernBay(f:Face){
  const x=f.length*.68
  f.panel(x,-1.15,2.45,1.86,.79,stone,.81)
  f.panel(x,.71,2.45,1.83,.79,0x948b79,.81)
  f.panel(x,2.54,2.69,.2,.91,coping,.93)
  f.panel(x,2.74,2.68,.048,.9,0x777a78,.92)
  const left=f.at(x-1.225,0,.79),right=f.at(x+1.225,0,.79)
  new Face(f.batch,left,right,f.height).sash(1.225,.83,1.93,1.48,3,4)
  new Face(f.batch,f.at(x-1.225,0,0),left,f.height).sash(.4,.83,.45,1.48,1,4)
  new Face(f.batch,right,f.at(x+1.225,0,0),f.height).sash(.4,.83,.45,1.48,1,4)
  f.door(f.length*.24,1,2.14)
}

function tavern(f:Face){
  const l=f.length,granite=0x898476
  // From the green, the narrow second light sits in a blocked doorway.
  const sashes=[[.093,1.06,.99,1.27,4],[.232,.81,.94,1.21,3],
    [.482,1.17,1.01,1.33,4],[.844,1.29,1.32,1.14,4]]
  for(const [u,w,y,h,cols] of sashes){
    const x=l*u
    f.sash(x,y,w,h,cols,cols===3?4:3,granite)
    if(cols===4)f.panel(x,y,.075,h,.099,cream)
  }
  // Top-hung vent projecting over the first casement.
  const v=l*.093-.27
  f.batch.quad(f.at(v-.25,1.73,.25),f.at(v+.25,1.73,.25),
    f.at(v+.25,2.24,.1),f.at(v-.25,2.24,.1),0x737e84)
  f.panel(v,1.7,.53,.041,.26,cream)
  for(const u of [.267,.484]){
    f.sash(l*u,4.17,.82,1.19,4,3,granite)
    f.panel(l*u,4.17,.068,1.19,.104,cream)
  }
  for(const u of [.326,.683]){
    const x=l*u,base=f.groundAt(x),head=base+(u<.5?2.06:2.13)
    // Depth of the two open portals is suggested by projecting the jambs.
    f.panel(x,base-.2,1.04,head-base+.2,.034,0x19191b)
    for(const side of [-1,1]){
      f.panel(x+side*.44,base-.14,.11,head-base+.14,.078,0x45433c,.061)
      f.panel(x+side*.544,base-.18,.115,head-base+.18,.195,granite,.19)
    }
    f.panel(x,head,1.54,.27,.22,granite,.23)
    f.panel(x,base-.27,1.19,.31,.47,granite,.5)
    f.lamp(x,head+.36)
    f.panel(x,head+.65,.39,.068,.4,0x436464,.34)
    if(u<.5){
      f.panel(x,head+.015,1.44,.232,.257,0x4a403b,.052)
      // Low-resolution painted lettering on the narrow board above the door.
      const glyphs:Record<string,string>={M:'57555',A:'25755',R:'65765',I:'72227',
        S:'74617',C:'74447',O:'75557',T:'72222',V:'55552',E:'74647',N:'57775',' ':'00000'}
      for(const [j,c] of [...'MARISCO TAVERN'].entries()){
        for(let r=0;r<5;r++)for(let k=0;k<3;k++){
          if(Number(glyphs[c][r])&(4>>k))f.panel(x+(4*j+k-27)*.023,head+.19-r*.032,.024,.033,.262,cream)
        }
      }
    }
  }
  const board=l*.255
  f.panel(board,.01,.59,.91,.44,0x202725,.15)
  for(let i=0;i<6;i++)f.panel(board,.3+i*.085,.29+.1*(i%2),.016,.45,0xb7b6a2)
  for(const x of [.06,l-.06])f.panel(x,-.25,.11,f.height+.25,.14,dark,.13)
}

// The east front climbs from the open stores to the shop. Only alternate
// piers have raking buttresses. Each course projects farther at the foot.
function shopButtress(f:Face,x:number,h:number){
  const base=f.groundAt(x)-.48
  const point=(side:number,t:number,front:boolean)=>f.at(x+side*(.31-.07*t),
    base+(h-base)*t,front?1.94-1.66*t:-.025)
  for(let j=0;j<9;j++){
    const a=j/9,b=(j+1)/9
    const tint=[0xa39e8e,0xb8b09d,0x989383,0xb3ad9f][j%4]
    const course=(t:number)=>[point(-1,t,false),point(-1,t,true),point(1,t,true),point(1,t,false)]
    const bottom=course(a),top=course(b)
    for(let k=0;k<3;k++)f.batch.quad(bottom[k],bottom[k+1],top[k+1],top[k],k===1?tint:[0x928c7d,0xaaa390,0x888579,0x9f998d][j%4])
  }
  f.batch.quad(point(-1,1,true),point(1,1,true),point(1,1,false),point(-1,1,false),coping)
}

function shop(f:Face,north:boolean){
  const step=f.length/3,h=f.height-(north?1.08:1.22)
  for(let i=0;i<3;i++){
    const x=step*(i+.5),w=step-.69,base=f.groundAt(x)-.55
    const bay=i+(north?3:0),open=bay<2,clad=0xa59f81
    f.panel(x,base,w,h-base,.045,open?0x191917:clad)
    arch(f,x,h,w,.3,true)
    for(let j=0;j<16;j++){
      const edge=(k:number)=>f.at(x+w*(k/16-.5),h+.3*(1-(k/8-1)**2),.06)
      f.batch.tri(f.at(x,h-.01,.06),edge(j+1),edge(j),open?dark:0x897f67)
    }
    if(open){
      // The first bay holds a rack. Leave the fire engine bay clear.
      f.panel(x+w*.41,base,w*.18,h-base,.058,0x343331)
      if(!i){
        for(const u of [.12,.28,.44])f.panel(x+w*u,base,.078,h-base,.12,0x56534a,.08)
        for(let j=1;j<=3;j++)f.panel(x+w*.28,h-j*.59,w*.37,.072,.13,0x656052,.09)
      }
    }else{
      for(let y=h-.15;y>base;y-=.15)f.panel(x,y,w,.017,.053,0x78735f)
      if(bay===4||bay===3){
        const width=bay===4?w-.09:w*.49,cx=bay===4?x:x+w*.228
        const sill=h-1.51
        f.panel(cx,base,width,sill-base,.068,0x898476)
        f.panel(cx,sill,width,1.42,.08,cream)
        f.panel(cx,sill+.07,width-.14,1.28,.091,0x293943)
        f.panel(cx,sill+1.06,width-.14,.29,.095,0x50616a)
        f.panel(cx,sill+1,width,.06,.107,cream)
        for(const u of (bay===4?[-1/6,1/6]:[0]))f.panel(cx+width*u,sill,.066,1.42,.109,cream)
        f.panel(cx,sill-.08,width+.07,.09,.17,coping,.12)
      }
      if(bay===4){
        f.panel(x,h+.015,1.5,.21,.12,dark)
        f.panel(x,h+.04,1.44,.16,.128,cream)
      }else{
        const dx=x+(bay===5?.22:-.235)*w
        f.panel(dx,base,1.11,h-base,.082,cream)
        f.panel(dx,base,.99,h-base-.058,.09,0x201f1e)
        if(bay===2){
          f.panel(x+.76,h-1.39,.68,1.23,.15,dark,.1)
          f.panel(x+.76,h-1.33,.56,1.11,.16,0xb9c7ce)
        }
      }
    }
    if(bay===1||bay===3||bay===5)shopButtress(f,i*step,h+.19)
    if(i>0||bay===3){
      const cx=Math.max(.32,i*step),top=f.height-.13
      f.panel(cx,h+.24,.78,top-h-.24,.065,0x817c65)
      for(let y=top-.12;y>h+.24;y-=.12)f.panel(cx,y,.78,.022,.08,0x565347)
    }
  }
}

// Government House. Rectangular ashlar stacks with a moulded cap and
// no projecting pots. The south flue is blocked (NT MNA102809).
function governmentStack(f:Face,x:number,y:number){
  f.panel(x,y-.68,.84,1.64,.69,0x837e74,1.38)
  f.panel(x,y-.14,1,.25,.79,0x6f7279,1.58)
  for(let j=0;j<2;j++)f.panel(x,y+.12+j*.42,.87,.406,.71,j?stone:0x988d7f,1.42)
  f.panel(x,y+.92,.93,.095,.75,stone,1.5)
  f.panel(x,y+1.015,1.08,.12,.84,coping,1.68)
  f.panel(x,y+1.135,.96,.084,.77,stone,1.54)
}

// The two visible enclosure runs follow the 2023 aerial trace. The rear
// lawn is cut into the hillside, with the bank rising towards the ends.
function governmentWalls(f:Face){
  const corner=f.at(25,0,10.3)
  const west=new Face(f.batch,corner,f.at(-10.5,0,8.6),0)
  const south=new Face(f.batch,f.at(34,0,-16.6),corner,0)
  for(const wall of [west,south]){
    const n=Math.round(wall.length/.68),step=wall.length/n
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=(1-t)*wall.length
      const h=wall===west?3.54+1.42*(2*t-1)**2:4.96-2.42*t
      const z=wall===west ? .31 : .26
      wall.panel(x,-.9,step,h+.9,z,0x857d6c,z*2)
      for(let row=0;row<10;row++){
        const tint=[0x999181,0x857c70,0xaaa292,0x908675,0x8b8376][(j*7+row*3+row*j)%5]
        wall.panel(x,h-.215*(row+1),step-.014,.2,z+.028,tint,.04)
      }
      if(j%2===0)wall.panel(x,h-.015,step*.87,.21,z+.06,stone,z*2+.12)
      if(wall===west&&j%8===3){
        wall.panel(x,-.6,.54,h+.48,.74,0x948976,.46)
        wall.panel(x,h-.18,.65,.16,.77,coping,.56)
      }
    }
  }
}

// Positions below are fractions of individual wall runs. The manor and pub
// have bespoke elevations. Secondary ranges use estimated bay patterns.
function openings(f:Face,pattern:string){
  const width=f.length/pattern.length
  for(let i=0;i<pattern.length;i++){
    const x=(i+.5)*width,kind=pattern[i]
    if(kind==='-')continue
    if(kind==='d')f.door(x,Math.min(1.08,width*.66),Math.min(f.height-.38,2.1))
    if(kind==='w')f.sash(x,.86,Math.min(1.1,width*.6),Math.min(1.31,f.height-1.26))
    if(kind==='s')f.sash(x,1,.72,.87,2,2)
  }
}

function manor(f:Face,side:number){
  const l=f.length,m=l/2,h=f.height,grey=0x939089
  // Single high string below the parapet. The west string follows the recess.
  f.band(h-.08,.1,grey)
  if(side===0||side===2){
    const centre=new Face(f.batch,f.at(0,0,-.19),f.at(l,0,-.19),h)
    const east=side===0
    for(const sign of [-1,1]){
      f.panel(m+sign*l*.35,h-1.23,.3*l,.25,.095,grey,.125)
      const x=m+sign*l*.39
      f.sash(x,.89,1.12,1.67,3,4,grey)
      f.sash(x,3.55,.99,1.08,3,2,grey)
      for(const y of [1.05,3.55])centre.sash(m+sign*l*.11,y,1.04,y>3?1.08:1.32,3,2,grey)
      const pipe=m+sign*(l*.2+.054)
      f.panel(pipe,-.62,.09,h+.62,.124,0x433e37,.103)
      for(const y of [.6,2.92,4.67])f.panel(pipe,y,.125,.05,.143,dark,.11)
      if(east)for(const u of [.035,.066,.16,.19]){
        centre.panel(m+sign*u*l,h-1.5,.28,.28,.22,stone,.245)
      }
    }
    centre.panel(m,h-1.23,l*.4,.25,east ? .29:.095,grey,east ? .315:.125)
    const y=f.groundAt(m),w=east?1.25:.92
    centre.panel(m,y-.1,w+.18,2.31,.028,0x352f26,.045)
    centre.panel(m,y+2.21,w+.48,.22,.094,stone,.12)
    for(const sign of [-1,1])centre.panel(m+sign*(w/2+.11),y-.05,.15,2.26,.095,grey,.125)
    if(east){
      for(const sign of [-1,1]){
        const x=m+sign*.32
        centre.panel(x,y-.03,.62,2.21,.05,wood)
        for(let j=0;j<3;j++){
          centre.panel(x,y+.1+j*.69,.47,.57,.066,0x212d2b)
          centre.panel(x,y+.14+j*.69,.39,.49,.08,0x44544f)
        }
        centre.disk(m+sign*.09,y+1.03,.039,.115,0xc6aa70)
      }
    }else{
      for(let j=-2;j<=2;j++)centre.panel(m+j*w/5,y-.05,w/5-.013,2.23,.061,0xcac0a1)
      centre.disk(m+.34,y+1,.043,.083,dark)
      // Flagstones follow the grade along the courtyard.
      for(let j=0;j<24;j++){
        const x=(j+.5)*l/24
        const top=f.groundAt(x)+.055
        f.panel(x,-1.2,l/24,top+1.11,1.22,grey,1.44)
        f.panel(x,top-.095,l/24-.012,.095,1.24,j%2?grey:stone,1.46)
      }
    }
  }else{
    f.band(h-1.23,.25,grey)
    if(side===1){
      // The south gable faces the same path as Square Cottage.
      const x=l*.35
      f.sash(x,.94,1.1,1.68,3,4)
      f.sash(x,3.74,1.03,.99,3,2)
      f.panel(x,-1.23,1.08,1.65,.04,dark)
      for(const dx of [-.24,.24])f.panel(x+dx,-1.2,.465,1.51,.064,0x948f7b)
      f.panel(x,.38,1.32,.176,.121,stone,.14)
    }
  }
}

// Wall IDs follow the roof polygon in config/village/roofs.json. See the
// elevation register in docs/village-stage-2.md for evidence and uncertainty.
function boarding(f:Face,part:Part,i:number,blue=false,horizontal=false){
  const l=f.length,h=f.height,base=part.bottom-part.ground
  f.timber=true
  const palette=part.name.startsWith('Long range')?[0x99948d,0x9b9591,0x8d857f,0xa69e94,0x999089,0x847f7b,0x958d84]:part.name.startsWith('Lower road')?[0x493e40,0x443a3f,0x51474a]:horizontal?[0x272931,0x252731,0x2b2e37]:blue?[0x386197,0x315889,0x3b659b]:[0x807569,0x766e62,0x72685d,0x8c8275]
  if(blue||horizontal){
    f.panel(l/2,base,l,.11-base,.027,0x8b8270,.05)
    if(blue)for(const y of [.11,.185])f.panel(l/2,y,l,.074,.044,0x956953,.06)
  }
  const count=Math.ceil((horizontal?h-base:l)/(blue ? .105 : .185))
  for(let j=0;j<count;j++){
    const tint=palette[(j*17+Math.floor(j/5))%palette.length]
    if(horizontal)f.panel(l/2,base+j*(h-base)/count,l,(h-base)/count,.017,tint)
    else f.panel((j+.5)*l/count,base,l/count,h-base,.017,tint)
  }
  if(part.kind==='gable'&&i%2){
    f.batch.tri(f.at(0,h,.017),f.at(l,h,.017),f.at(l/2,h+part.rise,.017),palette[1])
    // Sloping bargeboards, including the exposed shingled ends of the Quarters.
    for(const side of [-1,1]){
      const a=f.at(l/2+side*l/2,h,.075),b=f.at(l/2,h+part.rise,.075)
      const [p,q]=side<0?[a,b]:[b,a]
      f.batch.quad(p.clone().addScaledVector(up,-.14),q.clone().addScaledVector(up,-.14),q,p,dark)
    }
  }
  for(const x of [.05,l-.05])f.panel(x,base,.1,h-base,.038,palette[1],.06)
  if(i%2===0)f.panel(l/2,h-.14,l+.14,.14,.115,blue?0x294a78:dark,.16)
}

function millcombe(f:Face,i:number,front:boolean){
  const l=f.length,m=l/2,h=f.height,render=0xfafbf9,trim=0xe3e4e2
  // The rear section meets the front block along edge 2.
  if(!front&&i===2)return
  // Omit the central section of parapet over the internal roof junction.
  if(front&&i===0){
    for(const x of [1.31,l-1.31]){
      f.panel(x,-1.6,2.62,1.6+h+.56,.014,render,.06)
      f.panel(x,h+.52,2.62,.12,.1,trim,.2)
      f.panel(x,h-.34,2.62,.14,.1,trim,.2)
    }
    return
  }
  f.panel(m,-1.6,l,1.6+h+.56,.014,render,.06)
  f.band(.02,.27,trim);f.band(h-.34,.14,trim);f.band(h+.52,.12,trim)
  // Rendered reveals replace the generic projecting granite lintel.
  function light(face:Face,x:number,y:number,w:number,height:number,cols:number,rows:number){
    face.panel(x,y-.04,w+.12,height+.14,.033,0x787973)
    face.panel(x,y,w,height,.052,cream)
    face.panel(x,y+.05,w-.1,height-.1,.062,0x394654)
    for(let k=1;k<cols;k++)face.panel(x+w*(k/cols-.5),y,.03,height,.078,cream)
    for(let k=1;k<rows;k++)face.panel(x,y+height*k/rows-.02,w,k===rows/2 ? .058 : .03,.084,cream)
    face.panel(x,y+height,w+.12,.09,.124,0xbebeb7,.101)
    face.panel(x,y-.12,w+.23,.12,.21,trim,.2)
  }
  function blind(x:number,y:number,w:number,face:Face=f){
    face.panel(x,y,w,1.72,.032,0xb4b0a3)
    face.panel(x,y,w-.08,1.59,.044,render)
    face.panel(x,y-.08,w+.15,.1,.13,trim,.12)
  }
  if(front&&i===2){
    // The centre three bays break forward as a single rendered block.
    const span=l*.38,c=span/2
    const centre=new Face(f.batch,f.at(m-c,0,.38),f.at(m+c,0,.38),h)
    f.panel(m,-1.6,span,1.6+h+.56,.38,render,.42)
    for(const [y,t] of [[.02,.27],[h-.34,.14],[h+.52,.12]])f.panel(m,y,span+.12,t,.47,trim,.45)
    centre.batch.tri(centre.at(0,h+.6,.01),centre.at(span,h+.6,.01),centre.at(c,h+1.79,.01),render)
    // The rear face of the pediment is visible over the valley.
    f.batch.tri(centre.at(span,h+.6,-.2),centre.at(0,h+.6,-.2),centre.at(c,h+1.79,-.2),0x909898)
    for(const side of [-1,1]){
      const a=centre.at(c+side*span/2,h+.6,.13),b=centre.at(c,h+1.79,.13)
      const [p,q]=side<0?[a,b]:[b,a]
      f.batch.quad(p,q,q.clone().addScaledVector(up,.14),p.clone().addScaledVector(up,.14),trim)
      f.batch.quad(p,q,q.clone().addScaledVector(centre.normal,-.34),p.clone().addScaledVector(centre.normal,-.34),trim)
      const inner=centre.at(c+side*(c-.71),h+.68,.055),peak=centre.at(c,h+1.56,.055)
      const [u,v]=side<0?[inner,peak]:[peak,inner]
      f.batch.quad(u,v,v.clone().addScaledVector(up,.056),u.clone().addScaledVector(up,.056),0xbcbeb9)
      for(const y of [.74,3.78]){
        const x=m+side*l*.35
        light(f,x,y,1.42,1.69,4,4)
        light(centre,c+side*1.94,y,.81,1.69,1,2)
        for(const j of [-1,1]){
          centre.panel(c+side*1.94+j*.26,y,.035,1.69,.08,cream)
          centre.panel(c+side*1.94,y+.84+j*.67,.81,.035,.08,cream)
        }
      }
      centre.panel(c+side*.79,.08,.19,2.6,.24,trim,.24)
      centre.panel(c+side*.32,.04,.62,2.12,.06,0x486f9b)
      centre.panel(c+side*.32,.95,.46,1.08,.07,0x405c79)
      centre.panel(c+side*.32,.17,.46,.64,.07,0x365980)
      centre.panel(c+side*.74,2.39,.23,.28,.37,trim,.4)
      centre.panel(c+side*.76,2.53,.32,.12,.42,trim,.4)
      centre.panel(c+side*.76,2.3,.18,.15,.31,render,.29)
      centre.disk(c+side*.085,1.06,.035,.098,0xc3a868)
      centre.panel(c+side*2.74,.2,.26,.14,.05,0x646763)
      // Axial stacks with square buff pots.
      const sx=m+side*l*.155,sy=h+.24
      f.panel(sx,sy,.73,1.37,-3.88,render,1.52)
      f.panel(sx,sy+1.34,.85,.14,-3.82,trim,1.64)
      for(const z of [-4.01,-4.48,-4.95])f.panel(sx,sy+1.48,.24,.4,z,0xc1a569,.24)
    }
    blind(c,3.78,1.15,centre)
    // Shallow rooflight between the stacks.
    f.panel(m,h+.47,1.81,.24,-4.81,trim,1.2)
    f.panel(m,h+.71,1.65,.038,-4.89,0x879294,1.04)
    centre.panel(c,2.19,1.26,.36,.07,0x374b53)
    for(const side of [-1,1])for(const dy of [-.17,.17]){
      const a=centre.at(c,2.37+dy,.08),b=centre.at(c+side*.49,2.37,.08)
      const [p,q]=side<0?[a,b]:[b,a]
      f.batch.quad(p,q,q.clone().addScaledVector(up,.03),p.clone().addScaledVector(up,.03),cream)
    }
    centre.panel(c,2.67,2.18,.15,.44,render,.45)
    f.batch.tri(centre.at(c-1.13,2.82,.44),centre.at(c+1.13,2.82,.44),centre.at(c,3.14,.44),trim)
    centre.panel(c,2.8,2.31,.082,.5,trim,.5)
    centre.panel(c,-.52,2,.61,1.31,stone,1.35)
    centre.panel(c,-.5,2.24,.49,1.58,coping,.39)
    // Gate piers flank the lawn.
    for(const side of [-1,1]){
      const x=m+side*(m+.34)
      f.panel(x,-1.2,.32,3.08,2.04,trim,2.12)
      f.panel(x,1.87,.42,.1,2.04,render,2.12)
      for(let j=0;j<8;j++)f.panel(x,-.21,.045,2.03,2.13+j*.112,0x4f504a,.038)
      f.panel(x,1.79,.38,.12,3.16,trim,1.2)
      f.panel(x,-.77,.82,2.93,3.82,render,.82)
      f.panel(x,.21,.47,1.54,3.853,trim)
      f.panel(x,2.04,.94,.14,3.88,trim,.94)
      for(const dir of [-1,1]){
        const z=3.41+dir*.47
        const a=f.at(x-.47,2.18,z),b=f.at(x+.47,2.18,z),peak=f.at(x,2.42,z)
        f.batch.tri(dir>0?a:b,dir>0?b:a,peak,render)
      }
      for(const d of [-1,1]){
        const a=f.at(x+d*.47,2.18,3.41-d*.47),b=f.at(x+d*.47,2.18,3.41+d*.47)
        f.batch.quad(b,a,f.at(x,2.42,3.41-d*.47),f.at(x,2.42,3.41+d*.47),trim)
      }
    }
  }else if(front&&i%2){
    light(f,m,.74,1.42,1.69,4,4);blind(m,3.78,1.42)
  }else if(!front){
    if(i===0){
      for(const u of [.15,.85])light(f,l*u,3.78,1.42,1.69,4,4)
      for(const u of [.414,.586])light(f,l*u,3.78,.49,1.69,2,4)
      for(const u of [.36,.64])f.panel(l*u,.32,.13,h-.66,.13,render,.13)
      f.panel(m,h-.44,l*.29,.18,.17,trim,.16)
      blind(m,3.78,1.15)
      for(const u of [.1,.21])light(f,l*u,.56,1.07,1.93,3,6)
      for(const u of [.35,.65,.77,.89]){
        blind(l*u,.94,1.08)
        light(f,l*u+.21,.94,.64,1.46,2,4)
      }
      f.door(m,1.12,2.14,0x486f9b)
      light(f,m,2.39,1.12,.38,2,1)
    }
    else if(i===1){light(f,m,.74,1.42,1.69,4,4);light(f,m,4,.59,.8,1,2)}
    else for(const u of [.22,.5,.78]){
      light(f,l*u,.74,.81,1.69,2,4)
      if(u===.5)light(f,m,3.78,.81,1.69,2,4)
      else blind(l*u,3.78,.81)
    }
  }
}

function barn(f:Face,i:number,rise:number){
  const l=f.length
  // Alternate long and short returns of the squared corner stones. The
  // blocks diminish towards the eaves (Manor Farm survey MNA105178).
  for(const side of [0,1]){
    const foot=f.groundAt(side*l)-.35
    const rows=Math.round((f.height-foot)/.31)
    for(let j=0;j<rows;j++){
      const y=(t:number)=>foot+(f.height-foot)*t*(1.24-.24*t)
      const w=((j+i)%2?.54:.34)*(1.12-.32*j/rows)
      const bottom=y(j/rows)
      f.panel(side?l-w/2:w/2,bottom,w,y((j+1)/rows)-bottom-.015,.031,
        [0x757474,0x898984,0x767773,0x6d6f6c][j%4],.04)
    }
  }
  if(i===1){
    const ironwork=0x382e2a,x=l*.753,landing=.27,head=landing+2.16
    // Eight oak boards sit in shadow below the shallow segmental head.
    f.panel(x,landing,1.18,2.18,.042,0x201b18)
    for(let j=0;j<8;j++)f.panel(x-.087+(j-3.5)*.116,landing,.11,2.03,.06,j%2?0x755641:0x674b38)
    f.panel(x-.087,head-.2,.93,.1,.08,0x543f35)
    f.disk(x-.43,landing+.94,.035,.093,ironwork)
    for(const side of [-1,1]){
      for(let n=0;n<9;n++)f.panel(x+side*.61,landing+n*.24,.106,.234,.173,n%2?0x827d75:0x969083,.16)
      f.panel(side<0 ? .18:l-.18,f.height-.36,.39,.5,.122,0x898885,.16)
    }
    arch(f,x,head,1.18,.105)
    // Six granite treads with a continuous iron handrail down the right side.
    for(let j=0;j<6;j++){
      const z=.95+j*.335,y=landing-j*.178
      f.panel(x,-1.45,1.51,y+1.37,z,0x666564,j===0 ? .98 : .34)
      f.panel(x,y-.085,1.55,.085,z+.032,0xb2aea3,j===0 ? .97 : .35)
      if(j%2===1||!j)f.panel(x+.727,y-.04,.033,1.01,z,ironwork,.033)
    }
    for(const side of [-1,1]){
      const at=(j:number,dy:number)=>f.at(x+.727+side*.018,landing+.96-j*.178+dy,.95+j*.335)
      const a=at(0,0),b=at(5,0),c=at(5,.043),d=at(0,.043)
      if(side>0)f.batch.quad(b,a,d,c,ironwork)
      else f.batch.quad(a,b,c,d,ironwork)
      if(side>0)f.batch.quad(d,c,c.clone().addScaledVector(f.dir,-.036),d.clone().addScaledVector(f.dir,-.036),ironwork)
    }
    const u=l*.554
    f.panel(u,3.87,.76,1.64,.038,0x22262b)
    for(const dx of [-.17,.17])f.panel(u+dx,3.94,.26,1.5,.06,0x425468)
    f.panel(u,3.93,.055,1.52,.093,cream)
    f.panel(u,3.815,.88,.085,.136,stone,.14)
    arch(f,u,5.49,.77,.075)
  }else if(i===2){
    // Four single lights in each road window. The north one is fixed.
    for(const [x,y,w,h] of [[l*.77,.8,1.24,1.42],[l*.23,1.47,.92,1.22]]){
      f.panel(x,y,w,h,.05,cream,.06)
      for(let j=0;j<4;j++){
        const u=x+(j-1.5)*(w-.08)/4
        f.panel(u,y+.06,(w-.08)/4-.027,h-.12,.063,dark)
        f.panel(u,y+.081,(w-.08)/4-.052,h-.16,.069,j%2?0x314045:0x39474c)
      }
      f.panel(x,y-.12,w+.23,.11,.18,coping,.19)
      arch(f,x,y+h+.01,w+.02,.105)
    }
    f.door(l*.48,1.25,2.13)
    arch(f,l*.48,Math.min(f.groundAt(l*.48)+2.13,f.height-.24)+.14,1.53,.21)
  }else if(i===0){
    // Paired four-board doors and a six-pane fanlight with vented ends.
    const x=l*.12,y=f.groundAt(x),h=2.72
    f.panel(x,y-.25,1.53,h+1.17,.05,dark,.06)
    for(const sign of [-1,1]){
      f.panel(x+sign*.73,y-.25,.07,h+1.17,.11,wood,.065)
      for(let j=0;j<4;j++)f.panel(x+sign*(.01+(j+.5)*.17),y-.21,.159,h+.2,.074,j%2?wood:0x3f4a45)
    }
    f.disk(x+.09,y+1.04,.044,.098,0xc6aa70)
    f.panel(x,y-.28,1.53,.32,.25,stone,.26)
    f.panel(x,y+h,1.4,.92,.086,cream)
    for(let j=0;j<6;j++){
      const u=x+(j-2.5)*.22
      f.panel(u,y+h+.07,.19,.78,.092,0x304049)
      if(j===0||j===5)for(let k=0;k<4;k++)f.panel(u,y+h+.64+k*.052,.19,.021,.104,dark)
    }
    arch(f,x,y+h+.92,1.53,.15)
  }else if(i===3){
    // One continuous external stack. Raked shoulders narrow the rectangular
    // base into a square flue just above the eaves.
    const x=l/2,y=f.height-.32,top=f.height+rise+1.03
    const course=(a:number,b:number,w:number)=>{
      const n=Math.ceil((b-a)/.245)
      f.panel(x,a,w-.025,b-a,.78,0x716c62,.8)
      for(let j=0;j<n;j++)f.panel(x,a+j*(b-a)/n,w,(b-a)/n-.013,.8,
        [0x948977,0x9e988c,0x8f8779][j%3],.82)
    }
    course(-1,y,1.46)
    course(y+.64,top,.82)
    const edge=(side:number,z:number)=>[f.at(x+side*.73,y,z),f.at(x+side*.41,y+.64,z)]
    const [a,b]=edge(-1,.8),[c,d]=edge(1,.8)
    const [u,v]=edge(-1,-.02),[r,s]=edge(1,-.02)
    f.batch.quad(a,c,d,b,stone)
    f.batch.quad(u,a,b,v,stone)
    f.batch.quad(c,r,s,d,stone)
    f.panel(x,top-.3,1,.17,.89,coping,1)
    f.panel(x,top,.46,.015,.62,dark,.46)
  }
}

function cladElevation(f:Face,part:Part,i:number){
  const name=part.name,l=f.length,m=l/2
  // Simple framed timber door, avoiding the masonry surround of the stone ranges.
  function timberDoor(x:number,y:number,tint:number,glazed=true){
    f.panel(x,y,.99,2.13,.071,wood,.078)
    f.panel(x,y+.04,.86,2.02,.086,tint)
    if(glazed){
      f.panel(x,y+.94,.72,1.04,.094,0x394c54)
      f.panel(x,y+.13,.72,.69,.094,wood)
    }else for(let j=1;j<11;j++)f.panel(x,y+j*.185,.86,.015,.094,dark)
    f.disk(x+.32,y+.92,.042,.108,dark)
    f.panel(x,y-.32,1.14,.34,.32,0x827c70,.35)
  }
  if(name==='Eastern house front'||name==='Eastern house rear'){
    millcombe(f,i,name.endsWith('front'))
  }else if(name==='Lane cottage'||name==='Lane cottage return'){
    boarding(f,part,i,true)
    const blue=0x335983,trim=0x274970,h=f.height
    if(name==='Lane cottage'&&i===0){
      for(const x of [l*.19,l*.81]){
        f.sash(x,1.37,1.08,1.04,3,1)
        f.panel(x,2.04,1.08,.068,.093,cream)
      }
      // The porch ridge returns into the main pitch above the eaves.
      f.panel(m,-.72,1.54,3.27,1.1,blue,1.12)
      f.panel(m,.29,1.02,2.16,1.13,trim)
      for(const dx of [-.22,.22])for(const y of [.43,1.4]){
        f.panel(m+dx,y,.37,.88,1.145,0x426799)
        f.panel(m+dx,y+.04,.31,.80,1.16,blue)
      }
      f.disk(m-.36,1.31,.046,1.17,0xbca36a)
      f.panel(m,.31,1.02,.08,1.19,trim,.1)
      f.panel(m,2.44,1.19,.09,1.19,trim,.1)
      f.batch.tri(f.at(m-.86,2.54,1.1),f.at(m+.86,2.54,1.1),f.at(m,3.1,1.1),blue)
      for(const side of [-1,1]){
        f.panel(m+side*.56,.25,.1,2.25,1.16,trim,.07)
        const eave=f.at(m+side*.91,2.57,1.23),peak=f.at(m,3.16,1.23)
        const [p,q]=side<0?[eave,peak]:[peak,eave]
        schoolPorch(f.batch,eave,peak,f.normal.clone().multiplyScalar(-2.34),side<0)
        f.batch.quad(p.clone().addScaledVector(up,-.12),q.clone().addScaledVector(up,-.12),q,p,trim)
      }
      for(let j=0;j<5;j++)f.panel(m,-1.2,1.34,1.49-j*.175,1.45+j*.31,stone,.33)
      const foot=f.at(m-.63,-.28,2.45),head=f.at(m-.63,.26,1.36)
      for(const p of [foot,head]){
        const v=p.clone().sub(f.start)
        f.panel(m-.63,v.y-.15,.04,1.01,v.dot(f.normal),dark,.04)
      }
      const a=foot.addScaledVector(up,.86),b=head.addScaledVector(up,.86)
      for(const [p,q] of [[a,b],[b,a]])f.batch.quad(p,q,q.clone().addScaledVector(up,.047),p.clone().addScaledVector(up,.047),dark)
    }else if(name==='Lane cottage'&&i===3)f.sash(m,1.12,.58,1.18,1,3)
    else if(name.endsWith('return')){
      if(i===2){
        // The two vents share the south elevation, smaller one to the west.
        for(const [x,w] of [[l*.17,.5],[l*.71,1.03]]){
          f.sash(x,.96,w,.84,1,1)
          f.panel(x,1.47,w,.06,.085,cream)
          if(w<1)f.panel(x,1.02,w-.13,.44,.08,0x8d9b9f)
        }
      }else if(i%2){
        const high=i===1?l:0
        f.batch.tri(f.at(0,h,.02),f.at(l,h,.02),f.at(high,h+part.rise,.02),blue)
        const a=f.at(0,h+(i===3?part.rise:0),.067),b=f.at(l,h+(i===1?part.rise:0),.067)
        f.batch.quad(a.clone().addScaledVector(up,-.11),b.clone().addScaledVector(up,-.11),b,a,trim)
        f.panel(l-.09,.18,.07,h-.18,.09,trim,.08)
      }else f.panel(m,h,l,part.rise,.02,blue)
    }
  }else if(name.startsWith('Woodland ')){
    brambleWall(f,part,i)
    if(name==='Woodland house'&&i===0){
      // The surveyed wings leave an offset gap from -4.1 to +1.25 m.
      const c=m-1.43
      for(const side of [-1,1]){
        timberDoor(c+side*1.07,.08,0x706455)
        for(const x of [c+side*.59,c+side*2.53])f.panel(x,.08,.11,2.37,1.45,0x725f54,.12)
        for(const y of [.24,1])f.panel(c+side*1.56,y,1.97,.095,1.46,0x725f54,.12)
        for(let j=1;j<9;j++)f.panel(c+side*(.59+j*.215),.33,.05,.67,1.43,0x725f54,.06)
      }
      f.panel(c,-.46,5.4,.54,1.56,0x766958,1.59)
      f.panel(c,-.46,1.21,.37,1.91,0x706454,.37)
      f.panel(c,2.22,5.4,.13,1.64,0x625951,.18)
      f.batch.quad(f.at(c-2.7,2.35,1.64),f.at(c+2.7,2.35,1.64),
        f.at(c+2.7,f.height,.01),f.at(c-2.7,f.height,.01),0x878588)
    }
  }else if(name.startsWith('Lower road')){
    const h=f.height
    boarding(f,part,i,false,true)
    if(name.endsWith('wing'))hanmersWall(f,part,i)
    else if(i===0)f.panel(m,h,l,part.rise,.02,0x443a3f)
    else if(i%2)f.batch.tri(f.at(0,h,.02),f.at(l,h,.02),f.at(i===1?l:0,h+part.rise,.02),0x443a3f)
  }else if(name.startsWith('Long range')){
    boarding(f,part,i)
    if(name==='Long range'&&i===2){
      quartersFront(f)
    }else{
      const pattern=name.endsWith('porch')?['w','d','s',''][i]:i===0?'wdwwdwwdwwdwwdww':''
      for(let j=0;j<pattern.length;j++){
        const x=(j+.5)*l/pattern.length
        if(pattern[j]==='d')timberDoor(x,f.groundAt(x),0x756f63)
        if(pattern[j]==='w')f.sash(x,1.01,1.23,1.16,2,1)
        if(pattern[j]==='s')f.sash(x,1.31,.74,.86,1,1)
      }
    }
  }else return false
  return true
}

function decorate(f:Face,part:Part,i:number,reverse:boolean){
  const name=part.name,l=f.length
  if(/^(St Helen|Church tower|Tower stair|Vestry)/.test(name)){
    church(f,part,i);return
  }
  if(name==='Lane shed'||name==='Lane shed annex'){stJohns(f,part,i);return}
  if(name==='Rear cottages'||name==='Range corner'){quartersWall(f,i,part);return}
  if(cladElevation(f,part,i)||shed(f,part,i,reverse))return
  if(name==='Yard office'){officeWall(f,i);return}
  if(name==='Bend store'){
    folly(f,part,i)
    return
  }
  if(name==='Eastern bank range'){serviceRange(f,part,i);return}
  if(name==='Radio south'||name==='Radio north'){
    if(i===3||i===1&&name==='Radio south')gableCoping(f,part.rise)
    radioWall(f,name==='Radio south',i)
    return
  }
  if(i%2===0&&part.kind!=='lean'){
    f.panel(l/2,f.height-.11,l+.06,.11,.13,dark,.17)
    if(l>6)f.panel(.14,-.5,.087,f.height+.43,.11,0x414440,.12)
  }
  if(i%2&&['Tavern','Tavern wing','Old House','Barn'].includes(name))gableCoping(f,part.rise)
  if(name==='West hall'){blackShed(f,i,part.rise);return}
  if(name.startsWith('West yard ')){
    // Low yard structures have little exposed wall on the uphill side.
    if(i%2===0){
      const top=f.height+(i===0?part.rise:0)
      f.panel(l/2,top-.13,l,.13,.1,0x56544e,.12)
      if(i===0)f.panel(.18,-.42,.09,top+.38,.09,dark,.1)
    }
    return
  }
  if(name==='Barn link'||name==='Barn flats'){
    flatsWall(f,i,part)
    return
  }
  if(name==='Tavern'){
    if(i===0)tavern(f)
    if(i===3){
      for(const y of [1.84,4.02])f.sash(l/2,y,1.06,1.23,3,4)
      f.panel(l*.73,2.17,.42,.64,.1,0x992a21,.13)
      f.panel(l*.73,2.64,.31,.047,.12,dark)
      f.panel(l*.73,2.34,.22,.16,.12,cream)
    }
    return
  }
  if(name==='Tavern lean-to'){
    if(i===3){
      f.panel(l*.37,2.68,1.21,1.36,.04,dark)
      for(let j=-3;j<=3;j++)f.panel(l*.37+j*.16,2.72,.15,1.27,.06,wood)
    }
    return
  }
  if(name==='Tavern rear'){
    if(i===2)openings(f,'-sds')
    if(i===3)f.sash(l/2,2.2,.82,.64,2,2)
    return
  }
  if(name==='Tavern annex'){
    f.panel(l/2,-1,l,f.height+1,.018,0xbfbda9)
    if(i===0){
      f.panel(l/2,f.height-.11,l+.06,.22,.16,0xcac6b4,.18)
      for(const u of [.28,.68])f.panel(l*u,1.38,1.18,.36,.046,0x504f47)
    }
    if(i===3)f.sash(l*.5,.85,.69,.68,2,2)
    return
  }
  if(name==='Tavern wing'){
    if(i===3){
      f.sash(l*.28,3.19,.92,1.31,3,4)
      f.sash(l*.82,2.52,.79,.85,3,2)
    }
    if(i===0)for(const u of [.22,.76])f.sash(l*u,1.26,1.03,1.42,3,4)
    if(i===1)tavernBay(f)
    return
  }
  if(name==='Old House'){manor(f,i);return}
  if(name==='Barn'){barn(f,i,part.rise);return}
  if(name==='Square Cottage'){squareWall(f,i);return}
  if(name==='East porch'){
    if(i===1)f.sash(l*.66,.75,.69,.69,2,2)
    if(i===2)f.band(f.height-.13,.12,0x494945)
    return
  }
  if(name==='East cottages'){
    const h=f.height
    if(i===0){
      // Low ashlar parapet with a projecting cornice above the door hood.
      f.band(h-.18,.11,stone)
      f.band(h-.07,.085,coping)
      f.panel(l/2,h-.01,l+.09,.35,.06,0x938d81,.34)
      for(let j=0;j<23;j++)f.panel((j+.5)*l/23,h,l/23-.014,.34,.075,j%3?coping:stone)
      f.panel(l/2,h+.34,l+.16,.068,.12,coping,.41)
      for(const u of [.091,.204,.326,.419,.581,.674,.796,.909]){
        f.sash(l*u,.64,.98,1.59,3,4)
        for(const side of [-1,1])f.panel(l*u+side*.56,.6,.098,1.64,.148,stone,.13)
      }
      const x=l*.5,y=f.groundAt(x)
      f.door(x,1,2.18,cream)
      f.panel(x,y,.94,2.04,.08,cream)
      for(const sign of [-1,1]){
        for(const [dy,height] of [[.13,.68],[.91,.73],[1.74,.2]]){
          f.panel(x+sign*.21,y+dy,.35,height,.095,0xbdbdb2)
          f.panel(x+sign*.21,y+dy+.04,.26,height-.08,.102,cream)
        }
        f.panel(x+sign*.61,y+1.97,.16,.3,.24,stone,.24)
        f.panel(x+sign*.61,y+2.14,.21,.13,.4,coping,.4)
      }
      f.panel(x,y+2.27,1.65,.14,.47,stone,.47)
      f.panel(x,y+2.41,1.78,.077,.52,coping,.52)
      f.disk(x+.35,y+1,.047,.115,0xb09353)
    }else if(i===2){
      openings(f,'wwdwwwdww')
      governmentWalls(f)
    }else{
      f.band(h-.1,.106,dark)
      for(const x of [.31,l-.31])f.panel(x,-.52,.071,h+.47,.097,0x96979b,.093)
    }
    return
  }
  if(name.startsWith('Shop ')){
    if(i===0)shop(f,name==='Shop north')
    if(i===2)openings(f,'s--s')
    return
  }
  if(name==='Road store'){
    rocketShed(f,part,i)
  }
}

// Follow the massing triangles with courses parallel to the eaves.
function roofCourses(batch:Detail,part:Part,corners:V[],hip:boolean){
  const [a,b,c,d]=corners.map(v=>v.clone().setY(part.eave+.035))
  const start=a.clone().lerp(d,.5),end=b.clone().lerp(c,.5)
  const t=hip?Math.min(.5,a.distanceTo(d)/2/start.distanceTo(end)):0
  const p=start.clone().lerp(end,t).setY(a.y+part.rise)
  const q=end.clone().lerp(start,t).setY(b.y+part.rise)
  const tones=part.name.startsWith('Eastern house ')?[0x8d949c,0x9299a0]:
    part.name==='Barn'?[0x656468,0x6e6c70,0x68676b]:[0x686d7b,0x737986,0x70737f]
  const rows=Math.ceil(a.distanceTo(p)/.18)
  function slope(u:V,v:V,w:V,x:V){
    for(let j=0;j<rows;j++){
      const tint=tones[j%tones.length]
      const l=u.clone().lerp(x,j/rows),r=v.clone().lerp(w,j/rows)
      const topL=u.clone().lerp(x,(j+1)/rows),topR=v.clone().lerp(w,(j+1)/rows)
      batch.tri(l,r,topR,tint)
      if(topL.distanceToSquared(topR)>1e-6)batch.tri(l,topR,topL,tint)
    }
  }
  slope(b,a,p,q)
  slope(d,c,q,p)
  if(part.name==='Barn')foldedEaves(batch,[a,b,q,c,d,p],.08,dark)
  if(hip){slope(a,d,p,p);slope(c,b,q,q)}
}

export function facadeGeometry(survey:Survey,grid:Grid,site?:Site,obstacles?:T.Box3[]){
  const batch=new Detail()
  const [west,top]=local(grid,survey.west,survey.north)
  for(const part of siteParts(survey)){
    const corners=part.points.map(([x,z])=>new T.Vector3(west+x,part.ground,top+z))
    const [a,b,c,d]=corners
    if(part.kind==='bay'){
      // The horse engine house is a half ellipse against the barn. Use the
      // same sixteen chords as the roof for the projecting eaves and vents.
      const {centre,arc:vertices}=roundhouseArc(corners)
      const h=part.eave-part.ground
      roundRoof(batch,part,centre,vertices)
      for(let j=0;j<vertices.length-1;j++){
        const arc=new Face(batch,vertices[j+1],vertices[j],h)
        arc.band(h-.12,.13,dark)
        if(j===1||j===14){
          arc.panel(arc.length/2,h-.67,.38,.23,.04,0x815546)
          for(const y of [h-.62,h-.54])arc.panel(arc.length/2,y,.31,.036,.05,dark)
        }
        if(j===12)roundDoor(arc)
      }
      continue
    }
    const reverse=(b.x-a.x)*(d.z-a.z)-(d.x-a.x)*(b.z-a.z)<0
    for(let i=0;i<4;i++){
      const first=corners[i],last=corners[(i+1)%4]
      const f=new Face(batch,reverse?first:last,reverse?last:first,part.eave-part.ground)
      f.grade=part.grade?.[i]
      if(site)islandWall(f,part,i,reverse)
      else decorate(f,part,i,reverse)
    }
    const ridge=new Face(batch,a.clone().lerp(d,.5),b.clone().lerp(c,.5),part.eave-part.ground)
    if(site?.site==='castle'||part.name.startsWith('West yard ')){
      corrugatedLeanTo(batch,part,corners)
      if(part.apron){
        // Carry the existing high flashing back to the masonry. The last
        // fold turns up just outside the keep and tucks into its wall.
        const h=part.eave+part.rise
        const [x,y]=part.apron.map(([u,v])=>new T.Vector3(west+u,h+.17,top+v))
        const l=x.clone().setZ(x.z-.07),r=y.clone().setZ(y.z-.07)
        const left=a.clone().setY(h+.11),right=b.clone().setY(h+.11)
        batch.quad(left,right,r,l,0x777e85)
        batch.quad(l,r,y.setY(h+.29),x.setY(h+.29),0x646b72)
        for(const [start,end] of [[left,l],[r,right]]){
          batch.quad(start,end,
            end.clone().setY(h-.025),start.clone().setY(h-.025),0x41464b)
        }
      }
    }
    if(part.name==='Yard office'||part.name==='Yard store')yardDeck(batch,part,corners)
    if(site){
      if(site.light)stationRoof(batch,part,corners)
      if(site.site==='stoney')pitchedRoof(batch,part,corners)
      islandRidge(ridge,part)
      continue
    }
    if(['Bend store','Barn','Old House','East cottages'].includes(part.name)||part.name.startsWith('Eastern house ')){
      roofCourses(batch,part,corners,part.kind==='hip')
    }
    pitchedRoof(batch,part,corners)
    cottageRoof(batch,part,corners)
    if(part.name==='Rear cottages'||part.name==='Range corner')quartersFlue(ridge,part)
    if(part.name.startsWith('Woodland '))brambleRoof(batch,part,corners)
    if(part.name==='Barn link'||part.name==='Barn flats')flatsRoof(ridge,part,corners)
    if(part.name==='West hall')blackShedRoof(ridge,corners,part.rise)
    churchRoof(ridge,part,corners)
    shedRidge(ridge,part,corners)
    const h=ridge.height+part.rise
    if(part.name==='Bend store')ridge.panel(ridge.length/2,h-.072,ridge.length,.168,.115,0x302f32,.23)
    if(part.name==='Tavern wing'){
      graniteStack(ridge,.47,h,.89,.92)
      ridge.panel(.47,h+1.1,.28,.37,.14,0x894e3a,.28)
    }
    if(part.name==='Radio south'||part.name==='Radio north')radioRoof(ridge,part)
    if(part.name==='Barn'||part.name==='Old House'){
      const tint=part.name==='Barn'?dark:0xb0b2b2
      ridge.panel(ridge.length/2,h-.07,ridge.length,.14,.11,tint,.22)
    }
    if(part.name==='East cottages'){
      const inset=a.distanceTo(d)/2+.3
      for(const x of [inset,ridge.length-inset])governmentStack(ridge,x,h)
    }
    if(part.name==='Lower road wing'){
      // Bound the actual Hanmers stack, including its flashing and both pots.
      // This keeps the drone clear without raycasting the whole detail mesh.
      const start=batch.xyz.length
      hanmersRoof(ridge,part)
      obstacles?.push(new T.Box3().setFromArray(batch.xyz.slice(start)))
    }
    if(part.name==='Old House'){
      for(const x of [.44,ridge.length-.44]){
        ridge.panel(x,h-.85,.86,1.86,.72,0x686760,1.44)
        for(let j=0;j<6;j++)ridge.panel(x,h-.72+j*.29,.89,.273,.742,j%2?stone:0x98958e,1.484)
        ridge.panel(x,h+1.01,1.02,.23,.81,0xbdb6a6,1.62)
      }
    }
    if(part.name==='Square Cottage'){
      squareRoof(ridge,part,corners)
      // Short garden boundary to the SW corner of Old House, and west gate.
      const house=survey.parts.find(p=>p.name==='Old House')
      if(house){
        const [x,z]=house.points[2]
        courtWall(new Face(batch,b,new T.Vector3(west+x,part.ground,top+z),0),false)
      }
      courtWall(new Face(batch,d,d.clone().addScaledVector(a.clone().sub(b).normalize(),2.34),0),true)
    }
  }
  if(site?.light)beacon(batch,grid,site.light,site.site==='old',true)
  return batch.finish()
}
