import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

// The aerial traces are roof boundaries. Join the masonry at the nave and
// restore the projecting stair turret, whose LiDAR median falls on the flank.
export function churchPart(p:Part):Part{
  switch(p.name){
    case 'Church tower':return {...p,points:[p.points[0],p.points[1],[184.7,375.25],[179.55,371.76]]}
    case 'Tower stair':return {...p,kind:'tower',eave:135.38,points:[[185.45,372.9],[187.14,374.05],[185.84,375.95],[184.15,374.8]]}
    case 'Vestry porch':return {...p,kind:'lean',rise:1.38,points:[p.points[0],p.points[1],[198.6,385.5],[196.7,384.2]]}
    default:return p
  }
}

const ashlar=0xa09b8e, trim=0xbab29f, light=0xccc2ac, shade=0x605c54
const iron=0x272827, glass=0x36414c, inset=0x191d21

// A pair of circular arcs meeting at the apex. Successive contours give the
// jambs and arch the same bevel, with the glass set back behind the arris.
function arch(f:Face,x:number,y:number,w:number,h:number,fill:number,z=.025,scale=1){
  const r=w/2,spring=y+h-r*Math.sqrt(3)
  const point=(side:number,i:number,pad:number,depth:number)=>{
    const t=(i-1)*Math.PI/24
    return f.at(x+side*((r+pad)*(i===0?1:2*Math.cos(t)-1)),
      i===0?y:spring+(r+pad)*2*Math.sin(t),depth)
  }
  f.panel(x,y,w,spring-y,z,fill)
  const profiles=[[0,z],[.075*scale,z+.085*scale],[.16*scale,z+.105*scale],[.19*scale,z+.003]]
  for(const side of [-1,1]){
    for(let i=0;i<=8;i++){
      const a=side===1?i:i+1,b=side===1?i+1:i
      if(i)f.batch.tri(f.at(x,spring,z),point(side,a,0,z),point(side,b,0,z),fill)
      for(let j=0;j<3;j++){
        const [u,d]=profiles[j],[v,e]=profiles[j+1]
        f.batch.quad(point(side,a,u,d),point(side,a,v,e),point(side,b,v,e),point(side,b,u,d),
          [shade,i%2?trim:ashlar,shade][j])
      }
    }
  }
}

function foil(f:Face,x:number,y:number,r:number,n:number,z:number){
  f.disk(x,y,r,z,trim)
  f.disk(x,y,r*.82,z+.012,shade)
  for(let j=0;j<n;j++){
    const t=j*Math.PI*2/n
    f.disk(x+Math.sin(t)*r*.4,y+Math.cos(t)*r*.4,r*.36,z+.025,inset)
  }
}

function lancet(f:Face,x:number,y:number,w:number,h:number,z=.036){
  arch(f,x,y,w,h,glass,z,.82)
  for(let i=1;i<=3;i++)f.panel(x,y+(h-w*.82)*i/4,w,.046,z+.014,iron)
  f.panel(x,y,.024,h-.04,z+.012,iron)
}

function plate(f:Face,x:number,y:number,vestry=false){
  if(!vestry)arch(f,x,y,1.97,3.88,ashlar)
  for(const s of [-1,1])lancet(f,x+s*.48,y,.72,2.91,.058)
  if(vestry){
    f.disk(x,y+3.08,.45,.084,trim)
    f.disk(x,y+3.08,.29,.12,glass)
  }else foil(f,x,y+3.08,.45,4,.084)
  f.panel(x,y-.13,2.29,.13,.24,trim,.26)
}

// A sloping or rotated strip on an elevation.
function strip(f:Face,x:number,y:number,X:number,Y:number,w:number,z:number,tint:number){
  const k=w/(2*Math.hypot(X-x,Y-y)),u=(Y-y)*k,v=(x-X)*k
  f.batch.quad(f.at(x+u,y+v,z),f.at(X+u,Y+v,z),f.at(X-u,Y-v,z),f.at(x-u,y-v,z),tint)
}

