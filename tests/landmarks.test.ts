import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Mesh,Raycaster,Texture,Vector3} from 'three/webgpu'
import {buildingSite,loadBuildings,villageGeometry} from '../src/buildings/village.ts'
import type {Site} from '../src/buildings/landmarks.ts'
import {facadeGeometry} from '../src/buildings/facades.ts'
import {siteParts} from '../src/buildings/parts.ts'
import {rearDrop} from '../src/buildings/cottage-roofs.ts'
import {local} from '../src/terrain/grid.ts'

const json=(name:string)=>JSON.parse(readFileSync(name,'utf8'))
const grid=json('public/terrain/manifest.json')
const sites:Site[]=json('public/landmarks/survey.json')
const views=json('config/landmarks/views.json')

test('viewpoint names and direct links are unique',()=>{
  const keys=views.flatMap(v=>[v.id,...(v.alias?[v.alias]:[]),...(v.legacyLinks??[])])
  assert(keys.every(Boolean))
  assert.equal(new Set(keys).size,keys.length)
  assert.equal(new Set(views.map(v=>v.name)).size,views.length)
})

test('each traced site has a distinct viewpoint and valid roof geometry',()=>{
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
    assert.equal(roofs.rgb.length,roofs.xyz.length)
    for(let i=0;i<roofs.xyz.length;i+=9){
      const [a,b,c]=[0,3,6].map(j=>new Vector3().fromArray(roofs.xyz,i+j))
      assert(b.sub(a).cross(c.sub(a)).y>0,s.site)
    }
  }
})

