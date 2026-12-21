import type {Face} from './facades.ts'

// The aerial roof texture already captures the worn surface. Add only
// the perimeter trim and the drainage on the low side of the yard.
export function officeWall(f:Face,i:number){
  const l=f.length,h=f.height,trim=0xc1c3be,metal=0x556163
  f.panel(l/2,h-.16,l+.14,.18,.116,metal,.13)
  f.panel(l/2,h-.024,l+.16,.092,.134,trim,.22)
  if(i!==2)return
  for(const x of [.13,l-.13]){
    const y=f.groundAt(x)-.32
    f.panel(x,y,.099,h-y-.13,.145,metal,.102)
    for(const dy of [.42,1.58])f.panel(x,y+dy,.135,.043,.16,0x94968f,.12)
  }
  for(const x of [.17*l,.44*l]){
    const w=1.53,y=.8
    f.panel(x,y-.07,w+.19,1.2,.025,0x494c4a)
    f.panel(x,y,w,1.06,.069,trim,.05)
    for(const side of [-1,1]){
      const mid=x+side*.357
      f.panel(mid,y+.065,.648,.93,.082,0x283b44)
      f.panel(mid,y+.77,.648,.219,.085,0x465761)
      f.panel(mid,y+.714,.679,.056,.112,trim,.04)
    }
    f.panel(x,y-.11,w+.22,.118,.207,0xadaba1,.23)
    f.panel(x,y+1.08,w+.21,.118,.114,0x98988e,.12)
  }
  // A level threshold above the fall to the east. Keep the door head
  // aligned with the casements and run the treads out into the apron.
  const x=l*.77,y=f.groundAt(x)+.3
  f.panel(x,y,1.18,1.97-y,.052,0x282a2c)
  f.panel(x,y,1.03,1.9-y,.076,0x455954)
  for(let k=-3;k<=3;k++)f.panel(x+k*.13,y,.014,1.9-y,.084,0x343d39)
  for(const side of [-1,1])f.panel(x+side*.565,y,.079,1.98-y,.142,trim,.15)
  f.panel(x,1.91,1.21,.09,.149,trim,.16)
  f.panel(x,2,1.45,.062,.3,metal,.32)
  f.panel(x-.397,y+.95,.14,.039,.155,0xb7b8ad,.06)
  for(let j=0;j<3;j++){
    const t=y-.15*j
    f.panel(x,-1.18,1.36,t+1.18,.64+.31*j,0x8b8d89,j ? .32 : .67)
    f.panel(x,t-.05,1.39,.051,.66+.31*j,0xb0afa6,.31)
  }
}
