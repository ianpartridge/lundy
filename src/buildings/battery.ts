import {Vector3} from 'three/webgpu'
import {batteryVisitors} from './battery-visitors.ts'
import type {Detail} from './detail.ts'
import type {Site} from './landmarks.ts'

// Local axes follow each surveyed north wall, with positive depth southward
// across the plan. All dimensions are metres. See docs/battery.md.
type Opening=[centre:number,width:number,sill:number,head:number]
const stone=0xe6dfd0,cap=0xfff9e9,brick=0xc87c55,iron=0x664538

export function battery(mesh:Detail,site:Site,x:number,z:number){
  const gunHouse=frame('Gun house',46.39)
  const port:Opening=[1.95,1.18,.47,1.57]
  function frame(name:string,level:number){
    const [a,b]=site.ruins!.find(r=>r.name===name)!.points
    const u=new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize()
    const point=(s:number,d:number,h:number)=>new Vector3(
      x+a[0]+s*u.x-d*u.z,level+h,z+a[1]+s*u.z+d*u.x)
    // A prism with independently sloped soffit and crown along its length.
    function slab(l:number,r:number,f:number,k:number,low:number,high:number,
                  tint=stone,endLow=low,endHigh=high){
      const p=[point(l,f,low),point(l,k,low),point(r,k,endLow),point(r,f,endLow)]
      const q=[point(l,f,high),point(l,k,high),point(r,k,endHigh),point(r,f,endHigh)]
      mesh.quad(q[0],q[1],q[2],q[3],tint===stone?cap:tint)
      mesh.quad(p[3],p[2],p[1],p[0],tint)
      p.forEach((v,i)=>{const j=(i+1)%4;mesh.quad(v,p[j],q[j],q[i],tint)})
    }
    // Switch axes for cross walls. Leave true voids below the lintels.
    function wall(cross:boolean,at:number,l:number,r:number,h:number,holes:Opening[]=[],
                  rise=0,w=.48,base=-1){
      const top=(s:number)=>h+rise*(1-Math.abs(2*(s-l)/(r-l)-1))
      function run(i:number,j:number,y:number,t:number,end=t,tint=stone,extra=0){
        const f=at-w/2-extra,k=at+w/2+extra
        if(!cross)slab(i,j,f,k,y,t,tint,y,end)
        else {
          const p=(s:number,d:number,v:number)=>point(d,s,v)
          const a=p(i,f,y),b=p(j,f,y),c=p(j,k,y),d=p(i,k,y)
          const e=p(i,f,t),g=p(j,f,end),m=p(j,k,end),n=p(i,k,t)
          mesh.quad(e,g,m,n,tint===stone?cap:tint);mesh.quad(d,c,b,a,tint)
          mesh.quad(a,b,g,e,tint);mesh.quad(b,c,m,g,tint)
          mesh.quad(c,d,n,m,tint);mesh.quad(d,a,e,n,tint)
        }
      }
      function solid(i:number,j:number,y:number){
        const mid=(l+r)/2
        if(rise&&i<mid&&mid<j){solid(i,mid,y);solid(mid,j,y);return}
        run(i,j,y,top(i),top(j))
      }
      let start=l
      for(const [centre,width,sill,head] of holes){
        const i=centre-width/2,j=centre+width/2
        solid(start,i,base)
        run(i,j,base,sill)
        solid(i,j,head)
        run(i-.17,j+.17,head-.02,head+.2,head+.2,cap,.025)
        if(sill>0)run(i-.08,j+.08,sill-.12,sill+.01,sill+.01,cap,.045)
        start=j
      }
      solid(start,r,base)
      // Thin uneven courses of exposed, lichen-stained coping.
      const count=2*Math.ceil((r-l)/.92)
      for(let j=0;j<count;j++){
        const i=l+(r-l)*j/count,k=l+(r-l)*(j+1)/count
        const thickness=.053+.024*Math.sin(j*7.7+at)
        run(i,k,Math.min(top(i),top(k))-.02,top(i)+thickness,top(k)+thickness,
          [0xd8d39b,0xe2dfc6,0xc1bf8a,0xede9d5][j%4],.014)
      }
    }
    return {point,slab,wall}
  }

  {
    const {wall,slab,point}=gunHouse
    // Granite apron and parapets. West is the low end of the recoil tracks.
    slab(-4.35,5.3,-2.65,6.45,-4.6,-.22,stone,-1.1,.04)
    slab(5.29,7.78,1.26,6.31,-2,.041,stone,-2,.17)
    slab(-4.45,-3.94,-2.7,6.5,-5.2,.56)
    for(const d of [-2.46,6.24])slab(-4,5.4,d-.22,d+.22,-2,.63,stone,-.7,.86)
    for(const d of [0,3.9]){
      wall(false,d,-.22,4.74,2.52,[[2.25,.62,1.02,1.64]])
      slab(-1.62,-.2,d-.29,d+.29,-.55,.15,stone,-.55,2.36)
    }
    wall(true,0,.24,3.66,2.52,[port],.73)
    wall(true,4.52,.24,3.66,2.52,[[1.95,1.37,0,2.04]],.73)
    // Surviving timber jambs sit inside the masonry openings.
    const oak=0x866043
    for(const d of [.14,3.76]){
      for(const s of [1.94,2.49])slab(s,s+.07,d-.06,d+.06,1.02,1.64,oak)
      slab(2,2.5,d-.06,d+.06,1.56,1.64,oak)
    }
    for(const d of [1.27,2.54])slab(4.52,4.68,d,d+.09,0,2.04,oak)
    slab(4.52,4.68,1.35,2.55,1.93,2.04,oak)
    slab(.25,4.27,.25,3.65,-.3,.05,0xb79777)
    for(const d of [-1.12,5.02]){
      slab(-3.92,5.1,d-.84,d+.84,-.4,-.06,0xcd9072,-.2,.16)
      for(const side of [-1,1]){
        const c=d+side*.48
        slab(-3.9,5,c-.12,c+.12,-.16,-.035,cap,0,.185)
        slab(-3.88,4.98,c-.047,c+.047,-.07,-.029,0x70675a,.14,.191)
        slab(.9,3.04,c-side*.095-.07,c-side*.095+.07,.34,.87,iron,.38,.67)
      }
      // Turned profiles along the bore, and four iron trucks across it.
      function turn(s:number,y:number,profile:number[][],wheel=false){
        const ring=(i:number,j:number)=>{
          const [offset,r]=profile[i],a=j*Math.PI/8
          return wheel?point(s+r*Math.cos(a),d+offset,y+r*Math.sin(a)):
            point(s+offset,d+r*Math.cos(a),y+r*Math.sin(a)-.045*offset)
        }
        for(let i=1;i<profile.length;i++)for(let j=0;j<16;j++){
          const a=ring(i-1,j),b=ring(i,j),c=ring(i,j+1),e=ring(i-1,j+1)
          const tint=!wheel&&i===1?0x211c19:i%2?iron:0x805641
          if(wheel)mesh.quad(a,e,c,b,tint)
          else mesh.quad(a,b,c,e,tint)
        }
      }
      turn(0,.95,[[-.05,.075],[-.53,.075],[-.53,.155],[-.41,.16],[-.34,.13],
        [1.1,.19],[1.12,.22],[1.2,.22],[1.22,.19],[2.15,.24],[2.19,.27],
        [2.3,.27],[2.42,.105],[2.56,.1],[2.57,.005]])
      for(const s of [1.18,2.76])for(const c of [-.48,.48]){
        turn(s,.30+s*.025,[[c-.085,.005],[c-.085,.23],[c+.085,.23],[c+.085,.005]],true)
      }
      slab(.96,2.96,d-.35,d+.35,.41,.55,iron)
    }
  }

  {
    // The survey rectangle surrounds the privies. The vaulted magazine
    // continues west from their shared wall in the 2023 orthophoto.
    const {slab,wall}=frame('Battery magazine',52.27)
    for(const d of [0,3.23]){
      wall(false,d,-3.52,.08,2.19,d? [[-1.7,.92,0,1.91]]: [[-1.7,.23,1.67,1.92]],.81)
      wall(false,d,.08,3.68,2.19,d? [[.98,.8,0,1.88],[2.77,.8,0,1.88]]:[],.72)
    }
    for(const s of [-3.31,.08,1.88,3.48])wall(true,s,.24,2.99,2.2,[],0,.4,-3.4)
    slab(-3.52,3.68,-.23,3.46,-6,.015)
    const vault=(s:number)=>1.69+Math.sqrt(Math.max(0,1.48**2-(s+1.72)**2))*.66
    const roof=(s:number)=>3.04-.46*Math.abs(s+1.72)
    for(let i=0;i<20;i++){
      const l=-3.2+i*.148,r=l+.148
      slab(l,r,.236,2.994,vault(l),roof(l),0xd6ae86,vault(r),roof(r))
    }
  }

  {
    const {wall,slab}=frame('Battery cottages',57.99)
    // Keep the aerial grass visible inside the shell.
    for(const s of [0,14.18])slab(s-.27,s+.27,.49,7.72,-2.3,.12)
    slab(-.27,14.45,7.15,7.72,-2.3,.12)
    for(const l of [0,11.62])slab(l,l+2.56,.49,1.05,-2.3,.12)
    slab(2.25,11.93,-.3,.5,-2.3,.12)
    slab(5.73,8.45,-2.09,-.28,-2.3,.08)
    // Shared projecting porch, two front rooms and recessed end outshuts.
    wall(false,0,2.33,11.85,2.67,[[4.41,1.12,.67,2.18],[6.37,.85,0,2.05],
      [7.81,.85,0,2.05],[9.77,1.12,.67,2.18]])
    wall(false,-1.8,5.8,8.38,2.36,[[7.09,.74,.89,1.92]],.72)
    for(const s of [6,8.18])wall(true,s,-1.56,-.24,2.36,[[-.9,.87,0,2.02]],0,.4)
    wall(false,7.44,-.2,14.38,2.66,[[4.46,1.14,.76,2.15],[9.72,1.14,.76,2.15]])
    // Recessed wings have lower roof lines.
    for(const east of [false,true]){
      const end=east?14.18:0,inner=east?11.62:2.56
      const l=east?11.87:.22,r=east?13.96:2.31
      wall(false,.78,l,r,2.25,[[(l+r)/2,.71,.96,1.87]])
      wall(true,end,.56,7.2,2.26,[[2.33,.75,.84,1.87],[4.88,.92,0,1.97]],.76,.44)
      wall(true,inner,.24,7.2,2.68,[[2.61,.84,0,2],[5.42,.84,0,2]],1.76)
      wall(false,5.97,l,r,1.96,[[(l+r)/2,.78,0,1.77]],0,.32)
      wall(false,3.75,east?7.35:2.81,east?11.37:6.83,.34,[],0,.29)
    }
    wall(true,7.09,.24,7.2,2.74,[],1.89,.5)
    slab(6.47,7.71,2.92,4.54,-.5,4.92)
    slab(6.52,7.66,2.98,4.48,4.92,5.34,cap)
    slab(6.62,7.56,3.03,4.43,5.34,6.82,brick)
    slab(6.55,7.63,2.96,4.5,6.8,6.99,0xd99165)
    for(const d of [3.4,4.06])slab(6.79,7.39,d-.22,d+.22,6.98,7.005,0x443930)
    // Granite fireplace surrounds either side of the shared stack.
    for(const l of [6.21,7.69]){
      for(const d of [2.36,4.11]){
        slab(l,l+.28,d,d+.22,-.4,1.17)
        slab(l,l+.28,d+1.12,d+1.34,-.4,1.17)
        slab(l-.04,l+.32,d-.04,d+1.38,1.17,1.43,cap)
      }
    }
    // Low boundary wall on the exposed side of the cottage path.
    slab(-3.5,14.6,-3.63,-.08,-5,-.48,0xc1ae85,-2,.17)
    for(let i=0;i<36;i++){
      const l=-3.5+i*.5,h=.33+.019*i+.045*Math.cos(i*3)
      slab(l,l+.5,-4,-3.56,-5,h)
      slab(l,l+.5,-4.03,-3.53,h,h+.13,i%3?cap:0xd7d5a2)
    }
  }

  // The diagonal flight descends around the rock rib to the gun platform.
  // Follow the aerial trace in site coordinates independently of wall axes.
  const start=new Vector3(x+39,52.32,z+43),end=new Vector3(x+31.35,46.58,z+52.85)
  const side=new Vector3(end.z-start.z,0,start.x-end.x).normalize()
  const at=(t:number,d:number,h:number)=>start.clone().lerp(end,t).addScaledVector(side,d).setY(h)
  for(let j=0;j<32;j++){
    const i=j/32,k=(j+1)/32,h=start.y+(end.y-start.y)*i
    for(const [l,r,y,tint] of [[-.66,.66,h,cap],[-1,-.66,h+.54,stone]]){
      const p=[at(i,l,y),at(k,l,y),at(k,r,y),at(i,r,y)]
      mesh.quad(p[0],p[1],p[2],p[3],tint)
      p.forEach((v,n)=>{
        const w=p[(n+1)%4]
        mesh.quad(v.clone().setY(y-3),w.clone().setY(y-3),w,v,stone)
      })
    }
  }
  // The projecting cap finishes 10 mm above the masonry sill.
  return batteryVisitors((right,up,out)=>gunHouse.point(-.2-out,port[0]+right,port[2]+.01+up))
}