function clock(f:Face,x:number,y:number){
  for(let i=0;i<4;i++){
    const t=i*Math.PI/2
    f.batch.tri(f.at(x,y,.04),f.at(x+1.46*Math.cos(t),y+1.46*Math.sin(t),.04),
      f.at(x-1.46*Math.sin(t),y+1.46*Math.cos(t),.04),shade)
  }
  f.panel(x,y-1.47,1,.56,.066,ashlar,.08)
  for(const [r,z,c] of [[1.09,.08,ashlar],[.99,.1,iron],[.82,.12,0xeeeadd],[.51,.14,iron],[.45,.15,trim]])
    f.disk(x,y,r,z,c)
  const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  numerals.forEach((label,i)=>{
    const t=i*Math.PI/6,c=Math.cos(t),s=Math.sin(t)
    const stroke=(u:number,v:number)=>strip(f,x+.56*s+u*c,y+.56*c-u*s,
      x+.79*s+v*c,y+.79*c-v*s,.027,.16,iron)
    for(let k=0;k<label.length;k++){
      const u=(k-(label.length-1)/2)*.081
      if(label[k]==='I')stroke(u,u)
      else{
        const d=label[k]==='X'?.035:0
        stroke(u-d,u+.036);stroke(u+d,u-.036)
      }
    }
  })
  strip(f,x,y,x-.38,y+.25,.085,.17,iron)
  strip(f,x,y,x+.56,y+.34,.055,.18,iron)
  f.disk(x,y,.08,.19,iron)
}

function porch(f:Face,x:number){
  for(let i=0;i<4;i++)arch(f,x,.32,2.92-i*.32,4.28-i*.235,inset,.025+i*.018,1.1)
  for(let i=0;i<4;i++){
    const z=.54+i*.34
    f.panel(x,-.48,2.8,.81-i*.11,z,ashlar,.56)
    for(const s of [-1,1])f.panel(x+s*1.55,-.5,.34,1.15-i*.12,z,trim,.56)
  }
  f.panel(x,.33,1.93,.94,.102,0x41352d)
  for(let i=-6;i<=6;i++)f.panel(x+i*.153,.34,.052,1.77,.131,0x584836)
  for(const y of [1.21,2.02])f.panel(x,y,1.94,.085,.15,0x635141,.056)
  arch(f,x,5.37,.88,1.9,shade)
  f.panel(x,5.21,1.17,.17,.28,trim,.3)
  // Carved figure and staff in the niche.
  f.batch.tri(f.at(x-.29,5.38,.16),f.at(x+.29,5.38,.16),f.at(x,6.96,.16),trim)
  f.panel(x,6.12,.35,.45,.19,ashlar,.14)
  f.disk(x,6.71,.15,.2,light)
  f.panel(x+.24,5.46,.038,1.38,.22,light)
  f.panel(x+.24,6.68,.23,.045,.23,light)
  clock(f,x,10.22)
}

