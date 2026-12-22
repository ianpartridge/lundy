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
  const buildings=page.getByRole('switch',{name:'Buildings'})
  const openVillage=async (suffix='')=>{
    await page.goto((process.env.VIEWER_URL??'http://localhost:4296/')+'?view=village&static'+(process.argv.includes('--webgl')?'&webgl':'')+suffix)
    await page.waitForSelector('body[data-ready][data-buildings]',{timeout:30000})
    assert.ok(await buildings.isChecked())
  }
  await openVillage()
  const shot=async name=>{
    await page.waitForTimeout(2400)
    console.log(name,await page.locator('#stats').textContent(),await page.locator('#metrics').textContent())
    await page.screenshot({path:dest+'/'+name+'.jpg',quality:94})
  }
  if(!island&&!process.argv.includes('--elevations')){
    await shot('village')
    await buildings.click()
    assert.ok(!await buildings.isChecked())
    await shot('terrain')
    await buildings.press('Space')
    assert.ok(await buildings.isChecked())
    await page.keyboard.press('b')
    assert.ok(!await buildings.isChecked())
    await page.keyboard.press('b')
    assert.ok(await buildings.isChecked())
    await openVillage('&stage=1')
    await shot('massing')
    await openVillage()
  }
  await page.evaluate(()=>document.body.classList.add('clean'))
  const views=JSON.parse(await readFile('config/landmarks/views.json','utf8'))
  const village=['tavern','church','farm','stores','manor']
  const selected=views.filter(view=>{
    if(island)return view.landmark
    if(process.argv.includes('--elevations'))return !view.landmark && !village.includes(view.id) && !['overview','village'].includes(view.id)
    return village.includes(view.id)
  })
  for(const {id:key,name:label} of selected){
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
