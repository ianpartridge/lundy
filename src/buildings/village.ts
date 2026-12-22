import {frontBays} from './stoneycroft.ts'
import {theUgly} from './ugly.ts'
import {stoneyRear} from './cottage-roofs.ts'
import {parapetInside} from './church.ts'
import {siteParts} from './parts.ts'
import {roundhouseArc} from './outbuildings.ts'
import {tibbetts} from './tibbetts.ts'
import {landingJetty} from './jetty.ts'
import * as T from 'three/webgpu'
import {local,type Grid} from '../terrain/grid.ts'

import {beacon,masonry,type Site} from './landmarks.ts'
import {Detail} from './detail.ts'
import {facadeGeometry} from './facades.ts'

export type Part={
  grade?:number[][]
  name:string;kind:'gable'|'hip'|'lean'|'flat'|'tower'|'bay'
  points:[number,number][]
  bottom:number;observed?:number;eave:number;rise:number;ground:number
}
export type Survey={west:number;north:number;parts:Part[]}
type V=T.Vector3
const between=(a:V,b:V,t=.5)=>a.clone().lerp(b,t)

// One repeating 4 metre tile of roughly coursed granite, generated once.
function granite(){
  const size=512, data=new Uint8Array(size*size*4)
  let seed=21673
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  for(let row=0;row<16;row++){
    const shift=Math.floor(random()*size)
    let start=0
    while(start<size){
      const end=Math.min(size,start+35+Math.floor(random()*61))
      const tint=136+random()*40
      for(let y=0;y<32;y++)for(let x=start;x<end;x++){
        const i=4*((32*row+y)*size+(x+shift)%size)
        const dx=Math.min(x-start,end-x-1),dy=Math.min(y,31-y)
        const seam=Math.min(dx,dy,(dx+dy-6)*.65)+random()*2+Math.sin(x*.23+row)+Math.sin(x*.09-row)
        const shade=seam<1.9?115:tint+(seam<4?(y<16?14:-21):0)
        const v=shade+(random()-.5)*44+6*Math.sin(.3*x+.46*y)
        data.set([v+5,v+1,v-8,255],i)
      }
      start=end
    }
  }
  const tex=new T.DataTexture(data,size,size)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=4;tex.needsUpdate=true
  return tex
}

const barnGranite=[.42,.475,.565] as const

class Batch{
  positions:number[]=[]
  uvs:number[]=[]
  colours:number[]=[]
  add(p:V,u:number,v:number,shade=1,tint?:readonly number[]){
    this.positions.push(p.x,p.y,p.z)
    this.uvs.push(u,v)
    if(tint)this.colours.push(shade*tint[0],shade*tint[1],shade*tint[2])
    else this.colours.push(shade,shade,shade)
  }
  mesh(map:T.Texture){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
    geom.setAttribute('color',new T.Float32BufferAttribute(this.colours,3))
    geom.computeVertexNormals()
    return new T.Mesh(geom,new T.MeshStandardNodeMaterial({map,roughness:.94,vertexColors:true}))
  }
}

// Continuous backing beneath the detailed cladding, also visible in Massing.
function roofColour(p:Part){
  if(p.kind==='tower')return 0x898681
  if(p.name.startsWith('Long range')||p.name==='Range corner'||p.name==='Rear cottages')return 0x828592
  if(p.name==='Tavern rear'||p.name==='Tavern annex')return 0x777d7e
  if(p.kind==='flat')return 0x737576
  if(p.name.startsWith('Keep '))return 0x797673
  return p.kind==='lean'?0x686d70:0x606572
}

