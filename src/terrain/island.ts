import type {PatchBuffers} from './geometry'
import * as T from 'three/webgpu'
import {cell,type Grid} from './grid'

export type TerrainLayer={g:Grid,data:Int16Array}
interface Tile {col:number;row:number;west:number;north:number;width:number;height:number;file:string}
interface Loaded {layer:TerrainLayer;meshes:T.Group}
const key=(col:number,row:number)=>col+','+row

/** Keep overview tiles drawable until their native replacements are ready. */
export async function islandDetail(base:TerrainLayer,scene:T.Group,overview:Map<string,T.Object3D>,
  prepare:(layer:TerrainLayer)=>Promise<PatchBuffers[]>,makeMeshes:(layer:TerrainLayer,patches:PatchBuffers[])=>T.Group){
  const response=await fetch('./terrain/island/manifest.json')
  if(!response.ok)throw Error('Missing island LiDAR inventory')
  const inventory=await response.json() as {base:string;tiles:Tile[]}
  if(inventory.base!==base.g.file)throw Error('LiDAR inventory and overview differ')
  const loaded=new Map<Tile,Loaded>()
  const retries=new Map<Tile,number>()
  let wanted=new Set<Tile>(),busy=false,full=false,error=''
  let lastPlan=-Infinity
  const cameraAt=new T.Vector3(Infinity,Infinity,Infinity)
  function distance(tile:Tile,pos:T.Vector3){
    const x=pos.x+base.g.origin[0],n=base.g.origin[1]-pos.z
    const dx=Math.max(tile.west-x,0,x-(tile.west+tile.width-1))
    const dz=Math.max(n-tile.north,0,tile.north-tile.height+1-n)
    return Math.hypot(dx,dz,Math.max(0,pos.y-144))
  }
  async function load(tile:Tile){
    busy=true
    try{
      const r=await fetch('./terrain/island/'+tile.file)
      if(!r.ok)throw Error('Unavailable '+tile.file)
      const data=new Int16Array(await r.arrayBuffer())
      if(data.length!==tile.width*tile.height)throw Error('Incomplete '+tile.file)
      if(!wanted.has(tile))return
      const g={...base.g,...tile,step:1}
      const layer={g,data},patches=await prepare(layer)
      if(!wanted.has(tile))return
      const meshes=makeMeshes(layer,patches)
      scene.add(meshes);loaded.set(tile,{meshes,layer})
      const old=overview.get(key(tile.col,tile.row))
      if(old)old.visible=false
      retries.delete(tile);error=''
    }catch(e){
      retries.set(tile,performance.now()+5000);error=String(e)
    }finally{busy=false}
  }
  function update(pos:T.Vector3){
    const now=performance.now()
    if(lastPlan===-Infinity || (now-lastPlan>200 && cameraAt.distanceToSquared(pos)>100)){
      const ordered=inventory.tiles.map(tile=>({tile,d:distance(tile,pos)})).sort((a,b)=>a.d-b.d)
      wanted=new Set((full?ordered:ordered.filter(({d})=>d<760).slice(0,12)).map(v=>v.tile))
      for(const [t,v] of loaded){
        if(wanted.has(t))continue
        const old=overview.get(key(t.col,t.row))
        if(old)old.visible=true
        scene.remove(v.meshes);v.meshes.traverse(obj=>{if(obj instanceof T.Mesh)obj.geometry.dispose()})
        loaded.delete(t)
      }
      cameraAt.copy(pos);lastPlan=now
    }
    if(!busy){
      for(const t of wanted){
        if(loaded.has(t)||(retries.get(t)??0)>now)continue
        void load(t);break
      }
    }
  }
  function height(x:number,z:number){
    for(const {layer} of loaded.values()){
      const g=layer.g,i=cell(g,x,z)
      if(i<0||i%g.width===g.width-1||Math.floor(i/g.width)===g.height-1)continue
      const h=layer.data[i]
      if(h!==g.nodata)return h*g.scale
    }
    return undefined
  }
  return {update,height,setFull(value:boolean){full=value;lastPlan=-Infinity},
    status:()=>error||('1 m tiles '+loaded.size+' / '+wanted.size+' requested · '+inventory.tiles.length+' available')}
}
