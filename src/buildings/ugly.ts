import * as T from 'three/webgpu'
import {local,type Grid} from '../terrain/grid.ts'
import {Detail} from './detail.ts'
import type {Survey} from './village.ts'

// The straight drip edge in the 2023 orthophoto runs from (213982.4,
// 144122.8) to (213979.6,144125.3). Positive z faces out onto the path.
export function theUgly(grid:Grid,site:Survey){
  const [x0,z0]=local(grid,site.west,site.north)
  const shell=new Detail(),trim=new Detail()
  const point=(x:number,y:number,z:number)=>new T.Vector3(x0-.75*x+.66144*z,89.51+y,z0-.66144*x-.75*z)
  let seed=371
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const roof=(z:number)=>2.18+.055*z
  const radius=1.71,inside=1.35
  // Distance along the two short returns and semicircular back.
  const run=.52,arc=Math.PI*radius,end=2*run+arc
  function wall(s:number,r:number,y:number){
    const a=T.MathUtils.clamp((s-run)/radius,0,Math.PI)
    const z=-.69+Math.max(run-s,s-run-arc,0)-r*Math.sin(a)
    return point(-r*Math.cos(a),y,z)
  }
  const outline=[0,...Array.from({length:41},(_,i)=>run+i*arc/40),end]
  for(let i=1;i<outline.length;i++){
    const a=outline[i-1],b=outline[i]
    for(const r of [inside,radius]){
      const [l,h]=r===inside?[a,b]:[b,a]
      const at=(s:number,y:number)=>wall(s,r,y)
      const top=(s:number)=>roof(-.69-r*Math.sin((s-run)/radius))
      shell.quad(at(l,-1.2),at(h,-1.2),at(h,top(h)),at(l,top(l)),r===inside?0x696254:0x756c5c)
    }
  }
  for(const s of [0,end]){
    const [l,r]=s===0?[radius,inside]:[inside,radius]
    shell.quad(wall(s,l,-1.2),wall(s,r,-1.2),wall(s,r,2.18),wall(s,l,2.18),0x786f63)
  }

  // Chipped, proud faces with individually bevelled edges and recessed mortar.
  const granite=[0xb6ad98,0x887e6b,0xbcb8aa,0x999587,0x807c70,0xa8a190,0x736e60]
  function block(at:(u:number,v:number,d:number)=>T.Vector3,w:number,h:number,tint:number){
    const corners=[[0,.19],[.12,0],[.86,0],[1,.17],[1,.81],[.87,1],[.14,1],[0,.8]]
    const depth=.024+rand()*.028
    const rings=corners.map(([u,v])=>{
      const x=u*w+(.5-u)*rand()*.061,y=v*h+(.5-v)*rand()*.046
      return [at(x,y,-.022),at(x+(.5-u)*.034,y+(.5-v)*.032,depth+rand()*.014)]
    })
    const centre=at(w/2,h/2,depth+.009)
    for(let i=0;i<8;i++){
      const [a,b]=rings[i],[c,d]=rings[(i+1)%8]
      trim.quad(a,c,d,b,tint)
      trim.tri(b,d,centre,tint)
    }
  }
  let row=0
  for(let y=-.88;y<2.04;row++){
    const h=Math.min(.128+rand()*.105,2.16-y)
    for(const r of [radius,inside]){
      for(let a=0;a<end;){
        const w=end-a<.65?end-a:.22+rand()*.29
        const tint=granite[Math.floor(rand()*granite.length)]
        const shade=r===inside?0x010101*Math.round(12+14*Math.sin(Math.PI*a/end)):0
        if(y+h<roof(-.69-r*Math.sin((a+w/2-run)/radius))+.045)
          block((u,v,d)=>wall(r===inside?a+u:a+w-u,r+(r===inside?-d:d),y+v),w,h,tint-shade)
        a+=w
      }
    }
    for(const sign of [-1,1]){
      const tint=(row+sign)%4===0?0xa96d51:granite[Math.floor(rand()*granite.length)]
      block((u,v,d)=>point(sign*1.53+u-.18,y+v,-.17+d),.36,h,tint)
    }
    y+=h
  }

  // A shallow sheet roof, with timber soffit and folded metal rim.
  const edge=[[-1.87,.05],...Array.from({length:41},(_,i)=>{
    const a=i*Math.PI/40
    return [-1.87*Math.cos(a),-.69-1.87*Math.sin(a)]
  }),[1.87,.05]]
  function cap(poly:number[][],height:(z:number)=>number,thickness:number,top:number,side:number,bottom:number){
    const mid=(dy:number)=>point(0,height(-1)+dy,-1)
    for(let i=0;i<poly.length;i++){
      const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length]
      const a=point(x,height(z),z),b=point(u,height(v),v)
      const c=b.clone().setY(b.y-thickness),d=a.clone().setY(a.y-thickness)
      shell.tri(mid(0),b,a,top)
      shell.quad(a,b,c,d,side)
      shell.tri(mid(-thickness),d,c,bottom)
    }
  }
  cap(edge,z=>roof(z)+.105,.105,0x9da4a5,0x848584,0x635747)
  cap(edge.map(([x,z])=>[x*.91,z*.94-.16]),()=>0,1.1,0x3c352b,0x78705e,0x534936)

  function plank(x:number,y:number,z:number,w:number,h:number,l:number,tint:number,angle=0,slope=0){
    const p=(i:number,j:number,k:number)=>{
      const dx=i*w/2,dz=k*l/2
      return point(x+dx*Math.cos(angle)-dz*Math.sin(angle),y+j*h/2+slope*dz,z+dz*Math.cos(angle)+dx*Math.sin(angle))
    }
    for(const s of [-1,1]){
      trim.quad(p(-s,-1,s),p(s,-1,s),p(s,1,s),p(-s,1,s),tint)
      trim.quad(p(s,-1,s),p(s,-1,-s),p(s,1,-s),p(s,1,s),tint)
      trim.quad(p(-1,s,s),p(1,s,s),p(1,s,-s),p(-1,s,-s),tint)
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*.46,l=.68+Math.sqrt(1.82**2-x*x)
    plank(x,roof(-l/2)+.118,-l/2,.023,.03,l+.06,0x858989,0,.055)
    plank(x,roof(-l/2)-.034,-l/2,.067,.08,l,0x594e40,0,.055)
  }
  // Projecting timber lintel.
  plank(0,2.14,-.14,3.55,.11,.13,0x726554)
  // Continuous seat on masonry corbels, with a freestanding writing table.
  for(let i=0;i<12;i++){
    const angle=(i+.5)*Math.PI/12
    const seat=(r:number,y:number,w:number,h:number,l:number,tint:number)=>
      plank(-r*Math.cos(angle),y,-.69-r*Math.sin(angle),w,h,l,tint,angle)
    seat(1.18,.19,.32,.40,.32,0x534d40)
    seat(1.15,.435,.36,.065,.31,0x897c65)
  }
  for(const sign of [-1,1]){
    plank(sign*1.18,.19,-.46,.31,.4,.52,0x6c6050)
    plank(sign*1.15,.435,-.46,.36,.064,.54,0x978972)
    for(const z of [-.54,-1])plank(sign*.44,.38,z,.092,.76,.092,0x908572)
    plank(sign*.44,.715,-.77,.084,.09,.62,0x706451)
  }
  for(let i=0;i<4;i++)plank(0,.78,-.77+(i-1.5)*.163,1.21,.044,.16,0xa0957e-i*0x040404)
  // Worn paving in the opening. Darken towards the seat and under the table.
  for(let j=0;j<5;j++){
    for(let i=-3;i<=3;i++){
      const x=i*.365,z=-.31-j*.307
      if(Math.hypot(x,Math.min(0,z+.69))>1.14)continue
      const shade=Math.floor(rand()*18+9*j+(Math.abs(x)<.58&&j>0?22:0))
      plank(x,-.023,z,.36,.059+rand()*.008,.302,0x796f5d-shade*0x010101)
    }
  }

  // Project a mottled mineral grain onto each face in metres, stretching
  // the grain along the length of the timber on the table and seating.
  const size=256,data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const x=i%size,y=Math.floor(i/size)
    const v=151+rand()*82+18*Math.sin(x*.49+Math.sin(y*.3)*3)+12*Math.cos(y*.22+x*.17)
    data.set([v,v,v,255],4*i)
  }
  const texture=new T.DataTexture(data,size,size)
  texture.name="The Ugly weathering"
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.anisotropy=4
  texture.needsUpdate=true
  function finish(batch:Detail){
    const mesh=batch.finish(),uv:number[]=[]
    const {position,normal}=mesh.geometry.attributes
    for(let i=0;i<position.count;i++){
      const x=position.getX(i)-x0,z=position.getZ(i)-z0,y=position.getY(i)-89.51
      const horizontal=Math.abs(normal.getY(i))>.75
      const wood=batch===trim&&horizontal&&y>.41&&y<.81&&Math.hypot(x,z)<1.82
      if(wood)uv.push((.66144*x-.75*z)*2,(-.75*x-.66144*z)*.44)
      else uv.push((Math.abs(normal.getX(i))>.75?z:x)*1.6,(horizontal?z:y)*1.6)
    }
    mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    mesh.material.map=texture
    return mesh
  }
  return {shell:finish(shell),details:finish(trim)}
}
