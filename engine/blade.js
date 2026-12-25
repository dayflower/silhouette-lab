import {sampleGroups,traits,formOf,stream} from './common/random.js'
import {contour,turn} from './common/geometry.js'
import {validate} from './common/check.js'

export const bladeGroups={
  edge:'length width curve point',
  wear:'damage depth',
  guard:'guardForm span sweep',
  grip:'gripLength thickness pommelForm pommel',
  wrap:'wrapForm trail wave',
  pose:'tilt'
}
export const bladeTypes=['sword','saber','axe','scythe']

const forms=['damage','guardForm','pommelForm','wrapForm']
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const corner=([x,y])=>[x,y,1]

// Weapons are drawn upright with the tip toward negative y, then tilted as a whole.
// Each one is described by its cutting edge and its back, both running from t = 0 to a shared tip at t = 1.
function sword(p){
  const length=138+24*p.length,w=17+5*p.width,start=.8-.1*p.point
  const half=t=>{
    const body=w*(1-.12*t+.3*p.curve*Math.sin(Math.PI*t**1.3))
    return t<start?body:body*(1-(t-start)/(1-start))**.85
  }
  return {edge:t=>[-half(t),1-length*t],back:t=>[half(t),1-length*t],hilt:'grip',scale:1}
}

function saber(p){
  const length=146+24*p.length,w=11+4*p.width,start=.8-.1*p.point,bend=27+21*p.curve
  const spine=t=>bend*(t*t-.25*t)
  const half=t=>t<start?w*(1+.15*t):w*(1+.15*t)*(2*Math.sqrt(1-((t-start)/(1-start))**2)-1)
  return {edge:t=>[spine(t)-half(t),1-length*t],back:t=>[spine(t)+w*(1+.15*t),1-length*t],hilt:'grip',scale:.85}
}

function axe(p){
  const reach=56+11*p.length,h=48+9*p.width,neck=17
  const height=v=>v*h*(v<0?1+.3*p.point:1-.12*p.point)
  const edge=t=>{
    const v=2*t-1
    return [-reach+(17+13*p.curve)*v*v,-height(v)]
  }
  const back=t=>{
    const v=2*t-1,a=Math.abs(v),s=Math.sign(v),u=(a-.35)/.65
    if(u<=0)return [6,-v/.35*neck]
    const [x,y]=edge(s>0?1:0)
    return [6+(x-6)*u**.8,-s*neck+(y+s*neck)*u**2.2]
  }
  return {edge,back,hilt:'shaft',scale:1,pointed:true,hole:[-21,0,5.5]}
}

function scythe(p){
  const length=122+20*p.length,w=14+4*p.width,drop=52+30*p.curve
  const spine=t=>[9-length*t,2+drop*t**2.2-14*Math.sin(Math.PI*t)]
  const half=t=>w*(1-t)**(.62-.25*p.point)
  const side=s=>t=>{
    const [x,y]=spine(t)
    return [x+s*half(t)*.35*t,y+s*half(t)]
  }
  return {edge:side(1),back:side(-1),hilt:'shaft',scale:1,hole:[...spine(.2),4.6]}
}

// Closed outline of the part of a weapon between two cuts.
function outline(name,{edge,back,pointed},from,to,notches=[],jag){
  const n=12,front=[],rear=[]
  for(let i=0;i<=n;i++){
    const t=from+(to-from)*i/n,end=i===0||i===n
    if(!notches.some(k=>Math.abs(t-k.t)<=k.size*1.3))front.push({t,at:end?corner(edge(t)):edge(t)})
    if(i===n&&to===1||i===0&&from===0&&pointed)continue
    rear.unshift(end?corner(back(t)):back(t))
  }
  for(const {t,size,depth} of notches)front.push(
    {t:t-size,at:corner(edge(t-size))},
    {t:t+size*.2,at:corner(mix(edge(t+size*.2),back(t+size*.2),depth))},
    {t:t+size,at:corner(edge(t+size))})
  front.sort((a,b)=>a.t-b.t)
  // A fracture zigzags across the blade. Both halves share its profile.
  const crack=t=>[[.3,.055],[.62,-.035]].map(([u,shift])=>corner(mix(edge(t+shift),back(t+shift),u)))
  return contour(name,[...front.map(k=>k.at),...(jag&&to<1?crack(to):[]),...rear,...(jag&&from>0?crack(from).reverse():[])])
}

