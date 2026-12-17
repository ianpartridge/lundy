// Native LiDAR patches contain 96 one-metre intervals. A tile has a
// 960-pixel interior and 32 texels of overlap on each side.
export interface Patch {x:number;y:number;minLevel:number}
export function photoKey(patch:Patch,level:number){
  const scale=2**level
  return [level,Math.floor(patch.x/scale),Math.floor(patch.y/scale)].join('-')
}
export function photoTransform(key:string,west:number,top:number){
  const [level,x,y]=key.split('-').map(Number)
  const scale=2**level
  const side=102.4*scale
  return {left:west+2+x*96*scale-3.2*scale,top:top+2+y*96*scale-3.2*scale,side}
}
export function photoLevel(distance:number,pixelsPerRadian:number,minLevel:number){
  // Choose texels close to one screen pixel, with some room for zooming.
  return Math.max(minLevel,Math.ceil(Math.log2(Math.max(1,distance/(.14*pixelsPerRadian)))))
}
