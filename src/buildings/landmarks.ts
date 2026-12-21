import {trinityLantern} from './trinity-lantern.ts'
import {engineRoof,northCourt} from './station.ts'
import {timeHut} from './time-hut.ts'
import {quarterWall} from './quarter-wall.ts'
import {eastTower,castleWall} from './castle.ts'
import {hospital} from './hospital.ts'
import {battery} from './battery.ts'
import * as T from 'three/webgpu'
import {local,type Grid} from '../terrain/grid.ts'
import type {Part,Survey} from './village.ts'
import type {Face} from './facades.ts'
import {Detail} from './detail.ts'

type V=T.Vector3
type Light={e:number;n:number;r:number;h:number;ground:number;observed:number}
type Ruin={name:string;points:[number,number][];grade:number[][]}
export type Site=Survey & {site:string;light?:Light;ruins?:Ruin[]}
const white=0xf5f5ec,green=0x154d40,iron=0x333939,granite=0x998f7f,trim=0xb9b29e
const trinityGreen=0x439477,plinthHeight=.6
const tau=Math.PI*2
const up=new T.Vector3(0,1,0)

// One coloured triangle batch per site. Angle zero is east, increasing south.
export function beacon(batch:Detail,grid:Grid,light:Light,old:boolean,details:boolean){
  const {e,n,ground,r,h}=light
  const north=!old&&n>146000
  const [x,z]=local(grid,e,n)
  const point=(a:number,radius:number,y:number)=>new T.Vector3(x+radius*Math.cos(a),ground+y,z+radius*Math.sin(a))
  const deck=h-(old?5.7:north?6.8:7.12),neck=r*(old ? .69 : .81),rim=neck+.62
  const shell=old?0xbeb8a9:white,edge=old?trim:0xe2e3dd,metal=old?iron:white
  const glass=old?2.23:2.17
  const courses=old?Math.ceil(deck/.37):1
  function ring(y:number,t:number,lo:number,hi:number,tint:number,course=-1){
    for(let i=0;i<48;i++){
      const a=tau*i/48,b=tau*(i+1)/48
      const shade=course<0?tint:tint-0x010101*((Math.floor((i+course%2)/2)*7+course*13)%17)
      batch.quad(point(a,lo,y),point(a,hi,t),point(b,hi,t),point(b,lo,y),shade)
    }
  }
  function rod(a:V,b:V,radius:number,tint:number){
    const dir=b.clone().sub(a).normalize()
    const u=dir.clone().cross(Math.abs(dir.y)>.95?new T.Vector3(1,0,0):up).normalize()
    const v=dir.clone().cross(u)
    const at=(p:V,k:number)=>p.clone().addScaledVector(u,radius*Math.cos(k*tau/6)).addScaledVector(v,radius*Math.sin(k*tau/6))
    for(let k=0;k<6;k++)batch.quad(at(a,k),at(a,k+1),at(b,k+1),at(b,k),tint)
  }
  const width=(y:number)=>r+(neck-r)*y/deck
  if(!details){
    if(!old)ring(-2,plinthHeight,r+.19,r+.19,trinityGreen)
    ring(old?-2:plinthHeight,1.05,r+.19,r+.19,shell)
    ring(1,1.28,r+.19,width(1.28),edge)
    for(let j=0;j<courses;j++){
      const y=deck*j/courses,t=deck*(j+1)/courses
      if(old)ring(y,y+.019,width(y),width(y+.019),0x6f695d)
      ring(y+(old ? .019 : 0),t,width(y+(old ? .019 : 0)),width(t),shell,old?j:-1)
    }
    ring(deck-.98,deck-.81,width(deck-.98),neck+.21,edge)
    ring(deck-.81,deck-.69,neck+.21,neck+.21,shell)
    ring(deck-.69,deck-.29,neck+.21,rim-.08,edge)
    ring(deck-.29,deck-.22,rim-.08,rim,shell)
    ring(deck-.22,deck,rim,rim,edge)
    ring(deck,deck,rim,glass,iron)
    if(!old)return trinityLantern(batch,point,rod,ring,north,deck,h,glass,rim,false)
    ring(deck,deck+1.21,glass,glass,white)
    ring(deck+1.21,h-2.12,glass,glass,0x314552)
    ring(h-2.12,h-1.92,glass+.17,glass+.17,metal)
    ring(h-1.92,h-.8,glass+.17,.18,0x536860)
    for(let j=0;j<8;j++){
      const radius=(i:number)=>.36*Math.cos((i-4)*.36)
      const level=(i:number)=>h-.44+.38*Math.sin((i-4)*.36)
      ring(level(j),level(j+1),radius(j),radius(j+1),0xb99756)
    }
    return
  }
  for(const level of old?[1.88,3.93,13.51,16.45]:[1.08]){
    ring(level-.22,level,width(level)+.01,width(level)+.26,edge)
    ring(level,level+.12,width(level)+.26,width(level)+.26,edge)
    ring(level+.12,level+.14,width(level)+.26,width(level),shell)
  }
  for(let i=0;i<24;i++){
    const a=i*tau/24,b=(i+1)*tau/24
    rod(point(a,rim-.1,deck),point(a,rim-.1,deck+1.05),.037,metal)
    for(const level of [.46,1.03])rod(point(a,rim-.1,deck+level),point(b,rim-.1,deck+level),.033,metal)
  }
  if(old){
    for(let i=0;i<16;i++){
      const a=i*tau/16
      rod(point(a,glass+.08,deck+1.16),point(a,glass+.08,h-2.06),.04,0xbab9b0)
    }
    for(const y of [deck+1.2,(deck+1.2+h-2.1)/2,h-2.12])ring(y,y+.07,glass+.05,glass+.05,metal)
  }else trinityLantern(batch,point,rod,ring,north,deck,h,glass,rim,true)
  for(const [a,y] of old?[[1.28,5],[4.8,9.5],[.3,18.2],[2.71,4.43],[2.71,9.98],[4.31,11.53],[4.31,17.41]]:north?[[.22,5.1],[3.35,4.6],[5.15,5.4]]:[[1.45,5.1],[3.35,4.6],[5.97,5.1]]){
    const at=(dx:number,dy:number,d:number)=>point(a+dx/width(y),width(y+dy)+d,y+dy)
    const panel=(w:number,b:number,t:number,d:number,c:number)=>batch.quad(at(-w,b,d),at(-w,t,d),at(w,t,d),at(w,b,d),c)
    panel(.51,-.12,1.31,.099,edge);panel(.34,0,1.12,.135,0x29373a)
    panel(.57,-.13,.02,.19,edge);panel(.57,1.15,1.35,.19,edge)
    panel(.023,0,1.13,.16,metal);panel(.34,.55,.59,.165,metal)
    if(!old){
      panel(.55,1.27,1.43,.36,white)
      for(const sign of [-1,1]){
        const u=sign*.48
        batch.quad(at(u,1.24,.15),at(u,1.24,.36),at(u,1.43,.36),at(u,1.43,.15),white)
      }
      batch.quad(at(-.55,1.43,.36),at(.55,1.43,.36),at(.55,1.43,.04),at(-.55,1.43,.04),white)
    }
  }
  if(old||north){
    // Tangent plane for the partly infilled west light and the station arms.
    const a=old?Math.PI:1.39
    const at=(u:number,y:number,d:number)=>point(a,width(y)+d,y).addScaledVector(new T.Vector3(Math.sin(a),0,-Math.cos(a)),u)
    function slab(w:number,y:number,t:number,d:number,tint:number){
      const corners=(z:number)=>[at(-w,y,z),at(w,y,z),at(w,t,z),at(-w,t,z)]
      const front=corners(d),back=corners(-.35)
      batch.quad(front[0],front[1],front[2],front[3],tint)
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        batch.quad(front[j],back[j],back[k],front[k],tint)
      }
    }
    if(old){
      // Weathered string courses flank the partly blocked west light.
      ring(16.54,16.74,width(16.45)+.27,width(16.45)+.38,0x786e5d)
      ring(16.74,16.88,width(16.45)+.38,width(16.88),trim)
      // Roofless 1829 southwest fog lantern. The ribs survive above the plinth.
      const rib=(i:number,r:number,y:number)=>point(2.62+i*.081,r,y)
      for(let j=0;j<11;j++){
        for(const [y,t,r,c] of [[-1,1.67,5.03,granite],[1.67,1.85,5.11,trim],
          [1.85,3.42,5,0xbac4c3],[3.42,3.57,5.13,trim]]){
          batch.quad(rib(j,r,y),rib(j,r,t),rib(j+1,r,t),rib(j+1,r,y),c)
        }
        rod(rib(j,5.05,1.84),rib(j,5.05,3.43),.04,iron)
        rod(rib(j,5.05,2.64),rib(j+1,5.05,2.64),.042,iron)
      }
      for(const j of [0,11]){
        const [a,b]=j?[5,3.6]:[3.6,5]
        batch.quad(rib(j,a,-1),rib(j,a,3.58),rib(j,b,3.58),rib(j,b,-1),granite)
        rod(rib(j,5,-1),rib(j,5,3.58),.14,granite)
      }
      slab(1.08,13.47,16.13,.06,trim)
      slab(.87,13.69,16,.09,0x726c61)
      slab(.52,14.31,15.65,.12,0x273539)
      slab(.03,14.31,15.65,.15,iron)
      slab(.52,14.93,15,.17,iron)
      slab(1.18,13.41,13.67,.25,trim)
      slab(1.32,16.11,16.46,.6,trim)
      slab(1.42,16.46,16.59,.68,granite)
    }else{
      slab(.47,6.16,7.2,.082,edge)
      slab(.34,6.32,7.05,.1,0xabb0a7)
      slab(.055,6.36,7,.12,white)
      slab(.31,6.67,6.77,.13,white)
    }
  }
  if(!north){
    rod(point(0,0,h-.65),point(0,0,h+.6),.045,metal)
    rod(point(0,-.63,h+.35),point(0,.63,h+.35),.043,metal)
    const a=point(0,-.7,h+.15),b=point(0,-.7,h+.57),c=point(0,-.15,h+.35)
    batch.tri(a,b,c,metal);batch.tri(c,b,a,metal)
  }
}

