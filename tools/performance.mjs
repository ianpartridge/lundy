import {preview} from 'vite'
import {chromium} from 'playwright-core'
const args=process.argv.slice(2)
// An empty directory name gives Playwright a disposable profile.
const interactive=args.includes('--view')
const browser=await chromium.launchPersistentContext('',{channel:'chrome',headless:false,
 viewport:interactive?null:{width:1280,height:720},deviceScaleFactor:args.includes('--retina')?2:undefined})
let server
try{
 const page=browser.pages()[0]
 if(args.includes('--no-saver')){
   await page.goto('chrome://settings/performance')
   const toggle=page.getByRole('switch',{name:/Energy saver/i})
   await toggle.waitFor({timeout:5000})
   if(await toggle.isChecked())await toggle.click()
   await page.waitForTimeout(800)
 }
 server=await preview({preview:{host:'127.0.0.1',port:4293}})
 const url=server.resolvedUrls.local[0]+(process.env.QUERY??'')
 if(interactive){
   await page.goto(url)
   await page.waitForSelector('body[data-ready]')
   console.log('Viewer ready. Close the window to exit.')
   await page.waitForEvent('close',{timeout:0})
 }else await benchmark(page,url)
}finally{
 await browser.close()
 await server?.close()
}

async function benchmark(page,url){
 const errors=[]
 page.on('pageerror',error=>errors.push(error))
 page.on('console',message=>{if(message.type()==='error'||message.text().includes('main thread'))errors.push(message.text())})
 await page.addInitScript(()=>{
   window.fences=[]
   if(!window.GPUQueue)return
   const submit=GPUQueue.prototype.submit
   GPUQueue.prototype.submit=function(...args){
     const start=performance.now()
     submit.apply(this,args)
     this.onSubmittedWorkDone().then(()=>window.fences.push(performance.now()-start))
   }
 })
 async function sample(name){
   const result=await page.evaluate(async()=>{
     window.fences=[]
     const times=[]
     const frames=[]
     for(let i=0;i<61;i++){
       const t=await new Promise(resolve=>requestAnimationFrame(resolve))
       if(i)frames.push(t-times[i-1])
       times.push(t)
     }
     function summary(a){
       a.sort((a,b)=>a-b)
       return a.length?[.5,.95].map(p=>+a[Math.floor(a.length*p)]?.toFixed(2)):null
     }
     return {fps:+(60000/(times[60]-times[0])).toFixed(1),frameMs:summary(frames),worstMs:+Math.max(...frames).toFixed(1),submitToDoneMs:summary(window.fences),stats:document.querySelector('#stats')?.textContent,visible:document.visibilityState}
   })
   console.log(name,result)
 }
 await page.goto('data:text/html,<title>Refresh test</title>')
 await sample('blank')
 await page.goto(url)
 await page.waitForSelector('body[data-ready]')
 for(const view of ['Island overview','North Lighthouse','Village and tavern']){
   await page.selectOption('#places',{label:view})
   if(args.includes('--transitions'))await sample('Loading '+view)
   await page.waitForTimeout(1900)
   await sample(view)
   if(process.env.SNAP)await page.locator('#stage canvas').screenshot({path:'/tmp/'+process.env.SNAP+view+'.png'})
 }
 if(errors.length)throw new Error(errors.join('\n'))
}
