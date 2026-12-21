import type {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

// The orthophoto shows a short straight ridge before the slates fan out.
// Keep the eaves on the same 16 chords as the survey's half-ellipse.
export function roundRoof(batch:Detail,p:Part,centre:Vector3,arc:Vector3[]){
  const foot=centre.clone().setY((p.observed??p.eave)+.04)
  const end=foot.clone().lerp(arc[8],.39).setY(foot.y)
  const ridge=(j:number)=>foot.clone().lerp(end,Math.min(j,16-j,2)/2)
  const lead=0x9b9fa3,slate=[0x737780,0x878992,0x7c7d86,0x7a7b80,0x696f78]
  const edge=(j:number)=>arc[j].clone().setY(p.eave+.04)
  function point(j:number,t:number,r:number,dy=0){
    const v=ridge(j).lerp(ridge(j+1),t).lerp(edge(j).lerp(edge(j+1),t),r)
    // Ease the last courses out over the wall head.
    v.y+=dy+Math.max(0,r-.9)*.46
    return v
  }
  for(let j=0;j<16;j++){
    const at=(t:number,r:number,y=0)=>point(j,t,r,y)
    for(let row=0;row<22;row++){
      const inner=row*.048,outer=inner+.048
      const count=Math.ceil(Math.max(.27,outer)*arc[j].distanceTo(arc[j+1])/.29)
      for(let k=0;k<count;k++){
        const a=k/count,b=(k+1)/count,tint=slate[(row*3+j*7+k*13+row*j)%5]
        const u=at(a,inner),v=at(b,inner),x=at(b,outer),y=at(a,outer)
        if(u.distanceToSquared(v)>.000001)batch.tri(u,v,x,tint)
        batch.tri(u,x,y,tint)
      }
    }
    batch.quad(at(0,1.056),at(1,1.056),at(1,1.056,-.115),at(0,1.056,-.115),0x45464b)
    if(j<2||j>13)batch.quad(at(0,0,.025),at(1,0,.025),at(1,.038,.01),at(0,.038,.01),lead)
    if(j===0||j===15){
      const a=j===0?0:.89,b=j===0?.11:1
      batch.quad(at(a,0,.026),at(b,0,.026),at(b,1,.026),at(a,1,.026),lead)
    }
  }
  // Lead apron around the north rooflight. Divide at the facet junction.
  for(let j=0;j<2;j++){
    const pane=(a:number,b:number,r:number,s:number,y:number,tint:number)=>{
      const at=(t:number,u:number)=>point(j,t,u,y)
      batch.quad(at(a,r),at(b,r),at(b,s),at(a,s),tint)
    }
    pane(j?0:.45,j ? .55 : 1,.34,.76,.052,lead)
    const x=j ? .036 : .51
    for(const r of [.38,.568])pane(x,x+.45,r,r+.16,.065,0x334957)
  }
}

export function roundDoor(f:Face){
  const m=f.length/2,y=-.2
  f.panel(m,y-.22,1.03,2.39,.055,0x292922,.07)
  for(let i=-3;i<=3;i++)f.panel(m+i*.132,y-.18,.124,2.24,.079,0x484c42)
  for(const d of [-1,1])f.panel(m+d*.506,y-.21,.099,2.35,.131,0x756f65,.12)
  f.panel(m,y+2.12,1.33,.21,.148,0x989384,.16)
  f.panel(m,1,.48,.49,.133,0x776f61,.06)
  for(const h of [1.07,1.36])f.panel(m-.17,h,.22,.048,.15,0x303231)
  f.panel(m+.37,.77,.071,.21,.136,0x24272a,.058)
  f.panel(m,y-.47,1.23,.48,.55,0xa29a8a,.61)
}
