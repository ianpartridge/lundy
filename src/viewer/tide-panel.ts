import {forecastUrl,highestLevel,hour,levelAt,lowestLevel,parseForecast,predict,tidalCycle,type Forecast} from '../ocean/tides'

const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'})
const metres=(v:number)=>(v>0?'+':'')+v.toFixed(2)+' m'

export function tidePanel(){
  const get=(id:string)=>document.getElementById(id)!
  const slider=get('level') as HTMLInputElement
  slider.min=String(lowestLevel)
  slider.max=String(highestLevel)
  const presets=document.querySelectorAll<HTMLButtonElement>('#presets button')
  const levels:Record<string,number>={Low:-1.9,Mid:0,High:3}
  const button=get('tide')
  const note=get('tide-note')
  const footer=document.querySelector('footer')!
  new ResizeObserver(()=>{
    if(footer.offsetHeight)document.documentElement.style.setProperty('--footer-height',footer.offsetHeight+'px')
  }).observe(footer)
  get('close-tide').onclick=()=>{button.click();button.focus()}

  const chart=document.querySelector<SVGSVGElement>('#tide-chart')!
  const play=get('play-tide') as HTMLButtonElement
  const date=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short'})
  let centre=0,cursor=0
  let cycle:ReturnType<typeof tidalCycle>|undefined
  let playing=false,started=0,playWhenReady=false
  function stop(){
    playWhenReady=false
    playing=false
    cycle=undefined
    play.textContent='▶ Play cycle'
  }

  let mode='Mid',target=0,shown=0
  let forecast:Forecast|undefined,received=0,loading=false
  function display(name:string,value:number,message:string){
    mode=name
    target=Math.min(highestLevel,Math.max(lowestLevel,value))
    slider.value=String(target)
    button.textContent=name==='Custom'?metres(target):name==='Preview'?clock.format(cursor):name
    get('height').textContent=metres(target)+' ODN'
    if(note.textContent!==message)note.textContent=message
    get('forecast').hidden=name!=='Now'&&name!=='Preview'
    for(const b of presets)b.setAttribute('aria-pressed',String(b.dataset.tide===name))
  }
  function manual(name:string,value:number){
    stop()
    display(name,value,'Illustrative sea level. Drag to adjust or select Now for the Lundy forecast.')
  }
  const y=(v:number)=>36-v*6.5
  function selectTime(time:number,live=false){
    cursor=time
    const {height,rising,turn}=predict(forecast!,time)
    const x=144+(time-centre)*12/hour
    const stamp=date.format(time)+' · '+clock.format(time)+' UK'
    chart.setAttribute('aria-valuenow',String(Math.round((time-centre)*60/hour)))
    chart.setAttribute('aria-valuetext',stamp)
    get('tide-time').textContent=stamp
    get('playhead').setAttribute('transform','translate('+x+' 0)')
    get('current').setAttribute('cx',String(x))
    get('current').setAttribute('cy',String(y(height)))
    get('chart-centre').textContent=live?'Now':clock.format(centre)
    get('turn').textContent=(rising?'↑ Rising · High':'↓ Falling · Low')+' water around '+clock.format(turn)+' UK time'
    const limit=height<lowestLevel||height>highestLevel?'Prediction '+metres(height)+' exceeds the display range. ':''
    display(live?'Now':'Preview',height,limit+'Mean sea level ≈ 0 m ODN. For visualisation only.')
    if(!live)shown=target
  }
  function showForecast(f:Forecast){
    centre=Date.now()
    // Leave room for the next turning point even at the right edge.
    levelAt(f,centre+24*hour)
    const curve=Array.from({length:145},(_,i)=>[i*2,y(levelAt(f,centre+(i-72)*hour/6)).toFixed(2)].join(','))
    get('curve').setAttribute('d','M'+curve.join(' L'))
    selectTime(centre,true)
    if(playWhenReady&&!get('tides').hidden)play.click()
    playWhenReady=false
  }
  function scrub(minutes:number){
    stop()
    selectTime(centre+Math.max(-720,Math.min(720,Math.round(minutes)))*hour/60)
  }
  function drag(event:PointerEvent){
    const rect=chart.getBoundingClientRect()
    scrub(((event.clientX-rect.left)/rect.width-.5)*1440)
  }
  chart.onpointerdown=event=>{
    if(!event.isPrimary||event.button!==0)return
    chart.setPointerCapture(event.pointerId)
    drag(event)
  }
  chart.onpointermove=event=>{if(chart.hasPointerCapture(event.pointerId))drag(event)}
  chart.onkeydown=event=>{
    const offset=(cursor-centre)*60/hour
    const keys:Record<string,number>={Home:-720,End:720,ArrowLeft:offset-5,ArrowRight:offset+5,
      ArrowUp:offset+5,ArrowDown:offset-5,PageUp:offset+60,PageDown:offset-60}
    if(Object.hasOwn(keys,event.key)){
      event.preventDefault()
      scrub(keys[event.key])
    }
  }
  play.onclick=()=>{
    if(!cycle){
      try{cycle=tidalCycle(forecast!,centre,cursor)}
      catch{note.textContent='No complete tidal cycle in this forecast.';return}
      selectTime(cycle.start)
    }
    playing=!playing
    if(playing)started=performance.now()-30000*(cursor-cycle.start)/(cycle.end-cycle.start)
    play.textContent=playing?'Ⅱ Pause':'▶ Resume'
  }
  async function refresh(){
    if(loading)return
    if(forecast&&Date.now()-received<6*hour){
      try{return showForecast(forecast)}catch{forecast=undefined}
    }
    loading=true
    try{
      const response=await fetch(forecastUrl,{signal:AbortSignal.timeout(10000)})
      if(!response.ok)throw Error('Forecast unavailable')
      const result=parseForecast(await response.json())
      if(mode!=='Now')return
      forecast=result
      received=Date.now()
      showForecast(forecast)
    }catch{
      if(mode==='Now'){
        playWhenReady=false
        display('Custom',target,'Forecast unavailable. Holding this level. Select Now to retry.')
      }
    }finally{loading=false}
  }
  function loadNow(autoplay=false){
    stop()
    playWhenReady=autoplay
    display('Now',target,'Loading Lundy forecast…')
    get('forecast').hidden=true
    void refresh()
  }
  window.addEventListener('keydown',event=>{
    if(event.key!==' '||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||
       event.target instanceof HTMLSelectElement||get('tides').hidden)return
    event.preventDefault()
    if(event.repeat)return
    if(!get('forecast').hidden)play.click()
    else if(mode==='Now')playWhenReady=!playWhenReady
    else loadNow(true)
  })
  for(const b of presets)b.onclick=()=>{
    const name=b.dataset.tide!
    if(name==='Now')loadNow()
    else manual(name,levels[name])
  }
  slider.oninput=()=>manual('Custom',slider.valueAsNumber)
  manual('Mid',0)
  setInterval(()=>{if(mode==='Now')void refresh()},60000)
  return (dt:number)=>{
    if(playing&&cycle){
      const progress=Math.min(1,(performance.now()-started)/30000)
      const next=cycle.start+(cycle.end-cycle.start)*progress
      selectTime(next)
      if(next===cycle.end)stop()
    }
    shown+= (target-shown)*(1-Math.exp(-5*dt))
    if(Math.abs(target-shown)<.001)shown=target
    return {level:shown,settled:!playing&&shown===target}
  }
}