function tower(f:Face,edge:number,stair:boolean){
  const x=f.length/2,h=f.height+.65
  const count=stair?3:4
  f.band(h-.14,.14,trim)
  for(let i=0;i<count;i++){
    const w=stair?.4:.79,u=w/2+i*(f.length-w)/(count-1)
    f.panel(u,h-.015,w,.53,.02,ashlar,.39)
    f.panel(u,h+.49,w+.08,.104,.07,trim,.48)
    if(i<count-1&&!stair)f.panel(u+(f.length-w)/(count-1)/2,h-.26,.73,.38,.055,ashlar,.41)
  }
  f.band(h-1.26,.2,shade)
  f.band(h-1.08,.09,trim)
  const shift=stair?.19:0
  for(const y of [.56,7.98,12.42])f.band(y+shift,.14,ashlar)
  if(stair){
    if(edge<2)for(const y of [6,10.4,14.75,18.96])f.panel(x,y,.095,.7,.025,iron)
    return
  }
  // Corner waterspouts and the stepped recess around the belfry.
  f.panel(.04,h-1.24,.22,.23,.51,shade,.64)
  f.panel(.04,h-1.28,.23,.18,.62,ashlar,.18)
  // Only one arch fits between the projecting stair and the north corner.
  const centre=edge===1?x+1.05:edge===2?x-.27:x
  const span=edge===1?1.39:2.13
  for(const s of [-1,1]){
    f.panel(centre+s*span,12.56,.115,5.31,.125,ashlar,.15)
    f.panel(centre+s*(span-.35),16.78,.71,.087,.12,shade,.14)
  }
  for(const u of edge===1?[centre]:[centre-.69,centre+.69]){
    arch(f,u,12.85,1.03,4.84,inset,.031,1.08)
    foil(f,u,16.99,.36,3,.084)
    for(let i=0;i<6;i++){
      const y=12.95+i*.595
      f.batch.quad(f.at(u-.51,y,.24),f.at(u+.51,y,.24),f.at(u+.51,y+.24,.055),f.at(u-.51,y+.24,.055),0x686864)
      f.panel(u,y-.05,1.03,.055,.24,0x464746,.19)
    }
  }
  f.panel(centre,17.87,span*2+.12,.1,.13,ashlar,.16)
  for(let j=-Math.floor(span/.61);j<=Math.floor(span/.61);j++)f.panel(centre+j*.61,17.86,.29,.28,.19,trim,.22)
  if(edge===0){
    porch(f,x)
    for(const s of [-1,1]){
      f.panel(x+s*2.68,2,.82,.12,.14,ashlar,.17)
      f.panel(x+s*1.94,2.41,.72,.12,.14,ashlar,.17)
    }
  }else{
    f.band(2,.12,ashlar)
    if(edge!==2)for(const y of [5.5,10.4])f.panel(x,y,.115,.86,.03,iron)
  }
}

function steppedSill(f:Face,y:number,steps:number){
  const m=f.length/2
  f.panel(m,y-.14,3.94,.14,.21,trim,.24)
  for(const s of [-1,1]){
    for(let i=0;i<steps;i++){
      const x=1.97+i*.5,h=y-.56*(i+1),w=i===steps-1?m-x:.5
      f.panel(m+s*x,h,.09,.56,.114,ashlar,.13)
      f.panel(m+s*(x+w/2),h-.14,w+.07,.14,.15,trim,.16)
    }
  }
}

function west(f:Face,x:number){
  steppedSill(f,2.87,1)
  for(const s of [-1,1])lancet(f,x+s*.86,2.87,1.1,3.78)
  const y=8.03
  f.disk(x,y,1.31,.04,shade)
  f.disk(x,y,1.22,.074,trim)
  for(let j=0;j<8;j++){
    const t=j*Math.PI/4,u=x+.81*Math.sin(t),v=y+.81*Math.cos(t)
    f.disk(u,v,.29,.09,ashlar)
    f.disk(u,v,.231,.115,glass)
  }
  f.disk(x,y,.56,.13,shade)
  f.disk(x,y,.45,.14,glass)
  for(let j=-1;j<=1;j++)f.panel(x+j*.35,9.56,.103,j===0?.87:.54,.05,iron)
  f.panel(x,9.41,4.08,.096,.12,ashlar,.14)
}

function east(f:Face,x:number){
  steppedSill(f,3.49,2)
  arch(f,x,3.49,3.1,5.55,shade)
  arch(f,x,3.49,2.85,5.35,trim,.05,.89)
  for(const j of [-1,0,1]){
    const u=x+j*.87,h=j===0?3.69:3.36
    lancet(f,u,3.49,.7,h,.087)
    foil(f,u,3.49+h-.4,.294,3,.114)
  }
  for(const s of [-1,1])foil(f,x+s*.62,7.23,.424,3,.134)
  foil(f,x,7.99,.5,4,.128)
}

