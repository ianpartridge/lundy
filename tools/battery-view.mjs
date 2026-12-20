import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
const mode=process.argv[2]
if(!['before','after'].includes(mode))throw Error('Usage: node tools/battery-view.mjs before|after')
const dir='output/battery'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('http://127.0.0.1:5173/?static&captureComparison'+(mode==='before'?'&terrain=base':'&terrain=battery'))
 await page.waitForSelector('body[data-ready]',{timeout:90000})
 await page.locator('#places').selectOption({label:'Battery'})
 await page.evaluate(()=>document.body.classList.add('clean'))
 await page.waitForTimeout(1600)
 if(errors.length)throw Error(errors.join('\n'))
 await page.locator('#stage canvas').screenshot({path:dir+'/'+mode+'.png'})
 const metrics=await page.locator('#metrics').textContent()
 const stats=await page.locator('#stats').textContent()
 const pose=await page.locator('#stage').getAttribute('data-pose')
 await writeFile(dir+'/'+mode+'.json',JSON.stringify({mode,browser:browser.version(),metrics,stats,pose:pose&&JSON.parse(pose),width:1920,height:1080,waterTime:0},null,2))
 console.log(mode,stats,metrics)
}finally{await browser.close()}
