import {sampleGroups,traits,formOf,clamp} from './common/random.js'
import {path,sample,contour,turn,corner,pierced,relocate} from './common/geometry.js'
import {validate} from './common/check.js'

export const beastGroups={
  head:'size brow jaw pitch',
  muzzle:'length depth hook mouth',
  crest:'crestLength angle curve crestForm',
  mane:'volume spike flow coat',
  frame:'neck chest posture'
}
// Extra traits come last in their group, so the shared ones keep their seeded values.
const wormGroups={...beastGroups,frame:beastGroups.frame+' girth extent rings poseForm'}
export const groupsForBeast=type=>type==='worm'?wormGroups:beastGroups
export const beastTypes=['wolf','raptor','dragon','feline','worm']

const CROP=244

// Pointed shape on the base a-b. A positive bend bows it toward its left side.
function blade(name,a,b,tip,bend=0,belly=0){
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  const dx=tip[0]-mid[0],dy=tip[1]-mid[1]
  const at=(base,t,side)=>[
    base[0]+(tip[0]-base[0])*t+dy*bend+(base[0]-mid[0])*side,
    base[1]+(tip[1]-base[1])*t-dx*bend+(base[1]-mid[1])*side]
  const s=path(name,a)
  s.c(at(a,.35,belly),at(a,.7,belly*.5),tip)
  s.c(at(b,.7,belly*.5),at(b,.35,belly),b)
  s.line(a)
  return s
}

// Separate overlapping tufts cannot cross each other's outlines.
// A positive lean follows the contour, which runs down the front and up the back.
function tufts(body,first,last,{count,length,width,lean,bend=0}){
  const parts=[]
  for(let k=0;k<count;k++){
    const u=(k+.5)/count,at=first+u*(last-first)
    const i=Math.floor(at),q=sample(body,i,at-i)
    const p0=sample(body,i,Math.max(0,at-i-.02)),p1=sample(body,i,Math.min(1,at-i+.02))
    const l=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])
    const t=[(p1[0]-p0[0])/l,(p1[1]-p0[1])/l],o=[-t[1],t[0]]
    const c=Math.cos(lean),s=Math.sin(lean),size=length*(.7+.3*Math.sin(Math.PI*u))
    // Turn the base halfway toward the lean so the sides stay apart.
    const u0=Math.cos(lean/2)*width,v0=Math.sin(lean/2)*width
    const base=side=>[0,1].map(m=>q[m]+(t[m]*u0-o[m]*v0)*side-o[m]*10)
    const tuft=blade('mane',base(-1),base(1),
      [q[0]+(o[0]*c+t[0]*s)*size,q[1]+(o[1]*c+t[1]*s)*size],bend,.3)
    // Flatten tufts against the common bottom crop.
    for(const pt of [tuft.start,...tuft.segments.flat()])pt[1]=Math.min(pt[1],CROP)
    parts.push(tuft)
  }
  return parts
}

// Tapered horn that follows an arc. Angles are measured clockwise from upright.
function horn(at,angle,length,width,curl){
  const left=[],right=[],n=7
  let [x,y]=at
  for(let i=0;i<n;i++){
    const a=angle+curl*i/n,w=width*(1-i/n)**.8,c=Math.cos(a),s=Math.sin(a)
    left.push([x-c*w,y-s*w,i===0])
    right.unshift([x+c*w,y+s*w,i===0])
    x+=s*length/n
    y-=c*length/n
  }
  return contour('crest',[...left,[x,y,1],...right])
}

