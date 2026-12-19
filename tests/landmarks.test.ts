import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Mesh,Texture,Vector3} from 'three/webgpu'
import {buildingSite,villageGeometry} from '../src/buildings/village.ts'
import type {Site} from '../src/buildings/landmarks.ts'
import {local} from '../src/terrain/grid.ts'

const json=(name:string)=>JSON.parse(readFileSync(name,'utf8'))
const grid=json('public/terrain/manifest.json')
const sites:Site[]=json('public/landmarks/survey.json')
const views=json('config/landmarks/views.json')

test('viewpoint names and direct links are unique',()=>{
  const keys=views.flatMap(v=>[v.id,...(v.alias?[v.alias]:[])])
  assert(keys.every(Boolean))
  assert.equal(new Set(keys).size,keys.length)
  assert.equal(new Set(views.map(v=>v.name)).size,views.length)
})

test('each traced site has a distinct viewpoint and every roof fits the atlas',()=>{
  const controls=json('config/landmarks/roofs.json')
  assert.deepEqual(controls.map(c=>c.site),sites.map(s=>s.site))
  for(const s of sites){
    const c=controls.find(c=>c.site===s.site)
    assert(views.some(v=>v.id===s.site),s.site)
    assert.deepEqual(s.parts.map(p=>p.name),(c.roofs??[]).map(r=>r[0]))
    assert.deepEqual((s.ruins??[]).map(p=>p.name),(c.ruins??[]).map(r=>r[0]))
    for(const p of s.parts){
      assert(p.eave>p.ground && p.ground>p.bottom,p.name)
      assert(p.grade?.length===4 && p.grade.flat().every(Number.isFinite),p.name)
    }
    const {roofs}=villageGeometry(s,grid)
    assert(roofs.uvs.every(u=>u>0&&u<1))
    for(let i=0;i<roofs.positions.length;i+=9){
      const [a,b,c]=[0,3,6].map(j=>new Vector3().fromArray(roofs.positions,i+j))
      assert(b.sub(a).cross(c.sub(a)).y>0,s.site)
    }
  }
})

test('landmark geometry is finite, including roofless ruins, and tower clearance survives massing mode',()=>{
  const stone=new Texture(),map=new Texture()
  for(const site of sites){
    const {group,facades,clearance}=buildingSite(site,grid,map,stone,site)
    const bounds=new Box3().setFromObject(group)
    assert(!bounds.isEmpty(),site.site)
    assert((site.site==='landing'?bounds.min.y===-6:bounds.min.y>0) && bounds.max.y<180,site.site)
    group.traverse(mesh=>{
      if(!(mesh instanceof Mesh))return
      const {normal,position,uv}=mesh.geometry.attributes
      assert(position.array.every(Number.isFinite),site.site)
      assert(!uv||uv.array.every(Number.isFinite),site.site)
      const n=new Vector3()
      for(let j=0;j<normal.count;j+=3)assert(n.fromBufferAttribute(normal,j).lengthSq()>.99,site.site+' triangle '+j/3)
    })
    facades.visible=false
    if(site.site==='landing'){
      const height=(e:number,n:number)=>clearance(...local(grid,e,n))
      assert(Math.abs(height(214509,143775)-5.8)<.05)
      assert(Math.abs(height(214511,143832)-1.1)<.05)
      assert.equal(height(214520,143775),0)
    }
    if(site.light){
      const {e,n,h,ground,observed}=site.light
      assert(Math.abs(ground+h-observed)<2,site.site)
      const [x,z]=local(grid,e,n)
      assert(Math.abs(clearance(x+.1,z)-(ground+h))<.5,site.site)
    }
    assert.equal(clearance(bounds.max.x+10,bounds.max.z+10),0)
    group.traverse(mesh=>{if(mesh instanceof Mesh){mesh.geometry.dispose();mesh.material.dispose()}})
  }
  stone.dispose();map.dispose()
})