// Project the repeated stone texture onto the dominant plane of each face.
export class Masonry extends Detail {
  textured(map:T.Texture){
    const mesh=this.finish()
    mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    mesh.material.map=map
    return mesh
  }
  uv:number[]=[]
  tri(a:V,b:V,c:V,tint:number){
    const n=b.clone().sub(a).cross(c.clone().sub(a))
    const top=Math.abs(n.y)>Math.max(Math.abs(n.x),Math.abs(n.z))
    for(const p of [a,b,c]){
      const u=top||Math.abs(n.z)>Math.abs(n.x)?p.x:p.z
      this.uv.push(u/4,(top?p.z:p.y)/4)
    }
    super.tri(a,b,c,tint===trim?0xffffff:tint===granite?0xf1ece1:tint)
  }
}

export function masonry(grid:Grid,site:Site,map:T.Texture,facades:T.Group){
  const batch=new Masonry()
  const [x,z]=local(grid,site.west,site.north)
  function wall(a:V,b:V,width:number,bottom:number,top:number){
    const normal=b.clone().sub(a).cross(up).normalize().multiplyScalar(width/2)
    const p=a.clone().add(normal).setY(bottom),q=b.clone().add(normal).setY(bottom)
    const r=b.clone().sub(normal).setY(bottom),s=a.clone().sub(normal).setY(bottom)
    const base=[p,q,r,s],cap=base.map(v=>v.clone().setY(top))
    base.forEach((v,i)=>batch.quad(v,base[(i+1)%4],cap[(i+1)%4],cap[i],granite))
    batch.quad(cap[0],cap[1],cap[2],cap[3],trim)
  }
  if(site.site==='castle'){
    const a=new T.Vector3(x+21.38,0,z+41),b=new T.Vector3(x+26.13,0,z+27.5)
    const along=b.clone().sub(a).normalize(),out=along.clone().cross(up)
    const at=(t:number,d=0)=>a.clone().lerp(b,t).addScaledVector(out,d)
    // Recessed entry between the two west ends of the keep cottages.
    wall(at(0),at(.48),.93,95,104.46)
    wall(at(.6),at(1),.93,95,104.46)
    wall(at(.47),at(.61),.93,101.1,104.46)
    wall(at(.48,.04),at(.48,2.1),.62,96,101.1)
    wall(at(.6,.04),at(.6,2.1),.62,96,101.1)
    for(let j=0;j<7;j++)wall(at(j/7),at((j+.52)/7),.93,104.45,105.08)
    // The corner turrets rise from the parapet on a projecting slate course.
    for(const [u,v] of [[21.38,41],[26.13,27.5],[41.75,30.6],[37.55,45.1]]){
      const centre=new T.Vector3(x+u,0,z+v)
      function drum(bottom:number,top:number,r:number,tint:number,broken=false){
        const point=(j:number,y:number)=>centre.clone().add(new T.Vector3(r*Math.cos(j*tau/18),y,r*Math.sin(j*tau/18)))
        for(let j=0;j<18;j++){
          if(broken&&j%6>=3)continue
          const a=point(j,bottom),b=point(j+1,bottom),c=point(j+1,top),d=point(j,top)
          batch.quad(b,a,d,c,tint)
          const peak=centre.clone().setY(top)
          batch.tri(peak,c,d,tint)
          if(broken){
            const base=centre.clone().setY(bottom)
            batch.quad(base,peak,d,a,tint)
            batch.quad(b,c,peak,base,tint)
          }
        }
      }
      drum(103.5,104.62,.85,granite)
      drum(104.62,104.76,.94,0x797977)
      drum(104.76,105.09,.84,granite)
      if(v<32){
        drum(105.09,105.49,.84,granite)
        drum(105.49,105.62,.71,trim)
      }else drum(105.09,105.43,.84,granite,true)
    }
    // Side entry. The west wall faces away from the courtyard (negative d).
    wall(at(.41,-2.1),at(.67,-2.1),.79,95,104.46)
    wall(at(.43,-2.1),at(.43),.62,95,104.46)
    wall(at(.65,-2.1),at(.65),.62,101.1,104.46)
    wall(at(.43,-1.08),at(.65,-1.08),1.36,101.1,104.39)
    // Iron gate on the north return, inside the stone jambs.
    const gate=new Detail()
    const bar=(d:number,y:number)=>at(.65,d).setY(y)
    for(let j=0;j<10;j++){
      const d=-1.69+j*.13
      gate.quad(bar(d,97.7),bar(d+.04,97.7),bar(d+.04,100.65),bar(d,100.65),iron)
    }
    for(const y of [99,100.39]){
      gate.quad(bar(-1.73,y),bar(-.44,y),bar(-.44,y+.09),bar(-1.73,y+.09),iron)
    }
    const grille=gate.finish()
    grille.material.side=T.DoubleSide
    facades.add(grille)
    for(const t of [.44,.59])wall(at(t,-2.1),at(t+.062,-2.1),.79,104.45,105.08)
    const east=site.parts.find(p=>p.name==='Keep east')!
    eastTower(batch,east,x,z)
  }
  if(site.site==='fog')facades.add(battery(batch,site,x,z))
  else for(const ruin of site.ruins??[]){
    const pts=ruin.points.map(([a,b])=>new T.Vector3(x+a,0,z+b))
    if(ruin.name==='Hospital'){hospital(batch,pts,ruin.grade);continue}
    quarterWall(batch,pts,ruin.grade,ruin.name==='Quarter Wall yard')
  }
  return batch.textured(map)
}

