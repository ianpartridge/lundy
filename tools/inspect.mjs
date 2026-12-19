import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
const headed=process.argv.includes('--headed'),webgl=process.argv.includes('--webgl')
const id=(headed?'headed':'headless')+(webgl?'-gl':'')
const browser=await chromium.launch({channel:'chrome',headless:!headed})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('http://127.0.0.1:5173/?static'+(webgl?'&webgl':''))
 await page.waitForSelector('body[data-ready]',{timeout:90000})
 const device=await page.evaluate(async()=>{
   const adapter=await navigator.gpu?.requestAdapter()
   return adapter?{vendor:adapter.info.vendor,architecture:adapter.info.architecture,description:adapter.info.description,isFallback:adapter.info.isFallbackAdapter}:null
 })
 await mkdir('output/previews',{recursive:true})
 await page.waitForTimeout(1500)
 const cadence=await page.evaluate(()=>new Promise(resolve=>{
   const samples=[];let prev=performance.now()
   function next(t){samples.push(t-prev);prev=t;if(samples.length<121)requestAnimationFrame(next)
     else{samples.shift();samples.sort((a,b)=>a-b);resolve({medianMs:samples[60],p95Ms:samples[114]})}}
   requestAnimationFrame(next)
 }))
 const stats=await page.locator('#stats').textContent()
 await page.screenshot({path:'output/previews/'+id+'-viewer.jpg',quality:91})
 await page.locator('#places').selectOption({label:'Battery Point offshore'})
 await page.evaluate(()=>document.body.classList.add('clean'))
 await page.waitForTimeout(400)
 await page.screenshot({path:'output/previews/'+id+'-cliffs.jpg',quality:92})
 const metrics=await page.locator('#metrics').textContent()
 if(!headed&&!webgl){
   await page.evaluate(()=>document.body.classList.remove('clean'))
   await page.locator('#places').selectOption({label:'North Lighthouse'})
   const pending=page.waitForEvent('download')
   await page.locator('#capture').click()
   await (await pending).saveAs('output/previews/north-site.png')
 }
 const report={metrics,browser:browser.version(),id,device,stats,viewport:[1280,720],cadence,errors}
 await writeFile('output/previews/'+id+'.json',JSON.stringify(report,null,2))
 console.log(report)
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