export function villageGeometry(survey:Survey,grid:Grid){
  const roofs=new Detail(),walls=new Batch()
  const [west,top]=local(grid,survey.west,survey.north)
  for(const part of siteParts(survey)){
    const {eave,rise,bottom}=part
    // The bank behind Millcombe carries the high edge of a single pitch.
    const kind=part.name==='Eastern bank range'?'lean':part.kind
    const corners=part.points.map(([x,z])=>new T.Vector3(west+x,eave,top+z))
    const centre=corners.reduce((sum,p)=>sum.add(p),new T.Vector3()).multiplyScalar(.25)
    const [a,b,c,d]=corners
    const tint=roofColour(part)
    function roof(p:V,q:V,r:V){
      const normal=q.clone().sub(p).cross(r.clone().sub(p))
      if(Math.abs(normal.y)<1e-7)return
      if(normal.y>0)roofs.tri(p,q,r,tint)
      else roofs.tri(p,r,q,tint)
    }
    function quad(p:V,q:V,r:V,s:V){roof(p,q,r);roof(p,r,s)}
    const reverse=(b.x-a.x)*(d.z-a.z)-(d.x-a.x)*(b.z-a.z)<0
    function wall(first:V,last:V,floor=bottom){
      const [p,q]=reverse?[last,first]:[first,last]
      const width=Math.hypot(p.x-q.x,p.z-q.z)
      if(width<.001)return
      const low=p.clone().setY(floor),end=q.clone().setY(floor)
      function vertex(v:V,u:number){
        // The Barn has smaller, darker rubble courses than the cut granite nearby.
        const barn=part.name==='Barn'
        const rubble=part.name.startsWith('Tavern')||part.name==='Old House'||part.name==='East cottages'
        const tile=part.name==='Bend store'?2.58:part.name==='Square Cottage'?2.64:barn?2.45:rubble?2.85:4
        walls.add(v,u/tile,v.y/tile,v.y===floor ? .42 : 1,barn?barnGranite:undefined)
      }
      vertex(p,0);vertex(q,width);vertex(end,width)
      vertex(p,0);vertex(end,width);vertex(low,0)
    }
    function perimeter(path:V[],floor=bottom){
      path.forEach((p,i)=>wall(p,path[(i+1)%path.length],floor))
    }
    if(part.name==='Stoneycroft rear'){
      const {a,b,c,d,l,r}=stoneyRear(part,corners)
      quad(a,b,r,l);quad(c,d,l,r)
      perimeter([a,b,r,c,d,l])
    }else if(kind==='bay'){
      const {centre,arc}=roundhouseArc(corners)
      // The original flat fit averaged the conical roundhouse into one plane.
      const peak=centre.clone().setY(part.observed??eave)
      for(let i=1;i<arc.length;i++)roof(peak,arc[i-1],arc[i])
      perimeter(arc.reverse())
    }else if(kind==='gable'||kind==='hip'){
      const left=between(a,d),right=between(b,c)
      // Square Cottage has a single apex beneath the central stack.
      const inset=part.name==='Square Cottage' ? .5 : kind==='hip'?Math.min(.5,a.distanceTo(d)/2/left.distanceTo(right)):0
      const p=between(left,right,inset).setY(eave+rise)
      const q=between(right,left,part.name==='Old keepers' ? .29 : inset).setY(eave+rise)
      quad(a,b,q,p);quad(c,d,p,q)
      if(kind==='hip'){
        roof(a,p,d);roof(b,c,q);perimeter([a,b,c,d])
      }else if(part.name==='Stoneycroft'){
        wall(d,p);wall(p,a);wall(a,b);wall(b,q);wall(q,c)
        // Set the masonry behind the inset frames in both levels of detail.
        const inward=a.clone().sub(d).normalize()
        let edge=c
        for(const {u,width,depth} of [...frontBays].reverse()){
          // Leave clearance for the painted jambs.
          const half=(width+.04)/(2*c.distanceTo(d))
          const start=between(d,c,u+half),end=between(d,c,u-half)
          const s=start.clone().addScaledVector(inward,depth)
          const t=end.clone().addScaledVector(inward,depth)
          wall(edge,start);wall(start,s);wall(s,t);wall(t,end)
          edge=end
        }
        wall(edge,d)
      }else if(part.name==='Old House'){
        // Recess the central bays towards the interior on both long walls.
        for(const [first,last] of [[a,b],[c,d]]){
          const step=last.clone().sub(first).cross(new T.Vector3(0,1,0)).setLength(.19)
          const l=between(first,last,.3),r=between(first,last,.7)
          const innerL=l.clone().add(step),innerR=r.clone().add(step)
          wall(first,l);wall(l,innerL);wall(innerL,innerR);wall(innerR,r);wall(r,last)
        }
        wall(b,q);wall(q,c);wall(d,p);wall(p,a)
      }else if(part.name==='Old keepers'){
        roof(b,c,q);perimeter([a,b,c,d,p])
      }else if(part.name==='Bend store'){
        // The folly has two square-ended parapets above the gable slopes.
        wall(a,b);wall(c,d)
        for(const [first,last] of [[b,c],[d,a]]){
          const top=eave+rise+.15
          const start=first.clone().setY(top),end=last.clone().setY(top)
          const inset=centre.clone().sub(between(first,last)).setLength(.36)
          const returns=[start,end,end.clone().add(inset),start.clone().add(inset)]
          wall(start,end)
          for(let j=1;j<4;j++)wall(returns[j],returns[(j+1)%4],eave)
        }
      }else perimeter([a,b,q,c,d,p])
    }else{
      if(part.name==='Vestry porch'){a.y+=rise;d.y+=rise}
      else if(kind==='lean'){a.y+=rise;b.y+=rise}
      quad(a,b,c,d)
      if(part.apron){
        const [x,y]=part.apron.map(([u,v])=>new T.Vector3(west+u,a.y+.06,top+v))
        quad(a,b,y,x)
        perimeter([a,x,y,b,c,d])
      }else perimeter([a,b,c,d])
      if(kind==='tower'){
        // Narrow raised parapet around the flat tower roof.
        const outer=[a,b,c,d].map(v=>v.clone().setY(eave+.65))
        const inner=parapetInside(outer,part.name==='Tower stair')
        perimeter(outer,eave);perimeter([...inner].reverse(),eave)
        outer.forEach((p,i)=>{
          const j=(i+1)%4
          quad(p,outer[j],inner[j],inner[i])
        })
      }
    }
  }
  return {roofs,walls}
}

