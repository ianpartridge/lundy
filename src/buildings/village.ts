import * as T from 'three/webgpu'
import {local,type Grid} from '../terrain/grid.ts'

import {facadeGeometry} from './facades.ts'

export type Part={
  grade?:number[][]
  name:string;kind:'gable'|'hip'|'lean'|'flat'|'tower'|'bay'
  points:[number,number][];offset:[number,number]
  bottom:number;eave:number;rise:number;ground:number
}
export type Survey={west:number;north:number;size:number;parts:Part[]}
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

class Batch{
  positions:number[]=[]
  uvs:number[]=[]
  colours:number[]=[]
  add(p:V,u:number,v:number,shade=1){
    this.positions.push(p.x,p.y,p.z)
    this.uvs.push(u,v)
    this.colours.push(shade,shade,shade)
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

export function villageGeometry(survey:Survey,grid:Grid){
  const roofs=new Batch(),walls=new Batch()
  const [west,top]=local(grid,survey.west,survey.north)
  for(const part of survey.parts){
    const {eave,rise,kind,bottom,offset}=part
    const corners=part.points.map(([x,z])=>new T.Vector3(west+x,eave,top+z))
    const centre=corners.reduce((sum,p)=>sum.add(p),new T.Vector3()).multiplyScalar(.25)
    const [a,b,c,d]=corners
    // Keep photographic UVs in plan even on sloping roof triangles.
    function roof(p:V,q:V,r:V){
      const normal=q.clone().sub(p).cross(r.clone().sub(p))
      if(Math.abs(normal.y)<1e-7)return
      for(const v of normal.y>0?[p,q,r]:[p,r,q]){
        // Sample just inside the roof edge to limit colour bleed from the ground.
        const sample=between(v,centre,Math.min(.05,.22/Math.max(.01,v.distanceTo(centre))))
        roofs.add(v,((sample.x-west)*10+offset[0])/survey.size,1-((sample.z-top)*10+offset[1])/survey.size)
      }
    }
    function quad(p:V,q:V,r:V,s:V){roof(p,q,r);roof(p,r,s)}
    const reverse=(b.x-a.x)*(d.z-a.z)-(d.x-a.x)*(b.z-a.z)<0
    function wall(first:V,last:V,floor=bottom){
      const [p,q]=reverse?[last,first]:[first,last]
      const width=Math.hypot(p.x-q.x,p.z-q.z)
      if(width<.001)return
      const low=p.clone().setY(floor),end=q.clone().setY(floor)
      function vertex(v:V,u:number){
        walls.add(v,u/4,v.y/4,v.y===floor ? .42 : 1)
      }
      vertex(p,0);vertex(q,width);vertex(end,width)
      vertex(p,0);vertex(end,width);vertex(low,0)
    }
    function perimeter(path:V[],floor=bottom){
      path.forEach((p,i)=>wall(p,path[(i+1)%path.length],floor))
    }
    if(kind==='bay'){
      const centre=between(a,b)
      const radius=between(d,c).sub(centre)
      const edge=b.clone().sub(centre)
      const arc=Array.from({length:17},(_,i)=>{
        const t=Math.PI*i/16
        return centre.clone().addScaledVector(edge,-Math.cos(t)).addScaledVector(radius,Math.sin(t))
      })
      for(let i=1;i<arc.length;i++)roof(centre,arc[i-1],arc[i])
      perimeter(arc.reverse())
    }else if(kind==='gable'||kind==='hip'){
      const left=between(a,d),right=between(b,c)
      const inset=kind==='hip'?Math.min(.5,a.distanceTo(d)/2/left.distanceTo(right)):0
      const p=between(left,right,inset).setY(eave+rise)
      const q=between(right,left,inset).setY(eave+rise)
      quad(a,b,q,p);quad(c,d,p,q)
      if(kind==='hip'){
        roof(a,p,d);roof(b,c,q);perimeter([a,b,c,d])
      }else perimeter([a,b,q,c,d,p])
    }else{
      if(kind==='lean'){a.y+=rise;b.y+=rise}
      quad(a,b,c,d);perimeter([a,b,c,d])
      if(kind==='tower'){
        // Narrow raised parapet around the flat tower roof.
        const outer=[a,b,c,d].map(v=>v.clone().setY(eave+.65))
        const inner=outer.map(v=>between(v,between(outer[0],outer[2]),.11))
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

export async function loadVillage(grid:Grid){
  const [response,map]=await Promise.all([
    fetch('./village/survey.json'),new T.TextureLoader().loadAsync('./village/roofs.webp')
  ])
  if(!response.ok)throw Error('Village survey unavailable')
  const survey:Survey=await response.json()
  const {roofs,walls}=villageGeometry(survey,grid)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const group=new T.Group()
  const roofMesh=roofs.mesh(map)
  const facades=facadeGeometry(survey,grid)
  group.add(roofMesh,walls.mesh(granite()),facades)
  const bounds=new T.Box3().setFromObject(roofMesh)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  function clearance(x:number,z:number){
    if(!group.visible||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return 0
    ray.ray.origin.set(x,200,z)
    return ray.intersectObject(roofMesh,false)[0]?.point.y??0
  }
  return {group,facades,clearance,count:survey.parts.length}
}