// The patterns are read left to right looking at each wall from outdoors.
export function islandWall(f:Face,p:Part,i:number,reverse:boolean){
  const l=f.length,h=f.height,m=l/2,name=p.name
  const station=name.startsWith('North ')||name.startsWith('South ')
  const sill=station?trinityGreen:undefined
  const pattern=(s:string,base=.92)=>{
    for(let j=0;j<s.length;j++){
      const x=l*(j+.5)/s.length
      if(s[j]==='w')f.sash(x,base,Math.min(1.02,l/s.length*.62),1.32,3,4,sill)
      if(s[j]==='d')f.door(x,1,2.1,station?trinityGreen:green)
      if(s[j]==='s')f.sash(x,base,.68,.77,2,2,sill)
    }
  }
  if(station){
    const slope=p.kind==='lean'?[p.rise,p.rise,0,0]:[0,0,0,0]
    const j=(i+1)%4
    const a=f.at(0,h+slope[reverse?i:j],.012),b=f.at(l,h+slope[reverse?j:i],.012)
    f.batch.quad(f.at(0,-2.5,.012),f.at(l,-2.5,.012),b,a,white)
    f.panel(m,-1.5,l,1.5+plinthHeight,.024,trinityGreen)
    if(p.kind==='lean'){
      // Follow the ramp, including the reversed winding of the North link.
      if(i%2){
        const at=(v:V,y:number,z:number)=>v.clone().addScaledVector(up,y).addScaledVector(f.normal,z)
        for(const [y,t,d] of [[-.23,.12,.14],[.03,.1,.09]]){
          const c=at(a,y+t,d),e=at(b,y+t,d)
          f.batch.quad(at(a,y,d),at(b,y,d),e,c,white)
          f.batch.quad(c,e,at(b,y+t,-.04),at(a,y+t,-.04),white)
        }
      }
      return
    }
    if(p.kind==='gable'&&i%2)f.batch.tri(a,b,f.at(m,h+p.rise,.012),white)
    if(p.kind==='flat'){
      f.panel(m,h-.1,l+.06,.36,.031,white,.24)
      f.band(h-.28,.16,0xdcdfd9)
      f.band(h+.21,.09,white)
      f.panel(m,h-.38,l+.12,.085,.146,white,.19)
      if(name==='North engine'&&i===0)engineRoof(f,true)
      if(name==='South engine'&&i===1)engineRoof(f,false)
    }
    if(name==='North engine'&&i===0){
      // The curved seaward extension crosses the north edge of the traced roof.
      const x=l-5.2
      const arc=(k:number,y:number)=>f.at(x-1.95*Math.cos(k*Math.PI/16),y,1.28*Math.sin(k*Math.PI/16))
      for(let k=0;k<16;k++){
        for(const [lo,hi,tint] of [[-2,plinthHeight,trinityGreen],[plinthHeight,h+.31,white]]){
          f.batch.quad(arc(k,lo),arc(k+1,lo),arc(k+1,hi),arc(k,hi),tint)
        }
        f.batch.tri(f.at(x,h+.31,0),arc(k,h+.31),arc(k+1,h+.31),0xb8bbb9)
      }
      f.sash(2.4,1.1,1,1.24,3,4,trinityGreen)
    }else if(name==='North keepers'&&i===1){
      northCourt(f)
      for(const u of [.24,.53,.81])f.sash(l*u,1.1,.94,1.52,3,4,trinityGreen)
    }else if(name==='South keepers'&&i===1){
      f.sash(l*.16,1.52,.71,1.48,2,2,trinityGreen)
      f.panel(l*.87,-.16,.97,3.12,.067,white)
      f.panel(l*.87,-.15,.85,2.49,.085,trinityGreen)
      for(const sign of [-1,1])f.panel(l*.87+sign*.215,2.4,.39,.49,.084,iron)
      for(const x of [.4,l-.4]){
        f.panel(x,-.2,.097,h-.12,.15,iron,.11)
        f.panel(x,h-.63,.19,.21,.19,iron,.12)
      }
    }else if(name.endsWith('keepers')){
      // Long sides at South meet the porch and the enclosed link centrally.
      pattern(name==='South keepers'?(i%2?'ww--ww':'ww'):i%2?'wwww':'w-w')
    }else if(name.endsWith('engine')){
      if(name==='North engine'&&i===2){
        f.door(l*.51,1.88,2.75,trinityGreen)
        f.sash(l*.85,1.04,.94,1.51,2,3,trinityGreen)
      }else if(name==='North engine'&&i===1)pattern('ww')
      else if(name==='South engine'&&i===3)pattern('---s')
      else pattern(i%2?'wd':i===0?'wsw':'wdw')
    }else if(name.endsWith('porch')&&i===(name==='North porch'?2:0))f.door(m,1,2,trinityGreen)
    else if(name==='South store'&&i===2){
      f.panel(m,.2,1.22,.84,.048,iron)
      for(let j=0;j<7;j++)f.panel(m,.24+j*.11,1.2,.065,.092,white,.06)
    }else if(name==='South shelter'){
      if(i===1)f.door(m,1.8,2.22,trinityGreen)
      if(i%2===0)f.band(h-.09,.12,0x828886)
    }
    return
  }
  if(name==='Time hut'){
    timeHut(f,p,i)
  }else if(name==='Old keepers'){
    f.panel(m,3.55,l+.42,.19,.25,trim,.32)
    f.panel(m,h-.26,l+.42,.19,.25,trim,.32)
    function mullions(x:number,y:number,count:number){
      const width=.74*count
      f.panel(x,y-.09,width+.32,1.43,.023,0x6f695f)
      for(let j=0;j<count;j++)f.sash(x+(j-(count-1)/2)*.74,y,.6,1.16,2,4)
      for(let j=0;j<=count;j++)f.panel(x+(j-count/2)*.74,y,.14,1.2,.15,trim,.17)
      f.panel(x,y+1.18,width+.36,.2,.21,trim,.24)
    }
    if(i%2===0){
      const bay=(i===0?.83:.17)*l,w=l*.336
      // Advance the three-light bay, including its surrounds and sill courses.
      f.panel(bay,-1.22,w,h+1.22,.46,granite,.49)
      for(let j=0;j<19;j++){
        const n=j%2?6:7
        for(let k=0;k<n;k++)f.panel(bay+w*((k+.5)/n-.5),j*h/19,w/n-.017,h/19-.014,.47,
          [0xaaa698,0x989387,0xaca797,0xb2a993][(j*3+k)%4])
      }
      const saved=f.start
      for(const u of [.17,.5,.83]){
        const projecting=Math.abs(l*u-bay)<.01
        const offset=projecting?.47:0
        f.start=saved.clone().addScaledVector(f.normal,offset)
        for(const y of [.96,3.86])mullions(l*u,y,projecting?3:2)
        f.panel(l*u,2.69,l/3+.01,.14,.45,trim,.48)
        f.batch.quad(f.at(l*u-l/6,2.83,.45),f.at(l*u+l/6,2.83,.45),
          f.at(l*u+l/6,3.05,0),f.at(l*u-l/6,3.05,0),0x878477)
        if(projecting){
          for(const x of [bay-w/2+.1,bay+w/2-.1])f.panel(x,-.51,.29,h+.49,.125,trim,.19)
          f.panel(bay,3.55,w,.19,.25,trim,.32)
          f.panel(bay,h-.26,w+.35,.19,.25,trim,.32)
        }
        f.start=saved
      }
      for(let j=0;j<18;j++){
        const x=(j+.5)*l/18
        f.panel(x,h-.12,.14,.15,Math.abs(x-bay)<w/2?.75:.29,0x625c50,.3)
      }
    }else if(i===3){
      for(const x of [.25,l-.25]){
        f.panel(x,-.54,.55,h+.32,.25,granite,.32)
        f.panel(x,h-.4,.77,.43,.37,trim,.39)
      }
      const arch=(k:number,r:number,z:number)=>f.at(m+r*Math.cos(k*Math.PI/24),4.42+r*Math.sin(k*Math.PI/24),z)
      for(let k=0;k<24;k++){
        f.batch.tri(f.at(m,4.42,.014),arch(k,1.42,.014),arch(k+1,1.42,.014),0x867e70)
        f.batch.quad(arch(k,1.42,.1),arch(k,1.69,.1),arch(k+1,1.69,.1),arch(k+1,1.42,.1),k%2?granite:trim)
      }
      f.panel(m,3.75,2.84,.67,.014,0x867e70)
      mullions(m,3.87,2)
      const apex=f.at(m,h+p.rise,.24)
      for(const [a,b] of [[f.at(0,h,.24),apex],[apex,f.at(l,h,.24)]]){
        const c=b.clone().addScaledVector(up,.21),d=a.clone().addScaledVector(up,.21)
        f.batch.quad(a,b,c,d,trim)
        const back=(v:V)=>v.clone().addScaledVector(f.normal,-.45)
        f.batch.quad(d,c,back(c),back(d),trim)
        f.batch.quad(b,a,back(a),back(b),granite)
      }
    }
  }else if(name==='Old passage'){
    f.band(h-.16,.22,trim)
    if(i===2){
      const x=l-1.63
      f.door(x,1.37,2.24,0x38443f)
      f.panel(x,0,.06,2.2,.095,iron)
      for(const side of [-1,1]){
        f.sash(x+side*1.05,.79,.38,1.37,1,4)
        for(const y of [.22,1.14])f.panel(x+side*.33,y,.48,.79,.083,0x45544d,.04)
      }
    }else if(i===0)f.sash(1.5,1.04,.68,.86,2,2)
  }else if(name.startsWith('Old ')){
    // Both service ranges face in towards the lighthouse yard.
    const west=name==='Old west store'
    if(i===(west?0:2))pattern(west?'s-d-s-d-s':'s-d-s')
    if(i===1&&west)f.door(m,2.34,2.26)
    if(i%2===0)f.band(h-.13,.14,0x585956)
  }else if(name.startsWith('Stoneycroft')){
    const render=0xf3f1e9
    const slope=(j:number)=>p.kind==='lean'&&j<2?p.rise:0
    const a=f.at(0,h+slope(reverse?i:(i+1)%4),.012)
    const b=f.at(l,h+slope(reverse?(i+1)%4:i),.012)
    f.batch.quad(f.at(0,-1.8,.012),f.at(l,-1.8,.012),b,a,render)
    if(name==='Stoneycroft'){
      if(i%2)f.batch.tri(a,b,f.at(m,h+p.rise,.012),render)
      if(i===2){
        // The June 2025 view shows flush white frames without stone heads.
        for(const u of [.22,.78]){
          const x=l*u,y=.99
          f.panel(x,y,1.09,1.77,.026,0x888981)
          f.panel(x,y,.999,1.72,.052,white)
          f.panel(x,y+.114,.854,1.502,.063,u<.5?0x263342:0x72808b)
          f.panel(x,y+.114,.031,1.5,.083,white)
          f.panel(x,y+.864,.919,.074,.099,white,.043)
          f.panel(x,y-.091,1.28,.113,.218,white,.22)
        }
        f.panel(l*.22,.083,.176,.126,.027,0x43403b)
        const y=f.groundAt(m)+.12
        f.panel(m,y,.99,2.31,.026,0x343731)
        f.panel(m,y+.08,.841,2.13,.044,0x534f44)
        for(let j=0;j<8;j++)f.panel(m+(j-3.5)*.103,y+.083,.096,2.076,.052,0x968f79)
        f.disk(m-.324,y+1.08,.04,.091,0xbda056)
        for(let k=0;k<2;k++)f.panel(m,y-.36,1.054-k*.087,.33+k*.11,.55-k*.26,granite,.58-k*.26)
        f.panel(m,h-.17,l+.11,.17,.139,0x67665e,.16)
        f.panel(m,h-.079,l+.28,.095,.223,iron,.116)
        f.panel(l-.116,-.52,.079,h+.388,.122,iron,.098)
        f.panel(l-.116,h-.172,.079,.084,.212,iron,.146)
      }
      if(i===3)f.sash(m,.94,1.09,1.46,2,2,white)
    }else if(name.endsWith('rear')&&i===2){
      f.sash(.79*l,.49,.96,1.02,5,4,white)
      for(const u of [.16,.41])f.sash(u*l,.68,1.02,.81,2,2,white)
    }else if(name.endsWith('porch')){
      if(i===2){
        f.door(m,.94,2.1,green)
        f.timber=true
        f.sash(m,f.groundAt(m)+.65,.74,1.23,4,5)
      }
      if(i===3)f.sash(m,1.1,1.54,.88,3,1,white)
    }
  }else if(name==='Castle cottage'||name.startsWith('Keep ')){
    castleWall(f,p,i)
  }else if(name==='Jetty shed'){
    const boards=Math.ceil(l/.24)
    for(let j=0;j<boards;j++)f.panel((j+.5)*l/boards,-1.1,l/boards,h+1.1,.02,j%3?0x6e685c:0x81786b)
    if(i%2){
      f.batch.tri(f.at(0,h,.025),f.at(l,h,.025),f.at(m,h+p.rise,.025),0x675f53)
      f.panel(m,-.56,3.85,3.41,.055,0x374043,.1)
    }
    if(i===2)for(let j=0;j<5;j++){
      const x=(j+.5)*l/5
      f.panel(x,-.5,l/5-.44,3.24,.065,0x505655,.09)
      for(let k=0;k<15;k++)f.panel(x,.18*k,l/5-.44,.024,.078,0x858985)
    }
    if(i%2===0){
      f.band(h-.13,.16,iron)
      for(const x of [.15,m,l-.15])f.panel(x,-.4,.12,h+.29,.19,iron,.13)
      if(i===2)for(let j=0;j<=5;j++){
        const x=j*l/5
        f.panel(x,-.46,.17,h+.32,.131,0x675c4d,.15)
      }
    }else{
      f.panel(m,-.5,.085,3.34,.092,iron)
      f.panel(m,2.82,4.14,.16,.15,iron,.18)
      for(const side of [-1,1])f.panel(m+side*1.98,-.55,.13,3.4,.14,iron,.15)
    }
  }
}

