import * as T from 'three/webgpu'
import type {Part} from './village.ts'
import type {Face} from './facades.ts'
import type {Masonry} from './landmarks.ts'

const granite=0x998f7f,trim=0xb9b29e,iron=0x373835

// Keep East's brick jambs and four-plank door occupy a court about 4.6 m
// across. The pitched roof traces overlapped those openings by half a metre
// on each side. Keep the external walls and the west gate unchanged.
export function castlePart(p:Part):Part{
  if(p.name!=='Keep north'&&p.name!=='Keep south')return p
  const i=p.name==='Keep north'?2:3
  const points=p.points.slice()
  const [x,z]=points[i]
  points[i]=[x,z+(i===2?-.62:.54)]
  return {...p,points}
}

// East elevation after the Willison, McKay and Gorringe views. Work in
// metres along the outer wall, south to north, and out towards the sea.
const front=2.93,crown=106.12
export function eastTower(batch:Masonry,east:Part,x:number,z:number){
  const [q,p]=east.points.map(([u,v])=>new T.Vector3(x+u,0,z+v))
  const axis=q.clone().sub(p).normalize()
  const normal=axis.clone().cross(new T.Vector3(0,1,0))
  const centre=p.clone().lerp(q,.5)
  function block(left:number,right:number,depth:number,high:number,batter:number){
    const course=(y:number,spread:number)=>{
      const at=(t:number,d:number)=>centre.clone().addScaledVector(axis,t).addScaledVector(normal,d).setY(y)
      return [at(left-spread,depth+spread),at(right+spread,depth+spread),
        at(right+spread,-.4),at(left-spread,-.4)]
    }
    const foot=course(93,batter),head=course(high,0)
    foot.forEach((a,i)=>{
      const j=(i+1)%4
      // The existing sky light otherwise flattens all three shaded returns.
      // Keep the lip and shoulder legible even when backlit from the west.
      const tint=i===0?(depth===front?0xfffdf4:granite):0xb6b6ae
      batch.quad(a,foot[j],head[j],head[i],tint)
    })
    batch.quad(head[0],head[1],head[2],head[3],trim)
  }
  // The narrower tower breaks forward a second time from the broad shoulders.
  block(-7.74,7.74,.04,104.68,.63)
  block(-4.96,4.92,1.19,104.73,.44)
  block(-4.96,-1.55,1.19,105.16,.44)
  block(-1.77,1.77,front,crown,.56)
  for(const u of [2.08,3.87])block(u,u+.83,1.19,105.17,0)
}

function eastFront(f:Face,p:Part){
  const m=f.length/2
  const depth=(y:number)=>front+.56*(crown-y)/(crown-93)
  const y=102.45-p.ground
  const d=depth(102.45)
  // Single deep-set opening and putlog holes. The openings project just
  // through the taper so that there is no gap beneath the sills.
  f.panel(m,y-.04,.64,1.03,d+.036,0x312f2b,.12)
  f.panel(m,y,.51,.91,d+.046,0xd3cec2)
  f.panel(m,y+.042,.436,.83,d+.056,0x161b1e)
  f.panel(m,y-.11,.81,.088,d+.14,0x8a5139,.19)
  f.panel(m,y+.97,.94,.16,d+.105,granite,.21)
  for(const dx of [-1.34,1.34]){
    f.panel(m+dx,y+1.48,.13,.18,depth(103.93)+.02,iron,.05)
  }
  // Two much smaller lights visible obliquely beyond the south shoulder.
  for(const [base,w,h] of [[99,.62,.78],[101.82,.39,.85]]){
    const x=m-5.55,b=base-p.ground,z=.04+.63*(104.68-base)/(104.68-93)
    f.panel(x,b,w+.31,h+.28,z+.02,0x514b42,.09)
    f.panel(x,b+.1,w,h,z+.033,0xe0dcd0)
    f.panel(x,b+.14,w-.09,h-.08,z+.046,0x273239)
    f.panel(x,b+.13,.034,h-.04,z+.06,trim)
    for(const t of [.33,.67])f.panel(x,b+.1+h*t,w,.036,z+.069,trim)
  }
}

function court(f:Face,east:boolean,north:boolean){
  const l=f.length
  const start=north ? .55 : 3.8,end=l-(north?4.1:.55)
  const centre=east?8:(start+end)/2
  const ground=f.groundAt(centre)
  const pale=0xe3dfd8
  f.timber=true
  // Individual tapered brick voussoirs above both lights and the door.
  function head(x:number,y:number,w:number){
    const bricks=11
    function vertex(j:number,t:number){
      const u=j/bricks-.5
      return f.at(x+u*(w+.12*t),y+t*.21+.03*(1-4*u*u),.137)
    }
    for(let j=0;j<bricks;j++){
      f.batch.quad(vertex(j,0),vertex(j+.94,0),vertex(j+.94,1),vertex(j,1),
        [0xa15c43,0x97523d,0xb4694a][j%3])
    }
  }
  const door=0x9b9791
  f.panel(centre,ground-.35,.99,2.43,.025,0x373636,.04)
  f.panel(centre,ground-.12,.87,2.13,.047,door)
  for(const sign of [-1,1]){
    f.panel(centre+sign*.466,ground-.1,.058,2.17,.098,0x857f79,.12)
  }
  for(const dx of [-.28,-.14,0,.14,.28])f.panel(centre+dx,ground+.12,.012,1.77,.056,0x82796f)
  f.disk(centre+.32,ground+1.07,.041,.076,0xcda454)
  f.panel(centre,ground-.27,1.01,.32,.29,granite,.32)
  f.panel(centre,ground+2.01,1.01,.085,.102,door,.13)
  if(north)f.panel(centre,ground+2.09,1.22,.18,.12,0x796551,.14)
  else head(centre,ground+2.09,1.06)
  for(const side of [-1,1]){
    const x=centre+side*(east?1.34:(end-start)*.33)
    for(const upper of [false,true]){
      const y=ground+(upper?2.94:1.11),w=east ? .82 : 1.02,h=.9
      f.sash(x,y,w,h,4,3)
      f.panel(x,y,.065,h,.103,pale)
      const brick=!north&&(!upper||!east)
      if(!brick)f.panel(x,y+h,w+.28,.17,.13,0x786850,.14)
      else{
        head(x,y+h,w+.06)
        for(let j=0;j<10;j++){
          const width=j%2 ? .14 : .225
          for(const s of [-1,1])f.panel(x+s*(w/2+width/2),y-.088+j*.119,width,.108,.118,
            [0x9e533e,0xb4674a,0x98543d][j%3],.13)
        }
      }
    }
  }
  if(!north)f.sash(centre,3.12,.56,.82,2,3)
  if(east)for(const side of [-1,1]){
    f.panel(centre+side*2.08,-.34,.09,f.height+.32,.17,iron,.1)
  }
}

