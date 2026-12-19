import {tidePanel} from './tide-panel'
import {loadBuildings} from '../buildings/village'
import {batteryPass} from './battery-pass'
import views from '../../config/landmarks/views.json'
import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {loadTerrain} from '../terrain/mesh'
import {local} from '../terrain/grid'
import {SkyMesh} from 'three/addons/objects/SkyMesh.js'
import {sea} from '../ocean/sea'
import './style.css'

const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const panels=document.querySelectorAll<HTMLButtonElement>('footer button[aria-controls]')
function showPanel(active?:HTMLButtonElement){
 for(const button of panels){
   el(button.getAttribute('aria-controls')!).hidden=button!==active
   button.setAttribute('aria-expanded',String(button===active))
   if(button===active&&button.id==='tide')el('close-tide').focus({preventScroll:true})
 }
}
for(const button of panels){
 button.onclick=()=>showPanel(button.getAttribute('aria-expanded')==='true'?undefined:button)
}
const hideInterface=el('hide-interface')
const restoreHint=el('restore-hint')
const isClean=()=>document.body.classList.contains('clean')
function setClean(clean:boolean){
 showPanel()
 document.body.classList.toggle('clean',clean)
 restoreHint.hidden=!clean
 if(!clean)hideInterface.focus({preventScroll:true})
}
hideInterface.onclick=()=>setClean(true)
restoreHint.onanimationend=()=>{restoreHint.hidden=true}
window.addEventListener('keydown',event=>{
 if(event.repeat||event.metaKey||event.ctrlKey||event.altKey)return
 if(event.key.toLowerCase()==='h'&&!(event.target instanceof HTMLSelectElement)){
   setClean(!isClean())
 }else if(event.key==='Escape'&&isClean()){
   setClean(false)
 }else if(event.key==='Escape'){
   document.querySelector<HTMLButtonElement>('footer button[aria-expanded="true"]')?.focus()
   showPanel()
 }
})

