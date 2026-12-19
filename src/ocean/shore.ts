import type {Grid} from '../terrain/grid'
import {lowestLevel,highestLevel} from './tides.ts'

// Only cells with a lower neighbour can border water. Stamp a distance ramp
// around those on the current contour, in north-to-south survey order.
export function shoreline(g:Grid,data:Int16Array){
  const {width:w,height:h,step,scale,nodata}=g
  const candidates:number[]=[]
  for(let i=0;i<data.length;i++){
    if(data[i]===nodata||data[i]*scale<lowestLevel)continue
    const x=i%w
    const low=Math.min(x?data[i-1]:nodata,x<w-1?data[i+1]:nodata,
      data[i-w]??nodata,data[i+w]??nodata)
    if(low<data[i]&&low*scale<highestLevel)candidates.push(i,low)
  }
  const pixels=new Uint8Array(data.length)
  const radius=Math.ceil(48/step),side=2*radius+1
  const ramp=Uint8Array.from({length:side*side},(_,i)=>
    Math.min(255,Math.round(Math.hypot(i%side-radius,Math.floor(i/side)-radius)*step*255/48)))
  function draw(level:number){
    pixels.fill(255)
    for(let k=0;k<candidates.length;k+=2){
      const i=candidates[k]
      if(data[i]*scale<level||candidates[k+1]*scale>=level)continue
      const cx=i%w,cy=Math.floor(i/w)
      for(let y=Math.max(0,cy-radius);y<=Math.min(h-1,cy+radius);y++){
        const offset=(y-cy+radius)*side+radius-cx
        for(let x=Math.max(0,cx-radius);x<=Math.min(w-1,cx+radius);x++){
          const j=y*w+x
          pixels[j]=Math.min(pixels[j],ramp[offset+x])
        }
      }
    }
  }
  return {pixels,draw}
}
