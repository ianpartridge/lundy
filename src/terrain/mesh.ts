import * as T from 'three/webgpu'
import {texture,positionWorld,normalWorld,mix,mx_noise_float,smoothstep,color,vec3,abs,uniform} from 'three/tsl'
import {cell,local,type Grid} from './grid'
import {aerial} from './aerial'
import {islandDetail,type TerrainLayer} from './island'
import {tileWindow} from './patch'
import {buildPatches,stride,type PatchBuffers} from './geometry'

async function readGrid(dir:string){
  const get=async(name:string)=>{
    const r=await fetch('./terrain/'+dir+name)
    if(!r.ok)throw Error('Unavailable: '+dir+name)
    return r
  }
  const g:Grid=await (await get('manifest.json')).json()
  const buf=await (await get(g.file)).arrayBuffer()
  if(buf.byteLength!==g.width*g.height*2)throw Error('Incomplete terrain grid')
  return {g,data:new Int16Array(buf)}
}

export async function loadTerrain(mode:'base'|'battery'|'island'='island'){
  const [base,tex]=await Promise.all([
    readGrid(''),
    new T.TextureLoader().loadAsync('./terrain/colour.png')
  ])
  // Custom island grids retain their own heights and tile borders.
  const fine=mode==='battery' && base.g.file==='height-2efc052debfd.bin'?await readGrid('battery/'):null
  const window=fine?tileWindow(base.g,fine.g,stride):null
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  const mat=new T.MeshStandardNodeMaterial({map:tex,roughness:.94})
  const rockWeight=smoothstep(.20,.64,normalWorld.y.oneMinus())
  const p=positionWorld
  // Clip the interpolated hillside inside The Ugly's retaining wall.
  // A zero radius restores the unmodified survey when buildings are hidden.
  const shelterRadius=uniform(0)
  const [sx,sz]=local(base.g,213981,144124)
  const dx=p.x.sub(sx),dz=p.z.sub(sz)
  const across=dx.mul(.75).add(dz.mul(.66144))
  const out=dx.mul(.66144).sub(dz.mul(.75))
  const behind=out.add(.69).min(0)
  const radiusSq=across.mul(across).add(behind.mul(behind))
  mat.maskNode=out.greaterThan(-.16).or(radiusSq.greaterThanEqual(shelterRadius.mul(shelterRadius)))
  const grain=mx_noise_float(p.mul(2.3)).mul(.14)
  const joints=abs(mx_noise_float(p.mul(vec3(.14,.28,.09)))).smoothstep(.018,.13)
  const grainMix=mx_noise_float(p.mul(.18)).mul(.34).add(grain).add(.55)
  const stone=mix(color('#57595a'),color('#ada395'),grainMix).mul(joints.mul(.32).add(.68))
  const overviewNode=texture(tex)
  const waterLevel=uniform(0)
  const wet=smoothstep(0,1.6,p.y.sub(waterLevel)).oneMinus()
  const brightness=wet.mul(-.32).add(1)
  // Feather out the photographed roof at the path and wall edges.
  const margin=radiusSq.max(out.max(0).mul(7))
  const cover=smoothstep(4,7,margin).oneMinus().mul(shelterRadius.min(1))
  const path=color('#766446').mul(grain.add(.82))
  const terrainColour=(photo:typeof overviewNode.rgb)=>
    mix(mix(photo,stone,rockWeight.mul(.89)),path,cover).mul(brightness)
  const surveyColor=terrainColour(overviewNode.rgb)
  mat.colorNode=surveyColor
  const group=new T.Group()
  const overview=new Map<string,T.Object3D>()
  function attach(layer:TerrainLayer,isFine:boolean,patches:PatchBuffers[],dest=group){
    const {g}=layer
    for(const {col,row,positions,normals,uvs,indices} of patches){
      const geom=new T.BufferGeometry()
      geom.setAttribute('position',new T.BufferAttribute(positions,3))
      geom.setAttribute('normal',new T.BufferAttribute(normals,3))
      geom.setAttribute('uv',new T.BufferAttribute(uvs,2))
      geom.setIndex(new T.BufferAttribute(indices,1))
      const mesh=new T.Mesh(geom,mat)
      const x=(g.west-base.g.west+(col+.5)*g.step-2)/96
      const y=(base.g.north-g.north+(row+.5)*g.step-2)/96
      mesh.userData.patch={x:Math.round(x),y:Math.round(y),minLevel:isFine?0:2}
      dest.add(mesh)
      if(!isFine)overview.set(col+','+row,mesh)
    }
  }
  attach(base,false,buildPatches(base,base,false,window))
  if(fine)attach(fine,true,buildPatches(base,fine,true))
  // islandDetail schedules one tile at a time. Keep the overview heights in
  // the worker for seam interpolation and transfer finished buffers back.
  let worker:Worker|undefined
  let workerFailed=false
  async function prepare(layer:TerrainLayer):Promise<PatchBuffers[]>{
    if(workerFailed)return buildPatches(base,layer,true)
    try{
      const initial=!worker
      worker??=new Worker(new URL('./geometry.worker.ts',import.meta.url),{type:'module'})
      const current=worker
      return await new Promise<PatchBuffers[]>((resolve,reject)=>{
        current.onmessage=event=>resolve(event.data)
        current.onerror=event=>reject(Error(event.message))
        current.onmessageerror=()=>reject(Error('Invalid terrain buffers'))
        current.postMessage({layer,base:initial?base:undefined})
      })
    }catch(error){
      worker?.terminate()
      workerFailed=true
      console.warn('Building terrain on the main thread',error)
      return buildPatches(base,layer,true)
    }
  }
  const detail=mode==='island' && base.g.file==='height-2efc052debfd.bin'
    ? await islandDetail(base,group,overview,prepare,(layer,patches)=>{
      const meshes=new T.Group()
      attach(layer,true,patches,meshes)
      return meshes
    }):null
  function sample(layer:typeof base,x:number,z:number){
    const v=layer.data[cell(layer.g,x,z)]
    return v===undefined||v===layer.g.nodata?undefined:v*layer.g.scale
  }
  const baseGround=(x:number,z:number)=>sample(base,x,z)??0
  function ground(x:number,z:number){
    if(fine){
      const i=cell(fine.g,x,z)
      if(i>=0 && i%fine.g.width<fine.g.width-1 && Math.floor(i/fine.g.width)<fine.g.height-1)
        return sample(fine,x,z)
    }
    return detail?.height(x,z)??sample(base,x,z)
  }
  function photography(renderer:T.WebGPURenderer){
    const stream=aerial(renderer,group,base.g,mat,(tile,{left,top,side})=>{
      // Basis textures are uploaded in north-to-south order (flipY=false).
      const transform=uniform(new T.Vector3(left,top,side))
      const coords=positionWorld.xz.sub(transform.xy).div(transform.z)
      const material=new T.MeshStandardNodeMaterial({roughness:.94})
      material.maskNode=mat.maskNode
      material.colorNode=terrainColour(texture(tile,coords).rgb)
      return material
    })
    let surface=''
    function select(value:string){
      surface=value
      stream.setActive(value==='Aerial')
      const coloured=value==='Satellite'||value==='Aerial'
      overviewNode.value=tex
      mat.colorNode=coloured?surveyColor:null
      mat.wireframe=value==='Wireframe';mat.map=coloured?tex:null
      mat.color.set(coloured?0xffffff:0xb3b3a0);mat.needsUpdate=true
    }
    function update(camera:T.PerspectiveCamera){
      if(surface==='Aerial'&&stream.overview && overviewNode.value!==stream.overview){
        overviewNode.value=stream.overview;mat.map=stream.overview;mat.needsUpdate=true
      }
      stream.update(camera)
    }
    return {update,select,status:stream.status}
  }
  return {base,shelterRadius,waterLevel,detail,group,ground,baseGround,g:base.g,photography,nativeBattery:!!fine}
}
