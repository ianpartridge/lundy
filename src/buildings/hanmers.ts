import {stackFlashing} from './cottage-roofs.ts'
import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const board=0x343039, iron=0x242126, granite=[0xb0a391,0x908679,0xb6ad9c,0xa59c8d,0x999082]

export function hanmersWall(f:Face,p:Part,i:number){
  const l=f.length,m=l/2,h=f.height
  if(i%2){
    // Continue horizontal weatherboards into the gable.
    for(let j=0;j<11;j++){
      const y=h+j*p.rise/11,z=y+p.rise/11
      const a=m*j/11,b=m*(j+1)/11
      const tint=j%2?board:0x302d35
      const at=(x:number,t:number)=>f.at(x,t,.032)
      if(j===10)f.batch.tri(at(a,y),at(l-a,y),at(m,h+p.rise),tint)
      else f.batch.quad(at(a,y),at(l-a,y),at(l-b,z),at(b,z),tint)
    }
    // Entrance boards run continuously across the flush south door.
    if(i===1){
      const bottom=f.groundAt(m)
      for(const dx of [-.41,.41])f.panel(m+dx,bottom,.018,1.85,.04,iron)
      f.panel(m,bottom+1.85,.84,.022,.04,iron)
      f.disk(m+.32,bottom+.94,.044,.05,iron)
    }
  }
  if(i!==0)return
  for(const u of [.19,.5,.81]){
    const x=l*u,y=h-1.78
    f.panel(x,y,.79,1.6,.055,iron,.065)
    f.panel(x,y+.06,.66,1.48,.071,0x625d60)
    f.panel(x+.19,y+.06,.19,1.48,.074,0xbcb1a4)
    f.panel(x,y+.42,.75,.071,.095,board,.04)
    f.panel(x,y,.79,.06,.13,board,.1)
    if(u===.5){
      const pane=(w:number,a:number,b:number,tint:number)=>f.batch.quad(
        f.at(x-w,y+a,.25-a*.4),f.at(x+w,y+a,.25-a*.4),
        f.at(x+w,y+b,.25-b*.4),f.at(x-w,y+b,.25-b*.4),tint)
      pane(.35,0,.42,iron)
      f.batch.quad(f.at(x-.29,y+.05,.24),f.at(x+.29,y+.05,.24),
        f.at(x+.29,y+.37,.112),f.at(x-.29,y+.37,.112),0xa7a1a1)
    }
  }
  // Stone revetment with a gated opening near the south end.
  f.panel(m,-2.4,l,2.4,2.34,0x686447,2.36)
  for(const [a,b] of [[0,.54],[1.44,l]]){
    f.panel((a+b)/2,-2.6,b-a,3.03,2.72,0x574f48,.42)
    for(let row=0;row<10;row++){
      const n=Math.round((b-a)/.43),step=(b-a)/n
      for(let j=0;j<n+row%2;j++){
        const left=Math.max(a,a+(j-row%2*.5)*step)
        const right=Math.min(b,a+(j+1-row%2*.5)*step)
        const k=(row*3+j*7)%granite.length
        f.panel((left+right)/2,.44-(row+1)*.21,right-left-.019,
          .194+(row===0?k*.021:0),2.77+k*.012,granite[k],.12)
      }
    }
  }
  for(const x of [.58,1.4])f.panel(x,-2,.085,2.64,2.7,iron,.1)
  for(let j=0;j<5;j++){
    f.panel(.99,.44-.27*j,.8,.083,2.63,board,.06)
    f.panel(.99,-2,.79,2-.2*j,2.68+.3*j,granite[j],.38)
  }
}

export function hanmersRoof(f:Face,p:Part){
  const h=f.height+p.rise,l=f.length,x=l*.72
  stackFlashing(f,p,x,1.04,.81)
  // MNA102903 describes a brick axial stack. The two photographs show
  // different mortar contrast, with a thin cement cap below the pots.
  f.panel(x,h-.42,1.04,2.15,.385,0xb2a798,.77)
  for(let row=0;row<19;row++){
    const y=h+1.72-(row+1)*.11
    for(let j=0;j<4+row%2;j++){
      const a=Math.max(0,j-row%2*.5),b=Math.min(4,j+1-row%2*.5)
      f.panel(x+(a+b-4)*.13,y,(b-a)*.26-.014,.093,.397,
        [0x64534b,0x807168,0x75655d,0x544847,0x796456][(row*3+j)%5],.794)
    }
  }
  f.panel(x,h+1.73,1.09,.072,.41,0xaaa297,.82)
  for(const dx of [-.24,.24])f.panel(x+dx,h+1.802,.27,.3,.135,0x514847,.27)
}
