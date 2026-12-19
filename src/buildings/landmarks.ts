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
  const [x,z]=local(grid,e,n)
  const point=(a:number,radius:number,y:number)=>new T.Vector3(x+radius*Math.cos(a),ground+y,z+radius*Math.sin(a))
  const deck=h-(old?5.7:6.8),neck=r*(old ? .69 : .81),rim=neck+.62
  const shell=old?granite:white,edge=old?trim:0xe2e3dd,metal=old?iron:white
  const glass=old?1.96:2.17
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
    ring(deck-.85,deck-.22,neck, rim,edge)
    ring(deck-.22,deck,rim,rim,edge)
    ring(deck,deck,rim,glass,iron)
    ring(deck,deck+1.21,glass,glass,white)
    ring(deck+1.21,h-2.12,glass,glass,0x314552)
    ring(h-2.12,h-1.92,glass+.17,glass+.17,metal)
    if(old)ring(h-1.92,h-.8,glass+.17,.18,0x536860)
    else for(let j=0;j<8;j++){
      const rad=(i:number)=>(glass+.17)*Math.cos(i*1.43/8)
      const y=(i:number)=>h-1.92+1.29*Math.sin(i*1.43/8)
      ring(y(j),y(j+1),rad(j),rad(j+1),white)
    }
    ring(h-.83,h-.34,.35,.34,metal)
    ring(h-.34,h-.01,.34,.012,metal)
    return
  }
  for(const level of old?[2.35,16.45]:[1.08]){
    ring(level-.22,level,width(level)+.01,width(level)+.26,edge)
    ring(level,level+.12,width(level)+.26,width(level)+.26,edge)
    ring(level+.12,level+.14,width(level)+.26,width(level),shell)
  }
  for(let i=0;i<24;i++){
    const a=i*tau/24,b=(i+1)*tau/24
    rod(point(a,rim-.1,deck),point(a,rim-.1,deck+1.05),.037,metal)
    for(const level of [.46,1.03])rod(point(a,rim-.1,deck+level),point(b,rim-.1,deck+level),.033,metal)
  }
  for(let i=0;i<16;i++){
    const a=i*tau/16
    if(old)rod(point(a,glass+.025,deck+1.2),point(a,glass+.025,h-2.1),.036,iron)
    else for(const sign of [-1,1]){
      for(let j=0;j<4;j++){
        const at=(k:number)=>point(a+sign*k*tau/64,glass+.033,T.MathUtils.lerp(deck+1.2,h-2.1,k/4))
        rod(at(j),at(j+1),.028,white)
      }
    }
  }
  for(const y of [deck+1.2,(deck+1.2+h-2.1)/2,h-2.12])ring(y,y+.07,glass+.05,glass+.05,metal)
  for(const [a,y] of old?[[1.28,5],[Math.PI,14.24],[4.8,9.5],[.3,18.2]]:[[1.3,5.1],[3.35,4.6],[5.15,5.4]]){
    const at=(dx:number,dy:number,d:number)=>point(a+dx/width(y),width(y+dy)+d,y+dy)
    const panel=(w:number,b:number,t:number,d:number,c:number)=>batch.quad(at(-w,b,d),at(-w,t,d),at(w,t,d),at(w,b,d),c)
    panel(.51,-.12,1.31,.099,edge);panel(.34,0,1.12,.135,0x29373a)
    panel(.57,-.13,.02,.19,edge);panel(.57,1.15,1.35,.19,edge)
    panel(.023,0,1.13,.16,metal);panel(.34,.55,.59,.165,metal)
  }
  if(old){
    rod(point(0,0,h-.65),point(0,0,h+.6),.045,iron)
    rod(point(0,-.63,h+.35),point(0,.63,h+.35),.043,iron)
    const a=point(0,-.7,h+.15),b=point(0,-.7,h+.57),c=point(0,-.15,h+.35)
    batch.tri(a,b,c,iron);batch.tri(c,b,a,iron)
  }
}

