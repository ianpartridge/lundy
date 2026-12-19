import {shoreline} from './shore'
import type {TerrainLayer} from '../terrain/island'
import * as T from 'three/webgpu'
import {color,uniform,positionWorld,transformNormalToView,vec3,vec2,mix,texture,smoothstep,cameraPosition,mx_noise_float,sin,cos} from 'three/tsl'
// World-anchored long swell and short cross-wind ripples. Time is supplied by the caller.
export function sea({g,data}:TerrainLayer){
  const field=shoreline(g,data)
  const shore=new T.DataTexture(field.pixels,g.width,g.height,T.RedFormat)
  shore.minFilter=shore.magFilter=T.LinearFilter
  const seconds=uniform(0), strength=uniform(.65)
  const p=positionWorld.xz
  const phase=p.dot(vec2(.092,.067)).add(seconds.mul(.92))
  const noise=mx_noise_float(p.mul(.008))
  const cross=p.dot(vec2(.23,-.14)).sub(seconds.mul(1.53)).add(noise.mul(5))
  const fine=mx_noise_float(p.mul(.21).add(vec2(seconds.mul(.24),0)))
  const nx=cos(phase).mul(.045).add(cos(cross).mul(.048)).add(fine.mul(.12)).mul(strength)
  const nz=sin(cross).mul(.036).add(sin(phase).mul(.041)).mul(strength)
  const mat=new T.MeshStandardNodeMaterial({roughness:.31,metalness:.09})
  const uv=vec2(p.x.add(g.origin[0]-g.west).div(g.width*g.step),p.y.add(g.north-g.origin[1]).div(g.height*g.step))
  const distance=texture(shore,uv).r.mul(48)
  const swell=sin(distance.mul(.63).sub(seconds.mul(1.65)).add(noise.mul(4)))
  const foam=smoothstep(.25,1.6,swell.add(fine.mul(1.2))).mul(smoothstep(1,20,distance).oneMinus())
  const fresnel=cameraPosition.sub(positionWorld).normalize().y.abs().oneMinus().pow(4)
  const water=mix(color('#235463'),color('#477a76'),smoothstep(4,45,distance).oneMinus())
  mat.colorNode=mix(water,color('#b2cdc2'),foam.mul(.43))
  mat.emissiveNode=mix(color('#143b4b'),color('#aabdc0'),fresnel).mul(.75)
  mat.normalNode=transformNormalToView(vec3(nx,1,nz).normalize())
  const mesh=new T.Mesh(new T.PlaneGeometry(100000,100000),mat)
  mesh.rotation.x=-Math.PI/2
  let contour=Infinity
  function setLevel(level:number,settled:boolean){
    mesh.position.y=level
    if(Math.abs(level-contour)>=.2 || (settled&&level!==contour)){
      field.draw(level)
      shore.needsUpdate=true
      contour=level
    }
  }
  setLevel(0,true)
  return {mesh,seconds,strength,setLevel}
}