export function islandRidge(f:Face,p:Part){
  const h=f.height+p.rise
  if(p.name==='Old keepers'){
    // Slate courses follow the three roof planes of the keepers’ house.
    const [a,,,d]=p.points
    const [nw,ne,se,sw]=p.points.map(([x,z])=>f.start.clone().add(new T.Vector3(
      x-(a[0]+d[0])/2,f.height+.045,z-(a[1]+d[1])/2)))
    const ridge=f.at(0,h+.045,0),hip=f.at(.71*f.length,h+.045,0)
    for(const [a,b,c,d] of [[sw,se,hip,ridge],[ne,nw,ridge,hip],[se,ne,hip,hip]]){
      for(let j=0;j<21;j++){
        const l=a.clone().lerp(d,j/21),r=b.clone().lerp(c,j/21)
        const u=a.clone().lerp(d,(j+1)/21),v=b.clone().lerp(c,(j+1)/21)
        const colour=[0x676974,0x73737c,0x686972][j%3]
        f.batch.tri(l,r,v,colour)
        if(c!==d||j<20)f.batch.tri(l,v,u,colour)
      }
    }
    const x=f.length/2
    f.panel(x,h-.96,1.56,2.02,.68,granite,1.36)
    f.panel(x,h+.9,1.77,.22,.78,trim,1.56)
    for(const dx of [-.48,0,.48])for(const z of [-.27,.27]){
      f.panel(x+dx,h+1.12,.34,.31,z+.17,trim,.34)
      f.panel(x+dx,h+1.434,.23,.008,z+.115,iron,.23)
    }
  }
  if(p.name==='Stoneycroft'){
    stoneySlates(f,p)
    for(const x of [.393,f.length-.393]){
      f.panel(x,h-.56,.68,1.113,.365,white,.73)
      if(x<1){
        f.panel(x,h+.55,.756,.26,.408,trim,.816)
        f.panel(x,h+.81,.254,.273,.13,0xe0bc7d,.26)
        f.panel(x,h+1.08,.282,.043,.141,0x927251,.282)
      }else{
        f.panel(x,h+.55,.778,.105,.413,trim,.826)
        const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([dx,dz])=>f.at(x+dx*.435,h+.65,dz*.435))
        corners.forEach((v,j)=>f.batch.tri(v,corners[(j+1)%4],f.at(x,h+.873,0),iron))
      }
    }
  }
}

