import {Vector3} from 'three/webgpu'
import type {Detail} from './detail.ts'

// The eastern rectangle (legacy "yard") has the wide rubble walls and
// gable remnants. The narrower western strip contains the subdivided
// wash houses and courts in the aerial trace. See NT MNA103569.
export function quarterWall(mesh:Detail,points:Vector3[],grades:number[][],east:boolean){
  const [nw,ne,se,sw]=points
  const datum=Math.min(...grades[east?3:1])+.48
  const along=(a:Vector3,b:Vector3,t:number)=>a.clone().lerp(b,t)
  function wall(a:Vector3,b:Vector3,width=.68){
    const axis=b.clone().sub(a),length=axis.length()
    const side=axis.normalize().cross(new Vector3(0,1,0))
    const at=(t:number,h:number,d:number)=>along(a,b,t).addScaledVector(side,d).setY(datum+h)
    function block(l:number,r:number,h:number,base=-2,depth=width,colour=0xe4e4e0){
      const d=depth/2
      const foot=[at(l,base,d),at(r,base,d),at(r,base,-d),at(l,base,-d)]
      const top=foot.map(p=>p.clone().setY(datum+h))
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        mesh.quad(foot[i],foot[j],top[j],top[i],i%2?0xbdbdb7:colour)
      }
      mesh.quad(top[0],top[1],top[2],top[3],0xffffff)
    }
    function broken(l:number,r:number,height:(t:number)=>number){
      const n=Math.ceil((r-l)*length/.36)
      for(let j=0;j<n;j++){
        const t=l+(r-l)*(j+.5)/n
        const h=Math.round(height(t)*5)/5+.07*Math.sin(t*length*3.4)
        block(l+(r-l)*j/n,l+(r-l)*(j+1)/n,h)
      }
    }
    function opening(t:number,door=false){
      const w=(door ? .54 : .49)/length
      if(!door)block(t-w,t+w,.83,-2,width+.1)
      block(t-w,t+w,2.37,2.05,width+.13,0xf4f1e9)
      block(t-w,t+w,2.55,2.37)
    }
    return {length,broken,opening}
  }
  if(east){
    // Broken double peaks and a surviving south return by the last window.
    for(const [a,b] of [[nw,ne],[sw,se]]){
      const end=wall(a,b)
      end.broken(0,1,t=>Math.max(2.5,4.05-5*Math.abs(t-.34),3.65-5*Math.abs(t-.81)))
    }
    const front=wall(ne,se)
    const back=wall(nw,sw)
    for(const run of [front,back]){
      for(const start of [0,2/3]){
        let last=start
        for(const u of [.067,1/6,.266]){
          const t=start+u,door=u===1/6,w=(door ? .54 : .49)/run.length
          run.broken(last,t-w,()=>2.59)
          run.opening(t,door)
          last=t+w
        }
        run.broken(last,start+1/3,()=>2.59)
      }
    }
    back.broken(1/3,.415,t=>2.48-24*(t-1/3))
    back.broken(.59,2/3,t=>2.48-24*(2/3-t))
    front.broken(1/3,.46,t=>2.5-13*(t-1/3))
    front.broken(.49,.56,()=>1.05)
    front.broken(.59,2/3,t=>2.48-24*(2/3-t))
    for(const t of [1/3,2/3]){
      const divider=wall(along(nw,sw,t),along(ne,se,t))
      divider.broken(0,.21,u=>3.24-9*u)
      divider.broken(.66,1,u=>.38+(u-.66)*4.7)
    }
  }else{
    const rear=wall(nw,sw,.55)
    for(const [l,r] of [[0,.151],[.185,.45],[.555,.819],[.86,1]]){
      rear.broken(l,r,t=>2.12+.06*Math.sin(44*t))
    }
    for(const [a,b] of [[nw,ne],[sw,se]])wall(a,b,.55).broken(0,1,()=>2.2)
    const row=(t:number,u:number)=>along(along(nw,sw,t),along(ne,se,t),u)
    for(const t of [.11,.22,.33,.445,.555,.665,.78,.89]){
      wall(row(t,0),row(t,.49),.49).broken(0,1,u=>2.05+.35*u)
    }
    for(const [l,r] of [[.22,.30],[.555,.64],[.74,.78],[.89,.96]]){
      wall(row(l,.49),row(r,.49),.5).broken(0,1,t=>2.3-.6*t)
    }
  }
}