test('landmark geometry is finite, including roofless ruins, and tower clearance survives massing mode',()=>{
  const stone=new Texture()
  for(const site of sites){
    const {group,facades,clearance}=buildingSite(site,grid,stone,site)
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
  stone.dispose()
})

test('Battery retains open rooms, vaulted magazine and raised central chimney',()=>{
  const site=sites.find(s=>s.site==='fog')!
  const {clearance}=buildingSite(site,grid,new Texture(),site)
  const height=(e:number,s:number)=>clearance(...local(grid,site.west+e,site.north-s))
  const within=(y:number,lo:number,hi:number)=>assert(y>=lo&&y<=hi,`${y} outside ${lo}–${hi}`)
  within(height(26.9,51.2),46,47) // gun room floor
  within(height(40.5,40.1),55,55.5) // magazine ridge
  within(height(43.1,39.5),52,53) // uncovered privy
  assert.equal(height(64.5,34.5),0) // open west cottage above bare terrain
  within(height(67.67,35.04),64.8,65.2)
})

test('Tibbetts keeps its wider north end, central stack and open east path in massing mode',()=>{
  const site=sites.find(s=>s.site==='tibbetts')!
  const {clearance,facades}=buildingSite(site,grid,new Texture(),site)
  facades.visible=false
  const height=(e:number,s:number)=>clearance(...local(grid,site.west+e,site.north-s))
  for(const [e,s] of [[20.3,18.1],[26,19.4]])assert(height(e,s)>139)
  for(const [e,s] of [[19.3,22.1],[25,23.3]])assert.equal(height(e,s),0)
  assert(height(22.05,20.82)>140)
  assert.equal(height(33.44,23.9),0)
  assert(height(33.75,21.45)>136)
})

test('Oldenburg follows the tide while the jetty stays fixed',()=>{
  const landing=sites.find(s=>s.site==='landing')!
  const {group,setLevel,clearance}=buildingSite(landing,grid,new Texture(),landing)
  const hull=group.getObjectByName('MS Oldenburg')!
  const centre=local(grid,214502,143809)
  const deck=clearance(...centre)
  assert(deck>5)
  for(const level of [-2.5,5,0]){
    setLevel!(level)
    assert(Math.abs(new Box3().setFromObject(hull).min.y-level+1.65)<.001)
    assert(Math.abs(clearance(...centre)-deck-level)<.001)
    assert(Math.abs(clearance(...local(grid,214509,143775))-5.8)<.05)
  }
})

test('quarry ruins retain the northwest hospital door, southern privy and collapsed centre of the cottages',()=>{
  function probe(name:string){
    const site=sites.find(s=>s.site===name)!
    const {clearance}=buildingSite(site,grid,new Texture(),site)
    return (e:number,s:number)=>clearance(...local(grid,site.west+e,site.north-s))
  }
  const hospital=probe('hospital')
  assert.equal(hospital(28.4,4.1),0)
  assert(hospital(31,4.27)>131)
  assert(hospital(29.6,17.2)>131)
  assert.equal(hospital(26.2,13),0)
  const cottages=probe('quarter')
  assert.equal(cottages(59,77),0)
  assert(cottages(59.7,64)>124)
  assert(cottages(58.4,89)>124)
})

test('Stoneycroft slate ridge tracks the revised gable and retains the surveyed eaves',()=>{
  const site=sites.find(s=>s.site==='stoney')!
  const part=site.parts.find(p=>p.name==='Stoneycroft')!
  const {roofs}=villageGeometry(site,grid)
  const heights=roofs.xyz.filter((_,i)=>i%3===1)
  assert(Math.abs(Math.max(...heights)-part.eave-1.55)<.001)
  assert(heights.includes(part.eave))
})

test('Stoneycroft shares a valley and the east door steps back under one lean-to plane',()=>{
  const site=sites.find(s=>s.site==='stoney')!
  const [main,rear,bath,lobby]=siteParts(site)
  assert.deepEqual(main.points.slice(2),site.parts[0].points.slice(2))
  assert.deepEqual(main.points.slice(0,2),[rear.points[1],rear.points[0]])
  assert(Math.abs(main.eave-rear.eave-rear.rise+rearDrop)<1e-6)
  assert.deepEqual(bath.points[0],lobby.points[1])
  const width=(p:typeof bath)=>Math.hypot(p.points[2][0]-p.points[1][0],p.points[2][1]-p.points[1][1])
  assert(Math.abs(width(bath)-width(lobby)-.85)<.02)
  assert(Math.abs(bath.eave+bath.rise-lobby.eave-lobby.rise)<1e-6)
  assert(Math.abs(bath.rise/width(bath)-lobby.rise/width(lobby))<1e-6)
})

test('Stoneycroft has deep front reveals, a west twin sash and two north kitchen windows',()=>{
  const site=sites.find(s=>s.site==='stoney')!
  const [main,rear]=siteParts(site)
  const mesh=facadeGeometry(site,grid,site)
  const [west,north]=local(grid,site.west,site.north)
  function projection(p:typeof main,side:number,u:number,y:number){
    const point=(i:number)=>new Vector3(west+p.points[i][0],p.ground+y,north+p.points[i][1])
    const a=point((side+1)%4),b=point(side)
    const outward=b.clone().sub(a).normalize().cross(new Vector3(0,1,0))
    const start=a.lerp(b,u).addScaledVector(outward,1)
    return 1-new Raycaster(start,outward.negate()).intersectObject(mesh)[0].distance
  }
  for(const u of [.22,.78])assert(projection(main,2,u,1.5)<-.1)
  assert(projection(main,2,.5,1.5)<-.28)
  assert(projection(main,3,.5,1.5)<.02)
  assert(projection(rear,1,.5,1.5)>.04)
  for(const u of [.10,.38])assert(projection(rear,2,u,1.4)>.04)
  assert(projection(rear,2,.79,1.4)<.02)
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('Stoneycroft has only one visible surface across the recessed threshold',()=>{
  const site=sites.find(s=>s.site==='stoney')!
  const [main]=siteParts(site)
  const [west,north]=local(grid,site.west,site.north)
  const [eastEnd,westEnd]=main.points.slice(2).map(([x,z])=>new Vector3(west+x,main.ground+1,north+z))
  const along=eastEnd.clone().sub(westEnd).normalize()
  const outward=along.clone().cross(new Vector3(0,1,0))
  const centre=westEnd.lerp(eastEnd,.5)
  const mesh=facadeGeometry(site,grid,site)
  for(const depth of [-.27,-.13,.18]){
    const origin=centre.clone().addScaledVector(outward,depth)
    const hits=new Raycaster(origin,new Vector3(0,-1,0)).intersectObject(mesh)
    assert.equal(hits.filter(hit=>hit.distance<hits[0].distance+.001).length,1)
  }
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('North lantern has a dome while South retains a flat platform beside its ventilator',()=>{
  for(const name of ['north','south']){
    const site=sites.find(s=>s.site===name)!
    const {e,n,h,ground}=site.light!
    const [x,z]=local(grid,e,n)
    const {group,clearance}=buildingSite(site,grid,new Texture(),site)
    const inner=clearance(x+1,z),outer=clearance(x+1.93,z)
    assert(inner>ground+h-3 && outer>ground+h-3)
    if(name==='north')assert(inner-outer>.3)
    else assert(Math.abs(inner-outer)<.08)
    group.traverse(mesh=>{if(mesh instanceof Mesh){mesh.geometry.dispose();mesh.material.dispose()}})
  }
})

test('Timekeeper’s Hut roof falls towards the east window',()=>{
  const site=sites.find(s=>s.site==='timehut')!
  const {roofs}=villageGeometry(site,grid)
  const xs=roofs.xyz.filter((_,i)=>i%3===0)
  const mid=(Math.min(...xs)+Math.max(...xs))/2
  const part=site.parts[0]
  for(let i=0;i<roofs.xyz.length;i+=3){
    const height=part.eave+(roofs.xyz[i]<mid?part.rise:0)
    assert(Math.abs(roofs.xyz[i+1]-height)<.001)
  }
})

test('each light station roof covers its own surveyed deck, ramp or pitches',()=>{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const id of ['north','south','old']){
    const site=sites.find(s=>s.site===id)!
    const [west,north]=local(grid,site.west,site.north)
    for(const part of site.parts){
      const section={...site,parts:[part]}
      const base=villageGeometry(section,grid).roofs.finish()
      const finish=facadeGeometry(section,grid,section)
      const [a,b,c,d]=part.points.map(([x,z])=>new Vector3(west+x,200,north+z))
      // Include the hip and both sides of the reversed North link. Allow
      // higher hits on equipment, but require a continuous surface beneath.
      for(const u of [.09,.28,.54,.79,.93])for(const v of [.12,.36,.63,.89]){
        ray.ray.origin.copy(a).lerp(b,u).lerp(d.clone().lerp(c,u),v)
        const h=ray.intersectObject(base)[0].point.y
        assert(ray.intersectObject(finish).some(({point})=>point.y>h+.01&&point.y<h+.3),
          part.name+' at '+u+','+v)
      }
      for(const mesh of [base,finish]){
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  }
})

test('The Ugly has an open path side, a sheltered interior and a solid roof in both modes',()=>{
  const site=sites.find(s=>s.site==='ugly')!
  const {group,facades,clearance}=buildingSite(site,grid,new Texture(),site)
  const [x,z]=local(grid,site.west,site.north)
  const outward=new Vector3(.66144,0,-.75).normalize()
  const ray=new Raycaster(new Vector3(x,91.1,z).addScaledVector(outward,1),outward.clone().negate())
  for(const detailed of [false,true]){
    facades.visible=detailed
    const hit=ray.intersectObjects(group.children.filter(c=>c.visible))[0]
    assert(hit.distance>2.8&&hit.distance<3.2)
    const roof=clearance(x-outward.x,z-outward.z)
    assert(roof>91.6&&roof<91.8)
    assert.equal(clearance(x+outward.x,z+outward.z),0)
  }
})

test('survey requests revalidate and an older survey leaves the hillside intact',async t=>{
  let landmarks=sites.filter(s=>s.site!=='ugly')
  t.mock.method(globalThis,'fetch',async (url:string,options:RequestInit)=>{
    assert.equal(options.cache,'no-cache')
    return Response.json(url==='./landmarks/survey.json'?landmarks:json('public/village/survey.json'))
  })
  const previous=await loadBuildings(grid)
  assert.equal(previous.hasShelter,false)
  landmarks=sites
  const current=await loadBuildings(grid)
  assert.equal(current.hasShelter,true)
  assert(current.clearance(...local(grid,213980,144123))>91)
})