function coping(f:Face,rise:number){
  const m=f.length/2,h=f.height
  for(const s of [-1,1]){
    const a=m+s*(m+.13),b=m-s*.018,y=h-.13,Y=h+rise
    strip(f,a,y+.04,b,Y+.04,.23,.117,trim)
    const p=f.at(a,y+.14,.117),q=f.at(b,Y+.14,.117)
    const r=f.at(b,Y+.14,-.24),t=f.at(a,y+.14,-.24)
    if(s<0)f.batch.quad(p,q,r,t,light)
    else f.batch.quad(t,r,q,p,light)
    f.panel(m+s*(m-.045),h-.22,.29,.32,.14,trim,.44)
  }
  f.panel(m,h+rise-.08,.3,.32,.14,trim,.45)
}

// Follow the same skewed opening in both the structural and finished parapet.
// The small turret needs a greater fraction of its width for the stonework.
export function parapetInside(corners:Vector3[],stair:boolean){
  const centre=corners[0].clone().lerp(corners[2],.5)
  return corners.map(v=>v.clone().lerp(centre,stair ? .31 : .11))
}

function towerRoof(f:Face,p:Part,corners:Vector3[]){
  const stair=p.name==='Tower stair'
  const inner=parapetInside(corners,stair)
  const [a,b,c,d]=inner
  const centre=a.clone().lerp(c,.5)
  const width=a.distanceTo(b)
  const sheets=Math.ceil(width/.64)
  // Two shallow falls from a central crown. Raised rolls run down the falls.
  const deck=(u:number,v:number,h=0)=>a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),v)
    .setY(p.eave+.035+Math.min(v,1-v)*width*.031+h)
  const lead=[0x777e86,0x727982,0x7d848c,0x767c85]
  for(let i=0;i<sheets;i++){
    const u=i/sheets,w=(i+1)/sheets
    for(const v of [0,.5]){
      const end=v+.5
      f.batch.quad(deck(u,v),deck(u,end),deck(w,end),deck(w,v),lead[i%4])
      if(!i)continue
      for(const s of [-1,1]){
        const x=u+s*.028/width
        const left=Math.min(x,u),right=Math.max(x,u)
        const low=s<0 ? 0 : .041,high=s<0 ? .041 : 0
        f.batch.quad(deck(left,v,low),deck(left,end,low),deck(right,end,high),deck(right,v,high),0x8a9097)
      }
    }
  }
  // Lead upstands return against the stone. Each coping block spans the
  // parapet, with a recessed mortar joint between neighbouring blocks.
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const outer=(t:number,h:number)=>corners[i].clone().lerp(corners[j],t).setY(p.eave+h)
    const inside=(t:number,h:number)=>inner[i].clone().lerp(inner[j],t).setY(p.eave+h)
    const flashing=(t:number,h:number)=>inner[i].clone().lerp(inner[j],t).lerp(centre,.01).setY(p.eave+h)
    f.batch.quad(flashing(0,.016),flashing(1,.016),flashing(1,.225),flashing(0,.225),0x646971)
    f.batch.quad(flashing(0,.225),flashing(1,.225),inside(1,.23),inside(0,.23),0x92969a)
    const length=corners[i].distanceTo(corners[j]),n=Math.ceil(length/.68)
    for(let k=0;k<n;k++){
      const l=k/n+.006/length,r=(k+1)/n-.006/length
      const h=.68
      f.batch.quad(outer(l,h),inside(l,h),inside(r,h),outer(r,h),[trim,ashlar,0xafa996][k%3])
      f.batch.quad(inside(l,.65),inside(r,.65),inside(r,h),inside(l,h),shade)
      f.batch.quad(outer(r,.65),outer(l,.65),outer(l,h),outer(r,h),trim)
    }
  }
}

