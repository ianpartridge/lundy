import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const blocks=[0xada79b,0x989486,0xb6b2a8,0x99998f],iron=0x383938

// The south elevation has unequal pairs, including a curtained sash
// above the former doorway. The two working entrances face the courtyard.
export function squareWall(f:Face,i:number){
  const l=f.length,h=f.height
  for(let j=0;j<14;j++)f.panel((j+.5)*l/14,h-.25,l/14-.012,.235,.044,0xc3c0b5,.055)
  for(const side of [-1,1])for(let j=0;j<22;j++){
    const w=j%2===i%2 ? .42 : .28
    f.panel(l/2+side*(l-w)/2,h-.25-(j+1)*.31,w,.302,.029,blocks[(j+i)%4],.046)
  }
  f.panel(l/2,h-.05,l+.18,.093,.132,iron,.148)
  if(i===3){
    f.panel(l*.78,1.12,.89,1.17,.064,0x968e80)
    f.panel(l*.78,2.29,1.18,.17,.12,blocks[0],.14)
    return
  }
  if(i===0)for(const x of [l*.24,l*.86]){
    const y=f.groundAt(x)
    f.door(x,.96,2.09,0x786f60)
    for(let k=-2;k<=2;k++)f.panel(x+k*.173,y-.08,.165,2.04,.079,0x807566)
    f.disk(x+.3,y+1,.04,.102,iron)
  }
  if(i!==2){
    for(const y of [1,3.86])f.sash(l*(i ? .53 : .67),y,1.06,1.67,3,4)
    return
  }
  const west=l*.262,east=l*.638
  f.sash(west,1.42,1.09,1.12,4,3)
  f.sash(west+.13,4.43,.77,.81,2,2)
  f.sash(east,3.93,1.14,1.72,3,4)
  f.sash(east,.73,1.23,1.93,3,4)
  // Pale curtains behind the glazing bars.
  for(let j=0;j<3;j++)for(let k=0;k<4;k++)
    f.panel(east+(j-1)*.385,.81+k*.477,.332,.411,.075,j===1?0xa5a59e:0xbbbcb7)
  for(const side of [-1,1])for(const [y,n] of [[.54,7],[3.81,6]]){
    for(let j=0;j<n;j++)f.panel(east+side*.704,y+j*.314,.19,.304,.104,blocks[j%4],.116)
  }
  f.panel(.77,-.24,.088,h+.18,.14,iron,.108)
  for(const y of [1.03,3.13,5.37])f.panel(.77,y,.144,.055,.16,iron,.116)
}

// A pyramid meets at one stack. Lay the slate rows on each measured face
// and cap the four joins with narrow lead rolls.
export function squareRoof(f:Face,p:Part,corners:Vector3[]){
  const top=corners[0].clone().lerp(corners[3],.5)
    .lerp(corners[1].clone().lerp(corners[2],.5),.5).setY(p.eave+p.rise+.056)
  const slate=[0x828690,0x777986,0x878b94,0x757b87,0x818593]
  for(let i=0;i<4;i++){
    const a=corners[(i+1)%4].clone().setY(p.eave+.056)
    const b=corners[i].clone().setY(p.eave+.056)
    for(let j=0;j<24;j++){
      const l=a.clone().lerp(top,j/24),r=b.clone().lerp(top,j/24)
      const u=a.clone().lerp(top,(j+1)/24),v=b.clone().lerp(top,(j+1)/24)
      const count=24-j
      for(let k=0;k<count;k++){
        const hash=Math.imul(k+1,73856093)^Math.imul(j+1,19349663)^Math.imul(i+1,83492791)
        const tint=slate[(hash>>>0)%slate.length]
        const first=l.clone().lerp(r,k/count),last=l.clone().lerp(r,(k+1)/count)
        // Match the next row's count so the two rows share every vertex.
        // The last row closes at the single apex beneath the stack.
        const tip=count===1?top:u.clone().lerp(v,k/(count-1))
        f.batch.tri(first,last,tip,tint)
        if(k+1<count)f.batch.tri(last,u.clone().lerp(v,(k+1)/(count-1)),tip,tint)
      }
    }
    const offset=b.clone().sub(a).normalize().multiplyScalar(.066)
    const start=a.clone().setY(a.y+.055),end=top.clone().setY(top.y+.055)
    f.batch.quad(a.clone().sub(offset),start,end,top.clone().sub(offset),0x92989b)
    f.batch.quad(start,a.clone().add(offset),top.clone().add(offset),end,0xadb0b2)
  }
  const m=f.length/2,h=f.height+p.rise
  f.panel(m,h-.71,.91,1.36,.455,0x77756d,.91)
  for(let j=0;j<5;j++)f.panel(m,h-.55+j*.24,.94,.225,.47,blocks[j%4],.94)
  f.panel(m,h+.64,1.12,.215,.56,0xada99d,1.12)
}

export function courtWall(f:Face,gate:boolean){
  const l=f.length,n=Math.ceil(l/.52),h=gate?2.12:1.13
  const opening=gate?1.55:0
  f.panel((l+opening)/2,-1.92,l-opening,h+1.91,.18,0x736e62,.41)
  for(let j=0;j<n;j++){
    const x=opening+(l-opening)*(j+.5)/n
    const w=(l-opening)/n
    for(let k=0;k<10;k++)f.panel(x,h-.21*(k+1),w-.014,.2,.202,blocks[(j*3+k*7+j*k)%4],.07)
    f.panel(x,h-.015,w-.022,.16+(j%3)*.04,.232,blocks[j%4],.48)
  }
  if(gate){
    for(const x of [.07,opening-.07])f.panel(x,.25,.15,2.05,.076,0x8e816d,.16)
    for(let k=0;k<4;k++)f.panel(opening/2,1.29+k*.29,opening,.098,.105,0xb8aa94,.086)
  }
}
