import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const island=process.argv.includes('--island')
const dest=process.env.PREVIEWS??(island?'output/island-stage-2':'output/village-stage-2')
await mkdir(dest,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto((process.env.VIEWER_URL??'http://localhost:4296/')+'?view=village&static'+(process.argv.includes('--webgl')?'&webgl':''))
  await page.waitForSelector('body[data-ready][data-buildings]',{timeout:30000})
  const shot=async name=>{
    await page.waitForTimeout(2400)
    console.log(name,await page.locator('#stats').textContent(),await page.locator('#metrics').textContent())
    await page.screenshot({path:dest+'/'+name+'.jpg',quality:94})
  }
  if(!island&&!process.argv.includes('--elevations')){
    await shot('village')
    await page.selectOption('#facades','1')
    await shot('massing')
    await page.selectOption('#facades','2')
    await page.click('#buildings')
    assert.equal(await page.getAttribute('#buildings','aria-pressed'),'false')
    await shot('terrain')
    await page.click('#buildings')
  }
  await page.evaluate(()=>document.body.classList.add('clean'))
  const elevations=JSON.parse(await readFile('config/landmarks/views.json','utf8')).filter(v=>v.id&&Boolean(v.landmark)===island).map(v=>[v.id,v.name])
  for(const [key,label] of island||process.argv.includes('--elevations')?elevations:[['tavern','Marisco Tavern'],['church','St Helen’s Church'],['farm','Village farm'],['pub','Tavern frontage'],['porch','Church entrance'],['stores','Shop arcade'],['manor','Old House']]){
    await page.evaluate(name=>{
      const places=document.querySelector('#places')
      places.value=name
      if(places.selectedIndex<0)throw Error('Missing view '+name)
      places.dispatchEvent(new Event('change'))
    },label)

    await shot(key)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
