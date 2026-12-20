import type {Face} from './facades.ts'
import type {Part} from './village.ts'

type Point=[number,number]
const mix=([x,z]:Point,[u,v]:Point,t:number):Point=>[x+(u-x)*t,z+(v-z)*t]
const floor=.22
const iron=0x282831,trim=0xada391,stone=0x999183

// The survey fits both roofs as one shallow gable. The entrance cell to
// the south projects beyond the smaller north cell (NT MNA100420).
export function radioParts(p:Part):Part|Part[]{
  if(p.name!=='Radio Room')return p
  const [a,b,c,d]=p.points
  const front=mix(a,b,.46),back=mix(d,c,.46)
  return [
    {...p,name:'Radio south',points:[front,b,c,back],eave:p.ground+floor+2.52,rise:.92},
    {...p,name:'Radio north',points:[mix(a,d,.16),mix(front,back,.16),back,d],eave:p.ground+floor+2.38,rise:.79}
  ]
}

function terrace(f:Face){
  // Paving continues around the south corner to the steps beside the gable.
  const start=-1.38,end=f.length/.54+1.04,width=end-start,depth=1.64
  const n=Math.round(width/.68)
  for(let j=0;j<n;j++){
    const x=start+(j+.5)*width/n
    f.panel(x,floor-.135,width/n,.135,depth, j%3?0xb2ad9f:0xa09d91,depth+.64)
  }
  // Half-bond the exposed granite courses under the coping.
  f.panel((start+end)/2,floor-1.55,width,1.416,depth-.045,0x605d53,depth+.55)
  for(let row=0;row<5;row++){
    const step=width/(n+3)
    for(let j=0;j<n+3+row%2;j++){
      const a=Math.max(0,(j-row%2*.5)*step),b=Math.min(width,(j+1-row%2*.5)*step)
      f.panel(start+(a+b)/2,floor-.14-(row+1)*.235,b-a-.012,.223,depth-.02,
        [0x817c70,0x908a7d,0x999387,0x928d7e][(row*3+j*7)%4],.04)
    }
  }
  for(let i=0;i<5;i++)f.panel(-.69,floor-.24,1.36,.24+(i+1)*.15,-.6-i*.36,stone,.37)
}

export function radioWall(f:Face,south:boolean,i:number){
  const l=f.length,h=f.height
  if(!south&&i===3){
    f.panel(l*.5,-.35,1.07,2.49,.014,0x918979)
    f.panel(l*.5,2.14,1.35,.16,.12,stone,.14)
    f.sash(l*.5,1.18,.56,.65,2,2)
  }
  if(i!==0)return
  if(south)terrace(f)
  const x=l*(south?.32:.49),sill=floor+(south?.99:.82)
  f.sash(x,sill,south?1.04:.98,1.21,4,3,trim)
  f.panel(x,sill,.065,1.21,.102,0xf3efe4,.04)
  f.panel(l/2,h-.075,l+.03,.092,.175,iron,.19)
  for(const u of [.19,.41,.66,.87])f.panel(l*u,h-.3,.036,.25,.127,iron,.14)
  const pipe=south?.22:.09
  f.panel(pipe,floor,.098,h-floor,.16,iron,.13)
  for(const y of [floor+.19,h-.18])f.panel(pipe,y,.134,.047,.18,iron,.15)
  if(!south)return
  const door=l*.765
  f.panel(door,floor,.99,2.19,.032,0x38352c,.05)
  f.panel(door,floor+.12,.82,2,.051,0xd9cfad)
  for(let j=1;j<7;j++)f.panel(door+.82*(j/7-.5),floor+.15,.012,1.94,.062,0x918978)
  f.panel(door,floor+.15,.82,.061,.082,0xe8debe,.041)
  f.panel(door,floor,.99,.121,.165,trim,.19)
  f.panel(door,floor+2.18,1.35,.18,.119,trim,.135)
  f.disk(door+.325,floor+1,.054,.092,0xb08a34)
}

export function radioRoof(f:Face,p:Part){
  // Courses follow both measured gable ends, including the taper in plan.
  const [a,b,c,d]=p.points,h=f.height+p.rise
  const slate=[0x686967,0x747676,0x606261,0x707273,0x75756e]
  for(const [left,right] of [[a,b],[d,c]]){
    const base=f.at(0,h+.018,0),end=f.at(f.length,h+.018,0)
    const edge=(v:Point)=>base.clone().set(base.x+v[0]-(a[0]+d[0])/2,f.start.y+f.height+.018,base.z+v[1]-(a[1]+d[1])/2)
    const lo=edge(left),hi=edge(right)
    const at=(u:number,v:number)=>lo.clone().lerp(hi,u).lerp(base.clone().lerp(end,u),v)
    const count=Math.ceil(f.length/.34)
    for(let j=0;j<10;j++)for(let k=0;k<count+j%2;k++){
      const u=Math.max(0,(k-j%2*.5)/count),v=Math.min(1,(k+1-j%2*.5)/count)
      const t=j/10,b=(j+1)/10
      const s=at(u,t),q=at(v,t),r=at(v,b),w=at(u,b)
      const tint=slate[(j*3+k*7+j*k)%slate.length]
      if(left===a)f.batch.quad(q,s,w,r,tint)
      else f.batch.quad(s,q,r,w,tint)
    }
  }
  f.panel(f.length/2,h-.05,f.length,.133,.112,0xaf5940,.224)
}
