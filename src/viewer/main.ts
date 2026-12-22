import {tidePanel} from './tide-panel'
import {loadBuildings} from '../buildings/village'
import {batteryPass} from './battery-pass'
import configuredViews from '../../config/landmarks/views.json'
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
   const panel=el(button.getAttribute('aria-controls')!)
   const focused=document.activeElement
   if(button!==active&&focused instanceof HTMLElement&&panel.contains(focused))focused.blur()
   panel.hidden=button!==active
   button.setAttribute('aria-expanded',String(button===active))
   if(button===active&&button.id==='tide')el('close-tide').focus({preventScroll:true})
 }
}
for(const button of panels){
 button.onclick=()=>showPanel(button.getAttribute('aria-expanded')==='true'?undefined:button)
}
const buildingControl=el<HTMLInputElement>('buildings')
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
 const key=event.key.toLowerCase()
 if(!(event.target instanceof HTMLSelectElement)){
   if(key==='h')setClean(!isClean())
   else if(key==='b')buildingControl.click()
   else if(!isClean()){
     for(const button of panels){
       if(button.getAttribute('aria-keyshortcuts')===key)button.click()
     }
   }
 }
 if(event.key==='Escape'&&isClean()){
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
 buildingControl.checked=params.get('buildings')!=='off'
 let buildings:Awaited<ReturnType<typeof loadBuildings>>|undefined
 let loadingBuildings=false
 function showBuildings(){
   if(buildings){
     buildings.group.visible=buildingControl.checked
     terrain.shelterRadius.value=buildings.group.visible&&buildings.hasShelter?1.52:0
   }
 }
 buildingControl.onchange=showBuildings
 async function requestBuildings(){
   loadingBuildings=true
   try{
     buildings=await loadBuildings(terrain.g)
     buildings.showFacades(params.get('stage')!=='1')
     scene.add(buildings.group);showBuildings()
     document.body.dataset.buildings=String(buildings.count)
   }catch(error){
     console.error(error);buildingControl.checked=false;showBuildings()
   }finally{loadingBuildings=false}
 }
 const places=el<HTMLSelectElement>('places'),mode=el<HTMLSelectElement>('mode')
 const views=[...configuredViews].sort((a,b)=>a.name.localeCompare(b.name,'en-GB'))
 for(const {name} of views)places.add(new Option(name))
 const jump=()=>{
   const view=views[places.selectedIndex]
   // Keep the original terrain comparison camera for the still and film exporters.
   const comparison=view.id==='fog' && (params.has('capturePass') || params.has('captureComparison'))
   const {name,easting:e,northing:n,offset:[dx,dy,dz],focusElevation,focusHeight}=comparison
     ? {...view,easting:212851,northing:144912,offset:[-265,105,135],focusElevation:undefined}
     : view
   const [x,z]=local(terrain.g,e,n)
   orbit.target.set(x,focusElevation??terrain.baseGround(x,z)+(focusHeight??0),z)
   const overview=name==='Island overview'
   fog.density=overview ? 0.000014 : 0.000062
   const framing=overview?Math.max(1,1.4*innerHeight/innerWidth):1
   camera.position.copy(orbit.target).addScaledVector(new T.Vector3(dx,dy,dz),framing)
   camera.lookAt(orbit.target);orbit.update()
   el('stage').dataset.pose=JSON.stringify({position:camera.position.toArray(),target:orbit.target.toArray(),quaternion:camera.quaternion.toArray(),verticalFov:camera.fov})
 }
 const requested=params.get('view')??''
 const initialView=views.find(view=>view.id===requested || view.alias===requested || view.legacyLinks?.includes(requested))
   ??views.find(view=>view.id==='overview')
 if(initialView)places.value=initialView.name
 places.onchange=jump;jump()
 const coast=await (await fetch('./terrain/tidal.json')).json() as {kind:{CLASSIFICA:string},points:[number,number][]}[]
 const map=el<HTMLCanvasElement>('map'),ctx=map.getContext('2d')!
 const base=document.createElement('canvas');base.width=map.width;base.height=map.height
 const pen=base.getContext('2d')!
 for(const line of coast){
   pen.beginPath();line.points.forEach(([e,n],i)=>{const x=(e-212000)/20,y=(149000-n)/20;i?pen.lineTo(x,y):pen.moveTo(x,y)})
   pen.strokeStyle=line.kind.CLASSIFICA.includes('High')?'#f0e9bd':'#709396';pen.lineWidth=1.25;pen.stroke()
 }
 const forward=new T.Vector3()
 const cone=ctx.createRadialGradient(0,0,6,0,0,35)
 cone.addColorStop(0,'#ffce81cc')
 cone.addColorStop(1,'#ffce8126')
 let lastMapX=NaN,lastMapY=NaN,lastHeading=NaN
 function drawMap(){
   const x=(camera.position.x+terrain.g.origin[0]-212000)/20
   const y=(149000-terrain.g.origin[1]+camera.position.z)/20
   camera.getWorldDirection(forward)
   const heading=Math.atan2(forward.z,forward.x)
   if(x===lastMapX&&y===lastMapY&&heading===lastHeading)return
   lastMapX=x;lastMapY=y;lastHeading=heading
   const cx=map.width/2,cy=map.height/2
   ctx.clearRect(0,0,map.width,map.height);ctx.drawImage(base,0,0)
   ctx.fillStyle=ctx.strokeStyle='#ffce81';ctx.lineWidth=2
   // Intersect the bearing to a distant camera with the inset map border.
   const dx=x-cx,dy=y-cy
   const ratio=Math.max(Math.abs(dx)/(cx-9),Math.abs(dy)/(cy-9))
   ctx.save()
   ctx.translate(cx+dx/Math.max(1,ratio),cy+dy/Math.max(1,ratio))
   // The cone follows the view independently of the off-map position arrow.
   ctx.save()
   ctx.rotate(heading)
   ctx.fillStyle=cone
   ctx.beginPath();ctx.arc(0,0,35,-.5,.5);ctx.arc(0,0,7,.5,-.5,true)
   ctx.closePath();ctx.fill();ctx.restore()
   if(ratio>1){
     ctx.rotate(Math.atan2(dy,dx))
     ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-8,8);ctx.lineTo(-4,0);ctx.lineTo(-8,-8)
     ctx.closePath();ctx.fill()
   }else{
     ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.stroke()
     ctx.fillRect(-1.5,-1.5,3,3)
   }
   ctx.restore()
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
 if(params.has('wireframe')){
   // Show the active debug surface without offering it in the dropdown.
   const debug=new Option('Wireframe','Wireframe')
   debug.hidden=true
   debug.disabled=true
   surface.add(debug)
   debug.selected=true
 }else if(params.has('satellite'))surface.value='Satellite'
 surface.onchange=()=>photos.select(surface.value)
 photos.select(surface.value)
 function stat(id:string,value:string|null){
   const field=el(id)
   field.hidden=(field.previousElementSibling as HTMLElement).hidden=value===null
   if(value!==null&&field.textContent!==value)field.textContent=value
 }
 function progress({loaded,requested}:{loaded:number,requested:number}){
   return requested?loaded+' of '+requested:'None needed'
 }
 function updateTileStats(){
   const detail=terrain.detail?.status(),photo=photos.status()
   stat('detail-mode',detail?(lod.value==='full'?'Full island':'Adaptive'):'Fixed')
   stat('overview-grid',terrain.g.step+' m')
   stat('detail-grid',detail?'1 m':terrain.nativeBattery?'1 m at the Battery':null)
   stat('terrain-progress',detail?(detail.error?'Retrying…':progress(detail)):null)
   stat('terrain-total',detail?detail.total+' tiles':null)

   const satellite=surface.value==='Satellite'
   stat('surface-name',photo?(photo.ready?'Aerial photography':photo.failed?'Backup imagery':'Loading…')
     :satellite?'Sentinel-2A':surface.value)
   stat('survey-year',photo?.ready?'2023':satellite?'2024':null)
   stat('pixel-size',photo?.ready?'10 cm/pixel':satellite?'10 m/pixel':null)
   stat('photo-progress',photo?.ready||photo?.requested?progress(photo):null)
 }
 el('capture').onclick=()=>{renderer.render(scene,camera);canvas.toBlob(blob=>{if(!blob)return
   const a=document.createElement('a');a.download='Lundy-terrain.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})}
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 window.addEventListener('resize',resize);resize()
 if(params.has('capturePass') && places.value==='Battery'){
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
   if(buildingControl.checked&&!buildings&&!loadingBuildings)void requestBuildings()
   const ground=terrain.ground(x,z)
   camera.position.y=Math.max(camera.position.y,Math.max(level,buildings?.clearance(x,z)??0,ground??0)+2)
   photos.update(camera)
   ocean.seconds.value=params.has('static')?0:now/1000
   renderer.render(scene,camera);count++
   drawMap()
   if(now-last>750){
     const {render,memory}=renderer.info
     const interval=(now-last)/count
     el('fps').textContent=Math.round(1000/interval)+' fps'
     el('interval').textContent=interval.toFixed(1)+' ms'
     el('resolution').textContent=canvas.width+' × '+canvas.height+' px'
     const overWater=ground===undefined||ground<level
     const height=camera.position.y-(overWater?level:ground)
     el('altitude').textContent=Math.round(camera.position.y).toLocaleString('en-GB')+' m ODN'
     el('height-label').textContent=overWater?'Height above water':'Height above ground'
     el('camera-height').textContent=Math.round(height).toLocaleString('en-GB')+' m'
     el('triangles').textContent=render.triangles.toLocaleString()
     el('draws').textContent=render.drawCalls.toLocaleString()
     el('textures').textContent=memory.textures.toLocaleString()
     el('memory').textContent=(memory.total/1048576).toFixed(1)+' MiB'
     updateTileStats()
     count=0;last=now
   }
   if(!document.body.dataset.ready){el('loading').hidden=true;document.body.dataset.ready='true'}
 })
}
start().catch(error=>{el('loading').textContent=String(error);console.error(error)})
