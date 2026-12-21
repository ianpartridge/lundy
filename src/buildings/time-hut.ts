import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const stone=[0xaaa69e,0x97948d,0xb6b4ac,0x9f9e96],wood=0x99988f,iron=0x46484a

// modelParts orders these edges west, north, east, south.
export function timeHut(f:Face,p:Part,i:number){
  const l=f.length,m=l/2,h=f.height
  // Squared granite quoins interrupt the smaller rubble courses.
  for(const side of [-1,1]){
    const high=i===0||(i===3&&side<0)||(i===1&&side>0)
    const n=high?12:10
    for(let j=0;j<n;j++){
      const width=j%2===i%2 ? .45 : .29
      f.panel(m+side*(m-width/2),h+(high?p.rise:0)-(j+1)*.312,width,.298,.038,
        stone[(j+2*i)%4],.065)
    }
  }
  if(i===1)f.sash(m,1.46,.52,.48,1,1)
  if(i===2){
    const x=l*.383,y=.83
    f.panel(x,y,1.29,1.52,.045,wood,.06)
    for(let j=-1;j<=1;j++){
      f.panel(x+j*.395,y+.074,.342,1.37,.062,0x4c606d)
      f.panel(x+j*.395,y+.75,.35,.025,.077,wood)
    }
    f.panel(x,y-.17,1.48,.16,.158,stone[1],.175)
    f.panel(x,y+1.52,1.48,.255,.102,stone[0],.12)
    // The clock opening now contains the Felix Gade memorial.
    const cx=l*.775
    for(let j=0;j<3;j++)f.panel(cx,1.41+j*.393,1.01,.379,.078,stone[j],.098)
    f.disk(cx,1.99,.38,.091,0x746f68)
    f.disk(cx,1.99,.336,.099,0x393b3d)
    for(const [dy,w] of [[.1,.31],[0,.41],[-.1,.27]])f.panel(cx,1.99+dy,w,.012,.11,0x8a8980)
    // Narrow plank bench on two stone supports below the window.
    f.panel(m,-.055,2.91,.085,.46,0x807971,.37)
    for(const u of [.14,.86])f.panel(u*l,-1,.23,.95,.419,stone[0],.338)
  }
  if(i!==3)return
  const x=l*.442,y=f.groundAt(x)
  f.panel(x,y-.17,.94,2.26,.044,0x292727)
  for(let j=0;j<4;j++)f.panel(x+(j-1.5)*.197,y-.07,.19,2.1,.054,0x615948)
  for(const sign of [-1,1]){
    for(let j=0;j<6;j++)f.panel(x+sign*.614,y-.04+j*.355,.315,.341,.12,stone[(j+1)%4],.14)
    f.panel(x-.245,y+1+sign*.69,.34,.044,.08,iron)
  }
  f.panel(x+.31,y+.91,.059,.208,.089,iron,.043)
  f.panel(x,y+2.075,1.59,.278,.125,stone[2],.156)
  f.panel(x,y-.16,1.16,.16,.31,stone[1],.33)
  // Form continuous corrugations along the measured fall. Overhang only
  // the low east edge. Rubble weights sit on the other three edges.
  const [sw,nw,ne,se]=p.points
  const at=(t:number,u:number,dy:number)=>{
    const a=f.at(0,h+p.rise+dy,0),b=f.at(l,h+dy,0)
    a.x+=(nw[0]-sw[0])*u;a.z+=(nw[1]-sw[1])*u
    b.x+=(ne[0]-se[0])*u;b.z+=(ne[1]-se[1])*u
    return a.lerp(b,t)
  }
  for(let j=0;j<44;j++){
    const a=j/44,b=(j+1)/44,y=j%2 ? .062 : .012,z=.074-y
    f.batch.quad(at(0,a,y),at(1.044,a,y),at(1.044,b,z),at(0,b,z),j%2?0x848787:0x50565a)
    f.batch.quad(at(1.044,a,-.018),at(1.044,b,-.018),at(1.044,b,z),at(1.044,a,y),iron)
  }
  for(const edge of [0,1,2]){
    const n=edge===2?8:10
    for(let j=0;j<n;j++){
      const s=(j+.5)/n
      const centre=at(edge===2 ? .04 : s,edge===2 ? s : edge ? .957 : .043,.05)
      const depth=edge===2 ? .4 : .29
      f.panel(centre.clone().sub(f.start).dot(f.dir),centre.y-f.start.y-.045,
        edge===2 ? .32 : .412,.16+.023*((j*7)%4),centre.sub(f.start).dot(f.normal)+depth/2,stone[j%4],depth)
    }
  }
  const pipe=at(.111,.49,.015)
  const point=(j:number,y:number,r:number)=>{
    const v=pipe.clone(),a=j*Math.PI/8
    v.x+=Math.cos(a)*r;v.z+=Math.sin(a)*r;v.y+=y
    return v
  }
  for(let j=0;j<16;j++){
    for(const [y,z,r] of [[-.04,.61,.136],[0,.14,.19],[.3,.33,.153],[.56,.64,.16]]){
      f.batch.quad(point(j,y,r),point(j,z,r),point(j+1,z,r),point(j+1,y,r),stone[2])
    }
    f.batch.tri(point(j,.64,.16),point(0,.64,0),point(j+1,.64,.16),iron)
  }
}