function wolf(p){
  const x=11*p.posture,n=13*p.neck,c=17*p.chest,pivot=[150+x,118]
  const nose=37-16*p.length,d=9*p.depth,k=5*p.hook,j=7*p.jaw,b=8*p.brow
  const head=pt=>turn([pt[0]+x,pt[1],pt[2]],pivot,.27*p.pitch,1+.1*p.size)
  const corner=[86,118,1],open=-.13-.17*(p.mouth+1)
  const jaw=(pt,amount=1)=>head(turn(pt,corner,(open+.2)*amount))
  const points=[...[[146,50],[118,55-b*.6],[99,73-b],[(99+nose)/2,82-d*.6],
    [nose+7,86-d+k*.4,1],[nose-1,91-d+k],[nose+2,102+k],[nose+10,111+k*.5,1],corner].map(head),
    jaw([nose+15,121+j*.3,1]),jaw([nose+21,132+j]),jaw([86,144+j+d*.4],.5),head([110,156+j*.5]),
    [107-n*.6+x*.7,186],[92-c,214],[82-c,CROP,1],[216+n,CROP,1],
    [205+n+x*.4,198],[190+n*.7+x*.9,142],head([179,84])]
  const body=contour('body',points)
  const e=44+20*p.crestLength,a=.2+.3*p.angle,bend=.1*p.curve,form=formOf(p.crestForm)
  const ear=(cx,cy,w,scale)=>{
    const l=e*scale,at=(u,v)=>head([cx+u,cy+v])
    // Pinned ears sweep back. Large ears are tall and broad like a jackal's.
    if(form===1)return blade('crest',at(-w*.6,-6),at(w*.6,12),at(Math.sin(a+.75)*l*1.1,-Math.cos(a+.75)*l*1.1),bend-.06,.5)
    const [tall,wide]=form===2?[1.4,1.25]:[1,1]
    return blade('crest',at(-w*wide,0),at(w*wide,9),at(Math.sin(a)*l*tall,-Math.cos(a)*l*tall),bend,form===2?.85:.55)
  }
  const coat=formOf(p.coat),size=[13,26,37][coat]+[4,9,9][coat]*p.volume
  const width=[12,16,20][coat]+3*p.volume-3*p.spike,lean=1.08-.18*p.spike+.17*p.flow
  return {body,
    L:{crown:points[0],stop:points[2],nose:points[5],chin:points[10],throat:points[13],nape:points[18]},
    parts:[ear(132,67,14,.86),ear(160,68,17,1),
      ...tufts(body,11.8,15,{count:[5,4,3][coat],length:size*.85,width,lean,bend:-.1}),
      ...tufts(body,16.02,19.2,{count:[7,5,4][coat],length:size*1.1,width,lean:-lean,bend:.1})]}
}

function raptor(p){
  const x=11*p.posture,n=14*p.neck,c=17*p.chest,pivot=[142+x,112]
  const f=78,tip=35-14*p.length,d=7*p.depth,k=11*p.hook,b=8*p.brow,j=5*p.jaw
  const head=pt=>turn([pt[0]+x,pt[1],pt[2]],pivot,.25*p.pitch,1+.11*p.size)
  const corner=[f+12,109,1],open=-.19*(p.mouth+1)
  const jaw=(pt,amount=1)=>head(turn(pt,corner,open*amount))
  const points=[...[[134,42],[98,52-b*.5],[f,72-b],[(tip+f)/2,77-d],
    [tip+4,96-d*.5],[tip+1,124+k,1],[tip+.35*(90-tip),109+k*.3],corner].map(head),
    jaw([tip+.45*(90-tip),115+j*.3,1]),jaw([f-2,126+j],.8),head([98,141+j*.4]),
    [88-c-n*.5+x*.4,186],[82-c,CROP,1],[208+n,CROP,1],
    [203+n+x*.4,192],[183+n*.8+x*.9,134],head([178,80])]
  const body=contour('body',points)
  const e=38+20*p.crestLength,parts=[],form=formOf(p.crestForm),coat=formOf(p.coat)
  if(form===0)for(let i=0;i<4;i++){
    const u=i/3,cx=139+27*u,cy=53+15*u*u
    const a=.62+.32*p.angle+.42*u,l=e*(1-.16*Math.abs(i-1))
    parts.push(blade('crest',head([cx-9,cy+3]),head([cx+8,cy+9]),
      head([cx+Math.sin(a)*l,cy-Math.cos(a)*l]),.1+.13*p.curve,.35))
  }else if(form===1)for(const [cx,cy,scale] of [[116,58,.85],[146,54,1]]){
    // Upright owl-like tufts.
    const a=.35+.35*p.angle,l=e*scale
    parts.push(blade('crest',head([cx-11,cy+3]),head([cx+13,cy+6]),
      head([cx+Math.sin(a)*l,cy-Math.cos(a)*l]),.08+.12*p.curve,.3))
  }else for(let i=0;i<3;i++){
    // Long plumes trailing behind the head.
    const a=1.25+.25*p.angle+.3*i,l=(e+22)*(1-.1*i),cx=160+4*i,cy=64+12*i
    parts.push(blade('crest',head([cx-4,cy-7]),head([cx,cy+8]),
      head([cx+Math.sin(a)*l,cy-Math.cos(a)*l]),.16+.16*p.curve,.5))
  }
  const size=[8,18,34][coat]+[3,7,9][coat]*p.volume
  const width=[14,14,17][coat]+3*p.volume-3*p.spike,lean=1.16-.2*p.spike+.14*p.flow-(coat===2?.25:0)
  // A collar leaves the neck bare and gathers the feathers at the shoulders.
  const [front,back]=coat===2?[11,15]:[10,15.9]
  parts.push(...tufts(body,front-(coat===2?.4:0),coat===2?11.7:12.8,{count:coat===2?3:6,length:size*.8,width,lean,bend:-.12}),
    ...tufts(body,13.05,back,{count:coat===2?4:7,length:size*1.15,width,lean:-lean,bend:.12}))
  return {body,parts,
    L:{crown:points[0],cere:points[2],beak:points[5],chin:points[9],throat:points[10],nape:points[15]}}
}