async function start(){
 const params=new URLSearchParams(location.search)
 document.body.classList.toggle('clean',params.has('clean'))
 // Resolve shallow coastal terrain against the sea even from several kilometres away.
 const renderer=new T.WebGPURenderer({antialias:true,logarithmicDepthBuffer:true,forceWebGL:params.has('webgl')})
 await renderer.init()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.05
 el('stage').append(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,1,60000)
 const fog=new T.FogExp2(0xc2ced0)
 scene.background=new T.Color(0xb6cbd0);scene.fog=fog
 const terrain=await loadTerrain(params.get('terrain')==='base'?'base':params.get('terrain')==='battery'?'battery':'island'),ocean=sea(terrain.base)
 const tide=tidePanel()
 const lod=el<HTMLSelectElement>('detail')
 lod.parentElement!.hidden=!terrain.detail
 lod.value=params.get('detail')==='full'?'full':'adaptive'
 lod.onchange=()=>terrain.detail?.setFull(lod.value==='full')
 terrain.detail?.setFull(lod.value==='full')
 el('spacing').textContent=terrain.detail?'Native 1 m LiDAR covers Lundy. Adaptive detail loads nearby tiles over a 4 m overview.':terrain.nativeBattery?'The Battery uses native 1 m LiDAR, with 4 m terrain across the wider island.':('Survey grid spacing is '+terrain.g.step+' m.')
 scene.add(terrain.group,ocean.mesh,new T.HemisphereLight(0xfff0d8,0x849895,1.6))
 const sun=new T.DirectionalLight(0xffe2ae,2.1);sun.position.set(-1400,780,730);scene.add(sun)
 const sky=new SkyMesh()
 sky.scale.setScalar(55000);sky.sunPosition.value.copy(sun.position).normalize();sky.cloudCoverage.value=0
 scene.add(sky)
 const orbit=new OrbitControls(camera,renderer.domElement)
 orbit.enableDamping=true;orbit.maxPolarAngle=Math.PI*.49;orbit.minDistance=4;orbit.maxDistance=10000
 const facades=el<HTMLSelectElement>('facades')
 if(params.get('buildings')==='off')facades.value='off'
 else if(params.get('stage')==='1')facades.value='1'
 let buildings:Awaited<ReturnType<typeof loadBuildings>>|undefined
 let loadingBuildings=false
 function showBuildings(){
   if(buildings){
     buildings.group.visible=facades.value!=='off'
     buildings.showFacades(facades.value==='2')
   }
 }
 facades.onchange=showBuildings
 async function requestBuildings(){
   loadingBuildings=true
   try{
     buildings=await loadBuildings(terrain.g)
     scene.add(buildings.group);showBuildings()
     document.body.dataset.buildings=String(buildings.count)
   }catch(error){
     console.error(error);facades.value='off';showBuildings()
   }finally{loadingBuildings=false}
 }
 const places=el<HTMLSelectElement>('places'),mode=el<HTMLSelectElement>('mode')
 for(const {name} of views)places.add(new Option(name))
 const jump=()=>{
   const {name,easting:e,northing:n,offset:[dx,dy,dz]}=views[places.selectedIndex]
   const [x,z]=local(terrain.g,e,n)
   orbit.target.set(x,views[places.selectedIndex].focusElevation??terrain.baseGround(x,z)+(views[places.selectedIndex].focusHeight??0),z)
   const overview=name==='Island overview'
   fog.density=overview ? 0.000014 : 0.000062
   const framing=overview?Math.max(1,1.4*innerHeight/innerWidth):1
   camera.position.copy(orbit.target).addScaledVector(new T.Vector3(dx,dy,dz),framing)
   camera.lookAt(orbit.target);orbit.update()
   el('stage').dataset.pose=JSON.stringify({position:camera.position.toArray(),target:orbit.target.toArray(),quaternion:camera.quaternion.toArray(),verticalFov:camera.fov})
 }
 const requested=params.get('view')??''
 const initialView=views.find(view=>view.id===requested || view.alias===requested)
 if(initialView)places.value=initialView.name
 places.onchange=jump;jump()
 const coast=await (await fetch('./terrain/tidal.json')).json() as {kind:{CLASSIFICA:string},points:[number,number][]}[]
 const map=el<HTMLCanvasElement>('map'),ctx=map.getContext('2d')!
 const base=document.createElement('canvas');base.width=175;base.height=300
 const pen=base.getContext('2d')!
 for(const line of coast){
   pen.beginPath();line.points.forEach(([e,n],i)=>{const x=(e-212000)/20,y=(149000-n)/20;i?pen.lineTo(x,y):pen.moveTo(x,y)})
   pen.strokeStyle=line.kind.CLASSIFICA.includes('High')?'#f0e9bd':'#709396';pen.lineWidth=1.25;pen.stroke()
 }
 function drawMap(){
   ctx.clearRect(0,0,175,300);ctx.drawImage(base,0,0)
   const focus=mode.value==='Orbit'?orbit.target:camera.position
   const x=(focus.x+terrain.g.origin[0]-212000)/20,y=(149000-terrain.g.origin[1]+focus.z)/20
   ctx.strokeStyle='#ffce81';ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.stroke()
   ctx.fillStyle='#ffce81';ctx.fillRect(x-1.5,y-1.5,3,3)
 }
 const keys=new Set<string>()
 window.addEventListener('keydown',e=>{if(!(e.target instanceof HTMLSelectElement))keys.add(e.code)})
 window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear())
 mode.onchange=()=>{
   orbit.enabled=mode.value==='Orbit'
   if(orbit.enabled)orbit.target.copy(camera.position).addScaledVector(camera.getWorldDirection(new T.Vector3()),150)
   el('hint').textContent=orbit.enabled?'Drag to orbit · Scroll to approach · Right-drag to pan':'Drag to look · WASD to fly · Q/E down/up · Shift for speed'
 }
 const canvas=renderer.domElement
 // A tap restores the interface. Ignore camera drags and multi-touch gestures.
 let tap:PointerEvent|undefined
 canvas.onpointerdown=e=>{
   if(!orbit.enabled)canvas.setPointerCapture(e.pointerId)
   tap=isClean()&&e.isPrimary&&e.button===0?e:undefined
 }
 canvas.onpointercancel=()=>{tap=undefined}
 canvas.onpointerup=e=>{
   if(tap?.pointerId===e.pointerId&&isClean())setClean(false)
   tap=undefined
 }
 canvas.onpointermove=e=>{
   if(tap&&Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>5)tap=undefined
   if(orbit.enabled||!e.buttons)return
   const rot=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ')
   rot.y-=e.movementX*.003;rot.x=T.MathUtils.clamp(rot.x-e.movementY*.003,-1.5,1.5);camera.quaternion.setFromEuler(rot)
 }
 const photos=terrain.photography(renderer)
 const surface=el<HTMLSelectElement>('surface')
 if(params.has('satellite'))surface.value='Satellite'
 surface.onchange=()=>photos.select(surface.value)
 photos.select(surface.value)
 el('capture').onclick=()=>{renderer.render(scene,camera);canvas.toBlob(blob=>{if(!blob)return
   const a=document.createElement('a');a.download='Lundy-terrain.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})}
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 window.addEventListener('resize',resize);resize()
 if(params.has('capturePass') && places.value==='Battery Point offshore'){
   const setPose=batteryPass(camera,orbit.target.clone())
   // Capture synchronously at a supplied time, without advancing OrbitControls.
   Object.assign(window,{renderBatteryFrame:(seconds:number)=>{
     setPose(seconds);ocean.seconds.value=seconds
     renderer.render(scene,camera)
     return renderer.domElement.toDataURL('image/png').split(',')[1]
   }})
 }
 el('backend').textContent=renderer.coordinateSystem===T.WebGPUCoordinateSystem?'WebGPU':'WebGL'
 let prev=performance.now(),last=prev,count=0
 renderer.setAnimationLoop(now=>{
   const dt=Math.max(0,Math.min((now-prev)/1000,.08));prev=now
   if(orbit.enabled)orbit.update()
   else{
     const step=dt*(keys.has('ShiftLeft')?130:35)
     camera.translateZ((Number(keys.has('KeyS'))-Number(keys.has('KeyW')))*step)
     camera.translateX((Number(keys.has('KeyD'))-Number(keys.has('KeyA')))*step)
     camera.position.y+=(Number(keys.has('KeyE'))-Number(keys.has('KeyQ')))*step
   }
   const {level,settled}=tide(dt)
   ocean.setLevel(level,settled)
   terrain.waterLevel.value=level
   buildings?.setLevel?.(level)
   terrain.detail?.update(camera.position)
   const {x,z}=camera.position
   if(facades.value!=='off'&&!buildings&&!loadingBuildings)void requestBuildings()
   camera.position.y=Math.max(camera.position.y,Math.max(level,buildings?.clearance(x,z)??0,terrain.ground(x,z))+2)
   photos.update(camera)
   ocean.seconds.value=params.has('static')?0:now/1000
   renderer.render(scene,camera);count++
   if(now-last>750){
     const {render,memory}=renderer.info
     const interval=(now-last)/count
     el('fps').textContent=Math.round(1000/interval)+' fps'
     el('interval').textContent=interval.toFixed(1)+' ms'
     el('resolution').textContent=canvas.width+' × '+canvas.height+' px'
     el('altitude').textContent=Math.round(camera.position.y)+' m ODN'
     el('triangles').textContent=render.triangles.toLocaleString()
     el('draws').textContent=render.drawCalls.toLocaleString()
     el('textures').textContent=memory.textures.toLocaleString()
     el('memory').textContent=(memory.total/1048576).toFixed(1)+' MiB'
     el('tiles').textContent=(terrain.detail?.status()??'Fixed survey grid')+photos.status()
     count=0;last=now;drawMap()
   }
   if(!document.body.dataset.ready){el('loading').hidden=true;document.body.dataset.ready='true'}
 })
}
start().catch(error=>{el('loading').textContent=String(error);console.error(error)})
