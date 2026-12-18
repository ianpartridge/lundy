import * as T from 'three/webgpu'

type V=T.Vector3

// Unindexed, flat-shaded details share a single draw call. Each elevation is
// expressed left to right as seen from outside, with heights in metres.
export class Detail {
  xyz:number[]=[]
  rgb:number[]=[]
  colour=new T.Color()
  tri(a:V,b:V,c:V,tint:number){
    this.colour.setHex(tint)
    for(const v of [a,b,c]){
      this.xyz.push(v.x,v.y,v.z)
      this.rgb.push(this.colour.r,this.colour.g,this.colour.b)
    }
  }
  quad(a:V,b:V,c:V,d:V,tint:number){
    this.tri(a,b,c,tint);this.tri(a,c,d,tint)
  }
  finish(){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geom.computeVertexNormals()
    return new T.Mesh(geom,new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.8}))
  }
}
