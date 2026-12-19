import test from 'node:test'
import assert from 'node:assert/strict'
import {hour,levelAt,parseForecast,predict,tidalCycle} from '../src/ocean/tides.ts'
import {shoreline} from '../src/ocean/shore.ts'
import {buildPatches} from '../src/terrain/geometry.ts'

const time=Array.from({length:72},(_,i)=>i*3600)
const heights=time.map((_,i)=>2*Math.cos(i*Math.PI/6))
const sample={hourly_units:{time:'unixtime',sea_level_height_msl:'m'},hourly:{time,sea_level_height_msl:heights}}
test('Lundy forecast delays the curve, both turns and playback by 33 minutes',()=>{
  const f=parseForecast(sample)
  const delay=33*60_000
  assert.equal(f.start,delay)
  assert.deepEqual(f.levels,heights)
  assert.equal(levelAt(f,24*hour+delay),2)
  assert.equal(levelAt(f,24*hour),levelAt({start:0,levels:heights},24*hour-delay))
  assert.equal(predict(f,27*hour).turn,30*hour+delay)
  assert.equal(predict(f,33*hour).turn,36*hour+delay)
  assert.deepEqual(tidalCycle(f,26*hour,33*hour),{start:24*hour+delay,end:36*hour+delay})
})
test('forecast uses UTC, smooth hourly samples and the next turning point',()=>{
  const f={start:0,levels:heights}
  assert.equal(levelAt(f,24*hour),2)
  assert.ok(Math.abs(levelAt(f,24.5*hour)-2*Math.cos(Math.PI/12))<.01)
  assert.deepEqual(predict(f,27*hour),{height:heights[27],rising:false,turn:30*hour})
  assert.deepEqual(predict(f,33*hour),{height:heights[33],rising:true,turn:36*hour})
  assert.throws(()=>predict(f,80*hour))
})
test('rejects gaps, nulls and unexpected units',()=>{
  assert.throws(()=>parseForecast({...sample,hourly_units:{time:'iso8601'}}))
  assert.throws(()=>parseForecast({...sample,hourly:{time,sea_level_height_msl:[null,...heights.slice(1)]}}))
  assert.throws(()=>parseForecast({...sample,hourly:{time:[1,...time.slice(1)],sea_level_height_msl:heights}}))
})
const g={width:40,height:40,origin:[0,0] as [number,number],west:0,north:0,step:4,nodata:-32768,scale:.01,file:'',maxM:5}
const data=Int16Array.from({length:1600},(_,i)=>i%40<10?-400:i%40<20?-200:300)
test('foam follows the exposed contour and clears the old shoreline',()=>{
  const field=shoreline(g,data)
  field.draw(-2.5)
  assert.equal(field.pixels[810],0)
  field.draw(0)
  assert.ok(field.pixels[810]>200)
  assert.equal(field.pixels[820],0)
  field.draw(4)
  assert.ok(field.pixels.every(v=>v===255))
})
test('terrain retains low intertidal cells below the former cutoff',()=>{
  const layer={g,data}
  const [patch]=buildPatches(layer,layer,false)
  assert.ok(patch.positions.some((x,i)=>i%3===0&&x===50&&patch.positions[i+1]===-2))
})

test('playback picks a full cycle within the graph nearest the cursor',()=>{
  const f={start:0,levels:heights}
  const centre=26*hour
  assert.deepEqual(tidalCycle(f,centre,15*hour),{start:18*hour,end:30*hour})
  assert.deepEqual(tidalCycle(f,centre,33*hour),{start:24*hour,end:36*hour})
  assert.throws(()=>tidalCycle({...f,levels:heights.map(()=>0)},centre,centre))
})
test('cycle length follows forecast turning points instead of a fixed duration',()=>{
  const f={start:0,levels:time.map((_,i)=>Math.cos(i*Math.PI/6.5))}
  const {start,end}=tidalCycle(f,26*hour,16*hour)
  assert.equal(end-start,13*hour)
})