function wear(shape,p,random){
  const form=formOf(p.damage),parts=[],d=.5+.5*p.depth
  if(form===0)return {body:outline('body',shape,0,1),parts}
  if(form===1){
    const count=3,notches=[]
    for(let i=0;i<count;i++)notches.push({
      t:.2+.6*(i+.25+.5*random())/count,size:.028+.022*random()+.012*d,depth:(.16+.2*d)*(.7+.3*random())*(shape.pointed?.7:1)})
    return {body:outline('body',shape,0,1,notches),parts}
  }
  // An axe breaks above the hole in its center.
  const cut=(shape.pointed?.74:.56)+.1*random(),body=outline('body',shape,0,cut,[],true)
  const [a,b]=[shape.edge(cut),shape.back(cut)],tip=shape.edge(1),middle=mix(a,b,.5)
  const l=Math.hypot(tip[0]-middle[0],tip[1]-middle[1])
  const away=[(tip[0]-middle[0])/l,(tip[1]-middle[1])/l],gap=9+9*d,spin=(random()-.5)*.3
  const move=(pt,pivot,angle,by)=>{
    const [x,y]=turn(pt,pivot,angle)
    return [x+away[0]*by,y+away[1]*by]
  }
  const shard=outline('shards',shape,cut,1,[],true)
  const pivot=mix(middle,tip,.4)
  relocate([shard],pt=>move(pt,pivot,spin,gap))
  parts.push(shard)
  // Splinters hover beside the fracture.
  for(const [from,side,size] of [[a,-1,5],[b,1,3.8]]){
    const c=[from[0]+away[0]*gap*.6+side*Math.abs(away[1])*(9+3*d),from[1]+away[1]*gap*.6+Math.abs(away[0])*-side*(9+3*d)]
    const turnBy=random()*2
    parts.push(contour('shards',[[0,-1.6],[1,.5],[-.8,.9]].map(([x,y])=>
      corner(turn([c[0]+x*size,c[1]+y*size],c,turnBy)))))
  }
  return {body,parts}
}

// Paths may share point arrays, so each one is moved only once.
function relocate(paths,map,extra=[]){
  const points=paths.flatMap(a=>[a,...a.holes??[]]).flatMap(a=>[a.start,...a.segments.flat()])
  for(const pt of new Set([...points,...extra]))[pt[0],pt[1]]=map(pt)
}

const oval=(name,cx,cy,rx,ry=rx,angle=0)=>contour(name,Array.from({length:8},(_,i)=>{
  const a=i*Math.PI/4
  return turn([cx+rx*Math.sin(a),cy-ry*Math.cos(a)],[cx,cy],angle)
}))
const pierced=(a,...holes)=>Object.assign(a,{holes})
const mirrored=(name,half)=>contour(name,[...half,...half.slice(1,-1).reverse().map(([x,y,c])=>c?[-x,y,1]:[-x,y])])

// Crossguard around a pierced boss. The blade ends above the hole and the grip starts below it.
function crossguard(p,scale){
  const form=formOf(p.guardForm),s=(39+13*p.span)*scale,k=p.sweep
  if(form===2){
    const r=(24+6*p.span)*scale,ry=r*(1-.2*k)
    return pierced(oval('hilt',0,11,r,ry),oval('hilt',0,11,r-6.5,ry-6.5))
  }
  const half=form===0?
    [[0,-5],[11,0],[s*.6,5+5*k],[s,3+15*k,1],[s+2,14+15*k,1],[s*.6,16+6*k],[11,22],[0,27]]:
    [[0,-5],[12,0],[s*.62,-7-4*k],[s*1.08,-27-13*k,1],[s*.98,0-4*k],[s*.62,15],[11,22],[0,27]]
  return pierced(mirrored('hilt',half),oval('hilt',0,11,5.4,6.6))
}

// The part behind an axe head, or the fitting on top of a scythe.
function fitting(type,p,shape){
  const form=formOf(p.guardForm),s=1+.3*p.span,k=p.sweep
  if(type==='axe'){
    if(form===0)return contour('hilt',[[0,-11],[13*s,-9],[17*s,-15-4*k,1],[29*s,-14-4*k,1],[29*s,14+4*k,1],[17*s,15+4*k,1],[13*s,9],[0,11]])
    if(form===1)return contour('hilt',[[0,-14,1],[20*s,-8+4*k],[50*s,12*k,1],[20*s,8+4*k],[0,14,1]])
    const twin=outline('hilt',shape,0,1),scale=.85+.13*p.span
    relocate([twin],([x,y])=>[-x*scale,y*(scale+.1*k)])
    return pierced(twin,oval('hilt',21*scale,0,5*scale))
  }
  if(form===0)return contour('hilt',[[-6,4],[-5,-17],[0,-27-9*p.span],[5+5*k,-17],[7,4]])
  if(form===1)return contour('hilt',[[0,-11,1],[18*s,-12-7*k],[40*s,-3-20*k,1],[20*s,7-5*k],[0,12,1]])
  const r=13*s
  return pierced(oval('hilt',4,-9-r*(1+.2*k),r,r*(1+.2*k)),oval('hilt',4,-9-r*(1+.2*k),r-5.5,r*(1+.2*k)-5.5))
}