export function churchRoof(f:Face,p:Part,corners:Vector3[]){
  if(p.kind==='tower')return towerRoof(f,p,corners)
  if(!p.name.startsWith('St Helen')&&p.name!=='Vestry')return
  const y=f.height+p.rise
  // Half-round clay tiles with a raised collar over each joint.
  const n=Math.round(f.length/.48)
  const tile=(l:number,r:number,radius:number,colour:number)=>{
    const at=(x:number,i:number)=>f.at(x,y+.018+radius*Math.sin(i*Math.PI/8),radius*Math.cos(i*Math.PI/8))
    for(let i=0;i<8;i++){
      f.batch.quad(at(l,i),at(r,i),at(r,i+1),at(l,i+1),colour)
      if(l===0)f.batch.tri(f.at(l,y+.018,0),at(l,i),at(l,i+1),colour)
      if(r===f.length)f.batch.tri(f.at(r,y+.018,0),at(r,i+1),at(r,i),colour)
    }
  }
  for(let j=0;j<n;j++){
    const x=j*f.length/n
    tile(x,(j+1)*f.length/n,.128,[0x96583f,0x90533e,0x995c46][j%3])
    if(j)tile(x-.027,x+.027,.142,0xa1654b)
  }
  if(p.name!=='Vestry')return
  f.panel(.24,y,.57,.48,.285,ashlar,.57)
  for(const s of [-1,1])for(const t of [-1,1])f.panel(.24+s*.18,y+.48,.115,.58,t*.18+.06,trim,.12)
  f.panel(.24,y+1,.56,.12,.28,ashlar,.56)
  for(let i=0;i<8;i++){
    const w=.6-i*.073
    f.panel(.24,y+1.12+i*.086,w,.09,w/2,shade,w)
  }
}

export function church(f:Face,p:Part,edge:number){
  const l=f.length,x=l/2,h=f.height
  if(p.kind==='tower')return tower(f,edge,p.name==='Tower stair')
  if(p.name==='Vestry porch'){
    if(edge===0){
      f.door(x,.89,2.05,0x442b22)
      for(const s of [-1,1]){
        f.panel(x+s*.418,1.84,.14,.23,.135,trim,.15)
        for(let j=0;j<4;j++)f.panel(x+s*.68,-.31,.24,.95-j*.15,.35+j*.29,ashlar,.35)
      }
      for(let j=0;j<4;j++)f.panel(x,-.42,1.15,.69-j*.1,.41+j*.29,ashlar,.34)
      strip(f,0,h,x*2,h+p.rise,.14,.07,trim)
    }
    return
  }
  const nave=p.name==='St Helen’s nave',vestry=p.name==='Vestry'
  f.band(.58,.115,ashlar)
  if(edge%2===0){
    const sill=nave?2.24:vestry?2.54:2.51
    f.band(sill-.14,.14,trim)
    f.band(h-.24,.17,ashlar)
    f.panel(x,h-.08,l,.109,.16,iron,.19)
    if(nave){
      for(const u of edge===0?[.163,.432]:[.163,.5,.837])plate(f,l*u,sill)
      if(edge===2){
        f.panel(l-.21,-.33,.49,5.96,.46,ashlar,.48)
        f.panel(l-.21,-.33,.54,3.99,.68,ashlar,.3)
        f.panel(l-.21,3.65,.58,.14,.73,trim,.32)
      }
    }else if(!vestry&&edge===2){
      for(const u of [.175,.303,.716])lancet(f,l*u,sill,.83,3.38)
      for(let j=0;j<14;j++)f.panel((j+.5)*l/14,h-.45,.28,.22,.108,ashlar,.12)
    }
    const pipes=nave?(edge===2?[.33,.67]:[.56]):vestry?[.11]:[.5]
    for(const u of pipes){
      f.panel(l*u,-.4,.096,h+.4,.224,iron,.111)
      for(const y of [1,3.3,5.43])f.panel(l*u,y,.14,.072,.245,iron,.24)
    }
  }else if(nave&&edge===3){west(f,x);coping(f,p.rise)}
  else if(!nave&&!vestry&&edge===1){east(f,x);coping(f,p.rise)}
  else if(vestry&&edge===3){
    plate(f,x,2.16,true)
    f.panel(x,6.46,.1,.42,.035,iron)
    for(const s of [-1,1])f.panel(x+s*(x+1.14)/2,2.4,x-1.14,.14,.15,trim,.17)
    coping(f,p.rise)
  }else if(nave&&edge===1)coping(f,p.rise)
}
