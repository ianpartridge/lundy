import {stoneyRear} from './cottage-roofs.ts'
import type {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'
import type {Part} from './village.ts'

const shingles=[0x8e919a,0x94979e,0x888c96,0x92949e,0x90939a]
const slate=[0x646976,0x727480,0x696d77,0x717583,0x6c727e]
const stoneySlate=[0x5a5b73,0x6b7088,0x62677a,0x73788c,0x62677c]
const churchSlate=[0x525966,0x606775,0x585f6e,0x5c6370,0x565d68]
const zinc=[0x868b8c,0x818688,0x888e8e,0x838989]
const trim=0x44484e

// The plan is slightly skewed. Interpolate the two verges independently,
// keeping every course attached to the same eaves and ridge as the base.
export function pitchedRoof(batch:Detail,p:Part,corners:Vector3[]){
  const quarters=['Long range','Long range porch','Range corner','Rear cottages'].includes(p.name)
  const store=p.name==='Old east store'||p.name==='Old west store'
  const metal=store||p.name==='South shelter'||p.name==='Tavern rear'||p.name==='Tavern annex'
  const coping=p.name==='Tavern'||p.name==='Tavern wing'
  const porch=p.name==='Vestry porch'
  const church=p.name.startsWith('St Helen')||p.name==='Vestry'||porch
  const stoney=p.name.startsWith('Stoneycroft')
  const rear=p.name==='Stoneycroft rear'
  const outbuilding=p.name==='Road store'||p.name==='East porch'
  if(!outbuilding&&!stoney&&!church&&!quarters&&!metal&&!coping&&p.name!=='Tavern lean-to'&&!p.name.startsWith('Shop '))return
  // The porch falls across the entrance, from the vestry wall (d–a) to b–c.
  // Stoneycroft's east porch runs in the opposite survey winding.
  const bath=p.name==='Stoneycroft porch',lobby=p.name==='Stoneycroft lobby'
  const plan=bath||lobby?[corners[1],corners[0],corners[3],corners[2]]:
    porch?[corners[3],corners[0],corners[1],corners[2]]:corners
  const [a,b,c,d]=plan.map(v=>v.clone().setY(p.eave))
  const high=(v:Vector3)=>v.clone().setY(p.eave+p.rise)
  const gable=p.kind==='gable'||rear
  const l=high(gable?a.clone().lerp(d,.5):a),r=high(gable?b.clone().lerp(c,.5):b)
  const tones=stoney?stoneySlate:church?churchSlate:metal?zinc:quarters?shingles:slate
  const length=l.distanceTo(r)
  const start=lobby||church||coping||p.name==='Range corner'?0:-.12/length
  const end=bath||church||coping||p.name==='Long range'?1:1+.12/length

  function pitch(left:Vector3,right:Vector3,topL:Vector3,topR:Vector3,reverse:boolean){
    const run=(left.distanceTo(topL)+right.distanceTo(topR))/2
    const lo=reverse?1-end:start,hi=reverse?1-start:end
    const valley=(rear||p.name==='Stoneycroft')&&reverse
    const eave=(valley ? -.012 : -.105)/run
    // The porch widens on the low side. Match the two base triangles
    // across the survey diagonal instead of smoothing across their join.
    const skew=topR.clone().sub(topL).sub(right).add(left)
    const at=(u:number,v:number,h:number)=>{
      const point=left.clone().lerp(right,u).lerp(topL.clone().lerp(topR,u),v)
      if(p.name==='East porch')point.addScaledVector(skew,Math.max(0,u+v-1)-u*v)
      point.y+=h
      return point
    }
    // Share the exact vertices across staggered rows and lips on the
    // widening porch. Long straight edges otherwise round differently
    // from their individual slates in the viewer's Float32 coordinates.
    const cuts:number[]=[]
    function strip(x:number,y:number,v:number,w:number,base:number,top:number,tint:number){
      for(const cut of cuts){
        if(cut<=x+1e-8||cut>=y-1e-8)continue
        batch.quad(at(x,v,base),at(cut,v,base),at(cut,w,top),at(x,w,top),tint)
        x=cut
      }
      batch.quad(at(x,v,base),at(y,v,base),at(y,w,top),at(x,w,top),tint)
    }
    if(metal){
      const n=Math.ceil(length/.55)
      for(let i=0;i<n;i++){
        const x=lo+(hi-lo)*i/n,y=lo+(hi-lo)*(i+1)/n
        strip(x,y,eave,1,.045,.045,tones[i%tones.length])
        if(i===0)continue
        const half=.016/length
        batch.quad(at(x-half,eave,.045),at(x,eave,.082),at(x,1,.082),at(x-half,1,.045),0x73797b)
        batch.quad(at(x,eave,.082),at(x+half,eave,.045),at(x+half,1,.045),at(x,1,.082),0x989d9d)
      }
    }else{
      const rows=stoney?Math.max(2,Math.round(run/.4)):Math.ceil(run/(quarters ? .185 : .21))
      const cols=Math.ceil(length/(stoney ? .61 : church ? .255 : quarters ? .32 : .29))
      if(p.name==='East porch'){
        for(let i=1;i<2*cols;i++)cuts.push(lo+(hi-lo)*i/(2*cols))
        for(let j=0;j<=rows;j++)cuts.push(1-(eave+(1-eave)*j/rows))
        cuts.sort((a,b)=>a-b)
      }
      for(let j=0;j<rows;j++){
        const v=eave+(1-eave)*j/rows,w=eave+(1-eave)*(j+1)/rows
        // A continuous exposed lip closes the step below each staggered row.
        strip(lo,hi,v,v,.038,.056,0x535760)
        for(let i=0;i<cols+j%2;i++){
          const x=lo+(hi-lo)*(i-(j%2)*.5)/cols
          const y=x+(hi-lo)/cols
          const hash=Math.imul(i+1,73856093)^Math.imul(j+1,19349663)
          strip(Math.max(x,lo),Math.min(y,hi),v,w,.056,.038,tones[(hash>>>0)%tones.length])
        }
      }
    }
    // Fascia, underside of the overhang, rake boards and folded gutter lip.
    if(!valley){
      strip(lo,hi,eave,eave,-.09,.038,trim)
      strip(lo,hi,0,eave,-.09,-.09,0x5a5855)
    }
    for(const u of [lo,hi]){
      if(bath&&u===1){
        // Only the exposed step needs a verge beside the recessed door.
        const step=(154-115)/(238-115)
        batch.quad(at(u,eave,.061),at(u,eave,-.09),at(u,step,-.09),at(u,step,.061),trim)
        continue
      }
      if(!porch&&(u===0||u===1))continue
      const bottom=u===lo?-.09:.061,top=u===lo ? .061 : -.09
      batch.quad(at(u,eave,bottom),at(u,eave,top),at(u,1,top),at(u,1,bottom),trim)
    }
    if(valley){
      strip(lo,hi,0,.105/run,.065,.071,0x76797c)
    }else{
      const lip=eave-.075/run
      strip(lo,hi,lip,eave,-.057,-.057,0x292e34)
      strip(lo,hi,lip,lip,-.095,-.025,trim)
    }
    if(!gable){
      // The porch extends into the vestry masonry by about 17 cm in plan.
      const join=porch ? 1-.225/run : 1
      strip(lo,hi,join-.14/run,join,.068,.10,0x858589)
      strip(lo,hi,join,join,.10,.19,0x737679)
      if(porch)strip(lo,hi,join,1,.19,.10,0x858589)
      return
    }
    if(church)return // The church has round clay ridge tiles and stone copings.
    // Each half of the cap terminates on the common ridge line.
    const n=Math.ceil(length/(metal?1.8:.41))
    for(let i=0;i<n;i++){
      const x=lo+(hi-lo)*i/n,y=lo+(hi-lo)*(i+1)/n
      const tint=stoney?0xa8acaf:coping?0x92553e:metal?0x797f82:quarters?0x676a72:0x5f616b
      strip(x,y,1-.135/run,1,.07,.12,tint)
      strip(x,y,1-.135/run,1-.135/run,.035,.07,trim)
      if(i>0)strip(x-.009/length,x+.009/length,1-.135/run,1,.078,.128,trim)
    }
  }
  if(rear){
    const g=stoneyRear(p,corners)
    pitch(g.d,g.c,g.l,g.r,false)
    pitch(g.b,g.a,g.r,g.l,true)
    return
  }
  pitch(d,c,l,r,false)
  if(gable)pitch(b,a,r,l,true)
}
