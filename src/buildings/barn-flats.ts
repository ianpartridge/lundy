import {foldedEaves} from './sheet-roofs.ts'
import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const trim=0x76797a

// Preserve the survey's interlocking plan. The west pitch of the narrower
// link meets the road. Its northern end disappears into the main range.
export function flatsRoof(ridge:Face,part:Part,corners:Vector3[]){
  const link=part.name==='Barn link'
  const [a,b,c,d]=corners.map(v=>v.clone().setY(part.eave+.043))
  const start=a.clone().lerp(d,.5),end=b.clone().lerp(c,.5)
  const inset=link?a.distanceTo(d)/2/start.distanceTo(end):0
  const p=start.clone().lerp(end,inset).setY(start.y+part.rise)
  const q=end.clone().lerp(start,inset).setY(end.y+part.rise)
  function pitch(l:Vector3,r:Vector3,v:Vector3,u:Vector3,lights:number[]){
    // Split on the same diagonal as villageGeometry to follow the skewed eaves.
    ridge.batch.quad(r,v,u,l,0x96999d)
    const direction=r.clone().sub(l).normalize()
    const length=l.distanceTo(r)
    const inward=direction.clone().set(direction.z,0,-direction.x)
    const along=(p:Vector3)=>p.clone().sub(l).dot(direction)
    const depth=(p:Vector3)=>p.clone().sub(l).dot(inward)
    const peak=along(u),rise=u.y-l.y
    const at=(x:number,t:number,h:number)=>{
      const left=l.clone().lerp(u,t),right=r.clone().lerp(v,t)
      const diagonal=r.clone().lerp(u,t)
      const point=x<1-t?left.lerp(diagonal,x/(1-t)):diagonal.lerp(right,(x+t-1)/t)
      point.y+=h
      return point
    }
    // Project a rectangular frame onto the two triangles of the west pitch.
    // The skewed hip would otherwise pinch each frame towards the ridge.
    function frame(x:number,t:number,h:number){
      if(!link)return at(x,t,h)
      const dx=x*length,dz=t*Math.min(depth(u),depth(v))
      const dist=dz/depth(u)
      const cross=length+(peak-length)*dist
      const blend=(dx-cross)/(along(v)-length-(peak-length)*depth(v)/depth(u))
      const y=rise*(dist+Math.max(0,blend)*(1-depth(v)/depth(u)))
      const point=l.clone().addScaledVector(direction,dx).addScaledVector(inward,dz)
      point.y+=y+h
      return point
    }
    const n=Math.round(l.distanceTo(r)/.47)
    for(let j=1;j<n;j++){
      const x=j/n
      ridge.batch.quad(at(x-.002,0,.012),at(x+.002,0,.012),at(x+.002,.99,.012),at(x-.002,.99,.012),trim)
    }
    for(const x of lights){
      function panel(w:number,low:number,high:number,h:number,colour:number){
        // Keep the three link strips clear of the adjoining flats.
        const half=w*(link ? .78 : 1)/l.distanceTo(r)/2
        const steps=link?6:1
        for(let j=0;j<steps;j++){
          const a=low+(high-low)*j/steps,b=low+(high-low)*(j+1)/steps
          ridge.batch.quad(frame(x-half,a,h),frame(x+half,a,h),frame(x+half,b,h),frame(x-half,b,h),colour)
        }
      }
      panel(.84,.205,.7,.024,0x66696b)
      panel(.73,.226,.679,.043,0xb6b9b8)
      panel(.6,.246,.659,.055,0x819299)
      panel(.66,.438,.462,.067,trim)
    }
  }
  pitch(b,a,p,q,link?[.533,.664,.785]:[.217,.538])
  pitch(d,c,q,p,link?[]:[.378,.56,.75])
  foldedEaves(ridge.batch,link?[a,b,c,d]:[a,b,q,c,d,p],.085,trim)
  if(link){
    ridge.batch.tri(a,d,p,0x919598)
    ridge.batch.tri(c,b,q,0x919598)
  }
  ridge.panel(ridge.length/2,ridge.height+part.rise-.03,p.distanceTo(q)+.065,.135,.15,trim,.3)
}

export function flatsWall(f:Face,i:number,part:Part){
  const l=f.length
  if(part.name==='Barn link'){
    // Door faces the little yard. Road window sits south of the overlap.
    if(i===2)f.door(l*.57,.96,2.02)
    if(i===0)f.sash(l*.77,1.09,.93,.75,2,2)
    return
  }
  if(i===0){
    f.door(l*.5,1,2.12)
    for(const u of [.18,.82])f.sash(l*u,1.22,1.25,1.13,2,1)
  }
  if(i===2){
    f.sash(l*.68,.78,1.32,1.15,2,1)
    f.door(l*.88)
  }
  if(i%2){
    if(i===1)f.sash(l*.55,.85,1.4,1.16,2,1)
    // On the west wall the link masks the southern half.
    else f.sash(l*.28,1.35,1.21,1,2,1)
    for(const sign of [-1,1]){
      const x=sign<0?0:l
      const a=f.at(x,f.height-.096,.088),b=f.at(l/2,f.height+part.rise-.096,.088)
      const [p,q]=sign<0?[a,b]:[b,a]
      f.batch.quad(p,q,q.clone().setY(q.y+.15),p.clone().setY(p.y+.15),trim)
    }
  }
}