function dragon(p){
  const x=13*p.posture,n=13*p.neck,c=18*p.chest,pivot=[152+x,112]
  const nose=35-16*p.length,d=8*p.depth,k=9*p.hook,j=8*p.jaw,b=10*p.brow
  const head=pt=>turn([pt[0]+x,pt[1],pt[2]],pivot,.27*p.pitch,1+.1*p.size)
  const corner=[102,111,1],open=.13-.2*(p.mouth+1)
  const jaw=(pt,amount=1)=>head(turn(pt,corner,open*amount))
  const points=[...[[150,62],[122,56-b,1],[102,72-b*.4],[70,81-d],
    [nose+17,75-d],[nose+1,87-d*.5+k*.4],[nose+3,106+k*.6,1],[nose+13,103+k*.3,1],
    [nose+18,115+k*.6,1],[nose+25,104,1],corner].map(head),
    jaw([nose+22,129+j*.6,1]),jaw([nose+30,140+j]),jaw([96,142+j*.6],.4),head([126,141+j*.3]),
    [140-n+x*.6,168],[122-n-c*.4,206],[96-c,CROP,1],[212+n,CROP,1],
    [207+n+x*.3,200],[194+n*.8+x*.8,148],head([186,104]),head([174,78])]
  const body=contour('body',points)
  const e=66+22*p.crestLength,a=1.05+.26*p.angle,form=formOf(p.crestForm),tilt=.27*p.pitch
  const at=(cx,cy,angle,length,width,curl)=>horn(head([cx,cy]),angle+tilt,length,width,curl)
  const crest=form===0?[
    at(142,72,a-.3,e*.8,8,-.5-.5*p.curve),at(160,78,a,e,10,-.5-.5*p.curve),at(152,126,a+.75,e*.55,8,-.3)
  ]:form===1?[
    // Ram horns rise from the brow and wind around behind the head.
    at(142,72,.3+.25*p.angle,e*1.55,13,3.7+.5*p.curve)
  ]:[0,1,2,3].map(i=>
    at(130+14*i,66+4*i*i*.6,-.05+.32*i+.25*p.angle,e*(.52+.09*i),7,.3+.4*p.curve))
  const coat=formOf(p.coat),size=[24,36,30][coat]+[9,10,9][coat]*p.volume
  // Spines, a broad fin and a flowing mane.
  const width=[11,24,13][coat]+2*p.volume-3*p.spike
  const lean=[.6,.35,1.2][coat]-.2*p.spike+.2*p.flow
  return {body,
    L:{crown:points[0],brow:points[1],nose:points[5],chin:points[12],throat:points[15],nape:points[20]},
    parts:[...crest,...tufts(body,18.02,22,{count:[7,4,8][coat],length:size*1.1,width,lean:-lean,bend:[.08,.05,.16][coat]})]}
}

