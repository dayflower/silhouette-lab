import {formOf,clamp} from '../common/random.js'
import {contour,corner,pierced,relocate} from '../common/geometry.js'
import {CROP,blade,tufts,horn} from './parts.js'

// A burrowing worm rears out of the ground and turns its round maw forward.
export function worm(p){
  const girth=1.5**p.girth,extent=230*(1+.28*p.extent)+8*p.length,steps=120
  const R=39*(1+.1*p.size)*girth**.6,detail=R/39
  const trunk=(27+4*p.neck)*girth,foot=(37+6*p.chest)*girth
  // Headings along the trunk: a hooked neck, a double bend or an upward strike.
  const h0=.1*p.posture
  const keys=[
    [[.15,.16+h0],[1,-1.89+h0]],
    [[.05,-.3+h0],[.42,.8+h0],[1,-1.6]],
    [[.05,.4+h0],[.7,-.5],[1,-.8]]][formOf(p.poseForm)]
  // Thick trunks turn less, which keeps every bend wider than the body.
  for(let i=1;i<keys.length;i++){
    const limit=(keys[i][0]-keys[i-1][0])*extent/(2*Math.max(trunk,foot*.92,R*.85))
    keys[i][1]=keys[i-1][1]+clamp(keys[i][1]-keys[i-1][1],-limit,limit)
  }
  // The head still tilts when the trunk is too thick to bend further.
  keys.at(-1)[1]+=.16*p.pitch
  const headingAt=t=>{
    const i=Math.max(1,keys.findIndex(([end])=>t<=end)),[t0,a]=keys[i-1],[t1,b]=keys[i]
    const u=clamp((t-t0)/(t1-t0),0,1)
    return a+(b-a)*u*u*(3-2*u)
  }
  const spine=[]
  let o=[0,CROP]
  for(let i=0;i<=steps;i++){
    const h=headingAt(i/steps),f=[Math.sin(h),-Math.cos(h)]
    spine.push({o,f})
    o=[o[0]+f[0]*extent/steps,o[1]+f[1]*extent/steps]
  }
  // Center the figure, leaving some room for the mouthparts.
  const across=spine.map(q=>q.o[0]),base=136-(Math.min(...across)+Math.max(...across))/2
  for(const q of spine)q.o=[q.o[0]+base,q.o[1]]
  const at=t=>spine[Math.round(t*steps)]
  // Point at a signed distance to the back (v) and toward the head (u).
  const place=({o,f},u,v)=>[o[0]+f[0]*u-f[1]*v,o[1]+f[1]*u+f[0]*v]
  const radius=t=>foot*(1-t)**1.5+trunk*(1-(1-t)**1.5)+(R*.9-trunk)*t**5
  // Rings bulge between narrow joints.
  const rings=Math.round(9.5+4.5*p.rings),slit=Math.min(1,extent/rings/26),front=[],back=[],grooves=[]
  for(let i=2;i<2*rings;i++){
    const t=.9*i/(2*rings),joint=i%2===0,q=at(t),w=radius(t)*(1+(joint?-.05:.05)*slit)
    const [l,r]=[place(q,0,-w),place(q,0,w)]
    // Rings that reach the ground would cross the common bottom crop.
    if(Math.max(l[1],r[1])>CROP-8)continue
    // Skip points that bunch up on the inside of a bend.
    const ahead=(pt,last)=>!last||(pt[0]-last[0])*q.f[0]+(pt[1]-last[1])*q.f[1]>3
    if(ahead(l,front[0]))front.unshift([...l,joint])
    if(ahead(r,back.at(-1)))back.push([...r,joint])
    // Thin slits mark the joints and leave the outline closed.
    if(joint)grooves.push(contour('body',[
      corner(place(q,-3*slit,-w*.72)),place(q,3.4*slit,-w*.1),corner(place(q,-slit,w*.6)),place(q,.6*slit,-w*.1)]))
  }
  const head=at(1),flare=R*(1+.07*p.jaw),open=.62+.1*p.mouth,lip=.83-.06*p.depth
  // The maw is a tilted disk. The brow pushes its upper rim forward.
  const rim=(a,scale=1)=>place(head,
    (Math.cos(a)*flare*open+Math.sin(a)*R*.13*p.brow)*scale,Math.sin(a)*flare*scale)
  const cap=[1.5,1,.5,0,-.5,-1,-1.5].map(a=>rim(a))
  // Gaps between the teeth follow the rim, so only the teeth point inward.
  const teeth=10,bite=.33+.13*p.hook
  const maw=contour('body',Array.from({length:teeth},(_,i)=>[[0,1],[.22,1.03],[.44,1],[.72,1-bite]].map(([u,scale])=>
    corner(rim(2*Math.PI*(i+u)/teeth,lip*scale)))).flat())
  const left=base-foot,right=base+foot
  const body=pierced(contour('body',[...cap,...front,[left,CROP,1],[right,CROP,1],...back]),maw,...grooves)

  // Directions are measured clockwise from upright and splay away from the heading.
  const heading=Math.atan2(head.f[0],-head.f[1]),splay=.3*p.angle,form=formOf(p.crestForm)
  let crest
  if(form===0){
    // Mandibles close in front of the maw.
    const length=(56+13*p.crestLength)*detail
    crest=[1,-1].map(side=>horn(rim(side*1.35,.9),heading+side*(.75+splay),length,11*detail,-side*(1.5+.45*p.curve)))
  }else if(form===1){
    // Feelers fan out from the rim.
    const length=(56+18*p.crestLength)*detail
    crest=[-1.45,-.95,-.4,.4,.95,1.45].map((a,i)=>
      horn(rim(a,.9),heading+a*(.75+splay*.7),length*(i%2?1:.8),4.5*detail,(i%2?1:-1)*.35-.7*p.curve))
  }else{
    // Broad jaws open like petals.
    const length=(48+13*p.crestLength)*detail
    crest=[-1.5,-.8,.8,1.5].map(a=>{
      const angle=heading+a*(.72+splay*.6),[u,v]=rim(a,.86),l=length*(Math.abs(a)>1?1:.8)
      const c=Math.cos(angle)*13*detail,s=Math.sin(angle)*13*detail
      return blade('crest',[u-c,v-s],[u+c,v+s],
        [u+Math.sin(angle)*l,v-Math.cos(angle)*l],Math.sign(a)*(.12+.12*p.curve),.5)
    })
  }
  // Shrink low mouthparts toward their roots to keep them above the ground.
  for(const part of crest){
    const points=[part.start,...part.segments.flat()],[x,y]=part.start,low=Math.max(...points.map(pt=>pt[1]))
    if(low>CROP-4)relocate([part],pt=>[x,y].map((v,k)=>v+(pt[k]-v)*(CROP-4-y)/(low-y)))
  }
  const coat=formOf(p.coat),length=([13,25,20][coat]+[3,8,6][coat]*p.volume)*detail
  // Overlapping plates, sparse spines and bristles on both sides.
  const width=([13,8,3.6][coat]+[2,1.5,.6][coat]*p.volume-[2,2,.8][coat]*p.spike)*detail
  const lean=[.95,.55,.3][coat]-.15*p.spike+.2*p.flow
  const spread=n=>Math.max(4,Math.round(n*extent/230/detail))
  const start=cap.length,end=start+front.length+2
  const mane=tufts(body,end+.5,end+back.length-2,{count:spread([8,7,20][coat]),length,width,lean:-lean,bend:.08})
  if(coat===2)mane.push(...tufts(body,start+3,start+front.length-.5,{count:spread(14),length:length*.8,width,lean,bend:-.08}))
  return {body,parts:[...crest,...mane],
    L:{maw:head.o,upper:rim(Math.PI/2),lower:rim(-Math.PI/2),throat:front[3],nape:back.at(-4)}}
}
