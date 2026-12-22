import type {Vector3 as V} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Detail} from './detail.ts'
import type {Part} from './village.ts'

// Short south pitch meeting the cabin and a longer fall to the north.
// Both the clearance mesh and the slates use these same six vertices.
export const rearFraction=.17,rearDrop=.24
export function stoneyRear(p:Part,corners:V[]){
  const [a,b,c,d]=corners.map(v=>v.clone().setY(p.eave))
  const peak=p.eave+p.rise
  a.y=b.y=peak-rearDrop
  const l=a.clone().lerp(d,rearFraction).setY(peak)
  const r=b.clone().lerp(c,rearFraction).setY(peak)
  return {a,b,c,d,l,r}
}

const iron=0x292a2f
type Finish='school'|'hanmers'|'extension'|'felt'|'porch'

// Eave to ridge, with the flutes running down the pitch. A shallow
// folded lip closes the cut ends of the sheets over the timber fascia.
function slope(batch:Detail,left:V,right:V,highL:V,highR:V,finish:Finish,gable:boolean){
  const felt=finish==='felt',school=finish==='school'||finish==='porch'
  // Use the shared ridge for both sets of cap joints. The two eaves
  // differ in length, and independent subdivisions leave cracks at the top.
  const width=highL.distanceTo(highR),run=left.distanceTo(highL)
  const over=finish==='porch'?0:felt ? .068 : .115
  const lo=-over/width,hi=1-lo,eave=-over/run
  const at=(u:number,v:number,h:number)=>{
    const p=left.clone().lerp(right,u).lerp(highL.clone().lerp(highR,u),v)
    p.y+=h
    return p
  }
  const strip=(x:number,y:number,v:number,w:number,h:number,k:number,col:number)=>
    batch.quad(at(x,v,h),at(y,v,h),at(y,w,k),at(x,w,k),col)
  if(felt){
    const rolls=Math.ceil(width/.94)
    const palette=[0x55565a,0x595a5e,0x555659,0x5c5d60,0x58585a]
    for(let j=0;j<rolls;j++){
      const x=lo+j*(hi-lo)/rolls,y=lo+(j+1)*(hi-lo)/rolls
      batch.quad(at(x,eave,.036),at(y,eave,.049),at(y,1,.049),at(x,1,.036),palette[j%5])
      batch.quad(at(y,eave,.049),at(y,eave,.034),at(y,1,.034),at(y,1,.049),iron)
    }
  }else{
    const ribs=Math.round((width+2*over)/(school ? .085 : .15))
    const height=(i:number)=>.044+(school ? .009 : .018)*(1-Math.cos(i*Math.PI/3))
    const tones=school?[0x37393d,0x3b3d40,0x393b3d]:[0x736c69,0x786e6a,0x706965]
    for(let i=0;i<ribs*6;i++){
      const x=lo+(hi-lo)*i/(6*ribs),y=lo+(hi-lo)*(i+1)/(6*ribs)
      const h=height(i),k=height(i+1)
      const light=finish==='extension'&&((x>.09&&x<.15)||(x>.207&&x<.267))
      const rib=Math.floor(i/6)
      const tint=light?0x939c9f:tones[Math.floor(rib/(school?10:6))%3]
      const shade=[0,2,0,5,8,5][i%6]*0x010101
      batch.quad(at(x,eave,h),at(y,eave,k),at(y,1,k),at(x,1,h),tint-shade)
      batch.quad(at(x,eave,.032),at(y,eave,.032),at(y,eave,k),at(x,eave,h),iron)
    }
  }
  const edge=school?0x254676:iron
  strip(lo,hi,eave,eave,-.081,felt ? .05 : .034,edge)
  if(over)strip(lo,hi,0,eave,-.081,-.081,edge)
  for(const u of [lo,hi]){
    const low=u===lo ? -.081 : .055,top=u===lo ? .055 : -.081
    batch.quad(at(u,eave,low),at(u,eave,top),at(u,1,top),at(u,1,low),edge)
  }
  if(finish!=='porch'){
    const lip=eave-.068/run
    strip(lo,hi,lip,eave,-.041,-.041,0x191b1e)
    strip(lo,hi,lip,lip,-.093,-.025,iron)
  }
  if(gable){
    const n=Math.ceil(width/.53),v=1-.133/run
    for(let j=0;j<n;j++){
      const x=lo+j*(hi-lo)/n,y=lo+(j+1)*(hi-lo)/n
      strip(x,y,v,1,.085,.119,j%2?iron:0x303034)
      strip(x,y,v,v,.035,.085,iron)
      if(j)strip(x-.012/width,x+.012/width,v,1,.091,.127,0x202125)
    }
  }else{
    strip(lo,hi,1-.094/run,1,.085,.092,0x484b50)
    strip(lo,hi,1,1,.092,-.07,edge)
  }
}

export function schoolPorch(batch:Detail,eave:V,peak:V,back:V,left:boolean){
  const end=eave.clone().add(back),ridge=peak.clone().add(back)
  if(left)slope(batch,end,eave,ridge,peak,'porch',true)
  else slope(batch,eave,end,peak,ridge,'porch',true)
}

export function cottageRoof(batch:Detail,p:Part,corners:V[]){
  const finish=p.name.startsWith('Lane shed')?'felt':p.name.startsWith('Lane cottage')?'school':
    p.name==='Lower road wing'?'hanmers':p.name==='Lower road house'?'extension':undefined
  if(!finish)return
  const [a,b,c,d]=corners.map(v=>v.clone().setY(p.eave))
  const peak=p.eave+p.rise
  if(p.kind==='gable'){
    const l=a.clone().lerp(d,.5).setY(peak),r=b.clone().lerp(c,.5).setY(peak)
    slope(batch,d,c,l,r,finish,true)
    slope(batch,b,a,r,l,finish,true)
  }else{
    a.y=b.y=peak
    if(p.name==='Lane shed annex')slope(batch,c,d,b,a,finish,false)
    else slope(batch,d,c,a,b,finish,false)
  }
}

// Lead aprons turn up both sides of an axial chimney, following the
// roof pitch to a projecting drip just below the masonry.
export function stackFlashing(f:Face,p:Part,x:number,width:number,depth:number){
  const [a,b,c,d]=p.points
  const span=(Math.hypot(a[0]-d[0],a[1]-d[1])+Math.hypot(b[0]-c[0],b[1]-c[1]))/2
  const slope=2*p.rise/span
  const top=f.height+p.rise
  for(const side of [-1,1]){
    const z=depth/2,lip=z+.145
    const left=x-side*(width/2+.07),right=x+side*(width/2+.07)
    const at=(u:number,v:number,h:number)=>f.at(u,top-slope*v+h,side*v)
    f.batch.quad(at(left,lip,.091),at(right,lip,.091),at(right,z,.12),at(left,z,.12),0x686b71)
    f.batch.quad(at(left,z,.12),at(right,z,.12),at(right,z,.24),at(left,z,.24),0x555a62)
  }
}
