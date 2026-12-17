import * as T from 'three/webgpu'
import {texture,positionWorld,normalWorld,mix,mx_noise_float,smoothstep,color,vec3,abs} from 'three/tsl'
import {centre,cell,type Grid} from './grid'
import {islandDetail,type TerrainLayer} from './island'
import {tileWindow,boundaryHeight} from './patch'
const stride=96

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
  const grain=mx_noise_float(p.mul(2.3)).mul(.14)
  const joints=abs(mx_noise_float(p.mul(vec3(.14,.28,.09)))).smoothstep(.018,.13)
  const grainMix=mx_noise_float(p.mul(.18)).mul(.34).add(grain).add(.55)
  const stone=mix(color('#57595a'),color('#ada395'),grainMix).mul(joints.mul(.32).add(.68))
  const surveyColor=mix(texture(tex).rgb,stone,rockWeight.mul(.89))
  mat.colorNode=surveyColor
  const group=new T.Group()
  const overview=new Map<string,T.Object3D>()
  function addTiles(layer:TerrainLayer,isFine:boolean,dest=group){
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
      if(v===g.nodata||v*g.scale < -1.2)continue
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
        const n=new T.Vector3(-slope(at(i-1,j),at(i+1,j)),1,-slope(at(i,j-1),at(i,j+1))).normalize()
        norm.push(n.x,n.y,n.z)
      }
      for(let r=0;r<h-1;r++)for(let c=0;c<w-1;c++){
        const k=r*w+c,a=ids[k],b=ids[k+1],d=ids[k+w],e=ids[k+w+1]
        if(a>=0&&d>=0&&b>=0)indices.push(a,d,b)
        if(b>=0&&d>=0&&e>=0)indices.push(b,d,e)
      }
      if(!indices.length)continue
      const geom=new T.BufferGeometry()
      geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
      geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(indices)
      const mesh=new T.Mesh(geom,mat)
      dest.add(mesh)
      if(!isFine)overview.set(col+','+row,mesh)
    }
  }
  addTiles(base,false)
  if(fine)addTiles(fine,true)
  const detail=mode==='island' && base.g.file==='height-2efc052debfd.bin'
    ? await islandDetail(base,group,overview,layer=>{
      const meshes=new T.Group()
      addTiles(layer,true,meshes)
      return meshes
    }):null
  function sample(layer:typeof base,x:number,z:number){
    const v=layer.data[cell(layer.g,x,z)]
    return v===undefined||v===layer.g.nodata?0:v*layer.g.scale
  }
  const baseGround=(x:number,z:number)=>sample(base,x,z)
  function ground(x:number,z:number){
    if(fine){
      const i=cell(fine.g,x,z)
      if(i>=0 && i%fine.g.width<fine.g.width-1 && Math.floor(i/fine.g.width)<fine.g.height-1)
        return sample(fine,x,z)
    }
    return detail?.height(x,z)??baseGround(x,z)
  }
  return {detail,group,ground,baseGround,g:base.g,mat,surveyColor,nativeBattery:!!fine}
}
