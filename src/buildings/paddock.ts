import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const iron=0x404142,fascia=0x824435
const crown=(p:Part)=>(p.observed??p.eave+.18)-p.eave

export function paddockWall(f:Face,p:Part,i:number,_reverse:boolean):boolean{
  if(p.name!=='Paddock shed')return false
  const l=f.length,m=l/2,h=f.height,base=Math.min(...(f.grade??[0]))-.45
  const roofHeight=(t:number)=>h+(i%2?crown(p)*Math.min(1,t/.43,(1-t)/.43):0)
  // Inferred weatherboarding and low paired doors. The pale apron lies
  // to the west, away from the stone boundary immediately to the south.
  f.panel(m,base,l,h-base,.021,0x57463b)
  const n=Math.round(l/.166)
  for(let j=0;j<n;j++){
    const tint=[0x897361,0x827261,0x897766,0x7c6a58][j%4]
    f.panel((j+.5)*l/n,base,l/n-.012,roofHeight((j+.5)/n)-base,.038,tint)
  }
  for(const x of [.06,l-.06])f.panel(x,base,.115,h-base,.087,0x665549,.085)
  f.panel(m,base,l,.23-base,.073,0x8f8b80,.045)
  if(i%2){
    const edge=(t:number,dy:number)=>f.at(t*l,roofHeight(t)+dy,.088)
    for(const [a,b] of [[0,.43],[.43,.57],[.57,1]]){
      f.batch.quad(edge(a,-.106),edge(b,-.106),edge(b,.018),edge(a,.018),fascia)
    }
  }else{
    f.panel(m,h-.11,l+.19,.14,.102,fascia,.105)
    f.panel(m,h-.105,l+.16,.081,.157,iron,.064)
  }
  if(i!==3)return true
  const y=f.groundAt(m)-.27,top=h-.095
  f.panel(m,y,1.8,top-y,.097,0x302c29)
  for(const side of [-1,1]){
    f.panel(m+side*.91,y,.093,top-y,.148,0x695345,.09)
    for(let j=0;j<6;j++){
      f.panel(m+side*(.09+.14*j),y,.131,top-y-.037,.122,j%2?0x525d54:0x5b655c)
    }
    for(const level of [top-.23,top-.92]){
      f.panel(m+side*.69,level,.41,.045,.148,iron,.024)
      f.panel(m+side*.88,level-.035,.045,.115,.178,iron,.05)
    }
  }
  f.panel(m,top-.55,.28,.046,.178,0xaaa697,.05)
  return true
}

export function paddockRoof(f:Face,p:Part,corners:Vector3[]):boolean{
  if(p.name!=='Paddock shed')return false
  const [a,b,c,d]=corners
  // A shallow crown fits the 18 cm between the sampled eaves and peak.
  // The three dark rectangles along it are visible in the 2023 aerial.
  const point=(s:number,t:number,dy:number)=>{
    const height=.032+(crown(p)-.032)*Math.min(1,t/.43,(1-t)/.43)
    return a.clone().lerp(b,s).lerp(d.clone().lerp(c,s),t).setY(p.eave+height+dy)
  }
  const patch=(l:number,r:number,t:number,u:number,dy:number,tint:number)=>{
    f.batch.quad(point(l,t,dy),point(l,u,dy),point(r,u,dy),point(r,t,dy),tint)
  }
  const tones=[0xc77756,0xcc7c5c,0xc87a5a,0xc57557]
  for(const [t,u] of [[-.024,.43],[.57,1.024]]){
    for(let j=0;j<6;j++){
      const l=j/6,r=(j+1)/6
      patch(l,r,t,u,0,tones[j%4])
      for(let k=0;k<5;k++){
        const x=l+k/30
        patch(x,x+.0035,t,u,.009,0xb06850)
      }
    }
    for(const x of [-.021,.994])patch(x,x+.027,t,u,.014,0xd9bca4)
  }
  patch(-.021,1.021,.43,.57,0,0xd99471)
  for(const x of [.19,.5,.81]){
    patch(x-.144,x+.144,.433,.567,.009,0x422f2c)
    patch(x-.135,x+.135,.443,.557,.017,0x66392e)
  }
  return true
}