export function buildingSite(survey:Survey,grid:Grid,stone:T.Texture,site?:Site){
  const group=new T.Group(),facades=new T.Group(),solid=new T.Group()
  const obstacles:T.Box3[]=[]
  group.add(solid,facades)
  if(site?.site==='ugly'){
    const shelter=theUgly(grid,site)
    solid.add(shelter.shell)
    facades.add(shelter.details)
  }else if(site?.site==='tibbetts'){
    const cottage=tibbetts(grid,site,stone)
    solid.add(cottage.walls,cottage.roof)
    facades.add(cottage.details)
  }else if(survey.parts.length){
    const {roofs,walls}=villageGeometry(survey,grid)
    solid.add(roofs.finish(),walls.mesh(stone))
    facades.add(facadeGeometry(survey,grid,site,obstacles))
  }
  if(site&&(site.ruins||site.site==='castle'))solid.add(masonry(grid,site,stone,facades))
  let setLevel:((level:number)=>void)|undefined
  if(site?.site==='landing'){
    const {structure,details,setLevel:update}=landingJetty(grid)
    setLevel=update
    solid.add(structure)
    facades.add(details)
  }
  if(site?.light){
    const batch=new Detail()
    beacon(batch,grid,site.light,site.site==='old',false)
    solid.add(batch.finish())
  }
  const bounds=new T.Box3().setFromObject(group)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  function clearance(x:number,z:number){
    if(x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return 0
    ray.ray.origin.set(x,200,z)
    let height=ray.intersectObject(solid,true)[0]?.point.y??0
    if(facades.visible){
      for(const {min,max} of obstacles){
        if(x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z)height=Math.max(height,max.y)
      }
    }
    return height
  }
  return {group,facades,clearance,setLevel}
}

export async function loadBuildings(grid:Grid){
  async function assets<S>(folder:string){
    // These URLs stay fixed across releases. Revalidate before pairing
    // cached survey data with the current viewer's geometry.
    const response=await fetch('./'+folder+'/survey.json',{cache:'no-cache'})
    if(!response.ok)throw Error(folder+' survey unavailable')
    return await response.json() as S
  }
  const [village,island]=await Promise.all([assets<Survey>('village'),assets<Site[]>('landmarks')])
  const stone=granite()
  const sites=[buildingSite(village,grid,stone),
    ...island.map(site=>buildingSite(site,grid,stone,site))]
  const group=new T.Group()
  group.add(...sites.map(s=>s.group))
  function clearance(x:number,z:number){
    return group.visible?Math.max(...sites.map(s=>s.clearance(x,z))):0
  }
  function showFacades(value:boolean){
    for(const site of sites)site.facades.visible=value
  }
  const count=village.parts.length+island.reduce((n,s)=>n+s.parts.length+(s.light||s.site==='ugly'?1:0)+(s.ruins?.length??0),0)
  const hasShelter=island.some(s=>s.site==='ugly')
  return {group,showFacades,clearance,count,hasShelter,setLevel:sites.find(s=>s.setLevel)?.setLevel}
}
