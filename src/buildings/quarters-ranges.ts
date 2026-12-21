import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const cream=0xe0dfd5,iron=0x464b4a,boards=[0x99948d,0x9b9591,0xa69e94,0x999089,0x847f7b]
const shutter=0x495853

// The two small grey roofs on the south-east side are visible from above.
// Their use as entrance porches, doors and glazing are inferred.
function porch(f:Face,x:number,w:number,d:number,step=.065){
  const y=f.groundAt(x)+step,top=y+2.42
  const l=x-w/2,r=x+w/2
  f.panel(x,y-.89,w,.89,d,0x87857c,d)
  f.panel(x,y,w,2.42,d,0x686d68,d)
  const n=Math.round(w/.16)
  for(let j=0;j<n;j++)f.panel(l+w*(j+.5)/n,y,w/n-.012,2.42,d+.02,boards[(j+1)%5])
  for(const u of [l+.06,r-.06])f.panel(u,y,.11,2.42,d+.055,boards[3],.1)
  const door=x-w*.19
  f.panel(door,y,1.07,2.14,d+.045,cream,.065)
  f.panel(door,y,.925,2.07,d+.066,shutter)
  f.panel(door,y+1.02,.716,.908,d+.085,0x25353c)
  f.panel(door,y+1.45,.716,.05,d+.095,shutter)
  f.panel(door,y+1.02,.047,.908,d+.096,shutter)
  f.panel(door+.366,y+.88,.135,.04,d+.136,0xb2b4aa,.06)
  f.panel(door,y-.46,1.32,.46,d+.38,0x9b9a90,.4)
  const mid=x+w*.244
  f.panel(mid,y+.98,.82,1.15,d+.047,cream,.057)
  f.panel(mid,y+1.06,.686,1,d+.059,0x32434a)
  f.panel(mid,y+.91,.9,.072,d+.143,cream,.144)
  // Shallow fall to the front with a darker gutter and pale flashing.
  f.panel(x,top-.099,w+.19,.134,d+.15,iron,d+.16)
  const a=f.at(l-.105,top+.174,0),b=f.at(r+.105,top+.174,0)
  const c=f.at(r+.105,top+.04,d+.146),e=f.at(l-.105,top+.04,d+.146)
  f.batch.quad(a,e,c,b,0x9caec2)
  for(const [p,q] of [[a,b],[b,c],[e,a]]){
    f.batch.quad(p,q,q.clone().setY(f.start.y+top),p.clone().setY(f.start.y+top),iron)
  }
  f.panel(x,top+.168,w+.2,.079,.095,0xbfc3c2,.102)
}

