import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {local,centre,cell} from '../src/terrain/grid.ts'
const g=JSON.parse(readFileSync('public/terrain/manifest.json','utf8'))
test('BNG origin, east and north axes, centre/row inverse',()=>{
 assert.deepEqual(local(g,...g.origin),[0,0])
 assert.deepEqual(local(g,g.origin[0]+31,g.origin[1]+47),[31,-47])
 for(const [c,r] of [[0,0],[g.width-1,g.height-1],[344,111]]){
   const [x,z]=centre(g,c,r)
   assert.equal(cell(g,x,z),r*g.width+c)
 }
 assert.equal(cell(g,-99999,0),-1)
})
test('published survey inventory includes Beacon Hill and offshore cells',()=>{
 const buf=readFileSync('public/terrain/'+g.file)
 assert.equal(buf.length,g.width*g.height*2)
 const [x,z]=local(g,213194,144288)
 assert.ok(buf.readInt16LE(cell(g,x,z)*2)*g.scale>130)
 assert.ok(g.maxM>140&&g.maxM<146)
})

import {boundaryHeight,tileWindow} from '../src/terrain/patch.ts'
const fine=JSON.parse(readFileSync('public/terrain/battery/manifest.json','utf8'))
test('Battery replacement omits exactly nine coarse tiles on shared vertex lines',()=>{
 assert.deepEqual(tileWindow(g,fine,96),{left:96,top:864,right:384,bottom:1152})
 assert.equal(fine.step,1)
 assert.equal(fine.width,1153)
 assert.equal(readFileSync('public/terrain/battery/'+fine.file).byteLength,2*fine.width*fine.height)
})
test('fine perimeter lies on the coarse segments, including halfway between coarse vertices',()=>{
 const bytes=readFileSync('public/terrain/'+g.file)
 const base=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
 for(const [c,r] of [[96,864],[384,960],[288,1152]]){
   const i=r*g.width+c
   assert.equal(boundaryHeight(g,base,c,r),base[i])
   assert.equal(boundaryHeight(g,base,c+.5,r),(base[i]+base[i+1])/2)
   assert.equal(boundaryHeight(g,base,c,r+.5),(base[i]+base[i+g.width])/2)
 }
})
