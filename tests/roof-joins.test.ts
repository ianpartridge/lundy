import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Raycaster,Texture,Vector3} from 'three/webgpu'
import {buildingSite,villageGeometry,type Survey} from '../src/buildings/village.ts'
import type {Site} from '../src/buildings/landmarks.ts'
import {local} from '../src/terrain/grid.ts'

const load=(name:string)=>JSON.parse(readFileSync('public/'+name+'.json','utf8'))
const grid=load('terrain/manifest')
const village:Survey=load('village/survey')
const landmarks:Site[]=load('landmarks/survey')

test('the passage, cottage and farm roofs reach their neighbours in Massing and detail',()=>{
  for(const [name,neighbour] of [
    ['North link','North keepers'],['Castle cottage','Keep north'],
    ['Farm west','Farm cross range'],['Farm east','Farm cross range']
  ]){
    const site=landmarks.find(s=>s.parts.some(p=>p.name===name))
    const survey=site??village
    const part=survey.parts.find(p=>p.name===name)!
    const other=survey.parts.find(p=>p.name===neighbour)!
    const farm=part.kind==='gable'
    const [a,b]=[part.points[0],part.points[farm?3:1]]
    const [l,r]=other.points.slice(farm?2:0)
    const pair={...survey,parts:[part,other]}
    const {clearance,facades}=buildingSite(pair,grid,new Texture(),site)
    // The solid castle towers also contribute to clearance above the apron.
    const backing=villageGeometry(pair,grid).roofs.finish()
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
    // Span the original gap at 40 stations, including both ends.
    for(let i=0;i<40;i++){
      const t=(i+.5)/40,e=a[0]+t*(b[0]-a[0]),start=a[1]+t*(b[1]-a[1])
      const end=l[1]+(e-l[0])*(r[1]-l[1])/(r[0]-l[0])
      for(const fraction of [.05,.5,.95]){
        const [x,z]=local(grid,survey.west+e,survey.north-start-(end-start)*fraction)
        const height=clearance(x,z)
        assert(height>=part.eave-.01,name+' open in Massing at '+e)
        ray.ray.origin.set(x,200,z)
        const roof=ray.intersectObject(backing)[0]
        const hit=ray.intersectObject(facades,true)[0]
        assert(roof&&hit&&hit.point.y>=roof.point.y-.01,name+' missing finish at '+e)
      }
    }
  }
})

test('oblique views of both yard roofs and the Government House porch see closed courses',()=>{
  for(const part of village.parts.filter(p=>['Yard west','Yard east','East porch'].includes(p.name))){
    const {group}=buildingSite({...village,parts:[part]},grid,new Texture())
    const backing=group.children[0].children[0]
    const [a,b,c,d]=part.points.map(([e,s])=>{
      const [x,z]=local(grid,village.west+e,village.north-s)
      return new Vector3(x,part.eave,z)
    })
    const ray=new Raycaster()
    for(const u of [.22,.47,.78])for(let i=0;i<90;i++){
      const v=.08+.84*(i+.5)/90
      const point=a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),v)
      const porch=part.kind==='lean'
      point.y+=part.rise*(porch?1-v:1-Math.abs(2*v-1))
      const direction=new Vector3(porch?0:v<.5?-1:1,-1,porch?-1:0).normalize()
      ray.set(point.clone().addScaledVector(direction,-5),direction)
      const hit=ray.intersectObject(group,true)[0]
      assert(hit&&hit.object!==backing,part.name+' exposed at '+u+', '+v)
    }
  }
})

test('stock yard and Barn finishes cover eaves and sloping verges at 45 degrees',()=>{
  for(const name of ['Stock yard cabin','Stock shed','Barn link','Barn flats','Barn']){
    const part=village.parts.find(p=>p.name===name)!
    const {group}=buildingSite({...village,parts:[part]},grid,new Texture())
    const backing=group.children[0].children[0]
    const corners=part.points.map(([e,s])=>{
      const [x,z]=local(grid,village.west+e,village.north-s)
      return new Vector3(x,part.eave,z)
    })
    const [a,b,c,d]=corners
    const peak=(l:Vector3,r:Vector3)=>l.clone().lerp(r,.5).setY(part.eave+part.rise)
    const rim=part.kind==='gable'?[a,b,peak(b,c),c,d,peak(d,a)]:corners
    const ray=new Raycaster()
    rim.forEach((a,i)=>{
      const b=rim[(i+1)%rim.length]
      const inward=b.clone().sub(a).cross(new Vector3(0,1,0)).normalize()
      const view=inward.clone().setY(-1).normalize()
      for(let j=0;j<20;j++){
        const point=a.clone().lerp(b,(j+.5)/20).addScaledVector(inward,.012)
        ray.set(point.addScaledVector(view,-5),view)
        assert(ray.intersectObject(backing).length)
        assert.notEqual(ray.intersectObject(group,true)[0].object,backing,name+' edge '+i)
      }
    })
  }
})

test('Hanmers drone clearance includes the visible pots and leaves the rest of the ridge alone',()=>{
  const wing=village.parts.find(p=>p.name==='Lower road wing')!
  const {facades,clearance}=buildingSite({...village,parts:[wing]},grid,new Texture())
  const [a,b,c,d]=wing.points.map(([e,s])=>{
    const [x,z]=local(grid,village.west+e,village.north-s)
    return new Vector3(x,150,z)
  })
  const start=a.lerp(d,.5),end=b.lerp(c,.5)
  const axis=end.clone().sub(start).normalize()
  const centre=start.clone().lerp(end,.72)
  for(const offset of [-.24,.24]){
    const pot=centre.clone().addScaledVector(axis,offset)
    const top=new Raycaster(pot,new Vector3(0,-1,0)).intersectObject(facades,true)[0].point.y
    assert(Math.abs(top-99.022)<.001)
    assert(Math.abs(clearance(pot.x,pot.z)-top)<.001)
    facades.visible=false
    assert(Math.abs(clearance(pot.x,pot.z)-96.92)<.001)
    facades.visible=true
  }
  const away=centre.clone().addScaledVector(axis,-1.5)
  assert(Math.abs(clearance(away.x,away.z)-96.92)<.001)
})
