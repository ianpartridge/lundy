export interface Grid {
  step:number; width:number; height:number; origin:[number,number]; west:number; north:number;
  nodata:number; scale:number; file:string; maxM:number
}
export const local=(g:Grid,e:number,n:number):[number,number]=>[e-g.origin[0],g.origin[1]-n]
export function centre(g:Grid,c:number,r:number) {
  return local(g,g.west+(c+.5)*g.step,g.north-(r+.5)*g.step)
}
export function cell(g:Grid,x:number,z:number) {
  const c=Math.floor((x+g.origin[0]-g.west)/g.step)
  const r=Math.floor((g.north-g.origin[1]+z)/g.step)
  return c<0||r<0||c>=g.width||r>=g.height ? -1 : r*g.width+c
}