function pommel(p,y){
  const r=9.5+3.5*p.pommel,form=formOf(p.pommelForm)
  if(form===0)return oval('hilt',0,y+r*.7,r)
  if(form===1)return pierced(oval('hilt',0,y+r*1.05,r*1.25),oval('hilt',0,y+r*1.05,r*1.25-5))
  // A faceted spike.
  return contour('hilt',[[0,y-4,1],[r*.95,y+r*.6,1],[0,y+r*3,1],[-r*.95,y+r*.6,1]])
}

// Strip along a waving line that starts at a point. Angles are measured clockwise from upright.
function trail(at,angle,length,amp,phase){
  const c=Math.cos(angle),s=Math.sin(angle)
  const place=(u,v)=>[at[0]+u*s+v*c,at[1]-u*c+v*s]
  const swing=t=>amp*t*Math.sin(phase+4.6*t)
  return t=>{
    const slope=(swing(t+.01)-swing(t-.01))/.02/length,l=Math.hypot(1,slope)
    return {at:place(length*t,swing(t)),angle:angle+Math.atan(slope),side:w=>place(length*t-w*slope/l,swing(t)+w/l)}
  }
}

function wrap(p,at,tilt){
  const form=formOf(p.wrapForm),parts=[]
  if(form===0)return parts
  // Trails drift toward the back regardless of the weapon's tilt.
  const length=(form===1?92:76)+26*p.trail,amp=length*(.13+.08*p.wave)
  if(form===1){
    for(const [turnBy,scale,w,phase] of [[1.7,1,10,.4],[2.45,.8,8,.9]]){
      const strip=trail(at,turnBy+tilt,length*scale,amp*scale,phase),left=[],right=[]
      for(let i=0;i<=7;i++){
        const t=i/7,q=strip(t),half=w*(.45+.65*t)
        const end=i===0||i===7
        left.push(end?corner(q.side(-half)):q.side(-half))
        right.unshift(end?corner(q.side(half)):q.side(half))
      }
      parts.push(contour('wrap',[...left,corner(strip(.87).at),...right]))
    }
    return parts
  }
  const line=trail(at,2.05+tilt,length,amp,.4),count=Math.round(length/11)
  for(let i=0;i<count;i++){
    const q=line((i+.3)/count),[x,y]=q.at
    // Links alternate between their open face and their edge.
    parts.push(i%2?oval('wrap',x,y,2.4,8,q.angle):pierced(oval('wrap',x,y,6.6,9,q.angle),oval('wrap',x,y,3,5.2,q.angle)))
  }
  return parts
}

const builders={sword,saber,axe,scythe}

// Center the weapon and shrink it if its full extent does not fit.
function fit(paths,L){
  const points=paths.flatMap(a=>[a.start,...a.segments.flat()])
  const [x0,x1,y0,y1]=[0,1].flatMap(k=>{
    const values=points.map(pt=>pt[k])
    return [Math.min(...values),Math.max(...values)]
  })
  const scale=Math.min(1.12,240/Math.max(x1-x0,y1-y0))
  relocate(paths,([x,y])=>[128+(x-(x0+x1)/2)*scale,128+(y-(y0+y1)/2)*scale],Object.values(L))
}

export function generateBlade({seed='npc-482',type='sword',revisions={},overrides={}}){
  if(!bladeTypes.includes(type))throw Error('Invalid blade type')
  const base=sampleGroups(bladeGroups,seed,revisions)
  const {p,corrections}=traits(base,overrides,forms)
  const shape=builders[type](p),long=shape.hilt==='shaft'
  const {body,parts:shards}=wear(shape,p,stream(seed,'fracture',revisions.wear))
  if(shape.hole)pierced(body,oval('body',...shape.hole))
  // The lowest tilt raises the weapon upright.
  const tilt=(long?.3:.52)*(p.tilt+1)
  const half=(long?5:6)+1.5*p.thickness,ring=!long&&formOf(p.guardForm)===2
  const top=long?-12:ring?-6:20,end=long?150+22*p.gripLength:66+13*p.gripLength
  const grip=contour('hilt',[[-half,top,1],[half,top,1],[half*(long?1:.8),(top+end)/2],[half,end,1],[-half,end,1],[-half*(long?1:.8),(top+end)/2]])
  const knot=[0,long?48:32]
  const hilt=[long?fitting(type,p,shape):crossguard(p,shape.scale),grip,pommel(p,end)]
  const cloth=wrap(p,knot,tilt)
  for(const part of [...shards,...hilt,...cloth])part.free=true
  const parts=[...hilt,...cloth,...shards]
  const L={tip:shape.edge(1),base:mix(shape.edge(0),shape.back(0),.5),pommel:[0,end],knot}
  relocate([body,...parts],pt=>turn(pt,[0,0],-tilt),Object.values(L))
  fit([body,...parts],L)
  const inactive=[...formOf(p.damage)===0?['depth']:[],...formOf(p.wrapForm)===0?['trail','wave']:[]]
  return {kind:'blade',seed,type,base,p,corrections,inactive,body,L,paths:validate(body,parts,corrections)}
}
