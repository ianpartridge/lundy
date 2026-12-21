import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'

const charcoal=0x282c32,iron=0x45474a,frame=0x958f83

export function blackShedRoof(ridge:Face,corners:Vector3[],rise:number){
  const [a,b,c,d]=corners.map(p=>p.clone().setY(p.y+ridge.height))
  const p=a.clone().lerp(d,.5),q=b.clone().lerp(c,.5)
  p.y+=rise;q.y+=rise
  // One fibreglass sheet per bay (NT MNA103590). Position estimated on
  // the west slope as the east slope looks solid in the street photograph.
  for(const [u,v,w,x] of [[b,a,p,q],[d,c,q,p]]){
    const at=(j:number,top:boolean)=>{
      const t=j/300
      const eave=u.clone().lerp(v,t),crest=x.clone().lerp(w,t)
      const point=eave.lerp(crest,top?1:-.028)
      point.y+=j%2 ? .036 : .055
      return point
    }
    for(let j=0;j<300;j++){
      const light=u===d&&j%60>=25&&j%60<35
      ridge.batch.quad(at(j,false),at(j+1,false),at(j+1,true),at(j,true),light?0x737a77:0x41444e)
    }
  }
  ridge.panel(ridge.length/2,ridge.height+rise-.035,ridge.length+.07,.14,.17,charcoal,.34)
}

function noticeboard(f:Face,x:number){
  f.panel(x,1.12,1.14,.97,.169,frame,.13)
  f.panel(x,1.18,1.03,.85,.176,0x363c42)
  f.panel(x,2.09,1.26,.076,.23,0xc3bdac,.21)
  for(let j=0;j<3;j++){
    const u=x+(j-1)*.325
    f.panel(u,1.46-.072*(j%2),.288,.47,.187,j===1?0xc0b89c:0xe1dfd0)
    f.panel(u,1.79-.072*(j%2),.22,.052,.199,0x6f7b87)
  }
}

function laneWall(f:Face){
  // The aerial trace follows the southern half of the shed then carries
  // on south alongside the road. Keep the route to the north doors clear.
  const colours=[0x938d81,0x7d776e,0xaaa395,0xa0998b,0x918c83]
  const left=-3.4,right=10.7,z=1.71
  f.panel((left+right)/2,-1.22,right-left,1.98,z,0x716c64,.47)
  for(let row=0;row<7;row++){
    const n=row===6?52:35
    const step=(right-left)/n
    for(let j=0;j<n+row%2;j++){
      const a=left+Math.max(0,j-row%2*.5)*step,b=Math.min(right,a+step*(j===0&&row%2 ? .5 : 1))
      const k=(j*7+row*3+Math.floor(j/4))%5
      const cap=row===6
      f.panel((a+b)/2,-.38+row*.19,b-a-.014,cap?.23+k*.034:.18,z+.03+k*.01,colours[k],cap?.57:.103)
    }
  }
}

export function blackShed(f:Face,i:number,rise:number){
  const l=f.length,h=f.height,m=l/2
  // Fill the gable exactly and run vertical metal ribs below the verge.
  f.panel(m,-1,l,h+1,.018,charcoal)
  if(i%2)f.batch.tri(f.at(0,h,.018),f.at(l,h,.018),f.at(m,h+rise,.018),charcoal)
  const count=Math.ceil(l/.152)
  for(let j=0;j<count;j++){
    const x=(j+.5)*l/count
    const top=h+(i%2?rise*(1-Math.abs(x/m-1)):0)
    const light=i===2&&Math.abs(Math.abs(x/l-.5)-.2)<.023
    if(light)f.panel(x,-1,l/count,top+1,.024,0x828680)
    f.panel(x,-1,.047,top+1,.039,light?0x999d97:0x34363a)
  }
  if(i===3){
    f.panel(m,3.37,l-.15,.12,.2,iron,.21)
    for(const sign of [-1,1])f.panel(m+sign*1.05,-.48,2.07,3.84,.12,0x434645,.13)
  }
  if(i!==0)return
  for(const x of [.27,l*.431,l-.22])f.panel(x,-.6,.1,h+.6,.151,iron,.12)
  // Paired leaves to the left of a narrow entrance flanked by notices.
  for(const [u,w] of [[.13,1.52],[.323,.89]]){
    const x=l*u
    f.panel(x,-.35,w+.16,2.38,.09,frame,.07)
    f.panel(x,-.35,w,2.29,.103,0x191919)
    const n=w>1?12:7
    for(let k=0;k<n;k++)f.panel(x+w*((k+.5)/n-.5),-.29,w/n-.009,2.19,.12,w>1?0x989383:0x554c40)
    if(w>1)f.panel(x,-.3,.038,2.22,.136,iron)
    f.panel(x,2.024,w+.24,.074,.208,0xb5b2a6,.184)
  }
  for(const u of [.242,.413])noticeboard(f,l*u)
  f.panel(l*.323,2.21,.74,.2,.159,0xb6b9af,.13)
  f.panel(l*.323,2.24,.68,.14,.166,0x46484a)
  laneWall(f)
}
