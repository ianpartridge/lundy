import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Raycaster,Texture,Vector3} from 'three/webgpu'
import {buildingSite} from '../src/buildings/village.ts'
import type {Site} from '../src/buildings/landmarks.ts'
import {local} from '../src/terrain/grid.ts'

const grid=JSON.parse(readFileSync('public/terrain/manifest.json','utf8'))
const sites:Site[]=JSON.parse(readFileSync('public/landmarks/survey.json','utf8'))
const site=sites.find(s=>s.site==='quarter')!
const {group,clearance}=buildingSite(site,grid,new Texture(),new Texture(),site)
const [x,z]=local(grid,site.west,site.north)
const [nw,ne,se,sw]=site.ruins!.find(r=>r.name==='Quarter Wall yard')!.points.map(([u,v])=>new Vector3(x+u,0,z+v))

test('Quarter Wall preserves the broken gable crests at both ends of the east range',()=>{
  for(const [a,b] of [[nw,ne],[sw,se]]){
    const height=(t:number)=>{
      const p=a.clone().lerp(b,t)
      return clearance(p.x,p.z)
    }
    assert(height(.34)>128)
    assert(height(.81)>127.65)
    assert(height(.57)<127.5)
  }
})

test('Quarter Wall retains open east windows, sills and door heads in both end cottages',()=>{
  const inward=se.clone().sub(ne).normalize().cross(new Vector3(0,1,0))
  function stone(t:number,y:number){
    const origin=ne.clone().lerp(se,t).setY(y).addScaledVector(inward,-1)
    return new Raycaster(origin,inward,0,1.9).intersectObject(group,true).length>0
  }
  for(const start of [0,2/3]){
    for(const t of [.067,1/6,.266]){
      assert.equal(stone(start+t,124.86),t!==1/6)
      assert(!stone(start+t,125.68))
      assert(stone(start+t,126.51))
    }
  }
})
