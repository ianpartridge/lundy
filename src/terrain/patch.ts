import type {Grid} from './grid'

// Patch coordinates start on existing coarse vertices. Only the perimeter is
// moved off the native pixel centres, onto the neighbouring coarse triangle edges.
export function tileWindow(base: Grid, fine: Grid, stride: number) {
  const left = (fine.west-base.west)/base.step - .5
  const top = (base.north-fine.north)/base.step - .5
  const right = left + (fine.width-1)*fine.step/base.step
  const bottom = top + (fine.height-1)*fine.step/base.step
  if (![left,top].every(v=>Number.isInteger(v/stride)) ||
      (right!==base.width-1 && !Number.isInteger(right/stride)) ||
      (bottom!==base.height-1 && !Number.isInteger(bottom/stride)) ||
      left<0 || top<0 || right>=base.width || bottom>=base.height)
    throw Error('Battery window must meet the island tile boundaries')
  return {left,top,right,bottom}
}

export function boundaryHeight(g:Grid,data:Int16Array,c:number,r:number) {
  // At least one axis is integral along each mesh edge.
  const a=data[Math.floor(r)*g.width+Math.floor(c)]
  const b=data[Math.ceil(r)*g.width+Math.ceil(c)]
  if(a===g.nodata||b===g.nodata)return g.nodata
  return a+(b-a)*Math.max(c%1,r%1)
}