function cableHut(f:Face,p:Part,i:number){
  const l=f.length,m=l/2,h=f.height
  function light(x:number,y:number,w:number,s:number){
    f.panel(x,y,w,s,.034,0x524c44,.06)
    f.panel(x,y+.06,w-.13,s-.12,.05,0x566169)
    f.panel(x,y-.09,w+.12,.1,.17,granite,.2)
    if(w>1){
      f.panel(x,y+s*.76,w,.075,.079,0x514c45)
      f.panel(x,y+s*.76,.069,s*.24,.083,0x514c45)
    }
  }
  if(i===2){
    for(const t of [.16,.34])light(t*l,.13,.77,.93)
    const x=l*.746
    f.panel(x,-.41,1.57,h+.4,.028,0x312d29,.04)
    f.panel(x,-.2,.92,2.03,.051,0x544031)
    for(const s of [-1,1])f.panel(x+s*.51,-.31,.095,2.16,.105,0x837969,.13)
    f.disk(x+.33,.96,.041,.092,0xcea652)
    f.panel(x,-.42,1.46,.45,.32,granite,.36)
    f.band(h-.09,.1,iron)
    f.panel(l-.22,-.4,.097,h+.34,.13,iron,.1)
    // Corrugated roof, with three translucent lights and a metal flue.
    // f runs east to west along the north eave. Follow the actual footprint.
    const [a,b,c,d]=p.points
    const rise=new T.Vector3(a[0]-d[0],p.rise,a[1]-d[1])
    const skew=new T.Vector3(b[0]-a[0]-c[0]+d[0],0,b[1]-a[1]-c[1]+d[1])
    const point=(u:number,t:number,offset:number)=>f.at(l*u,h+offset,0)
      .addScaledVector(rise,t).addScaledVector(skew,Math.max(0,t+u-1))
    function strip(u:number,v:number,s:number,t:number,offset:number,col:number){
      f.batch.quad(point(u,s,offset),point(v,s,offset),point(v,t,offset),point(u,t,offset),col)
    }
    // Follow the survey mesh's A-C diagonal exactly on both triangles.
    const base=0xbdbbb4
    f.batch.quad(point(1,0,.025),point(1,1,.025),point(0,1,.025),point(0,0,.025),base)
    for(let j=0;j<96;j++){
      const u=(j+.38)/96,v=(j+.61)/96
      strip(u,v,0,1-u,.039,0x91918e)
      strip(u,v,1-u,1,.039,0x91918e)
    }
    for(const [u,t] of [[.40,.34],[.74,.4],[.74,.06]]){
      strip(u,u+.074,t,t+.18,.058,0x383d41)
      strip(u+.007,u+.067,t+.016,t+.16,.073,0x849399)
    }
    const flue=point(.18,.81,0)
    const along=flue.clone().sub(f.start)
    const z=along.dot(f.normal)
    f.panel(along.dot(f.dir),along.y-.18,.13,.99,z+.065,iron,.13)
    f.panel(along.dot(f.dir),along.y+.79,.22,.11,z+.11,iron,.22)
  }else if(i===3)light(m,-.29,1.56,1.56)
  else if(i===0){
    f.panel(l*.23,h+p.rise-.75,.79,1.83,.32,granite,.76)
    f.panel(l*.23,h+p.rise+1.07,.93,.17,.4,trim,.9)
  }
}

export function castleWall(f:Face,p:Part,i:number){
  if(p.name==='Castle cottage'){cableHut(f,p,i);return}
  const east=p.name==='Keep east',north=p.name==='Keep north'
  if(i===2){court(f,east,north);return}
  if(i!==0)return
  if(east){eastFront(f,p);return}
  const l=f.length,top=f.height+p.rise
  f.panel(l/2,top-.17,l+.09,.51,.04,granite,.57)
  if(!north){
    const n=Math.round(l/1.67)
    for(let j=0;j<n;j++)f.panel((j+.5)*l/n,top+.3,.87,.57,.048,granite,.55)
    f.panel(l/2,top-.54,.93,1.59,.36,granite,.98)
    f.panel(l/2,top+1.04,1.1,.18,.44,trim,1.14)
    f.panel(l/2,top+1.22,.35,.34,.04,0xdecfaa,.36)
  }
}
