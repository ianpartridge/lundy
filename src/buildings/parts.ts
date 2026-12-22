import {stoneyParts} from './stoneycroft.ts'
import {castlePart} from './castle.ts'
import {churchPart} from './church.ts'
import {radioParts} from './radio.ts'
import {stJohnsPart} from './st-johns.ts'
import type {Part,Survey} from './village.ts'

// Keep roof geometry, façade coordinates and clearance in the same frame.
// The original survey stays intact, including its labels.
export function modelParts(p:Part):Part|Part[]{
  // The two main ridges are clearer in the gable photographs than in the roof samples.
  if(p.name==='Tavern')return {...p,rise:1.74}
  if(p.name.startsWith('Stoneycroft'))return stoneyParts(p)
  // The corrugated edge projects over the east window, with the flue uphill.
  if(p.name==='Time hut'){
    const [a,b,c,d]=p.points,g=p.grade
    return {...p,points:[c,d,a,b],grade:g&&[g[2],g[3],g[0],g[1]]}
  }
  // The cross wings and Yard hut have two pitches in the 2023 orthophoto.
  if(p.name==='Upper east extension'||p.name==='Upper south extension'||p.name==='Yard hut'){
    return {...p,kind:'gable',rise:p.observed===undefined?p.rise:p.observed-p.eave}
  }
  // The last six bays turn at the end of the Quarters. Use the Long range
  // east gable for their shared seam (survey parts 13 and 15).
  if(p.name==='Range corner'){
    const [a,b,c]=p.points
    return {...p,eave:124.04,rise:1.56,points:[a,b,c,[91.875,238.5]]}
  }
  // The Barn link has a short ridge parallel to the road.
  if(p.name==='Barn link'){
    const [a,b,c,d]=p.points,g=p.grade
    return {...p,points:[d,a,b,c],grade:g&&[g[3],g[0],g[1],g[2]]}
  }
  // Old School kitchen falls south from the north edge (a,b) at the cabin.
  if(p.name==='Lane cottage return')return {...p,kind:'lean',rise:.76}
  if(p.name==='Lower road house')return {...p,kind:'lean',rise:.57}
  if(p.name==='Lower road wing')return {...p,eave:p.ground+2.53,rise:1.97}
  if(p.name==='Radio Room')return radioParts(p)
  if(p.name==='Lane shed'||p.name==='Lane shed annex')return stJohnsPart(p)
  if(p.name.startsWith('Keep '))return castlePart(p)
  return churchPart(p)
}

type Point=Part['points'][number]

// Fit adjoining outlines in the local survey frame. All three receiving
// walls run roughly east–west. Lap by 3 cm so the meshes meet at all zooms.
export function siteParts(survey:Survey):(Part & {apron?:Point[]})[]{
  const parts=survey.parts.flatMap(modelParts)
  const byName=new Map(parts.map(p=>[p.name,p]))
  function meet([x]:Point,[u,v]:Point,[w,z]:Point,lap:number):Point{
    return [x,v+(x-u)*(z-v)/(w-u)+lap]
  }
  return parts.map(p=>{
    const [a,b,c,d]=p.points
    if(p.name==='North link'){
      const house=byName.get('North keepers')
      if(house){
        const [l,r]=house.points
        // Keep the west corner over its survey mark. Continue the east
        // wall along its slope so the extension covers the full opening.
        const slope=(b[0]-c[0])/(b[1]-c[1])
        const dz=(meet(b,l,r,.03)[1]-b[1])/(1-slope*(r[1]-l[1])/(r[0]-l[0]))
        const east:Point=[b[0]+slope*dz,b[1]+dz]
        return {...p,points:[meet(a,l,r,.03),east,c,d]}
      }
    }
    if(p.name==='Castle cottage'){
      // Leave the sheet pitch, lights and flue in their measured positions.
      const keep=byName.get('Keep north')
      if(keep){
        const [l,r]=keep.points
        return {...p,apron:[meet(a,l,r,.03),meet(b,l,r,.03)]}
      }
    }
    if(p.name==='Farm west'||p.name==='Farm east'){
      const cross=byName.get('Farm cross range')
      if(cross){
        const [,,r,l]=cross.points
        return {...p,points:[meet(a,l,r,-.03),b,c,meet(d,l,r,-.03)]}
      }
    }
    return p
  })
}