function feline(p){
  const x=9*p.posture,n=12*p.neck,c=15*p.chest,pivot=[152+x,118]
  const nose=56-10*p.length,d=5*p.depth,j=6*p.jaw,b=6*p.brow
  const head=pt=>turn([pt[0]+x,pt[1],pt[2]],pivot,.24*p.pitch,1.04+.1*p.size)
  const corner=[90,121,1],open=.1-.17*(p.mouth+1)
  const jaw=(pt,amount=1)=>head(turn(pt,corner,open*amount))
  // Long fangs hang in front of the lower jaw, which recedes to make room.
  const fang=3+10*(p.hook+1),recede=4*(p.hook+1)
  const points=[...[[146,43],[108,48-b*.3],[83-b*.4,67-b*.5],[(nose+92)/2,82-d*.6],
    [nose+5,90-d],[nose-1,97-d*.5],[nose+3,105],[nose+1,115,1],
    [nose+6,116+fang,1],[nose+12,118,1],corner].map(head),
    jaw([nose+10+recede,125,1]),jaw([nose+11+recede,140+j]),jaw([88,151+j],.5),head([114,156+j*.5]),
    [103-n*.7+x*.6,187],[88-c,214],[78-c,CROP,1],[218+n,CROP,1],
    [209+n+x*.4,198],[197+n*.8+x*.9,142],head([184,84])]
  const body=contour('body',points)
  const form=formOf(p.crestForm),coat=formOf(p.coat)
  const l=[27,33,34][form]+[8,7,7][form]*p.crestLength,a=.12+.28*p.angle
  const ear=(cx,cy,w,scale)=>{
    const local=(u,v)=>head(turn([cx+u*scale,cy+v*scale],[cx,cy],a))
    if(form===0)return [contour('crest',[local(-w,8),local(-w*1.02,-l*.5),
      local(5*p.curve,-l),local(w*1.02,-l*.5),local(w,12)])]
    if(form===1)return [blade('crest',local(-w*1.1,2),local(w*1.1,10),local(0,-l),.08*p.curve,.7)]
    // Flattened ears of a threatening cat point backward.
    return [blade('crest',local(-w*.8,-5),local(w*.7,13),local(l*.92,-l*.42),.08*p.curve-.05,.6)]
  }
  const size=[5,15,46][coat]+[3,5,11][coat]*p.volume
  const width=[15,15,20][coat]+3*p.volume-3*p.spike,lean=[1.2,1.15,.82][coat]-.18*p.spike+.14*p.flow
  const fur=(from,to,count,length,w=width)=>
    tufts(body,from,to,{count,length,width:w,lean:from<18?lean:-lean,bend:from<18?-.1:.1})
  const mane=coat===2?[...fur(13.6,17,5,size*.85),...fur(18.02,21.8,7,size)]:
    [...fur(15,17,3,size*.8),...fur(18.02,21.2,6,size)]
  // Broad cheek ruffs hang from the jaw in front of the throat.
  if(coat===1)for(const [cx,cy,drop] of [[104,143,.8],[118,146,1.15]]){
    const w=15-3*p.spike,length=(46+12*p.volume)*drop
    mane.push(blade('mane',head([cx-w,cy]),head([cx+w,cy+4]),
      head([cx-13+7*p.flow,cy+length]),.1,.35))
  }
  return {body,parts:[...ear(130,56,13,.86),...ear(163,60,15,1),...mane],
    L:{crown:points[0],stop:points[2],nose:points[5],fang:points[8],chin:points[12],throat:points[15],nape:points[21]}}
}

// A burrowing worm rears out of the ground and turns its round maw forward.
function worm(p){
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

const forms=['crestForm','coat','poseForm']
const builders={wolf,raptor,dragon,feline,worm}

// Shrink large animals toward the bottom center instead of cutting off their tips.
function fit(paths,L){
  const points=paths.flatMap(a=>[a,...a.holes??[]]).flatMap(a=>[a.start,...a.segments.flat()])
  let scale=1
  for(const [x,y] of points)
    scale=Math.min(scale,125/Math.max(125,Math.abs(x-128)),(CROP-3)/Math.max(CROP-3,CROP-y))
  if(scale===1)return
  // Paths may share point arrays, so each one is moved only once.
  for(const pt of new Set([...points,...Object.values(L)])){
    pt[0]=128+(pt[0]-128)*scale
    pt[1]=CROP+(pt[1]-CROP)*scale
  }
}

export function generateBeast({seed='npc-482',type='wolf',revisions={},overrides={}}){
  if(!beastTypes.includes(type))throw Error('Invalid beast type')
  const base=sampleGroups(groupsForBeast(type),seed,revisions)
  const {p,corrections}=traits(base,overrides,forms)
  const {body,L,parts}=builders[type](p)
  for(const key in L)L[key]=L[key].slice(0,2)
  fit([body,...parts],L)
  const paths=validate(body,parts,corrections)
  return {kind:'beast',seed,type,base,p,corrections,body,L,paths}
}
