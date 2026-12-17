import * as T from 'three/webgpu'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {photoKey,photoLevel,photoTransform,type Patch} from './photoGrid'
import type {Grid} from './grid'

type Material=T.MeshStandardNodeMaterial
type Entry={texture:T.Texture;material:Material}
const root='./terrain/aerial/'
export function aerial(renderer:T.WebGPURenderer,group:T.Group,grid:Grid,base:Material,
    makeMaterial:(tex:T.Texture,transform:ReturnType<typeof photoTransform>)=>Material){
  const mobile=matchMedia('(pointer:coarse)').matches
  const loader=new KTX2Loader().setWorkerLimit(2).detectSupport(renderer)
  const compressed=['bc','astc','etc2','s3tc'].some(name=>renderer.hasFeature('texture-compression-'+name))
  // Reserve space for the overview. Uncompressed fallback is ~5.33 MiB per tile.
  const capacity=compressed?(mobile?40:80):(mobile?12:22)
  const cache=new Map<string,Entry>(),pending=new Set<string>(),retry=new Map<string,number>()
  let files:Record<string,string>={},wanted=new Set<string>(),dirty=true,last=-Infinity
  let active=false,started=false,failed=false
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),viewport=new T.Vector2()
  const sphere=new T.Sphere()
  const west=grid.west-grid.origin[0],top=grid.origin[1]-grid.north
  let overview:T.Texture|null=null
  const original=base.map
  async function init(){
    try{
      const response=await fetch(root+'manifest.json')
      if(!response.ok)throw Error('No aerial manifest')
      const manifest=await response.json()
      if(manifest.grid!==grid.file)throw Error('Different aerial grid')
      files=manifest.tiles
      const tex=await new T.TextureLoader().loadAsync(root+(mobile?'small.webp':'overview.webp'))
      // Decode the 21 MP desktop overview before the render loop uploads it.
      await tex.image.decode?.()
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
      overview=tex;dirty=true
    }catch(error){failed=true;console.warn('Using backup terrain imagery',error)}
  }
  async function load(key:string){
    pending.add(key)
    try{
      const tex=await loader.loadAsync(root+files[key])
      if(!wanted.has(key)){tex.dispose();return}
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
      cache.set(key,{texture:tex,material:makeMaterial(tex,photoTransform(key,west,top))})
      retry.delete(key);dirty=true
    }catch(error){
      retry.set(key,performance.now()+30000)
      console.warn('Using coarser photography for '+key,error)
    }finally{pending.delete(key)}
  }
  function reset(){
    group.traverse(obj=>{if(obj instanceof T.Mesh)obj.material=base})
  }
  function setActive(value:boolean){
    if(value&&!started){started=true;void init()}
    active=value;dirty=true
    if(!active){wanted.clear();reset()}
  }
  function update(camera:T.PerspectiveCamera){
    if(!active||(!overview&&!failed))return
    const now=performance.now()
    if(!dirty && now-last<150)return
    dirty=false;last=now
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem)
    const focal=renderer.getDrawingBufferSize(viewport).y/(2*Math.tan(camera.fov*Math.PI/360))
    const maxLevel=overview?(mobile?4:3):5
    const visible:{mesh:T.Mesh;patch:Patch;level:number;distance:number}[]=[]
    group.traverse(obj=>{
      if(!(obj instanceof T.Mesh))return
      obj.material=base
      if(!obj.visible||!obj.userData.patch||!frustum.intersectsObject(obj))return
      const patch:Patch=obj.userData.patch
      sphere.copy(obj.geometry.boundingSphere)
      const distance=Math.max(0,sphere.distanceToPoint(camera.position))
      const level=photoLevel(distance,focal,patch.minLevel)
      if(level<=maxLevel)visible.push({mesh:obj,patch,level,distance})
    })
    visible.sort((a,b)=>a.distance-b.distance)
    wanted=new Set()
    for(const {patch,level} of visible){
      if(wanted.size>=capacity)break
      for(let l=level;l<=maxLevel;l++){
        const key=photoKey(patch,l)
        if(!files[key]||(retry.get(key)??0)>now)continue
        wanted.add(key);break
      }
    }
    // Keep the last available parent visible until a finer tile arrives.
    for(const {mesh,patch,level} of visible){
      for(let l=level;l<=maxLevel;l++){
        const key=photoKey(patch,l),entry=cache.get(key)
        if(!entry)continue
        cache.delete(key);cache.set(key,entry)
        mesh.material=entry.material;break
      }
    }
    for(const [key,entry] of cache){
      if(cache.size<=capacity)break
      if(wanted.has(key))continue
      for(const {mesh} of visible)if(mesh.material===entry.material)mesh.material=base
      cache.delete(key);entry.material.dispose();entry.texture.dispose()
    }
    for(const key of wanted){
      if(pending.size>=3)break
      if(!cache.has(key)&&!pending.has(key)&&(retry.get(key)??0)<=now)void load(key)
    }
  }
  return {update,setActive,get overview(){return overview??original},
    status:()=>!active?'':(' · '+(overview?'2023 aerial':failed?'Backup imagery':'Loading aerial')+
      ' · '+[...wanted].filter(k=>cache.has(k)).length+'/'+wanted.size+' photo tiles')}
}
