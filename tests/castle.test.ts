import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Texture,Vector3,Raycaster} from 'three/webgpu'
import {buildingSite} from '../src/buildings/village.ts'
import type {Site} from '../src/buildings/landmarks.ts'
import {local} from '../src/terrain/grid.ts'

const json=(path:string)=>JSON.parse(readFileSync(path,'utf8'))
const grid=json('public/terrain/manifest.json')
const castle:Site=json('public/landmarks/survey.json').find((s:Site)=>s.site==='castle')
const {group,clearance,facades}=buildingSite(castle,grid,new Texture(),new Texture(),castle)
const east=castle.parts.find(p=>p.name==='Keep east')!
const [a,b,c,d]=east.points.map(([e,s])=>{
  const [x,z]=local(grid,castle.west+e,castle.north-s)
  return new Vector3(x,0,z)
})

test('Marisco Castle east tower steps out twice and rises above its shoulders',()=>{
  const at=(along:number,out:number)=>{
    const axis=a.clone().sub(b).normalize()
    const normal=axis.clone().cross(new Vector3(0,1,0))
    const pt=a.clone().lerp(b,.5).addScaledVector(axis,along).addScaledVector(normal,out)
    return clearance(pt.x,pt.z)
  }
  assert(at(0,2.8)>106)
  assert(at(-3.6,1)>105)
  assert(at(-3.6,1.7)===0)
  assert(at(-5.75,1)===0)
})

test('Keep East door and both casements are visible from the courtyard',()=>{
  const axis=c.clone().sub(d).normalize()
  const normal=axis.clone().cross(new Vector3(0,1,0))
  const eye=d.clone().addScaledVector(axis,8).addScaledVector(normal,4.5).setY(99.45)
  for(const offset of [-1.34,0,1.34]){
    const to=d.clone().addScaledVector(axis,8+offset).setY(99.51)
    const ray=new Raycaster(eye,to.clone().sub(eye).normalize())
    const hit=ray.intersectObject(group,true)[0]
    assert(hit&&hit.object.parent===facades)
    assert(hit.point.distanceTo(to)<.2)
  }
})

test('Castle Cottage roof sheet follows both survey triangles and its metal flue is seated',()=>{
  const hut=castle.parts.find(p=>p.name==='Castle cottage')!
  const [a,b,c,d]=hut.points.map(([e,s],j)=>{
    const [x,z]=local(grid,castle.west+e,castle.north-s)
    return new Vector3(x,hut.eave+(j<2?hut.rise:0),z)
  })
  function height(point:Vector3){
    const ray=new Raycaster(point.clone().setY(130),new Vector3(0,-1,0))
    return ray.intersectObject(facades,true)[0].point.y
  }
  for(const point of [a.clone().lerp(b,.53).lerp(c,.32),c.clone().lerp(d,.63).lerp(a,.23)]){
    const dy=height(point)-point.y
    assert(dy>.02&&dy<.09,'sheet and corrugation should face upwards and clear the survey roof')
  }
  const foot=d.clone().lerp(a,.81).addScaledVector(c.clone().sub(d),.18)
  assert(Math.abs(height(foot)-foot.y-.9)<.01)
})
