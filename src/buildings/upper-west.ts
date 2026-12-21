import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const shed='Upper west shed', trim=0x585f61, zinc=0xa1a9af

// In the 2023 orthophoto the field boundary turns round the north-east
// corner, leaving a narrow passage, not a vehicle entrance, on the east.
function boundary(f:Face,i:number){
  const east=i===0
  const from=east?-.75:-1.44,to=east?f.length+1.58:f.length+8.85
  const outer=east?1.47:1.84
  const n=Math.ceil((to-from)/.55)
  const w=(to-from)/n
  const colours=[0xaaa594,0xbdb8a8,0xb1ae9e,0xa4a399]
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,x=from+(j+.5)*w
    const y=(east ? .84+t*.24:1.08+t*.89)
    const thickness=.57+.025*Math.sin(j*3.7)
    f.panel(x,-.96,w,y+.96,outer,0x65645d,thickness)
    // Stagger the exposed joints on both sides of the enclosure.
    const stone=[0x87857c,0x928f82,0x817f76,0x9b998e,0x8b887e]
    for(let k=0;k<8;k++){
      const left=x-w/2+(k%2 ? w*.48 : 0)
      const width=Math.min(w,to-left)-.016,bottom=y-(k+1)*.177
      const shade=stone[(j*3+k*7+Math.floor(j/3))%stone.length]
      const front=outer+.014+.009*Math.sin(j*4+k)
      f.panel(left+width/2,bottom,width,.165,front,shade)
      const back=outer-thickness-.022
      f.batch.quad(f.at(left+width,bottom,back),f.at(left,bottom,back),
        f.at(left,bottom+.165,back),f.at(left+width,bottom+.165,back),shade)
    }
    f.panel(x,y,w-.012,.155+.02*Math.sin(j*4),outer+.037,colours[j%4],thickness+.074)
  }
}

// Access is inferred from the south apron and open west side. The small
// projection at the east end of the south gable is visible from above.
export function westWall(f:Face,p:Part,i:number,_reverse:boolean):boolean{
  if(p.name!==shed)return false
  const l=f.length,h=f.height,base=Math.min(...(f.grade??[0]))-.5
  const gable=i%2===1,plinth=.73
  f.panel(l/2,base,l,plinth-base,.032,0x929084)
  f.panel(l/2,plinth,l,h-plinth,.027,0x80898b)
  if(gable)f.batch.tri(f.at(0,h,.027),f.at(l,h,.027),f.at(l/2,h+p.rise,.027),0x80898b)
  const ribs=Math.ceil(l/.21)
  for(let j=1;j<ribs;j++){
    const t=j/ribs,top=h+(gable?p.rise*(1-Math.abs(2*t-1)):0)
    f.panel(t*l,plinth,.026,top-plinth,.041,trim)
  }
  for(const x of [.065,l-.065])f.panel(x,base,.13,h-base,.09,trim,.088)
  f.panel(l/2,plinth-.045,l,.08,.073,trim)
  if(!gable){
    f.panel(l/2,h-.1,l+.14,.13,.16,trim,.155)
    for(const x of [.24,l-.24]){
      f.panel(x,base,.105,h-base-.09,.15,trim,.106)
      for(const y of [.44,1.65])f.panel(x,y,.135,.052,.166,zinc,.12)
    }
  }
  if(i===0||i===3)boundary(f,i)
  if(i===1){
    f.panel(l-1.04,base,1.65,2.02-base,1.06,0x697172,1.05)
    f.panel(l-1.04,2.02,1.79,.115,1.16,zinc,1.16)
  }
  if(i===1||i===2){
    const x=i===1?2.41:l*.54,w=i===1?3.12:2.32
    const y=f.groundAt(x)-.43,top=h-.22
    f.panel(x,y,w,top-y,.077,0x222929)
    for(const side of [-1,1]){
      const mid=x+side*w/4
      f.panel(mid,y,w/2-.048,top-y-.05,.096,0x414e4c)
      for(let j=-3;j<=3;j++)f.panel(mid+w*j/16,y,.033,top-y-.05,.115,0x313a39)
      for(const v of [top-.18,top-1.36])f.panel(mid,v,w/2-.054,.076,.129,0x767d7b)
      f.panel(x+side*w/2,y,.11,top-y,.17,trim,.14)
      f.panel(x+side*.084,top-1.21,.05,.22,.163,zinc,.04)
    }
    f.panel(x,top,w+.31,.12,.19,trim,.17)
  }
  return true
}

// The long, very shallow roof is uninterrupted. The crosswise lines are
// modelled as laps between sheets and there is a narrow central flashing.
export function westRoof(f:Face,p:Part,corners:Vector3[]):boolean{
  if(p.name!==shed)return false
  const [a,b,c,d]=corners
  const point=(s:number,t:number,lift:number)=>a.clone().lerp(d,t)
    .lerp(b.clone().lerp(c,t),s).setY(p.eave+p.rise*(1-Math.abs(2*t-1))+lift)
  const sheet=(s:number,e:number,t:number,v:number,lift:number,colour:number)=>{
    f.batch.quad(point(s,t,lift),point(s,v,lift),point(e,v,lift),point(e,t,lift),colour)
  }
  const tones=[0xa1b2c6,0xa4b3c7,0xa0b0c4,0xa5b5c8]
  for(const t of [0,.5]){
    for(let j=0;j<23;j++){
      sheet(j/23,(j+1)/23,t,t+.5,.037,tones[j%4])
      sheet(j/23,(j+.038)/23,t,t+.5,.05,0x8694a4)
    }
    for(const s of [0,1])sheet(s-.004,s+.004,t,t+.5,.06,0x858f98)
    sheet(0,1,t===0?.483:.5,t===0?.5:.517,.071,0xaebdcb)
  }
  return true
}
