import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const west='Yard west',east='Yard east',iron=0x404644,stone=0xafa89a
const matches=(p:Part)=>p.name===west||p.name===east

export function pairWall(f:Face,p:Part,i:number,_reverse:boolean){
  if(!matches(p))return false
  const tall=p.name===west,l=f.length,h=f.height
  if(i%2){
    // A light verge stands out against both short northern roof edges.
    for(const side of [-1,1]){
      const at=(t:number,y:number)=>f.at(l/2*(1+side*t),h+p.rise*(1-t)+y,.094)
      const count=Math.ceil(l/1.38)
      for(let j=0;j<count;j++){
        const a=j/count,b=(j+1)/count-.004
        const start=side>0?a:b,end=side>0?b:a
        f.batch.quad(at(start,-.124),at(end,-.124),at(end,.056),at(start,.056),j%2?stone:0xbcb7ab)
      }
    }
    if(i===1){
      const x=l*.5
      f.sash(x,f.groundAt(x)+1.03,tall?1.03:.91,tall?1.1:.92,2,3)
    }
    return true
  }

  f.panel(l/2,h-.103,l+.14,.145,.139,iron,.157)
  if(i!==(tall?2:0))return true
  // Keep entrances on the two outer faces. Their layout follows the
  // former model, with the heads adjusted for the slope across the yard.
  for(const x of [.155,l-.155]){
    const base=f.groundAt(x)-.42
    f.panel(x,base,.078,h-base-.101,.128,iron,.095)
    for(const y of [h-.48,h-1.52])f.panel(x,y,.112,.049,.149,0x767672,.13)
  }
  const x=l*.32,y=f.groundAt(x),head=Math.min(y+2.04,h-.218)
  f.door(x,.94,2.04,tall?0x394740:0x485354)
  for(const level of [head-.27,y+.29]){
    f.panel(x-.14,level,.55,.055,.091,0x272e2e,.017)
    f.disk(x+.13,level+.027,.035,.095,iron)
  }
  const window=l*.73
  f.sash(window,head-1.03,1.03,1.03,2,3)
  return true
}

export function pairRoof(f:Face,p:Part,corners:Vector3[]){
  if(!matches(p))return false
  const [a,b,c,d]=corners,tall=p.name===west
  // North to south along the ridge, east to west across the two pitches.
  const at=(s:number,t:number,lift:number)=>a.clone().lerp(d,t)
    .lerp(b.clone().lerp(c,t),s).setY(p.eave+p.rise*(1-Math.abs(2*t-1))+lift)
  const band=(s:number,e:number,t:number,u:number,low:number,high:number,tint:number)=>{
    f.batch.quad(at(s,t,low),at(s,u,high),at(e,u,high),at(e,t,low),tint)
  }
  const tones=tall?[0x898a96,0x8d8f9b,0x868a94]:[0x848998,0x808598,0x8a8e9e]
  const rows=tall?17:15
  for(let j=0;j<rows;j++){
    const t=j/(2*rows),u=(j+1)/(2*rows)
    // Close the exposed step on each slope, down to the fascia at the eaves.
    const foot=j===0?-.045:.033
    band(-.009,1.009,t,t,foot,.06,0x535760)
    band(-.009,1.009,1-t,1-t,.06,foot,0x535760)
    band(-.009,1.009,t,u,.06,.033,tones[j%3])
    band(-.009,1.009,1-u,1-t,.033,.06,tones[(j+1)%3])
  }
  for(const [s,e] of [[-.012,.021],[.991,1.012]]){
    band(s,e,0,.5,.073,.073,0xb8bbb9)
    band(s,e,.5,1,.073,.073,0xb8bbb9)
    // Return the projecting verge over the ends of the courses.
    const edge=s<0?s:e
    for(const t of [0,.5]){
      const [l,r]=s<0?[t,t+.5]:[t+.5,t]
      f.batch.quad(at(edge,l,-.04),at(edge,r,-.04),at(edge,r,.073),at(edge,l,.073),stone)
    }
  }
  // The longer roof has a warm ridge line and the lower one a pale cap.
  const n=Math.ceil(f.length/.45)
  for(let j=0;j<n;j++){
    const s=j/n,e=(j+.977)/n,tint=tall?0xb77d66:0xb3b6b6
    band(s,e,.475,.5,.083,.124,tint)
    band(s,e,.5,.525,.124,.083,tint)
  }
  if(tall){
    // Small dark mark at the north end, interpreted as a vent.
    band(.034,.103,.333,.417,.085,.085,iron)
    const x=f.length*.068,y=f.height+p.rise
    f.panel(x,y-.39,.19,.58,-.61,iron,.19)
    f.panel(x,y+.17,.27,.055,-.57,0x6b7171,.27)
  }
  return true
}
