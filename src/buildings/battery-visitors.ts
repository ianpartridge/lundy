import {Vector3} from 'three/webgpu'
import {Detail} from './detail.ts'

type Point=[number,number,number]
type Section=[fraction:number,width:number,depth:number]

// Coordinates relative to the seat, looking at the couple from the sea.
export function batteryVisitors(place:(...p:Point)=>Vector3){
  const mesh=new Detail()
  const skin=0xe3a78a,black=0x10151e,slate=0x354052,boot=0x373438
  // Elliptical sections along a limb or garment. The first radius runs
  // across the body and the second follows the local front-to-back axis.
  function shape(a:Point,b:Point,sections:Section[],colour:number|((i:number,j:number)=>number),n=10){
    const start=new Vector3(...a),axis=new Vector3(...b).sub(start)
    const across=Math.abs(axis.x)>.9*axis.length()?new Vector3(0,1,0):new Vector3(1,0,0)
    const front=across.cross(axis).normalize()
    const right=front.clone().cross(axis).normalize()
    let previous:Vector3[]=[]
    for(const [i,[t,w,d]] of sections.entries()){
      const centre=start.clone().addScaledVector(axis,t)
      const ring=Array.from({length:n},(_,j)=>{
        const angle=j*2*Math.PI/n
        const v=centre.clone().addScaledVector(right,w*Math.cos(angle)).addScaledVector(front,d*Math.sin(angle))
        return place(v.x,v.y,v.z)
      })
      for(let j=0;j<n;j++){
        const k=(j+1)%n,tint=typeof colour==='number'?colour:colour(i,j)
        if(i)mesh.quad(previous[j],previous[k],ring[k],ring[j],tint)
        if(i===0||i===sections.length-1){
          const c=place(centre.x,centre.y,centre.z)
          if(i)mesh.tri(c,ring[j],ring[k],tint)
          else mesh.tri(c,ring[k],ring[j],tint)
        }
      }
      previous=ring
    }
  }
  function tube(a:Point,b:Point,r:number,s:number,tint:number){
    shape(a,b,[[0,r,r],[1,s,s]],tint,8)
  }
  function oval(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
    shape([x,y-h,z],[x,y+h,z],[[0,w*.42,d*.42],[.24,w*.87,d*.87],[.55,w,d],[.81,w*.8,d*.8],[1,w*.38,d*.38]],tint)
  }
  for(const side of [-1,1]){
    const hat=side===1,x=side*.247,head=hat?.774:.804
    const coat=hat?0x192432:0x1a2943,pants=hat?0x22232d:0x23314a
    const shirt=hat?0xb6c5dc:0xb74e68
    shape([x,0,0],[x,head-.12,.046],[[0,.163,.106],[.13,.198,.151],[.48,.171,.125],
      [.82,.202,.132],[.92,.188,.112],[1,.09,.091]],coat,12)
    oval(x,.414,.125,.093,.22,.058,shirt)
    oval(x,.611,.004,.19,.105,.14,black)
    tube([x,.59,.042],[x,head,.06],.068,.065,skin)
    for(const sign of [-1,1]){
      const hip=x+sign*.094,knee=hip+sign*.016,foot=knee+sign*.014
      const reach=hat?.388:.427
      shape([hip,.115,-.04],[knee,.078,reach],[[0,.103,.1],[.26,.107,.107],[.84,.084,.082],[1,.08,.077]],pants)
      shape([foot,-.49,reach+.064],[knee,.078,reach],[[0,.077,.076],[.09,.086,.083],
        [.18,.071,.072],[.63,.084,.091],[.89,.076,.08],[1,.081,.085]],pants)
      oval(knee,.078,reach,.082,.083,.084,pants)
      const shoe=reach+.126
      shape([foot,-.609,shoe],[foot,-.566,shoe],
        [[0,.077,.158],[1,.084,.165]],black,12)
      shape([foot,-.573,shoe],[foot,-.433,shoe],
        [[0,.084,.166],[.32,.083,.157],[.54,.078,.12],[1,.074,.086]],boot,12)
      for(let i=0;i<3;i++)tube([foot-.048,-.439-i*.012,reach+.18+i*.027],
        [foot+.048,-.446-i*.012,reach+.18+i*.027],.006,.006,hat?0x855569:slate)

      // Open jacket edges, elbows tucked in, outside hands resting on knees.
      tube([x+sign*.092,.614,.134],[x+sign*.12,.19,.139],.051,.059,coat)
      const inner=side!==sign
      const shoulder:Point=[x+sign*.171,.554,.044]
      const elbow:Point=[x+sign*(inner?.167:.213),.297,.117]
      const wrist:Point=[inner?side*.055:x+sign*.135,inner?.238:.203,inner?.343:reach-.082]
      oval(...shoulder,.082,.089,.091,coat)
      tube(shoulder,elbow,.085,.068,coat)
      oval(...elbow,.07,.071,.071,coat)
      tube(elbow,wrist,.072,.054,coat)
      if(inner){
        oval(side*.022,hat?.224:.24,.386,.052,.036,.052,skin)
        oval(-side*.008,hat?.249:.26,.411,.034,.016,.019,skin)
      }else oval(wrist[0],.179,reach-.011,.043,.037,.072,skin)
    }
    // Faces point straight out from the port.
    shape([x,head-.125,.065],[x,head+.05,.065],
      [[0,.043,.062],[.23,.076,.092],[.61,.099,.11],[1,.096,.103]],skin,12)
    oval(x,head-.01,.173,.017,.026,.022,skin)
    for(const sign of [-1,1]){
      oval(x+sign*.097,head-.004,.063,.015,.029,.018,skin)
      oval(x+sign*.043,head+.012,.165,hat?.009:.049,hat?.007:.029,hat?.008:.019,black)
      tube([x+sign*.035,head-.044,.162],[x+sign*.002,head-.05,.167],.004,.004,0x904e46)
      if(!hat){
        tube([x+sign*.084,head+.02,.168],[x+sign*.102,head+.017,.048],.008,.008,black)
        tube([x+sign*.113,.61,.186],[x+sign*.048,.355,.228],.013,.013,black)
        const barrel=x+sign*.048
        tube([barrel,.248,.239],[barrel,.387,.217],.045,.031,black)
        tube([barrel,.279,.234],[barrel,.318,.228],.047,.045,slate)
      }
    }
    if(hat){
      const knit=[0xd35475,0x50659d,0xe7e2f2,0x253559,0xeca3b6]
      shape([x,head+.04,.066],[x,head+.164,.066],
        [[0,.117,.135],[.21,.118,.139],[.38,.116,.135],[.58,.108,.127],[.8,.086,.095],[1,.043,.06]],
        (i,j)=>knit[(j+Math.floor(j/3)+i*2)%knit.length],24)
    }else{
      tube([x-.023,head+.021,.174],[x+.023,head+.021,.174],.008,.008,black)
      shape([x,head+.046,.065],[x,head+.147,.065],
        [[0,.1,.108],[.5,.091,.102],[.85,.066,.073],[1,.034,.043]],0xaaa9a5,12)
      oval(x,head+.045,.001,.106,.081,.085,0x89888a)
    }
  }
  const visitors=mesh.finish()
  visitors.name='Battery visitors'
  return visitors
}
