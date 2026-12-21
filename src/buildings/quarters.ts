import type {Face} from './facades.ts'

// Coordinates along and out from the church-facing elevation. The two
// returns flank the grass path on the 2023 aerial. Heights follow the bank.
type End=[number,number,number]
function enclosures(f:Face){
  const left:End[]=[[-.32,2.27,-.16],[6.58,3.78,-.36],[11.4,5.71,-.68],[6,19.2,-1.19]]
  const right:End[]=[[10.17,20.64,-1.43],[15.96,7.82,-.94],[28.42,14.08,-2.22],[41.17,17.17,-2.16]]
  const granite=[0x88857b,0xa29c8a,0x716e63,0xb6b09e,0x99968a]
  for(const path of [left,right]){
    for(let i=1;i<path.length;i++){
      const [x,z,y]=path[i-1],[u,v,w]=path[i]
      const dx=u-x,dz=v-z,length=Math.hypot(dx,dz),n=Math.ceil(length/.47)
      const at=(t:number,h:number,d:number)=>f.at(x+dx*t-d*dz/length,y+(w-y)*t+h,z+dz*t+d*dx/length)
      for(const t of [0,1]){
        const d=t ? .28 : -.28
        f.batch.quad(at(t,-.85,d),at(t,-.85,-d),at(t,.73,-d),at(t,.73,d),0x777369)
        const edge=t+(t?1:-1)*.016/length
        for(let j=0;j<6;j++){
          const y=.73-j*.197
          f.batch.quad(at(edge,y-.18,d),at(edge,y-.18,-d),at(edge,y,-d),at(edge,y,d),granite[j%5])
        }
      }
      for(const side of [-1,1]){
        const d=side*.28
        const start=side>0?0:1,end=1-start
        f.batch.quad(at(start,-.85,d),at(end,-.85,d),at(end,.73,d),at(start,.73,d),0x5a584f)
        for(let row=0;row<5;row++)for(let k=0;k<n+row%2;k++){
          const a=Math.max(0,(k-row%2*.5)/n),b=Math.min(1,(k+1-row%2*.5)/n)-.012/length
          const l=side===1?a:b,r=side===1?b:a,h=.73-row*.197
          const tint=granite[(k*3+row*7+k*row)%5]
          f.batch.quad(at(l,h-.18,d*1.05),at(r,h-.18,d*1.05),at(r,h,d*1.05),at(l,h,d*1.05),tint)
        }
      }
      for(let k=0;k<n;k++){
        const a=k/n,b=(k+1)/n,h=.81+.062*Math.sin(k*4)
        const p=[at(a,h,.31),at(b,h,.31),at(b,h,-.31),at(a,h,-.31)]
        f.batch.quad(p[0],p[1],p[2],p[3],granite[k%5])
        for(let j=0;j<4;j++){
          const l=(j+1)%4
          f.batch.quad(p[j],p[j].clone().setY(p[j].y-.17),p[l].clone().setY(p[l].y-.17),p[l],granite[(k+1)%5])
        }
      }
    }
  }
}

export function quartersFront(f:Face){
  // Jill Tate's photograph shows two wide three-light casements, then
  // paired lights, a split pair and a pale downpipe at the path.
  for(const [u,w,cols] of [[.033,1.84,3],[.103,1.84,3],[.156,1.24,2],[.217,1.24,2],
    [.284,1.24,2],[.355,1.24,2],[.406,1.33,2],[.474,.71,1],[.497,.71,1],[.55,1.51,2],
    [.62,1.24,2],[.69,1.24,2],[.9,1.24,2],[.963,1.24,2]]){
    const x=f.length*u,y=f.height-1.86
    f.sash(x,y,w,1.22,cols,1)
    f.panel(x,y-.089,w+.13,.078,.16,0x575149,.145)
    if(u===.033||u===.103||u===.217||u===.355)f.panel(x-w/2+.24,y+.08,.29,1.04,.072,0xb8b3af)
    if(u===.497)f.panel(x,y+.78,w,.052,.091,0xdbd6c9)
  }
  for(const t of [.342,.734]){
    const x=t*f.length
    f.panel(x,-.54,.085,f.height+.36,.186,0xcccac3,.089)
    f.panel(x-.067,f.height-.22,.216,.09,.19,0xcccac3,.097)
    for(const y of [.44,2.38])f.panel(x,y,.125,.046,.202,0x6c6660,.13)
  }
  enclosures(f)
}
