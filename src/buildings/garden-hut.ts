import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const trim=0x626a62,iron=0x333838

// The steep bank hides much of the southern wall. Keep the inferred
// entrance on the low northern side and carry the sill above the bank.
export function gardenHutWall(f:Face,i:number){
  const l=f.length,h=f.height,base=Math.min(...(f.grade??[0]))-.58
  const foot=.04
  f.panel(l/2,base,l,foot-base,.025,0x87857b)
  const rows=15,step=(h-foot)/rows
  for(let j=0;j<rows;j++){
    const y=foot+j*step
    f.batch.quad(f.at(0,y,.065),f.at(l,y,.065),f.at(l,y+step,.031),f.at(0,y+step,.031),
      [0x73695b,0x796f62,0x7b7061,0x716858][j%4])
    f.panel(l/2,y-.015,l,.018,.059,0x493f36,.039)
  }
  for(const x of [.055,l-.055])f.panel(x,foot,.11,h-foot,.093,trim,.093)
  f.panel(l/2,h-.13,l+.16,.16,.127,trim,.142)
  f.panel(l/2,h-.015,l+.19,.094,.14,0xb4b7b5,.19)
  if(i===1){
    const x=.39*l
    f.panel(x,1.03,1.17,.85,.095,trim,.09)
    for(const side of [-1,1]){
      f.panel(x+side*.27,1.1,.482,.705,.101,0x2c4049)
      f.panel(x+side*.27,1.53,.47,.26,.11,0x4c6064)
    }
    f.panel(x,1.49,1.075,.045,.13,trim)
    f.panel(x,.97,1.28,.074,.225,0x92928b,.21)
  }
  if(i!==0)return
  const x=l*.51,y=f.groundAt(x)+.15,top=y+2.05
  f.panel(x,y,1.05,2.05,.082,iron)
  for(let j=-3;j<=3;j++)f.panel(x+j*.135,y,.127,2.02,.104,j%2?0x566355:0x506051)
  for(const sign of [-1,1])f.panel(x+sign*.537,y,.081,2.1,.157,0x93958a,.15)
  f.panel(x,top,1.19,.109,.175,0x93958a,.17)
  for(const dy of [.27,1.76])f.panel(x-.265,y+dy,.47,.053,.14,iron,.04)
  f.panel(x+.365,y+.98,.038,.197,.178,iron,.064)
  f.panel(x,y-.82,1.24,.82,.48,0x898982,.5)
  f.panel(.18,base,.078,h-base-.12,.158,iron,.09)
}

// The pale perimeter and crosswise joins are visible through the canopy.
// Preserve the low roof profile because the survey has only seven samples.
export function gardenHutRoof(f:Face,p:Part,corners:Vector3[]){
  const [a,b,c,d]=corners
  const at=(u:number,v:number,y:number)=>a.clone().lerp(b,u)
    .lerp(d.clone().lerp(c,u),v).setY(p.eave+y)
  const sheet=(u:number,v:number,w:number,t:number,y:number,colour:number)=>{
    f.batch.quad(at(u,v,y),at(u,t,y),at(w,t,y),at(w,v,y),colour)
  }
  const shades=[0xbac6db,0xc5d1e1,0xb1bed5,0xb9c7d9]
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)
    sheet(i/2,j/2,(i+1)/2,(j+1)/2,.053,shades[i*2+j])
  for(const s of [0,.5,1]){
    sheet(s-.019,-.018,s+.019,1.018,.082,0xd6dbe0)
    sheet(-.02,s-.016,1.02,s+.016,.087,0xd4d7dc)
  }
}
