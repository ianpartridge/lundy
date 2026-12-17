import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:!process.argv.includes('--headed')})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:process.argv.includes('--touch')})
  const errors=[],tiles=[]
  const failure=process.argv.includes('--failure')
  let blocked=0
  if(failure)await page.route('**/0-*.ktx2',route=>{blocked++;return route.abort()})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!failure)errors.push(m.text().slice(0,400))})
  page.on('response',r=>{if(r.url().endsWith('.ktx2'))tiles.push(r.url().split('/').pop())})
  const stats=async()=>console.log(await page.locator('#stats').textContent(),await page.locator('#metrics').textContent(),tiles.length)
  await page.goto((process.env.VIEWER_URL??'http://127.0.0.1:4193/')+'?static'+(process.argv.includes('--webgl')?'&webgl':''))
  await page.waitForSelector('body[data-ready]',{timeout:60000})
  await page.waitForTimeout(2000)
  await stats()
  await page.screenshot({path:'/tmp/lundy-overview.jpg'})
  await page.locator('#places').selectOption({label:'North Lighthouse'}, {force:true})
  await page.waitForTimeout(4000)
  await stats()
  console.log(tiles.slice(0,5))
  await page.screenshot({path:'/tmp/lundy-north.jpg'})
  await page.mouse.move(650,355)
  await page.mouse.wheel(0,-1900)
  await page.waitForTimeout(3500)
  await stats()
  await page.screenshot({path:'/tmp/lundy-close.jpg'})
  if(!failure)assert(tiles.some(name=>name.startsWith('0-')))
  else assert(blocked>0&&tiles.length>0)
  console.log('Photo transfer bytes',await page.evaluate(()=>performance.getEntriesByType('resource')
    .filter(e=>e.name.includes('/terrain/aerial/')).reduce((sum,e)=>sum+e.encodedBodySize,0)))
  for(const value of ['Satellite','Relief','Wireframe','Aerial']){
    await page.locator('#surface').selectOption(value,{force:true})
    await page.waitForTimeout(350)
  }
  await page.locator('#places').selectOption({label:'Village and tavern'})
  await page.waitForTimeout(3500)
  await stats()
  await page.screenshot({path:'/tmp/lundy-village.jpg'})
  assert(tiles.some(name=>name.startsWith('1-9-25-')||name.startsWith('0-18-51-')||name.startsWith('2-4-12-')))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
