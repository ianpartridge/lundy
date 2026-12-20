import {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'

const up=new Vector3(0,1,0)
const granite=0xe4e3dc,dressed=0xfffdf5

// Nilfanion's 2010 southeast view shows the higher south gable, unroofed
// privy and three east lintels. MDV20638 locates the doorway and hearth.
// The four survey points are outer corners. Keep openings level across the
// slope, with their sills about 1.3 m above the lower (seaward) ground.
export function hospital(mesh:Detail,points:Vector3[],grade:number[][]){
  const [nw,ne,se,sw]=points
  const datum=Math.min(...grade[1])
  const sill=1.41,head=2.75,top=3.1
  const thickness=.82

  // Stations along each wall run from 0 to 1. Positive depth faces out.
  function run(a:Vector3,b:Vector3,depth=thickness){
    const length=a.distanceTo(b)
    const side=b.clone().sub(a).normalize().cross(up).negate()
    const at=(t:number,h:number,d:number)=>a.clone().lerp(b,t).addScaledVector(side,d).setY(datum+h)
    function block(l:number,r:number,lo:number,hi:number,col=granite,relief=0){
      const base=[at(r,lo,relief),at(l,lo,relief),at(l,lo,-depth),at(r,lo,-depth)]
      const cap=base.map(v=>v.clone().setY(datum+hi))
      // Darker reveals distinguish the thick window openings from the wall
      // behind them, even with the east elevation in the shade.
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        mesh.quad(base[i],base[j],cap[j],cap[i],i%2 ? 0xb5b6af : col)
      }
      mesh.quad(cap[0],cap[1],cap[2],cap[3],dressed)
      mesh.quad(base[3],base[2],base[1],base[0],col)
    }
    // Different surviving courses along the broken skyline. Stepped rather
    // than planar remnants, with the upper stones set slightly out of line.
    function crest(from:number,to:number,base:number,heights:number[]){
      const step=(to-from)/heights.length
      heights.forEach((height,j)=>{
        let y=base
        const n=Math.ceil((height-base)/.34)
        for(let k=1;k<=n;k++){
          const high=base+(height-base)*k/n
          block(from+step*j,from+step*(j+1),y,high,
            [0xe4e3dc,0xf6f7f4,0xd2d4d1,0xe9e8e0][(3*j+k)%4],.012*((7*j+k)%5))
          // Irregular top stones break up the otherwise square steps left
          // by the wall trace. Each small cap partly overlaps the last lift.
          if(k===n&&high>2){
            const u=from+step*j
            const top=[.055,.1,.025,.08,.035][j%5]
            const a=at(u+.09*step,high-.035,.015),b=at(u+.94*step,high-.035,.015)
            const c=at(u+.73*step,high+top,.01),d=at(u+.26*step,high+top*.85,.01)
            const back=(v:Vector3)=>v.clone().addScaledVector(side,-depth*.78)
            mesh.quad(a,b,c,d,granite)
            mesh.quad(back(b),back(a),back(d),back(c),granite)
            mesh.quad(d,c,back(c),back(d),dressed)
            mesh.quad(a,d,back(d),back(a),granite)
            mesh.quad(c,b,back(b),back(c),granite)
          }
          y=high
        }
      })
    }
    function window(x:number,width:number,lintel=true){
      const l=x-width/(2*length),r=x+width/(2*length)
      block(l,r,-1.2,sill-.15)
      block(l-.09/length,r+.09/length,sill-.15,sill,dressed,.105)
      if(lintel)block(l-.21/length,r+.21/length,head,top,dressed,.057)
      return [l,r]
    }
    return {block,crest,window}
  }

  // East face. The corner adjacent to the northeast hearth has lost its
  // lintel and the upper courses of the outer jamb.
  const east=run(ne,se)
  let start=0
  for(const [j,x] of [.135,.374,.612,.85].entries()){
    const [l,r]=east.window(x,1.13,j!==0)
    east.block(start,l,-1.2,j===0?1.88:head)
    east.crest(start,l,j===0?1.88:head,j===0?[2.27,2.38]:[3.03,3.1,3.04,2.99])
    start=r
  }
  east.block(start,1,-1.2,top)

  const south=run(se,sw)
  // Interrupted gable beside the privy, including the surviving lintel.
  south.block(0,.427,-1.2,top)
  south.block(.575,1,-1.2,2.39)
  south.block(.427,.575,2.18,2.52,dressed,.07)
  south.crest(0,.427,top,[3.15,3.43,3.52,3.79,3.84,4.08,4.28,4.46,4.62,4.68,4.52,4.09])
  south.crest(.575,1,2.39,[3.06,3.34,3.47,3.43,3.43,3.55,3.39,3.16,2.82])

  const north=run(nw,ne)
  const [l,r]=north.window(.62,1.05)
  north.block(0,.11,-1.2,2.15)
  north.block(.27,l,-1.2,head)
  north.block(r,1,-1.2,head)
  north.crest(.27,l,head,[3.17,3.51,3.67,3.79,4.03,4.07,3.79])
  north.crest(l,r,top,[3.76,3.87,3.49,3.39])
  north.crest(r,1,head,[3.28,3.21,3.26,3.03,2.95,2.86])

  const west=run(sw,nw)
  west.crest(.35,.46,-1.2,[.52,1.32,1.96])
  west.block(.46,.92,-1.2,head)
  west.crest(.46,.92,head,[2.94,3.08,3.09,3.15,3.02,3.08,3.09,2.88,2.81,2.94,3.02,2.98])
  west.crest(.92,1,-1.2,[2.69,2.28,2.11])

  // MDV20638 gives an internal 1 by .95 m compartment. Its side walls
  // project beyond the main south face and survive to different heights.
  const left=se.clone().lerp(sw,.356),right=se.clone().lerp(sw,.646)
  const offset=se.clone().sub(ne).setLength(1.81)
  const c=left.clone().add(offset),d=right.clone().add(offset)
  run(left,c,.51).crest(0,1,-1.2,[2.57,2.58,2.39,2.21])
  run(c,d,.51).crest(0,1,-1.2,[2.27,2.26,2.06,1.98,1.83])
  run(d,right,.51).crest(0,1,-1.2,[1.85,1.83,2.15,2.29])

  const partition=run(ne.clone().lerp(se,.49),nw.clone().lerp(sw,.49),.46)
  partition.block(0,.52,-1.2,.94)
  partition.block(.68,1,-1.2,.94)
  const hearth=run(nw,ne,1.48)
  hearth.block(.69,.74,-1.2,1.61)
  hearth.block(.85,.89,-1.2,1.61)
  hearth.block(.69,.89,1.61,1.91,dressed)
}