// Eaves are skewed relative to the ridge. Interpolate each end separately
// to carry eight staggered courses across both of the surveyed roof planes.
function stoneySlates(f:Face,p:Part){
  const [a,,,d]=p.points
  const west=(a[0]+d[0])/2,north=(a[1]+d[1])/2
  const [nw,ne,se,sw]=p.points.map(([x,z])=>f.start.clone().add(new T.Vector3(x-west,f.height,z-north)))
  const low=f.at(0,f.height+p.rise,0),high=f.at(f.length,f.height+p.rise,0)
  const slate=[0x5a5b73,0x6b7088,0x62677a,0x73788c,0x62677c]
  for(const [a,b,c,d] of [[sw,se,high,low],[ne,nw,low,high]]){
    function at(x:number,t:number,y:number){
      return a.clone().lerp(b,x).lerp(d.clone().lerp(c,x),t).addScaledVector(up,y)
    }
    f.batch.quad(at(-.009,-.048,.015),at(1.009,-.048,.015),at(1.009,1,.015),at(-.009,1,.015),iron)
    for(let j=0;j<8;j++){
      const lower=j/8*1.048-.048,upper=lower+1.048/8-.005
      for(let k=0;k<17+j%2;k++){
        const x=(k-j%2*.5)/17,y=x+1/17
        const l=Math.max(-.009,x*1.018-.009),r=Math.min(1.009,y*1.018-.009)-.0011
        f.batch.quad(at(l,lower,.055),at(r,lower,.055),at(r,upper,.037),at(l,upper,.037),
          slate[(k*7+j*3+Math.floor(k/3))%slate.length])
      }
    }
  }
  f.panel(f.length/2,f.height+p.rise-.038,f.length,.137,.135,0xa8acaf,.27)
}
