import type {Vector3} from 'three/webgpu'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

// 2023 orthophoto, with the open yard at the north end. Bay spacing,
// concrete kick walls and sliding door construction are reconstructions.
const access:Record<string,number[][]>={
  'Farm west':[[],[.2,.78],[.28,.66],[]],
  'Farm east':[[.22,.52,.82],[.23,.77],[],[]],
  'Farm cross range':[[.42,.76],[.48],[],[]]
}
const steel=0x545953,frame=0x393e3b

export function farmWall(f:Face,p:Part,i:number,_reverse:boolean){
  const bays=access[p.name]
  if(!bays)return false
  const l=f.length,h=f.height,gable=i%2===1
  const base=Math.min(...(f.grade??[0]))-.66
  const top=(t:number)=>h+(gable?p.rise*(1-Math.abs(2*t-1)):0)
  const n=2*Math.ceil(l/.56)
  f.panel(l/2,base,l,h-base,.02,frame)
  if(gable)f.batch.tri(f.at(0,h,.02),f.at(l,h,.02),f.at(l/2,h+p.rise,.02),frame)
  for(let j=0;j<n;j++){
    const t=(j+.5)/n
    f.panel(t*l,base,l/n-.024,top(t)-base,.035,[0x81847b,0x85877d,0x7d8077][j%3])
  }
  const sections=Math.ceil(l/3.4)
  for(let j=0;j<sections;j++){
    const w=l/sections,x=(j+.5)*w,y=Math.min(h-.24,f.groundAt(x)+.83)
    f.panel(x,base,w-.025,y-base,.055,0x959080)
    f.panel(x-w/2,base,.102,h-base,.085,steel,.08)
  }
  if(!gable){
    f.panel(l/2,h-.15,l+.1,.16,.19,steel,.2)
    for(const x of [.16,l-.16])f.panel(x,base,.115,h-base,.145,steel,.11)
  }
  for(const t of bays[i]){
    const x=l*t,w=Math.min(l*.4,3.55),y=f.groundAt(x)-.54
    const head=Math.min(h-.23,y+4.16)
    f.panel(x,y,w,head-y,.1,0x1e2422)
    f.panel(x,head,w+.54,.113,.225,frame,.18)
    for(const s of [-1,1]){
      const centre=x+s*w/4
      f.panel(centre,y,w*.5-.075,head-y-.03,.133,0x586159)
      for(let j=-3;j<=3;j++)f.panel(centre+j*w/16,y,.036,head-y-.03,.151,0x414942)
      for(const level of [head-.22,head-1.29])f.panel(centre,level,w/2-.062,.086,.17,steel)
      f.panel(x+s*w/2,y,.102,head-y,.195,frame,.15)
      f.panel(x+s*.115,head-1.18,.04,.29,.206,0xb5b2a3,.05)
    }
  }
  return true
}

export function farmRoof(f:Face,p:Part,corners:Vector3[]){
  if(!access[p.name])return false
  const [a,b,c,d]=corners,cross=p.name==='Farm cross range'
  // u runs north to south (west to east on the cross range), v east
  // to west (north to south on the cross range). Keep the measured gables.
  function at(u:number,v:number,lift=0){
    const point=a.clone().lerp(d,v).lerp(b.clone().lerp(c,v),u)
    return point.setY(p.eave+p.rise*(1-Math.abs(2*v-1))+lift)
  }
  function strip(u:number,v:number,x:number,z:number,tint:number,y:number,h=y){
    f.batch.quad(at(u,v,y),at(u,z,h),at(x,z,h),at(x,v,y),tint)
  }
  // The photograph resolves the close parallel ribs on the long roofs,
  // but the cross range has much wider sheet joints running down-slope.
  for(const side of [0,.5]){
    if(cross){
      for(let j=0;j<12;j++){
        strip(j/12,side,(j+1)/12,side+.5,j%2?0xabb2bf:0xa6abb9,.038)
        strip(j/12,side,(j+.034)/12,side+.5,0xc2cad5,.055)
      }
    }else{
      for(let j=0;j<40;j++){
        const v=side+j/80
        strip(0,v,1,v+.00625,0xbac4d5,.035,.064)
        strip(0,v+.00625,1,v+.0125,0xa1adbd,.064,.035)
      }
      for(let j=1;j<9;j++)strip(j/9,side,j/9+.002,side+.5,0x939da9,.077)
    }
    if(!cross){
      // Fold the verge over the gable where it steps above the cross range.
      strip(-.003,side,.006,side+.5,0x848e99,.096)
      f.batch.quad(at(-.003,side+.5,.096),at(-.003,side,.096),
        at(-.003,side,-.105),at(-.003,side+.5,-.105),steel)
    }
    strip(0,side===0?.487:.5,1,side===0?.5:.513,0x868e9b,.09)
  }
  if(cross){
    strip(.15,.6,.212,.72,0xdad8cc,.076)
    return true
  }
  // Two light patches and dark rings on the west range are visible at
  // 10 cm resolution. Model the rings as loose tyres, not roof chimneys.
  if(p.name==='Farm west'){
    for(const u of [.24,.45]){
      strip(u-.054,.44,u+.054,.5,0xdcdcd2,.107)
      strip(u-.054,.5,u+.054,.56,0xe2e0d7,.107)
    }
  }
  const rings=p.name==='Farm west'
    ? [[.043,.7],[.047,.8],[.052,.89],[.089,.78],[.111,.87],[.112,.66],[.185,.83],[.454,.82],[.665,.82],[.885,.8],[.935,.8]]
    : [[.87,.88]]
  for(const [u,v] of rings){
    const point=(j:number,r:number,h:number)=>at(u+Math.cos(j*Math.PI/6)*r/f.length,v+Math.sin(j*Math.PI/6)*r/12.65,h)
    for(let j=0;j<12;j++){
      f.batch.quad(point(j,.43,.207),point(j,.26,.207),point(j+1,.26,.207),point(j+1,.43,.207),0x393632)
      f.batch.quad(point(j,.43,.207),point(j+1,.43,.207),point(j+1,.43,.035),point(j,.43,.035),0x262522)
      f.batch.quad(point(j,.26,.035),point(j+1,.26,.035),point(j+1,.26,.207),point(j,.26,.207),0x252320)
    }
  }
  return true
}
