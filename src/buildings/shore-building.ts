import type {Face} from './facades.ts'
import type {Part} from './village.ts'

const wood=[0xabbfaf,0xb2c3b3,0x9cb3a4,0xa7bcaa],trim=0xc6d0bd,iron=0x424845

// From Rat Island the pale east gable is on the left. The road and loading
// bays are on the opposite side, hidden by the roof in this view.
export function shoreWall(f:Face,p:Part,i:number){
  const l=f.length,h=f.height,m=l/2
  const n=Math.ceil(l/.151)
  f.panel(m,-2.6,l,2.76,.026,0x827f74)
  for(let j=0;j<n;j++){
    const x=(j+.5)*l/n
    const top=h+(i%2?p.rise*(1-Math.abs(x-m)/m):0)
    f.panel(x,.12,l/n,top-.12,.034,wood[(j*3+Math.floor(j/3))%4])
  }
  for(const x of [.06,l-.06])f.panel(x,.12,.124,h-.12,.067,trim,.075)
  function window(x:number){
    f.panel(x,1.39,.76,1.53,.062,trim,.043)
    f.panel(x,1.46,.633,1.398,.078,0x2b373a)
    f.panel(x,2.42,.65,.042,.091,iron)
    f.panel(x,1.32,.85,.07,.128,0x849082,.11)
  }
  if(i%2){
    const edge=(x:number,dy:number)=>f.at(x,h+dy+p.rise*(1-Math.abs(x-m)/m),.121)
    for(const [a,b] of [[-.1,m],[m,l+.1]]){
      f.batch.quad(edge(a,-.155),edge(b,-.155),edge(b,.05),edge(a,.05),trim)
    }
    f.panel(m,h+.22,.81,.69,.078,iron,.052)
    for(let j=0;j<6;j++)f.panel(m,h+.248+j*.109,.79,.034,.092,0x7b8980)
    if(i===1)window(l*.28)
    else{
      f.panel(m,-.3,3.68,3.16,.075,0x475654,.07)
      for(const dx of [-1.84,0,1.84])f.panel(m+dx,-.3,.106,3.16,.11,trim)
      f.panel(m,2.86,3.89,.15,.16,trim,.138)
    }
    return
  }
  f.band(h-.126,.169,iron)
  for(const x of [.17,m,l-.17])f.panel(x,-.04,.093,h-.08,.183,iron,.12)
  if(i===0){
    for(const u of [.08,.216,.356,.56,.711])window(l*u)
    const x=.453*l
    f.panel(x,.11,1.3,2.85,.065,trim,.056)
    f.panel(x,.14,1.16,2.75,.083,0x334444)
    f.panel(x,.14,1.16,.91,.101,0x80998b)
    f.panel(x,.14,.065,2.75,.117,trim)
    f.panel(x,.975,1.43,.28,.144,0x964f42)
    // Vertical pipe with a small red head beside the central joint.
    f.panel(l*.53,.11,.09,h+2.47,.192,iron,.112)
    f.panel(l*.53,h+2.41,.29,.28,.258,0x9d372e,.24)
  }else{
    const step=l/5
    for(let j=0;j<5;j++){
      const x=(j+.5)*step
      f.panel(x,-.21,step-.26,3.17,.078,0x657172,.065)
      for(let k=0;k<21;k++)f.panel(x,.14*k,step-.26,.018,.088,0x889794)
      f.panel(x,2.96,step-.16,.17,.152,iron,.14)
    }
  }
}

export function shoreRoof(f:Face,p:Part){
  const [a,,,d]=p.points
  const [nw,ne,se,sw]=p.points.map(([x,z])=>{
    const v=f.start.clone()
    v.x+=x-(a[0]+d[0])/2
    v.z+=z-(a[1]+d[1])/2
    return v.setY(p.eave+.035)
  })
  const h=f.height+p.rise
  const west=f.at(0,h+.035,0),east=f.at(f.length,h+.035,0)
  const tones=[0x9a9a9b,0xaaaaa9,0x96989a,0xa1a2a1,0x94979a]
  for(const [a,b,c,d] of [[sw,se,east,west],[ne,nw,west,east]]){
    const point=(x:number,t:number)=>a.clone().lerp(b,x).lerp(d.clone().lerp(c,x),t)
    for(let j=0;j<15;j++){
      const y=(j-1)/14,z=j/14
      for(let k=0;k<29;k++){
        const l=k/29,r=(k+1)/29
        f.batch.quad(point(l,y),point(r,y),point(r,z),point(l,z),tones[(j*7+k*11+j*k)%5])
      }
    }
    const x=a===sw ? .472 : .528
    const seam=(u:number,t:number)=>{
      const v=point(x+u,t)
      return v.setY(v.y+.042)
    }
    f.batch.quad(seam(-.007,-1/14),seam(.007,-1/14),seam(.007,1),seam(-.007,1),iron)
  }
  f.panel(f.length/2,h-.018,f.length,.125,.136,0x919596,.272)
}
