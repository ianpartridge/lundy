import * as T from 'three/webgpu'
import {color,uniform,positionWorld,transformNormalToView,vec3,vec2,mix,texture,smoothstep,cameraPosition,mx_noise_float,sin,cos} from 'three/tsl'
// World-anchored long swell and short cross-wind ripples. Time is supplied by the caller.
export async function sea(){
  const shore=await new T.TextureLoader().loadAsync("./terrain/shore.png")
  const seconds=uniform(0), strength=uniform(.65)
  const p=positionWorld.xz
  const phase=p.dot(vec2(.092,.067)).add(seconds.mul(.92))
  const noise=mx_noise_float(p.mul(.008))
  const cross=p.dot(vec2(.23,-.14)).sub(seconds.mul(1.53)).add(noise.mul(5))
  const fine=mx_noise_float(p.mul(.21).add(vec2(seconds.mul(.24),0)))
  const nx=cos(phase).mul(.045).add(cos(cross).mul(.048)).add(fine.mul(.12)).mul(strength)
  const nz=sin(cross).mul(.036).add(sin(phase).mul(.041)).mul(strength)
  const mat=new T.MeshStandardNodeMaterial({roughness:.31,metalness:.09})
  const uv=vec2(p.x.add(1750).div(3500),p.y.negate().add(3000).div(6000))
  const distance=texture(shore,uv).r.mul(128)
  const swell=sin(distance.mul(.63).sub(seconds.mul(1.65)).add(noise.mul(4)))
  const foam=smoothstep(.25,1.6,swell.add(fine.mul(1.2))).mul(smoothstep(1,20,distance).oneMinus())
  const fresnel=cameraPosition.sub(positionWorld).normalize().y.abs().oneMinus().pow(4)
  const water=mix(color('#235463'),color('#477a76'),smoothstep(4,45,distance).oneMinus())
  mat.colorNode=mix(water,color('#b2cdc2'),foam.mul(.43))
  mat.emissiveNode=mix(color('#143b4b'),color('#aabdc0'),fresnel).mul(.75)
  mat.normalNode=transformNormalToView(vec3(nx,1,nz).normalize())
  const mesh=new T.Mesh(new T.PlaneGeometry(100000,100000),mat)
  mesh.rotation.x=-Math.PI/2
  return {mesh,seconds,strength}
}
