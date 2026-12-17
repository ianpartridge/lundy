import {buildPatches} from './geometry'
import type {TerrainLayer} from './island'

let base:TerrainLayer
self.onmessage=({data}:MessageEvent<{base?:TerrainLayer;layer:TerrainLayer}>)=>{
  if(data.base)base=data.base
  const patches=buildPatches(base,data.layer,true)
  const transfer=patches.flatMap(p=>[p.positions.buffer,p.normals.buffer,p.uvs.buffer,p.indices.buffer])
  self.postMessage(patches,{transfer})
}
