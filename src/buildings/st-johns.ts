import type {Face} from './facades.ts'
import type {Part} from './village.ts'

// The legacy survey calls the cottages and the old projecting granite barn
// "Lane shed" and "Lane shed annex". Preserve their atlas coordinates.
// A single shallow fall eastwards replaces the fitted, almost flat gable.
export function stJohnsPart(p:Part):Part{
  if(p.name==='Lane shed'){
    const [a,b,c,d]=p.points,grades=p.grade
    return {...p,kind:'lean',points:[c,d,a,b],grade:grades&&[grades[2],grades[3],grades[0],grades[1]]}
  }
  if(p.name==='Lane shed annex')return {...p,eave:p.eave-p.rise}
  return p
}

const render=0xe0d9c6,oak=0x54382d,shadow=0x221e19,metal=0x414442
// Vertical oak frames with a small top-hung light. The south end has a
// single wide pane, and only the wings have projecting painted sills.
function light(f:Face,x:number,w:number,stone=false,end=false){
  const h=end?1:stone?1.26:w<1?.96:1.28
  const top=f.height-(end ? .63 : stone ? .67 : .54)
  const y=top-h
  f.panel(x,y-.045,w+.1,h+.09,.037,shadow,.042)
  f.panel(x,y,w,h,.055,oak)
  f.panel(x,y+.065,w-.13,h-.13,.067,0x455664)
  if(!end){
    const bar=top-h*.31
    f.panel(x,bar-.04,w,.08,.09,oak,.065)
    f.panel(x,bar+.04,w-.13,top-bar-.105,.077,0x6985a0)
  }
  f.panel(x,y-.095,w+.16,.09,.16,stone?0x82796b:0xb5b09d,.18)
  if(stone)f.panel(x,top+.03,w+.28,.16,.088,0x928874,.1)
}
function entry(f:Face,x:number,railSide:number){
  const bottom=f.groundAt(x)+.1,top=f.height-.26
  f.panel(x,bottom-.04,.98,top-bottom+.04,.046,shadow,.05)
  f.panel(x,bottom,.84,top-bottom-.08,.065,0x42362f)
  for(let i=-2;i<=2;i++)f.panel(x+i*.15,bottom,.014,top-bottom-.08,.074,shadow)
  f.disk(x+.29,bottom+.95,.042,.086,0xba9863)
  f.panel(x,bottom-.31,1.28,.31,.52,0x908779,.54)
  const post=x+.59*railSide
  for(const z of [.13,.92])f.panel(post,bottom-.28,.046,1.14,z,metal,.046)
  f.panel(post,bottom+.84,.054,.054,.94,metal,.93)
}

export function stJohns(f:Face,p:Part,i:number){
  const core=p.name==='Lane shed annex',l=f.length,h=f.height
  const left=h+(i===0||i===3?p.rise:0),right=h+(i===0||i===1?p.rise:0)
  const a=f.at(0,left,.015),b=f.at(l,right,.015)
  if(!core)f.batch.quad(f.at(0,-1.65,.015),f.at(l,-1.65,.015),b,a,render)
  // Downturned felt edge and fascia follow the roof on both short returns.
  const lowA=f.at(0,left-.115,.08),lowB=f.at(l,right-.115,.08)
  const edgeA=f.at(0,left+.025,.08),edgeB=f.at(l,right+.025,.08)
  f.batch.quad(lowA,lowB,edgeB,edgeA,metal)
  f.batch.quad(edgeA,edgeB,f.at(l,right+.025,-.06),f.at(0,left+.025,-.06),0x555758)
  if(core){
    if(i===2)for(const u of [.31,.72])light(f,l*u,.76,true)
    return
  }
  if(i===3)light(f,l*.72,1.14,false,true)
  if(i!==2)return
  // Left to right from the valley. Leave the middle 8 m to the granite core.
  for(const [u,w] of [[.047,1.23],[.137,1.22],[.236,.82],[.366,.54],[.844,.83],[.933,1.19]]){
    light(f,l*u,w)
  }
  entry(f,l*.316,1)
  entry(f,l*.773,-1)
  for(const x of [.08,l-.08])f.panel(x,-1.13,.083,h+1.08,.114,metal,.09)
}
