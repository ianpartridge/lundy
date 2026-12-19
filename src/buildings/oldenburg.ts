import {DoubleSide,Vector3 as V} from 'three/webgpu'
import {Detail} from './detail.ts'

// Metres from midships, +z towards the stem, +x towards the pier.
// Principal dimensions 43.46 x 7.83 m, draught 1.65 m. Stations and
// above-deck fittings estimated from photographs of the Lundy berth.
export function oldenburg(){
  const body=new Detail(),fine=new Detail()
  const navy=0x142038,black=0x202329,white=0xf9f6e9,steel=0x868e92,teak=0x935331
  const glass=0x253d48,deck=0xa18b70,orange=0xee5021,brass=0xe4c481
  const p=(x:number,y:number,z:number)=>new V(x,y,z)
  const up=p(0,1,0)
  function rod(a:V,b:V,r:number,c:number,end=r,n=6,batch=fine){
    const axis=b.clone().sub(a).normalize()
    const u=axis.clone().cross(Math.abs(axis.y)>.95?p(1,0,0):up).normalize()
    const v=axis.clone().cross(u)
    const ring=(i:number)=>u.clone().multiplyScalar(Math.cos(i*2*Math.PI/n)).addScaledVector(v,Math.sin(i*2*Math.PI/n))
    for(let i=0;i<n;i++){
      const l=ring(i),h=ring(i+1)
      const A=a.clone().addScaledVector(l,r),B=a.clone().addScaledVector(h,r)
      const C=b.clone().addScaledVector(h,end),D=b.clone().addScaledVector(l,end)
      batch.quad(A,B,C,D,c)
      if(r>.07){batch.tri(a,B,A,c);batch.tri(b,D,C,c)}
    }
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,batch=fine){
    const corners=(Y:number)=>[p(x-w/2,Y,z-d/2),p(x-w/2,Y,z+d/2),p(x+w/2,Y,z+d/2),p(x+w/2,Y,z-d/2)]
    const a=corners(y-h/2),b=corners(y+h/2)
    batch.quad(b[0],b[1],b[2],b[3],c)
    batch.quad(a[3],a[2],a[1],a[0],c)
    for(let i=0;i<4;i++){const j=(i+1)%4;batch.quad(a[i],a[j],b[j],b[i],c)}
  }
  // Stern to bow. Pull in the lower stations to form the counter and raked stem.
  const stations=[[-21.73,.09],[-21.6,1],[-21.2,1.95],[-20.6,2.66],[-19.6,3.21],[-18,3.6],
    [-16,3.78],[-13,3.89],[-10,3.915],[-4,3.915],[3,3.915],[8,3.9],[11,3.75],
    [13,3.45],[15,2.95],[17,2.26],[19,1.42],[21,.45],[21.73,.045]]
  const sheer=(z:number)=>2.76+.00095*z*z+.011*z
  function rail(a:V,b:V){
    for(const h of [.33,.65,1])rod(a.clone().addScaledVector(up,h),b.clone().addScaledVector(up,h),h===1?.045:.022,h===1?teak:white)
    const count=Math.ceil(a.distanceTo(b)/1.42)
    for(let i=0;i<count;i++){
      const q=a.clone().lerp(b,i/count)
      rod(q,q.clone().add(up),.032,white)
    }
  }
  const sections=stations.map(([z,w])=>{
    const y=sheer(z)
    const point=(h:number,f:number,t:number)=>p(w*f,h,z-t*(1.85*Math.pow(Math.max(0,z/21.73),4)-3.3*Math.pow(Math.max(0,-z/21.73),5)))
    return [point(-1.65,.12,1.25),point(-1.32,.77,1.16),point(-.65,.94,1.07),
      point(.16,.972,1),point(y-1,.998,.36),point(y,1,0)]
  })
  for(const s of [-1,1]){
    const mirror=(q:V)=>p(s*q.x,q.y,q.z)
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1].map(mirror),b=sections[i].map(mirror)
      for(let j=0;j<5;j++)body.quad(a[j],a[j+1],b[j+1],b[j],[0x62352c,0x8c4736,0xb26b50,navy,0x19273d][j])
      rod(a[4],b[4],.092,black)
      const A=a[5],B=b[5]
      body.quad(A,B,p(0,B.y,B.z),p(0,A.y,A.z),deck)
      if(B.z<=-16)rail(A,B)
      if(A.z>=11){
        const top=(q:V)=>p(q.x,q.y+.7,q.z)
        body.quad(A,B,top(B),top(A),navy)
        rod(top(A),top(B),.045,black)
      }
    }
    for(const z of [-15,-13.5,-12,-10.5,-9,-7.5,-6,3,4.3,5.6,6.9,8.2,9.5]){
      const x=z===-15?3.79:z>9?3.81:3.87
      rod(p(s*(x-.1),1.23,z),p(s*(x+.04),1.23,z),.175,steel,.175,12)
      rod(p(s*(x+.04),1.23,z),p(s*(x+.055),1.23,z),.137,black,.137,12)
    }
    // Painted bow lettering and three tapered whiskers follow the flare.
    // Stroke coordinates on a 3 by 3 grid, with a rounded bowl for the D.
    const glyphs=[
      [[0,3,6,7,8,5,2,1,0]], [[0,3,6,7,8]],
      [[6,0,1,[1.5,.12],[1.86,.47],5,[1.86,1.53],[1.5,1.88],7,6]],
      [[2,1,0,3,6,7,8],[3,4,5]], [[6,3,0,4,8,5,2]],
      [[0,3,6],[0,1,2,5,4,3],[5,8,7,6]], [[0,3,6,7,8,5,2]],
      [[0,3,6],[0,1,2,5,4,3],[4,8]], [[2,1,0,3,6,7,8,5,4]]
    ]
    const bow=(z:number,y:number)=>p(s*(.06+(z<17?2.26+(17-z)*.345:z<19?2.26-(z-17)*.42:1.42-(z-19)*.485)),y,z)
    glyphs.forEach((glyph,i)=>{
      for(const path of glyph){
        const pt=(k:number|number[])=>{
          const [x,y]=typeof k==='number'?[k%3,Math.floor(k/3)]:k
          return bow(16.9-s*(i*.38-1.52+(x-1)*.11),3.56-y*.134)
        }
        for(let j=1;j<path.length;j++)rod(pt(path[j-1]),pt(path[j]),.023,white)
      }
    })
    for(let i=0;i<3;i++)rod(bow(19.1+.13*i,3.77-i*.115),bow(20.88,3.91-i*.115),.041,white)
    rod(p(s*1.3,1.35,18),p(s*1.85,1.35,18),.24,black,.21,10)
    rod(p(s*1.86,1.4,18),p(s*1.88,.85,17.8),.08,steel)
    rod(p(s*1.88,.88,17.5),p(s*1.88,.88,18.15),.08,black)
  }
  for(const row of [sections[0],sections.at(-1)!]){
    const across=(q:V)=>p(-q.x,q.y,q.z)
    for(let i=1;i<row.length;i++)body.quad(row[i-1],row[i],across(row[i]),across(row[i-1]),navy)
  }

  // Saloon, raised wheelhouse and open promenade deck.
  box(0,3.83,-2.5,7.56,2.4,27,white,body)
  box(0,5.04,-2.5,7.68,.13,27,white,body)
  box(0,5.13,-5.6,7.48,.06,20.6,deck,body)
  box(0,6.19,7.75,7.55,2.25,6.5,white,body)
  box(0,7.34,7.75,7.81,.15,6.82,white,body)
  box(0,7.92,7.2,5.72,1.13,4.45,white,body)
  box(0,8.52,7.2,5.94,.13,4.68,white,body)
  box(0,5.94,-13.55,7.44,1.74,4.9,white,body)
  box(0,6.86,-13.55,7.6,.16,5.05,white,body)
  box(0,6.1,1,3.52,2,7,white,body)
  box(0,7.12,1,3.8,.14,7.25,white,body)
  for(const s of [-1,1]){
    for(const z of [-1,1.3,3.6,5.9,8.2,10.15]){
      box(s*3.79,4,z,.04,1.03,1.5,steel)
      box(s*3.82,4,z,.03,.91,1.38,glass)
    }
    for(const z of [-12,-10,-8,-6,-4])rod(p(s*3.77,4,z),p(s*3.82,4,z),.22,glass,.22,14)
    for(const z of [5.4,7.05,8.7,10.32]){
      box(s*3.79,6.55,z,.06,.93,1.13,teak)
      box(s*3.86,6.95,z,.18,.055,1.19,white)
      box(s*3.83,6.55,z,.04,.82,1,glass)
    }
    for(const z of [-15,-13.6,-12.2])box(s*3.74,5.98,z,.05,1.1,1.19,glass)
    for(const z of [-1.6,-.3,1,2.3,3.6])box(s*1.78,6.26,z,.06,.84,1,glass)
    for(const z of [5.8,7,8.2])box(s*2.92,7.94,z,.06,.63,.07,white)
    box(s*2.88,7.94,6.97,.05,.58,3.36,glass)
    rail(p(s*3.76,5.12,-11.1),p(s*3.76,5.12,4.5))
    for(const z of [-9,-5,2]){
      const ring=(i:number)=>p(s*3.82,5.66+.34*Math.sin(i*Math.PI/8),z+.34*Math.cos(i*Math.PI/8))
      for(let i=0;i<16;i++)rod(ring(i),ring(i+1),.079,i%4?orange:white)
    }
    // Slatted seats and white tubular frames.
    for(const z of [-9.8,-8.35,-6.9,-5.45,-4,-2.55]){
      for(const y of [5.57,5.83,6])box(s*2.1,y,z,y===5.57?2.45:2.4,.11,y===5.57?.48:.09,teak)
      for(const x of [1.13,3.08])rod(p(x*s,5.16,z),p(x*s,6,z),.04,white)
    }
    for(const z of [3,4.55,6.1]){
      const at=(x:number)=>p(s*x,7.88,z)
      rod(at(2),at(3.55),.46,white,.46,16)
      for(const x of [2.3,3.21])rod(at(x),at(x+.06),.473,steel,.473,16)
      box(s*2.8,7.36,z,1.8,.16,1,steel)
    }
  }
  for(let i=-2;i<=2;i++){
    const x=i*1.41
    box(x,6.57,11.02,1.23,1,.055,teak)
    rod(p(x-.32,6.14,11.11),p(x+.15,6.83,11.11),.019,black)
    box(x,6.57,11.06,1.1,.88,.04,glass)
    if(i)box(x,4,11.02,.78,.87,.06,glass)
    box(x,5.97,-16.02,1.15,1.13,.08,glass)
  }
  box(0,3.98,11.04,1.1,2,.09,steel)
  box(0,4.35,11.11,.77,.82,.05,glass)

  // Cream funnel with a dark cap, ventilators, radar and rescue tender.
  for(const [a,b,r,c] of [[7.16,8.96,1.06,0xe3c490],[8.96,9.38,1.08,navy]])
    rod(p(0,a,1),p(0,b,1),r,c,r,24,body)
  for(const s of [-1,1]){
    rod(p(s*1.33,7.18,-1.7),p(s*1.33,8.08,-1.7),.2,brass)
    rod(p(s*1.33,8.08,-1.7),p(s*1.33,8.25,-1.7),.34,brass)
    rod(p(s*.72,6.95,-15.15),p(s*.72,7.26,-12.47),.24,steel)
    rod(p(s*.72,7.26,-12.47),p(0,7.38,-11.85),.24,steel)
    rod(p(s*2.6,6.9,-14),p(s*1.4,8.34,-13),.11,brass)
    rod(p(s*1.4,8.34,-13),p(0,7.36,-13),.02,black)
  }
  box(0,7.03,-13.64,1.42,.26,3.04,black)
  rod(p(0,8.5,5.7),p(0,9.96,5.7),.14,white)
  box(0,10,5.7,2.16,.2,.31,white)
  for(const [z,base,h] of [[8.3,8.55,15.85],[-8.25,5.15,15.1]]){
    rod(p(0,base,z),p(0,h,z),.155,0x723629,.052,10,body)
    rod(p(0,h,z),p(0,h+.89,z),.023,steel)
    for(const s of [-1,1]){
      const tip=p(2*s,h-2,z)
      rod(p(0,h-2,z),tip,.054,teak)
      rod(tip,p(0,h,z),.017,black)
      rod(tip,p(s*3.3,base-1.1,z),.014,steel)
      rod(p(0,h-1,z),p(s*3.4,5.22,z-2),.015,steel)
      rod(p(0,h-2.1,z),p(s*1.66,h-2.1,z),.04,black)
      box(s*1.66,h-2.23,z,.14,.23,.14,s>0?0xb62922:0x298455)
    }
    // Signal flags hanging from the yardarms.
    const flag=(i:number,j:number)=>p(-1.58-.14*Math.sin(i),h-2.25-.39*j-.15*i,-.29*i+z)
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      const c=z>0?(j===1||i===1?0xbb302b:white):(i===0?white:navy)
      fine.quad(flag(i,j),flag(i+1,j),flag(i+1,j+1),flag(i,j+1),c)
    }
    for(let i=0;i<3;i++)box(.15,h-.42-i*.48,z,.27,.21,.21,white)
  }
  rod(p(0,14,8.3),p(0,13.5,-8.25),.016,black)
  rod(p(0,3,-21),p(0,6,-21.5),.05,teak)
  for(let i=0;i<8;i++){
    const flag=(k:number,y:number)=>p(.16*Math.sin(k*.86),5.94-.035*k-y,-21.51-k*.22)
    fine.quad(flag(i,0),flag(i,.95),flag(i+1,.95),flag(i+1,0),0xb72a30)
    if(i<4)for(const s of [-1,1]){
      const canton=(k:number,y:number)=>flag(k,y).add(p(s*.013,0,0))
      fine.quad(canton(i,0),canton(i,.48),canton(i+1,.48),canton(i+1,0),navy)
      for(const slope of [-.12,0,.12]){
        const y=.24+(i-2)*slope,end=y+slope
        rod(canton(i,y),canton(i+1,end),.024,white)
      }
    }
  }
  // Folded hydraulic cargo crane, hatch coaming and anchor windlass.
  box(0,3.28,15.3,3.55,.53,3.38,0x344e64,body)
  rod(p(-1.94,3,12.44),p(-1.94,5.84,12.44),.32,black,.27,10,body)
  rod(p(-1.94,5.84,12.44),p(-1.3,4.28,16.59),.26,0x343940,.15,8,body)
  rod(p(-1.94,4.43,12.44),p(-1.52,5,14.75),.1,steel)
  rod(p(-1.3,4.28,16.59),p(-1.3,3.73,16.59),.035,black)
  box(0,3.56,18.46,1.73,.34,.78,black)
  for(const s of [-1,1]){
    rod(p(s*.33,3.83,18.46),p(s*.93,3.83,18.46),.29,steel,.29,12)
    for(const z of [-18,16.8]){
      const x=s*(z<0?3:2)
      rod(p(x,3,z),p(x,3.88,z),.15,black)
      rod(p(x,3.85,z),p(x,3.94,z),.22,black)
    }
  }
  const hull=body.finish(),details=fine.finish()
  hull.name='MS Oldenburg'
  hull.material.side=details.material.side=DoubleSide
  return {hull,details}
}
