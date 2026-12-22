import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const grey=0x85888c,granite=0xa6a093,iron=0x414449
// The yard is on the southeast edge (d to c). Keep the skew of both
// survey ends so the slate overhang runs parallel to the measured wall.
export function serviceRange(f:Face,p:Part,i:number){
  const h=f.height,l=f.length
  if(i===1){
    // Short uphill retaining cheek beyond the north end of the range.
    for(let row=0;row<8;row++){
      const width=.44+(row%2)*.09
      f.panel(l-width/2,h+p.rise-1.19+row*.228,width,.219,.104,row%2?granite:0x908b82,.49)
    }
  }
  if(i!==2)return
  const [a,b,c,d]=p.points
  const at=(u:number,t:number,y:number)=>{
    const v=f.at(l*u,h+p.rise*t+y,0)
    // Match the A–C diagonal where the bank widens at the north end.
    const skew=Math.max(0,u+t-1)
    v.x+=(a[0]-d[0])*t+(b[0]-a[0]-c[0]+d[0])*skew
    v.z+=(a[1]-d[1])*t+(b[1]-a[1]-c[1]+d[1])*skew
    return v
  }
  const tones=[0x717987,0x81858f,0x747c87,0x797f89,0x888990]
  for(let j=0;j<21;j++){
    const rear=j>=18
    const first=rear ? .31 : 0,last=rear ? .68 : 1,count=rear?17:45
    for(let k=0;k<count+j%2;k++){
      const step=(last-first)/count
      const u=Math.max(first,first+(k-j%2*.5)*step)
      const v=Math.min(last,first+(k+1-j%2*.5)*step)
      const s=(j-1)/17,t=j/17
      const hash=Math.imul(k+1,73856093)^Math.imul(j+1,19349663)
      f.batch.quad(at(u,s,.068),at(v,s,.068),at(v,t,.045),at(u,t,.045),tones[(hash>>>0)%tones.length])
      f.batch.quad(at(u,s,.045),at(v,s,.045),at(v,s,.068),at(u,s,.068),iron)
    }
  }
  // Lead roll steps back around three additional courses at the centre.
  for(const [u,v,t] of [[0,.31,1],[.31,.68,20/17],[.68,1,1]]){
    const edge=(x:number,j:number)=>at(x,t-.018*Math.cos(j*Math.PI/6),.058+.075*Math.sin(j*Math.PI/6))
    for(let j=0;j<6;j++)f.batch.quad(edge(u,j),edge(v,j),edge(v,j+1),edge(u,j+1),grey)
  }
  f.panel(l/2,h-.125,l+.07,.14,.21,iron,.23)
  for(const x of [.18,l-.18])f.panel(x,-1.66,.091,h+1.56,.188,iron,.093)
  for(const u of [.13,.48,.86]){
    const x=l*u,y=f.groundAt(x)
    f.panel(x,y-.22,1.13,2.31,.036,iron,.05)
    for(let k=-2;k<=2;k++){
      const cx=x+k*.193
      f.panel(cx,y-.12,.185,2.14,.06,0x40514c)
      f.panel(cx-.076,y-.12,.012,2.14,.069,0x69766b)
    }
    f.panel(x,y+.068,.956,.118,.123,0x35443f,.066)
    f.disk(x+.338,y+1.1,.042,.081,0xb4a071)
    f.panel(x,y+2.08,1.4,.204,.157,granite,.17)
    f.panel(x,y-.28,1.21,.326,.33,granite,.39)
  }
  for(const u of [.3,.68])f.sash(l*u,-.6,.94,1.34,3,4)
  // A shallow stone channel follows the cobbled yard between the two ranges.
  for(let j=0;j<34;j++){
    const x=l*(j+.5)/34,w=l/34
    f.panel(x,-1.84,w,.423,2.46,0x504e47,.28)
    for(const z of [2.18,2.57])f.panel(x,-1.85,w-.012,.463,z,j%2?granite:0x948f83,.11)
  }
}
