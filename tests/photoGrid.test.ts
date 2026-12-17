import test from 'node:test'
import assert from 'node:assert/strict'
import {photoKey,photoLevel,photoTransform} from '../src/terrain/photoGrid.ts'

test('the NW native vertex is 32 pixels into every parent texture',()=>{
  for(let level=0;level<=5;level++){
    const transform=photoTransform(level+'-0-0',-1750,-3000)
    const pixel=transform.side/1024
    assert(Math.abs(((-1748-transform.left)/pixel)-32)<1e-8)
    assert(Math.abs(((-2998-transform.top)/pixel)-32)<1e-8)
  }
})
test('village position maps to correct north-up tile',()=>{
  const patch={x:18,y:51,minLevel:0}
  assert.equal(photoKey(patch,0),'0-18-51')
  assert.equal(photoKey(patch,2),'2-4-12')
  const t=photoTransform(photoKey(patch,0),-1750,-3000)
  assert(Math.abs((-1-t.left)*10-222)<1e-6)
  assert(Math.abs((1961-t.top)*10-662)<1e-6)
})
test('tile resolution responds to projection and respects coarse patch boundaries',()=>{
  assert.equal(photoLevel(100,900,0),0)
  assert.equal(photoLevel(200,900,0),1)
  assert.equal(photoLevel(100,900,2),2)
  assert(photoLevel(5000,900,0)>3)
})
