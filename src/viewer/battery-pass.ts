import {Vector3,type PerspectiveCamera} from 'three/webgpu'

/** Six seconds of level lateral flight, centred on the original Battery view. */
export function batteryPass(camera:PerspectiveCamera,target:Vector3) {
  const middle=camera.position.clone()
  const direction=target.clone().sub(middle)
  const track=new Vector3(-direction.z,0,direction.x).normalize()
  return (seconds:number)=>{
    if(!Number.isFinite(seconds)||seconds<0||seconds>6)throw Error('Battery pass time outside 0–6 seconds')
    camera.position.copy(middle).addScaledVector(track,(seconds-3)*6)
    camera.lookAt(target)
  }
}
