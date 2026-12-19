import {lowestLevel} from '../ocean/tides.ts'
import {centre} from './grid.ts'
import {tileWindow,boundaryHeight} from './patch.ts'
import type {TerrainLayer} from './island'

export const stride=96
export interface PatchBuffers {
  col:number;row:number
  positions:Float32Array;normals:Float32Array;uvs:Float32Array;indices:Uint16Array
}

export function buildPatches(base:TerrainLayer,layer:TerrainLayer,isFine:boolean,
    window:ReturnType<typeof tileWindow>|null=null){
    const patches:PatchBuffers[]=[]
    const edge=isFine?tileWindow(base.g,layer.g,stride):null
    const {g,data}=layer
    function perimeter(c:number,r:number){
      return c===0||r===0||c===g.width-1||r===g.height-1
    }
    function at(c:number,r:number){
      if(c<0||r<0||c>=g.width||r>=g.height)return g.nodata
      if(edge && perimeter(c,r))
        return boundaryHeight(base.g,base.data,edge.left+c*g.step/base.g.step,edge.top+r*g.step/base.g.step)
      return data[r*g.width+c]
    }
    const coastal=new Uint8Array(data.length)
    for(let r=0;r<g.height;r++)for(let c=0;c<g.width;c++){
      const v=at(c,r)
      if(v===g.nodata||v*g.scale < lowestLevel)continue
      for(let row=Math.max(0,r-1);row<=Math.min(g.height-1,r+1);row++)
        coastal.fill(1,row*g.width+Math.max(0,c-1),row*g.width+Math.min(g.width,c+2))
    }
    for(let row=0;row<g.height-1;row+=stride)for(let col=0;col<g.width-1;col+=stride){
      if(!isFine && window && col>=window.left && col<window.right && row>=window.top && row<window.bottom)continue
      const w=Math.min(stride+1,g.width-col),h=Math.min(stride+1,g.height-row)
      const p:number[]=[],uv:number[]=[],norm:number[]=[],indices:number[]=[]
      const ids=new Int32Array(w*h).fill(-1)
      for(let r=0;r<h;r++)for(let c=0;c<w;c++){
        const i=col+c,j=row+r,v=at(i,j)
        if(v===g.nodata||!coastal[j*g.width+i])continue
        ids[r*w+c]=p.length/3
        let [x,z]=centre(g,i,j)
        if(isFine && perimeter(i,j)){x-=g.step/2;z-=g.step/2}
        p.push(x,v*g.scale,z);uv.push((x+base.g.origin[0]-base.g.west)/(base.g.width*base.g.step),1-(z+base.g.north-base.g.origin[1])/(base.g.height*base.g.step))
        function slope(a:number,b:number){
          if(a===g.nodata && b===g.nodata)return 0
          return ((b===g.nodata?v:b)-(a===g.nodata?v:a))*g.scale/(g.step*(a!==g.nodata && b!==g.nodata?2:1))
        }
        const nx=-slope(at(i-1,j),at(i+1,j)),nz=-slope(at(i,j-1),at(i,j+1))
        const inv=1/Math.sqrt(nx*nx+1+nz*nz)
        norm.push(nx*inv,inv,nz*inv)
      }
      for(let r=0;r<h-1;r++)for(let c=0;c<w-1;c++){
        const k=r*w+c,a=ids[k],b=ids[k+1],d=ids[k+w],e=ids[k+w+1]
        if(a>=0&&d>=0&&b>=0)indices.push(a,d,b)
        if(b>=0&&d>=0&&e>=0)indices.push(b,d,e)
      }
      if(!indices.length)continue
      // At most 97 x 97 vertices per patch, so all indices fit in 16 bits.
      patches.push({col,row,positions:new Float32Array(p),normals:new Float32Array(norm),
        uvs:new Float32Array(uv),indices:new Uint16Array(indices)})
    }
    return patches
}