export function quartersWall(f:Face,i:number,p:Part){
  const corner=p.name==='Range corner'
  if(corner&&i===3)return // Internal junction with the south block.
  const l=f.length,m=l/2,h=f.height,gable=i%2===1,base=p.bottom-p.ground
  // MNA104649 records boarded sections on piers with block infill.
  f.panel(m,base,l,.19-base,.019,0x888478)
  const bays=corner?6:13
  if(!gable)for(let j=0;j<bays;j++)f.panel((j+.5)*l/bays,base,.19,.19-base,.029,0xa29f94)
  f.panel(m,.19,l,h-.19,.021,0x605f59)
  if(gable)f.batch.tri(f.at(0,h,.021),f.at(l,h,.021),f.at(m,h+p.rise,.021),0x605f59)
  const n=Math.ceil(l/.167)
  const top=(x:number)=>h+(gable?p.rise*(1-Math.abs(x/m-1)):0)
  for(let j=0;j<n;j++){
    const a=j*l/n,b=(j+1)*l/n-.012
    f.batch.quad(f.at(a,.19,.035),f.at(b,.19,.035),f.at(b,top(b),.035),f.at(a,top(a),.035),
      boards[(j*7+Math.floor(j/3))%boards.length])
  }
  for(const x of [.056,l-.056])f.panel(x,.18,.11,h-.18,.065,boards[2],.075)
  // Keep the window trim proud of the boards. Headers follow the eaves
  // rather than the ground, which rises towards the north-east corner.
  function casement(x:number,w:number){
    const cols=w>1.55?3:w>1?2:1
    const y=h-2.1
    f.panel(x,y,w,1.32,.071,cream,.078)
    for(let j=0;j<cols;j++){
      const u=x+(j+.5-cols/2)*(w-.066)/cols
      f.panel(u,y+.069,(w-.066)/cols-.066,1.18,.086,0x283b45)
      f.panel(u,y+.82,(w-.066)/cols-.066,.424,.091,0x425565)
    }
    f.panel(x,y-.079,w+.14,.084,.205,cream,.205)
  }
  if(gable){
    for(const [a,b] of [[0,m],[m,l]]){
      f.batch.quad(f.at(a,top(a)-.13,.135),f.at(b,top(b)-.13,.135),
        f.at(b,top(b)+.055,.135),f.at(a,top(a)+.055,.135),iron)
    }
    if(!corner)casement(m,.85)
    return
  }
  f.panel(m,h-.146,l+.23,.175,.166,iron,.176)
  for(const x of [.33,l-.33,m]){
    f.panel(x,base,.085,h-base-.12,.163,0xbabcb7,.094)
    for(const y of [.88,2.58])f.panel(x,y,.119,.047,.181,iron,.108)
  }
  if(corner){
    // Window-only church frontage. The small projection on the north
    // pitch sits about 60% of the way from the exposed eastern gable.
    for(let j=0;j<6;j++){
      if(i===0&&(j===3||j===4))continue
      casement((j+.5)*l/6,i===0&&j%2 ? .78 : 1.32)
    }
    if(i===0)porch(f,l*.61,3.25,1.32,.19)
    return
  }
  if(i===2){
    porch(f,11.3,2.63,1.78)
    porch(f,19.8,3.35,1.84)
    for(const [x,w] of [[1.94,1.77],[5.15,1.34],[8.36,1.34],[14.25,.8],[16.36,1.34],[23.2,1.34],[26.34,1.34],[29.49,1.34]])casement(x,w)
    // Third south entrance, beside the small landing at the east end.
    const x=l-1.58,y=f.groundAt(x)+.06
    f.panel(x,y,1.13,2.21,.079,cream,.09)
    f.panel(x,y,.975,2.13,.095,shutter)
    f.panel(x,y+1.09,.77,.9,.11,0x30404a)
    f.panel(x,y+1.51,.77,.042,.12,shutter)
    f.panel(x-.34,y+.93,.14,.04,.156,cream,.031)
    f.panel(x,y-.63,1.47,.63,.58,0x929086,.61)
    // Fence at the west edge of the entrance, descending to the south range.
    const height=(z:number)=>.94-(z-1.84)*.109
    for(let j=0;j<=5;j++){
      const z=1.84+j*1.13
      f.panel(10,height(z)-1.94,.105,1.94,z,boards[j%5],.105)
    }
    for(const level of [.16,.63]){
      for(const side of [-1,1]){
        const at=(z:number,h:number)=>f.at(10+side*.043,height(z)-level+h,z)
        const a=side>0?7.49:1.84,b=side>0?1.84:7.49
        f.batch.quad(at(a,0),at(b,0),at(b,.1),at(a,.1),boards[3])
        if(side>0)f.batch.quad(at(a,.1),at(b,.1),f.at(9.957,height(b)-level+.1,b),
          f.at(9.957,height(a)-level+.1,a),boards[2])
      }
    }
  }else{
    for(const [j,w] of [1.4,.76,1.4,1.4,.76,1.4,.76,1.4,1.4,.76].entries())casement((j+.5)*l/10,w)
  }
}

export function quartersRoof(f:Face,p:Part,corners:Vector3[]){
  const [a,b,c,d]=corners
  const at=(s:number,t:number,h:number)=>a.clone().lerp(d,t).lerp(b.clone().lerp(c,t),s)
    .setY(p.eave+p.rise*(1-Math.abs(2*t-1))+h)
  const tones=p.name==='Range corner'?[0x9c9ba0,0x9c9aa0,0x95959b,0xa19fa4]:
    [0x858999,0x898d9c,0x858997,0x878a99]
  for(let j=0;j<16;j++){
    const t=j/32,u=(j+1)/32
    f.batch.quad(at(-.004,t,.071),at(-.004,u,.042),at(1.004,u,.042),at(1.004,t,.071),tones[j%4])
    f.batch.quad(at(-.004,1-u,.042),at(-.004,1-t,.071),at(1.004,1-t,.071),at(1.004,1-u,.042),tones[(j+2)%4])
  }
  const h=f.height+p.rise
  const n=Math.ceil(f.length/.39)
  for(let j=0;j<n;j++){
    f.panel((j+.5)*f.length/n,h-.04,f.length/n-.006,.15,.116,tones[j%4],.232)
  }
  // One north-facing flue on the rear range. The second flue follows
  // the small light fitting next to the bend in the aerial.
  const x=p.name==='Range corner' ? .68 : f.length-1.84
  f.panel(x,h-.43,.25,.88,-.26,iron,.25)
  f.panel(x,h+.45,.33,.064,-.22,0x757977,.33)
}
