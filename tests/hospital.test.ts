import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Raycaster,Texture,Vector3} from 'three/webgpu'
import {buildingSite} from '../src/buildings/village.ts'
import type {Site} from '../src/buildings/landmarks.ts'
import {local} from '../src/terrain/grid.ts'

const grid=JSON.parse(readFileSync('public/terrain/manifest.json','utf8'))
const sites:Site[]=JSON.parse(readFileSync('public/landmarks/survey.json','utf8'))
const site=sites.find(s=>s.site==='hospital')!
const {group,clearance}=buildingSite(site,grid,new Texture(),new Texture(),site)
const [x,z]=local(grid,site.west,site.north)
const [nw,ne,se,sw]=site.ruins![0].points.map(([u,v])=>new Vector3(x+u,0,z+v))
function height(a:Vector3,b:Vector3,t:number){
  const point=a.clone().lerp(b,t).addScaledVector(b.clone().sub(a).normalize().cross(new Vector3(0,1,0)),.2)
  return clearance(point.x,point.z)
}

test('hospital south gable rises above the north gable, with a break over the privy',()=>{
  assert(height(se,sw,.34)>133.4)
  assert(height(nw,ne,.46)>132.7)
  assert(height(se,sw,.34)>height(nw,ne,.46))
  assert(height(se,sw,.5)<132)
})

test('hospital retains four open seaward windows with the northern lintel missing',()=>{
  const inward=se.clone().sub(ne).normalize().cross(new Vector3(0,1,0))
  function stone(t:number,y:number){
    const origin=ne.clone().lerp(se,t).setY(y).addScaledVector(inward,-1)
    return new Raycaster(origin,inward,0,1.9).intersectObject(group,true).length>0
  }
  for(const t of [.135,.374,.612,.85]){
    assert(stone(t,130.15))
    assert(!stone(t,131.1))
    assert.equal(stone(t,131.93),t!==.135)
  }
  for(const t of [.25,.5,.75])assert(stone(t,131.1))
})
