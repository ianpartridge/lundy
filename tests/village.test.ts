import {modelParts} from '../src/buildings/parts.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildingSite,villageGeometry} from '../src/buildings/village.ts'
import {local} from '../src/terrain/grid.ts'
import {DataTexture,Mesh,Raycaster,Texture,Vector3} from 'three/webgpu'

const json=(name:string)=>JSON.parse(readFileSync(name,'utf8'))
const grid=json('public/terrain/manifest.json')
const survey=json('public/village/survey.json')
const {walls,roofs}=villageGeometry(survey,grid)

test('all traced village sections have surveyed heights and finite footprints',()=>{
  const names=new Set(json('config/village/roofs.json').panels.flatMap((p:any)=>p.roofs.map((r:any)=>r[0])))
  assert.equal(names.size,63)
  for(const p of survey.parts){
    assert(names.delete(p.name),p.name)
    assert(p.bottom<p.ground && p.ground<p.eave && p.rise>=0 && p.samples>=4,p.name)
    for(const [x,z] of p.points){
      assert(Number.isFinite(x)&&Number.isFinite(z))
    }
  }
  assert.equal(names.size,0)
})

test('roof triangles face upwards, all wall triangles are vertical and non-degenerate',()=>{
  assert.equal(walls.positions.length*2,walls.uvs.length*3)
  assert(walls.uvs.every(Number.isFinite))
  assert.equal(roofs.xyz.length,roofs.rgb.length)
  for(const positions of [roofs.xyz,walls.positions]){
    assert.equal(positions.length%9,0)
    assert(positions.every(Number.isFinite))
    for(let i=0;i<positions.length;i+=9){
      const [a,b,c]=[0,3,6].map(offset=>new Vector3().fromArray(positions,i+offset))
      const n=b.sub(a).cross(c.sub(a))
      assert(n.length()>1e-6)
      assert(positions===roofs.xyz ? n.y>0 : Math.abs(n.y)<1e-6)
    }
  }
})

test('tower and tavern are anchored to the viewer grid and elevations',()=>{
  const highest=(x:number,z:number,r:number)=>{
    let h=-Infinity
    for(let i=0;i<roofs.xyz.length;i+=3){
      const [a,b,c]=roofs.xyz.slice(i,i+3)
      if(Math.hypot(a-x,c-z)<r)h=Math.max(b,h)
    }
    return h
  }
  assert(Math.abs(highest(-8,1945,12)-120)<1)
  assert(Math.abs(highest(34,2049,15)-135)<1.5)
})

import {facadeGeometry} from '../src/buildings/facades.ts'