// Project the repeated stone texture onto the dominant plane of each face.
class Masonry extends Detail {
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

export function masonry(grid:Grid,site:Site,map:T.Texture){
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
    wall(at(-.04),at(.1),1.47,96,105.38)
    wall(at(.91),at(1.04),1.47,96,105.38)
    const east=site.parts.find(p=>p.name==='Keep east')!
    const [p,q]=east.points.map(([u,v])=>new T.Vector3(x+u,0,z+v))
    wall(p.clone().lerp(q,.4),p.clone().lerp(q,.6),2.3,95,105.42)
  }
  if(site.site==='tibbetts'){
    const at=(j:number)=>new T.Vector3(x+23.93+10.02*Math.cos(j*tau/64),0,z+21.55+10.02*Math.sin(j*tau/64))
    for(let j=0;j<64;j++)if(j!==2&&j!==3)wall(at(j-.025),at(j+1.025),.46,134.1,136.94)
  }
  for(const ruin of site.ruins??[]){
    const pts=ruin.points.map(([a,b])=>new T.Vector3(x+a,0,z+b))
    const cottages=ruin.name==='Battery cottages',gun=ruin.name==='Gun house'
    const height:Record<string,number>={'Battery cottages':2.45,'Battery magazine':1.53,'Gun house':2.95,'Quarter Wall range':1.1,'Quarter Wall yard':.62,Hospital:1.54}
    const ht=height[ruin.name]
    function run(a:V,b:V,g:number[],edge:number){
      const dir=b.clone().sub(a).normalize()
      const side=dir.clone().cross(up).multiplyScalar(.29)
      const p=(t:number,s:number,y:number)=>a.clone().lerp(b,t).addScaledVector(side,s).setY(y)
      const len=a.distanceTo(b),count=Math.ceil(len*3)
      function base(t:number){
        const i=t*(g.length-1),j=Math.floor(i)
        return T.MathUtils.lerp(g[j],g[j+1]??g[j],i-j)
      }
      function high(t:number){
        const centre=1-Math.abs(2*t-1)
        if(edge===-1)return base(t)+ht+centre*1.83
        return base(t)+ht+.08*Math.sin(t*len*4.7)+.06*Math.cos(t*len*2.8)+(gun&&edge%2?centre*.37:0)
      }
      for(let j=0;j<count;j++){
        const i=j/count,k=(j+1)/count,t=(i+k)/2
        const gate=cottages?edge===0&&[.21,.79].some(u=>Math.abs(t-u)*len<.55):
          gun?edge===1&&Math.abs(t-.5)*len<.65:edge===2&&Math.abs(t-.5)*len<.53
        const window=cottages&&edge===0&&[.36,.64].some(u=>Math.abs(t-u)*len<.46)
        const block=(low:(v:number)=>number,top:(v:number)=>number)=>{
          const a=p(i,1,top(i)),b=p(k,1,top(k)),c=p(k,-1,top(k)),d=p(i,-1,top(i))
          const e=p(i,1,low(i)),f=p(k,1,low(k)),u=p(k,-1,low(k)),v=p(i,-1,low(i))
          batch.quad(a,b,c,d,trim)
          batch.quad(e,f,b,a,granite);batch.quad(u,v,d,c,granite)
          batch.quad(v,e,a,d,granite);batch.quad(f,u,c,b,granite)
        }
        if(!gate)block(v=>base(v)-1.25,window?v=>base(v)+.79:high)
        if((gate||window)&&ht>2.1)block(v=>base(v)+1.97,high)
      }
      if(edge===-1){
        const top=base(.5)+ht+1.36
        for(let j=0;j<4;j++){
          const d=(j<2 ? .61 : .42)/len,y=top+j*.56
          const colour=j===3?0xca7650:granite
          const corners=[p(.5-d,1.43,y),p(.5+d,1.43,y),p(.5+d,-1.43,y),p(.5-d,-1.43,y)]
          const cap=corners.map(v=>v.clone().addScaledVector(up,.56))
          batch.quad(cap[0],cap[1],cap[2],cap[3],colour)
          corners.forEach((v,i)=>batch.quad(v,corners[(i+1)%4],cap[(i+1)%4],cap[i],colour))
        }
      }
    }
    pts.forEach((p,i)=>{
      if(ruin.name!=='Quarter Wall yard'||i!==3)run(p,pts[(i+1)%4],ruin.grade[i],i)
    })
    const partitions=cottages?[.19,.5,.81]:ruin.name==='Quarter Wall range'?[.16,.46,.55,.7,.84]:[]
    for(const t of partitions){
      const edge=cottages?0:1
      const a=pts[edge].clone().lerp(pts[edge+1],t),b=pts[(edge+3)%4].clone().lerp(pts[edge+2],t)
      const sample=(i:number,v:number)=>ruin.grade[i][Math.round(v*(ruin.grade[i].length-1))]
      run(a,b,[sample(edge,t),sample(edge+2,1-t)],cottages&&t===.5?-1:4)
    }
  }
  const mesh=batch.finish()
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2))
  mesh.material.map=map
  return mesh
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
    if(p.kind==='lean')return
    if(p.kind==='gable'&&i%2)f.batch.tri(a,b,f.at(m,h+p.rise,.012),white)
    if(p.kind==='flat'){
      f.panel(m,h-.1,l+.06,.36,.031,white,.24)
      f.band(h-.28,.16,0xdcdfd9)
      f.band(h+.21,.09,white)
    }
    if(name.endsWith('keepers'))pattern(i%2?'wwww':'w-w')
    else if(name.endsWith('engine'))pattern(i%2?'wd':i===0?'wsw':'wdw')
    else if(name.endsWith('porch')&&i===2)f.door(m,1,2,trinityGreen)
    else if(name==='South shelter'&&i===1)f.door(m,1.8,2.22,trinityGreen)
    return
  }
  if(name==='Time hut'){
    if(i===0){
      f.sash(l*.36,1.1,1.2,1.02,3,2)
      f.panel(l*.8,1.27,.77,.79,.092,trim,.115)
      f.disk(l*.8,1.67,.29,.117,0x434543)
      for(const dy of [-.09,0,.09])f.panel(l*.8,1.66+dy,.28,.02,.122,trim)
    }else if(i===1)f.door(m,.94,2.06,0x414643)
    else if(i===3)f.sash(m,1.46,.52,.48,1,1)
    if(i===0||i===2)f.band(h+(i===0?p.rise:0)-.06,.18)
  }else if(name==='Old keepers'){
    f.band(3.18,.18);f.band(h-.26,.19)
    if(i%2===0){
      for(const u of [.17,.5,.83]){
        f.sash(l*u,4.08,1.49,1.2,3,3)
        if(u===.5&&i===2)f.door(l*u)
        else f.sash(l*u,1,1.25,1.42,3,4)
      }
    }else if(i===3)f.sash(m,4.5,1.01,1.35)
  }else if(name==='Old passage'){
    if(i%2===0)pattern('ss')
  }else if(name.startsWith('Old ')){
    if(i===1)f.door(m,2.34,2.26)
    if(i===2)pattern('s-s')
  }else if(name.startsWith('Stoneycroft')){
    f.panel(m,-1.8,l,h+1.8,.012,0xc3bcae)
    if(name==='Stoneycroft'){
      if(i===2)pattern('wdw',.83)
      if(i%2)pattern('s')
      if(i%2)f.batch.tri(f.at(0,h,.012),f.at(l,h,.012),f.at(m,h+p.rise,.012),0xc3bcae)
    }else if(i===2&&h>2.1)pattern('s')
  }else if(name.startsWith('Tibbetts')){
    f.panel(m,h-.07,l+.07,.34,.025,granite,.29)
    f.band(h+.23,.12)
    if(name==='Tibbetts')pattern(['w','ww--','ww','wdw'][i])
    else if(i===2)pattern('w')
  }else if(name==='Castle cottage'){
    if(i===2){
      for(const u of [.13,.34,.76])f.sash(l*u,.35,.91,1.04,3,3)
      f.door(l*.55,.97,1.99,green)
    }else if(i===3)f.sash(m,.47,1.49,1.17,2,2)
  }else if(name.startsWith('Keep ')){
    if(i===0){
      const top=h+p.rise
      f.panel(m,top-.17,l+.09,.51,.04,granite,.57)
      const n=Math.round(l/1.67)
      for(let j=0;j<n;j++)f.panel((j+.5)*l/n,top+.3,.87,.57,.048,granite,.55)
      for(const u of [.24,.72])f.sash(l*u,2.46,.49,.79,2,2)
    }else if(i===2){
      f.door(m,1.04,2.1,0xd9cba8)
      for(const u of [.12,.32,.68,.88])f.sash(l*u,.88,.96,1.29,3,3)
      for(const u of [.32,.5,.68])f.sash(l*u,2.85,.77,.94,2,3)
      for(let j=0;j<5;j++){
        const x=l*(j+.5)/5
        f.panel(x,2.26,1.4,.17,.15,0x985f46,.17)
        for(const s of [-1,1])f.panel(x+s*.6,j===2?0:.83,.16,j===2?2.26:1.43,.1,0x985f46,.11)
      }
    }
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
    if(i%2===0)f.band(h-.19,.23)
  }
}

export function islandRidge(f:Face,p:Part){
  const h=f.height+p.rise
  function chimney(x:number,w:number){
    f.panel(x,h-.66,w,1.73,.45,granite,.91)
    f.panel(x,h+1,w+.17,.19,.54,trim,1.08)
    for(const s of [-1,1])f.panel(x+s*.22,h+1.17,.28,.31,.16,granite,.32)
  }
  if(p.name==='Old keepers')chimney(f.length/2,1.44)
  if(p.name==='Stoneycroft')for(const x of [.58,f.length-.58])chimney(x,.76)
  if(p.name==='Tibbetts'){
    chimney(f.length*.65,.74)
    f.panel(f.length*.65,h+1.15,.16,.82,.08,iron,.16)
  }
  if(p.name.startsWith('Keep '))chimney(f.length*.5,.94)
}