test('wall grades cover each edge and façade triangles are finite and non-degenerate',()=>{
  for(const part of survey.parts){
    assert.equal(part.grade.length,4)
    for(const samples of part.grade){
      assert(samples.length>=3 && samples.every(Number.isFinite),part.name)
    }
  }
  const mesh=facadeGeometry(survey,grid)
  const {position,normal,color}=mesh.geometry.attributes
  assert(position.count>0 && position.count===color.count)
  assert(position.array.every(Number.isFinite))
  const n=new Vector3()
  for(let i=0;i<normal.count;i+=3)assert(n.fromBufferAttribute(normal,i).lengthSq()>.99)
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('St Helen’s stair rises above the tower and the vestry porch falls away from the vestry',()=>{
  const roof=(name:string)=>{
    const parts=survey.parts.filter((p:{name:string})=>p.name===name)
    const {roofs}=villageGeometry({...survey,parts},grid)
    return roofs.xyz.filter((_,i)=>i%3===1)
  }
  assert(Math.max(...roof('Tower stair'))>Math.max(...roof('Church tower')))
  const porch=roof('Vestry porch')
  assert.equal(porch.length,6)
  assert(porch[0]>porch[1] && porch[1]===porch[2] && porch[0]===porch[4])
})

test('roundhouse rises to the observed peak and the Millcombe bank roof falls towards the yard',()=>{
  const heights=(name:string)=>{
    const part=survey.parts.find((p:{name:string})=>p.name===name)
    const {roofs}=villageGeometry({...survey,parts:[part]},grid)
    return {part,ys:roofs.xyz.filter((_,i)=>i%3===1)}
  }
  const round=heights('Roundhouse')
  assert.equal(Math.max(...round.ys),round.part.observed)
  assert.equal(Math.min(...round.ys),round.part.eave)
  assert(round.part.observed>round.part.eave)
  const {part,ys}=heights('Eastern bank range')
  assert.deepEqual(ys.map(y=>y-part.eave>.01),[true,false,true,true,false,false])
})

test('St John’s roof falls east while grades follow their original survey corners',()=>{
  const p=survey.parts.find((p:any)=>p.name==='Lane shed')
  const original=structuredClone(p)
  const [roof]=[p].flatMap(modelParts)
  assert.equal(roof.kind,'lean')
  assert.deepEqual(roof.points,[2,3,0,1].map(i=>original.points[i]))
  assert.deepEqual(roof.grade,[2,3,0,1].map(i=>original.grade[i]))
  assert.deepEqual(p,original)
})

test('Radio Room has a lower, recessed north bay with a shared rear junction',()=>{
  const p=survey.parts.find((p:any)=>p.name==='Radio Room')
  const [south,north]=[p].flatMap(modelParts)
  assert.equal(south.kind,'gable')
  assert.equal(north.kind,'gable')
  assert.deepEqual(south.points[3],north.points[2])
  assert(north.eave+north.rise<south.eave+south.rise)
  assert(south.points[0][0]-north.points[1][0]>.4)
})

test('Old School kitchen roof slopes from the main building down to the south windows',()=>{
  const kitchen=survey.parts.find((p:any)=>p.name==='Lane cottage return')
  const {roofs}=villageGeometry({...survey,parts:[kitchen]},grid)
  const heights=roofs.xyz.filter((_,i)=>i%3===1)
  const northings=roofs.xyz.filter((_,i)=>i%3===2)
  const middle=(Math.min(...northings)+Math.max(...northings))/2
  assert.equal(heights.length,6)
  for(const [i,y] of heights.entries()){
    assert(Math.abs(y-kitchen.eave-(northings[i]<middle ? .76 : 0))<.001)
  }
})

test('Old House has inset central bays on the east and west elevations',()=>{
  const part=survey.parts.find((p:any)=>p.name==='Old House')
  const {walls}=villageGeometry({...survey,parts:[part]},grid)
  for(const i of [0,2]){
    const [x,z]=part.points[i], [u,v]=part.points[i+1]
    const length=Math.hypot(u-x,v-z)
    const offsets=new Set<number>()
    for(let j=0;j<walls.positions.length;j+=3){
      const dx=walls.positions[j]+grid.origin[0]-survey.west-x
      const dz=walls.positions[j+2]-grid.origin[1]+survey.north-z
      const along=(dx*(u-x)+dz*(v-z))/(length*length)
      const depth=((u-x)*dz-(v-z)*dx)/length
      if(Math.abs(depth-.19)<.001)offsets.add(Math.round(100*along))
    }
    assert.deepEqual([...offsets].sort(),[30,70])
  }
})

test('Decorated village and farm roof finishes face upwards above the modelled eaves',()=>{
  for(const name of ['Tavern','Tavern wing','Long range','Long range porch','Shop north','Shop south','Tavern rear','Tavern lean-to','Tavern annex',
    'Square Cottage','West hall','Farm west','Farm east','Farm cross range','North barn','North barn porch','Stock shed','Stock yard cabin','Upper east shed','Upper east extension','Upper south extension','Upper west shed','Paddock shed',
    'Yard west','Yard east','Yard hut','Garden shed','Garden south shed','Garden hut','Range corner','Rear cottages']){
    const trace=survey.parts.find((p:any)=>p.name===name)
    const [part]=[trace].flatMap(modelParts)
    const mesh=facadeGeometry({...survey,parts:[trace]},grid)
    const {position,normal}=mesh.geometry.attributes
    let area=0
    for(let i=0;i<position.count;i+=3){
      const [a,b,c]=[0,1,2].map(j=>new Vector3().fromBufferAttribute(position,i+j))
      if(Math.min(a.y,b.y,c.y)<part.eave-.05||Math.abs(normal.getY(i))<.4)continue
      const projected=b.sub(a).cross(c.sub(a)).y/2
      if(projected>0)area+=projected
    }
    const footprint=Math.abs(part.points.reduce((sum:number,[x,z]:number[],i:number)=>{
      const [u,v]=part.points[(i+1)%4]
      return sum+x*v-z*u
    },0))/2
    assert(area>=footprint*.97,name)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})

test('Barn link ridge follows the road and grades remain on their survey edges',()=>{
  const link=survey.parts.find((p:any)=>p.name==='Barn link')
  const original=structuredClone(link)
  const [part]=[link].flatMap(modelParts)
  for(const [j,i] of [3,0,1,2].entries()){
    assert.deepEqual(part.points[j],original.points[i])
    assert.deepEqual(part.grade?.[j],original.grade[i])
  }
  const {roofs}=villageGeometry({...survey,parts:[link]},grid)
  const ridge=[]
  for(let j=0;j<roofs.xyz.length;j+=3){
    const [x,y,z]=roofs.xyz.slice(j,j+3)
    if(y>part.eave+.01)ridge.push([x,z])
  }
  const span=(k:number)=>Math.max(...ridge.map(p=>p[k]))-Math.min(...ridge.map(p=>p[k]))
  assert(span(1)>span(0)*2)
  assert.deepEqual(link,original)
})

test('Roundhouse roof finishes extend beyond the eaves and meet the Barn above the measured peak',()=>{
  const part=survey.parts.find((p:any)=>p.name==='Roundhouse')
  const mesh=facadeGeometry({...survey,parts:[part]},grid)
  const position=mesh.geometry.attributes.position
  const [a,b,c,d]=part.points
  const x=survey.west-grid.origin[0]+(a[0]+b[0])/2
  const z=grid.origin[1]-survey.north+(a[1]+b[1])/2
  const dx=(c[0]+d[0]-a[0]-b[0])/2,dz=(c[1]+d[1]-a[1]-b[1])/2
  let overhang=0,ridge=0
  for(let j=0;j<position.count;j++){
    const t=((position.getX(j)-x)*dx+(position.getZ(j)-z)*dz)/(dx*dx+dz*dz)
    if(position.getY(j)>part.observed)ridge=Math.max(ridge,t)
    if(position.getY(j)>part.eave)overhang=Math.max(overhang,t)
  }
  assert(ridge>.3&&ridge<.5)
  assert(overhang>1.01)
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('Upper farm extensions and Yard hut have a central ridge at the observed height',()=>{
  for(const name of ['Upper east extension','Upper south extension','Yard hut']){
    const part=survey.parts.find((p:any)=>p.name===name)
    const {roofs}=villageGeometry({...survey,parts:[part]},grid)
    const peaks=new Set<string>()
    for(let i=0;i<roofs.xyz.length;i+=3){
      const [x,y,z]=roofs.xyz.slice(i,i+3)
      if(Math.abs(y-part.observed)<.001)peaks.add([x,z].join(','))
      else assert(Math.abs(y-part.eave)<.001,name)
    }
    assert.equal(peaks.size,2,name)
    for(const [i,j] of [[0,3],[1,2]]){
      const [x,z]=part.points[i],[u,v]=part.points[j]
      const midX=survey.west-grid.origin[0]+(x+u)/2
      const midZ=grid.origin[1]-survey.north+(z+v)/2
      assert([...peaks].some(key=>{
        const [a,b]=key.split(',').map(Number)
        return Math.hypot(a-midX,b-midZ)<.001
      }),name)
    }
  }
})

test('The angled Quarters wing shares the main gable without altering the trace',()=>{
  const long=survey.parts.find((p:any)=>p.name==='Long range')
  const trace=survey.parts.find((p:any)=>p.name==='Range corner')
  const original=structuredClone(trace)
  const [wing]=[trace].flatMap(modelParts)
  assert.deepEqual(wing.points[0],long.points[1])
  assert.deepEqual(wing.points[3],long.points[2])
  assert.equal(wing.eave,long.eave)
  assert.equal(wing.rise,long.rise)
  assert(Math.abs(wing.eave+wing.rise-trace.observed)<.02)
  assert.deepEqual(trace,original)
})

test('building materials use only generated masonry or untextured geometry',()=>{
  const stone=new Texture()
  for(const site of [survey,...json('public/landmarks/survey.json')]){
    const {group}=buildingSite(site,grid,stone,site.site?site:undefined)
    group.traverse(object=>{
      if(!(object instanceof Mesh))return
      const {map}=object.material
      if(site.site==='ugly'){
        assert(map instanceof DataTexture)
        assert.equal(map.name,'The Ugly weathering')
        assert.equal(map.image.data.length,256*256*4)
      }else assert(!map||map===stone,site.site??'village')
      object.geometry.dispose()
      object.material.dispose()
    })
  }
  stone.dispose()
})

test('all six St Helen’s roof finishes cover the structural pitches and recessed decks',()=>{
  const [west,north]=local(grid,survey.west,survey.north)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const name of ['St Helen’s nave','St Helen’s chancel','Vestry','Vestry porch','Church tower','Tower stair']){
    const trace=survey.parts.find((p:any)=>p.name===name)
    const [part]=[trace].flatMap(modelParts)
    const [a,b,c,d]=part.points.map(([x,z])=>new Vector3(west+x,150,north+z))
    const section={...survey,parts:[trace]}
    const base=villageGeometry(section,grid).roofs.finish()
    const finish=facadeGeometry(section,grid)
    const samples=part.kind==='tower'?[.27,.39,.54,.73]:[.13,.32,.57,.82]
    for(const u of samples)for(const v of samples){
      ray.ray.origin.copy(a).lerp(b,u).lerp(d.clone().lerp(c,u),v)
      const backing=ray.intersectObject(base)[0].point.y
      const surface=ray.intersectObject(finish)[0]?.point.y
      assert(surface>backing+.01&&surface<backing+.2,name+' at '+u+','+v+' height '+(surface-backing))
    }
    for(const mesh of [base,finish]){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('the nine cottage roof finishes cover both windings, the ridge centres and the rear return',()=>{
  const stoney=json('public/landmarks/survey.json').find((s:any)=>s.site==='stoney')
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const name of ['Lane shed','Lane shed annex','Lane cottage','Lane cottage return',
    'Lower road house','Lower road wing','Stoneycroft','Stoneycroft rear','Stoneycroft porch']){
    const s=name.startsWith('Stoneycroft')?stoney:survey
    const [west,north]=local(grid,s.west,s.north)
    const trace=s.parts.find((p:any)=>p.name===name)
    const [part]=[trace].flatMap(modelParts)
    const [a,b,c,d]=part.points.map(([x,z])=>new Vector3(west+x,200,north+z))
    const section={...s,parts:[trace]}
    const base=villageGeometry(section,grid).roofs.finish()
    const finish=facadeGeometry(section,grid,s===stoney?section:undefined)
    function height(u:number,v:number){
      ray.ray.origin.copy(a).lerp(b,u).lerp(d.clone().lerp(c,u),v)
      const h=ray.intersectObject(base)[0].point.y
      assert(ray.intersectObject(finish).some(({point})=>point.y>h+.01&&point.y<h+.16),
        name+' at '+u+','+v)
      return h
    }
    for(let i=1;i<22;i++)for(const v of [.08,.25,.5,.73,.92])height(i/22,v)
    if(name==='Lower road house')assert(height(.5,.08)>height(.5,.5)&&height(.5,.5)>height(.5,.92))
    if(name==='Stoneycroft rear'){
      const peak=height(.5,.17)
      assert(peak>height(.5,.08)&&peak>height(.5,.25))
    }
    for(const mesh of [base,finish]){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('castle and remaining yard roofs cover the survey mesh across both triangles',()=>{
  const castle=json('public/landmarks/survey.json').find((s:any)=>s.site==='castle')
  const villageNames=['West yard lean-to','West yard return','Yard store','Yard office',
    'Road store','East porch','Eastern bank range','Square Cottage']
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const site of [castle,survey]){
    const [west,north]=local(grid,site.west,site.north)
    const names=site===castle?['Keep north','Keep east','Keep south','Castle cottage']:villageNames
    for(const name of names){
      const trace=site.parts.find((p:any)=>p.name===name)
      const [part]=[trace].flatMap(modelParts)
      const [a,b,c,d]=part.points.map(([x,z])=>new Vector3(west+x,200,north+z))
      const section={...site,parts:[trace]}
      const base=villageGeometry(section,grid).roofs.finish()
      const finish=facadeGeometry(section,grid,site===castle?section:undefined)
      // Check each roof alone so an overlapping neighbour cannot hide a gap.
      for(let i=1;i<12;i++)for(let j=1;j<12;j++){
        ray.ray.origin.copy(a).lerp(b,i/12).lerp(d.clone().lerp(c,i/12),j/12)
        const h=ray.intersectObject(base)[0].point.y
        assert(ray.intersectObject(finish).some(hit=>hit.point.y>h+.005&&hit.point.y<h+.25),
          name+' at '+i+','+j)
      }
      for(const mesh of [base,finish]){
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  }
})
