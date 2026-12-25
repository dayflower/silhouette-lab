import {sampleGroups,traits,formOf,stream} from './common/random.js'
import {contour,turn,corner,oval,pierced,relocate,center} from './common/geometry.js'
import {validate,flatten,inside} from './common/check.js'

export const spiritGroups={
  core:'size aspect eyes gaze',
  flow:'flowForm strands length wave',
  drift:'lean spread',
  motes:'moteForm amount scatter',
  fade:'fade'
}
export const spiritTypes=['wisp','gale','halo','frost']

const forms=['eyes','flowForm','moteForm']
const TAU=2*Math.PI
// Map a control to a whole number between two limits.
const count=(value,low,high)=>Math.round(low+(high-low)*(value+1)/2)
const polar=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)]

// Strip of varying half-width along a curve. A width of zero at either end gives a sharp tip.
function ribbon(name,spine,width,n=10){
  const left=[],right=[]
  for(let i=0;i<=n;i++){
    const t=i/n,[x,y]=spine(t),w=width(t)
    if(w<.05){left.push([x,y,1]);continue}
    const a=spine(Math.max(0,t-.01)),b=spine(Math.min(1,t+.01)),l=Math.hypot(b[0]-a[0],b[1]-a[1])
    const u=(b[1]-a[1])/l*w,v=-(b[0]-a[0])/l*w,end=i===0||i===n
    left.push(end?[x+u,y+v,1]:[x+u,y+v])
    right.unshift(end?[x-u,y-v,1]:[x-u,y-v])
  }
  return contour(name,[...left,...right])
}

// Waving strand that leaves a point at an angle measured clockwise from upright.
function strand(at,angle,length,width,amp,phase,bend=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  const spine=t=>{
    const u=length*t,v=amp*t*Math.sin(phase+4.4*t)+bend*length*t*t
    return [at[0]+u*s+v*c,at[1]-u*c+v*s]
  }
  return ribbon('flow',spine,t=>width*(1-t)**.8*(1+.25*Math.sin(Math.PI*t)))
}

// Holes for no eyes, one eye or a pair around a point.
function eyes(p,[x,y],r,angle=0){
  const form=formOf(p.eyes),tall=r*(.23+.07*p.gaze),wide=r*(.17-.03*p.gaze)
  if(form===0)return []
  if(form===1)return [oval('body',x,y,wide*1.35,tall*1.25,angle)]
  return [-1,1].map(side=>{
    const [u,v]=turn([x+side*r*.34,y],[x,y],angle)
    return oval('body',u,v,wide,tall,angle)
  })
}

// A round core with tongues of flame. The eyes sit opposite to the flames, which start clear of them.
function wisp(p,thin,random){
  const r=37+6*p.size,form=formOf(p.flowForm),lean=.3*p.lean
  const aim=form===2?1.15+lean:lean,rx=r*(1+.1*p.aspect),ry=r*(1-.1*p.aspect),flow=[]
  let body
  if(form===1){
    // Short flames surround the core and lick upward.
    const n=count(p.strands,5,9),fan=1.5+.35*p.spread,length=56+12*p.length
    for(let i=0;i<n;i++){
      const u=2*i/(n-1)-1,a=aim+u*fan
      flow.push(strand(polar(r*.62,a),a,length*(.8+.35*random()),r*.32*thin,(3+2.5*p.wave),random()*TAU,-.32*u))
    }
    body=oval('body',0,0,rx,ry)
  }else{
    // The core itself draws out into the main flame.
    const length=(form===2?128:112)+22*p.length,sway=(p.wave+1.3)*8*(random()<.5?-1:1)
    const w=.45+.55*thin
    body=contour('body',[[sway,-r*.8-length,1],
      [-r*.24*w-sway*.5,-r*.9-length*.5],[-r*.68*w-sway*.25,-r*.85-length*.13],
      [-rx,-ry*.1],[-rx*.72,ry*.7],[0,ry],[rx*.72,ry*.7],[rx,-ry*.1],
      [r*.68*w-sway*.25,-r*.85-length*.13],[r*.24*w-sway*.5,-r*.9-length*.5]])
    relocate([body],pt=>turn(pt,[0,0],aim))
    const n=count(p.strands,1,4)
    for(let i=0;i<n;i++){
      const side=i%2?1:-1,inner=i<2,a=(inner?.62:1.02)+.14*p.spread
      const from=turn(polar(r*.66,side*a),[0,0],aim)
      flow.push(strand(from,aim+side*(a*.55+.12*p.spread),length*(inner?.66:.42)*(.85+.3*random()),
        r*(inner?.3:.25)*thin,3+2.5*p.wave,random()*TAU,-side*.2))
    }
  }
  return {body:pierced(body,...eyes(p,polar(-r*.24,aim),r*.86,form===2?0:lean)),flow,L:{core:[0,0]}}
}

// Bands of wind without a core. The eyes open in the widest band.
function gale(p,thin,random){
  const form=formOf(p.flowForm),flow=[],heavy=(1+.16*p.size)*(.55+.45*thin)
  const open=(spine,at,w)=>{
    const a=spine(at-.01),b=spine(at+.01)
    return eyes(p,spine(at),w*1.9,Math.atan2(b[1]-a[1],b[0]-a[0]))
  }
  if(form===0){
    // Arms spiral toward the center.
    const n=count(p.strands,2,4),R=94+12*p.length,turns=.92+.16*p.spread
    for(let k=0;k<n;k++){
      const start=k*TAU/n+.9*p.lean,squash=1-.14*(p.aspect+1)
      const spine=t=>{
        const [x,y]=polar(R*(1-.8*t)*(1+.06*p.wave*Math.sin(5*t*Math.PI)),start+turns*TAU*t)
        return [x,y*squash]
      }
      // Keep neighboring arms from covering the eyes.
      const w=Math.min((k?22:26)/n**.62*heavy,.6*squash*R*(.8/turns/n-.07*Math.abs(p.wave)))
      const band=ribbon(k?'flow':'body',spine,t=>w*Math.sin(Math.PI*t**.75)**.8*(1-.55*t),18)
      flow.push(k?band:pierced(band,...open(spine,.3,w*.78)))
    }
  }else if(form===1){
    // Swooping bands stack into a whirlwind.
    const n=count(p.strands,4,7),height=172+22*p.length
    for(let k=0;k<n;k++){
      const u=k/(n-1),W=(84+14*p.spread)*(1-.78*u**.8),dip=W*(.26+.08*p.aspect)
      const x=(13+11*p.wave)*Math.sin(u*5+1)*u+42*p.lean*u,y=height*(u-.5)-(k?0:height/n*.28),side=k%2?-1:1
      const spine=t=>[x+side*W*Math.cos(Math.PI*(1.08*t-.04)),y+dip*Math.sin(Math.PI*t)+side*6*(t-.5)]
      const w=height/n*(k?.36:.52)*heavy*(1-.45*u)
      const band=ribbon(k?'flow':'body',spine,t=>w*Math.sin(Math.PI*t)**.7,12)
      flow.push(k?band:pierced(band,...open(spine,.5,w)))
    }
  }else{
    // Streams rush forward and curl at their heads.
    const n=count(p.strands,3,5),gap=(48+8*p.spread)*3.4/n
    for(let k=0;k<n;k++){
      const row=k?Math.ceil(k/2)*(k%2?-1:1):0,y=row*gap,up=row>0?-1:1
      const l=(142+24*p.length)*(k?.62+.25*random():1),x=k?(random()-.35)*46:0,rho=gap*(k?.33:.42)*(1+.12*p.aspect)
      const spine=t=>{
        const slant=(px,py)=>[px,py-px*.3*p.lean]
        if(t<.55){
          const u=t/.55
          return slant(x+l*(.5-u),y+(5+4*p.wave)*Math.sin(Math.PI*2*u)*(1-u))
        }
        const u=(t-.55)/.45,a=u*Math.PI*1.35,q=rho*(1-.3*u)
        return slant(x-l*.5-q*Math.sin(a),y-up*(rho-q*Math.cos(a)))
      }
      const w=gap*(k?.15:.27)*heavy
      const band=ribbon(k?'flow':'body',spine,t=>w*Math.sin(Math.PI*t**.8)**.7,20)
      flow.push(k?band:pierced(band,...open(spine,.4,w)))
    }
  }
  return {body:flow.shift(),flow,L:{center:[0,0]}}
}

// A bright core inside broken rings or rays.
function halo(p,thin,random){
  const r=30+6*p.size,form=formOf(p.flowForm),flow=[],R=84+12*p.length
  const squash=1-.1*(p.aspect+1),phase=random()*TAU,tilt=.6*p.lean
  const arcs=(radius,n,w,start)=>{
    const gap=(.32+.16*p.spread)*Math.min(1,3/n)
    for(let k=0;k<n;k++){
      const from=start+k*TAU/n,sweep=TAU/n-gap
      const spine=t=>{
        const a=from+sweep*t
        return turn(polar(radius*(1+.035*(p.wave+1)*Math.sin(3*a)),a).map((v,i)=>i?v*squash:v),[0,0],tilt)
      }
      flow.push(ribbon('flow',spine,t=>w*thin*Math.min(1,Math.sin(Math.PI*t)*1.5+.12)*(1-.35*t),14))
    }
  }
  if(form===0)arcs(R,count(p.strands,1,4),11,phase)
  else if(form===1){
    arcs(R+6,count(p.strands,2,5),6.5,phase)
    arcs(R*.7,count(p.strands,1,3),5.5,phase+1.4)
  }else{
    const n=count(p.strands,8,16)
    for(let k=0;k<n;k++){
      const a=k*TAU/n+tilt,long=k%2===0,from=r*(1.32+.14*p.spread)
      const l=(R+22-from)*(long?1:.55),w=Math.min(8.5,TAU*from/n*.36)*thin,c=polar(1,a),s=[-c[1],c[0]]
      const spine=t=>[0,1].map(i=>(c[i]*(from+l*t)+s[i]*(3+3*p.wave)*Math.min(1,l/50)*Math.sin(TAU*t)*t)*(i?squash:1))
      flow.push(ribbon('flow',spine,t=>w*(t<.25?Math.sin(Math.PI*2*t):((1-t)/.75)**.8),8))
    }
  }
  const body=oval('body',0,0,r,r*squash)
  return {body:pierced(body,...eyes(p,[0,0],r)),flow,L:{core:[0,0]}}
}

// Straight-edged spike. The shoulder is the fraction of its length where it starts to narrow.
function shard(at,angle,length,width,shoulder=.7,base=.7){
  const c=Math.cos(angle),s=Math.sin(angle)
  return contour('flow',[[-width*base,0],[-width,length*shoulder],[-width*.15,length],[width,length*(shoulder-.1)],[width*base,0]]
    .map(([v,u])=>[at[0]+u*s+v*c,at[1]-u*c+v*s,1]))
}

// Angular ice around a faceted core.
function frost(p,thin,random){
  const form=formOf(p.flowForm),flow=[],uneven=(p.wave+1)/2,L={core:[0,0]}
  const r=(form===0?27:35)+5*p.size,squash=1-.1*(p.aspect+1),tilt=.45*p.lean
  const facets=(angles,x=1,y=1)=>contour('body',angles.map(a=>corner(polar(r,a)).map((v,i)=>v*[x,y,1][i])))
  const hexagon=[0,1,2,3,4,5].map(k=>k*TAU/6)
  let body
  if(form===0){
    // Six equal arms carry pairs of branches.
    body=facets(hexagon)
    const n=count(p.strands,1,4),length=78+13*p.length,w=5.6*thin,open=.8+.35*uneven
    for(const a of hexagon){
      flow.push(shard(polar(r*.8,a),a,length,w,.9,1))
      for(let i=0;i<n;i++){
        const u=n===1?.55:.28+.52*i/(n-1),from=polar(r*.8+length*u,a)
        const l=length*(.4+.11*p.spread)*(1.15-u*.75)*(n===1?1.25:1)
        for(const side of [-1,1])flow.push(shard(from,a+side*open,l,w*.82,.85,1))
      }
    }
    relocate([body,...flow],([x,y])=>turn([x,y*squash],[0,0],tilt),Object.values(L))
    pierced(body,...eyes(p,[0,0],r*.95,tilt))
  }else if(form===1){
    // Crystals grow out of the upper side of the core.
    body=facets([.1,1,1.9,2.75,3.65,4.5,5.4],1,squash)
    const n=count(p.strands,4,7),fan=1.05+.25*p.spread,length=104+20*p.length
    for(let i=0;i<n;i++){
      const u=2*i/(n-1)-1,a=u*fan+(random()-.5)*.3*uneven
      const l=length*(1-.3*Math.abs(u))*(i%2?.62:1)*(1-.4*uneven*random())
      const [x,y]=polar(r*.6,a)
      flow.push(shard([x,y*squash],a,l,(i%2?10:14.5)*(1-.04*n)*thin,.8,.8))
    }
    relocate([body,...flow],pt=>turn(pt,[0,0],tilt),Object.values(L))
    pierced(body,...eyes(p,turn([0,r*.24*squash],[0,0],tilt),r*.8,tilt))
  }else{
    // Icicles hang from a rough block.
    const w=r*1.95,h=r*1.12*squash
    body=contour('body',[[-w*.9,3],[-w,-h*.5],[-w*.66,-h*.95],[-w*.15,-h*.82],[w*.3,-h*1.1],[w*.78,-h*.8],[w,-h*.36],[w*.86,3]].map(corner))
    const n=count(p.strands,3,7),length=124+24*p.length
    for(let i=0;i<n;i++){
      const u=2*(i+.5)/n-1,l=length*(i%2?.55:1)*(1-.2*Math.abs(u))*(1-.55*uneven*random())
      flow.push(shard([u*w*.84,-3],Math.PI-u*(.1+.12*p.spread),l,w/n*.88*thin,.2,1))
    }
    relocate([body,...flow],pt=>turn(pt,[0,0],tilt*.6),Object.values(L))
    pierced(body,...eyes(p,turn([0,-h*.44],[0,0],tilt*.6),h*.78,tilt*.6))
  }
  return {body,flow,L}
}

// Small lights that keep clear of the other shapes.
function motes(p,paths,random){
  const form=formOf(p.moteForm),n=count(p.amount,3,11)+Math.round(4*(p.fade+1)),placed=[]
  const outlines=paths.map(a=>flatten(a,4)),taken=outlines.flat()
  const [cx,cy,rx,ry]=[0,1].map(k=>{
    const values=taken.map(pt=>pt[k]),low=Math.min(...values),high=Math.max(...values)
    return [(low+high)/2,(high-low)/2]
  }).reduce((a,b)=>[a[0],b[0],a[1],b[1]])
  const reach=1.02+.16*p.scatter
  // Search farther out when the shapes leave little room.
  for(let tries=0;tries<n*24&&placed.length<n;tries++){
    const [x,y]=polar(1,random()*TAU),d=reach*(.55+.45*random())*(1+.5*tries/(n*24)),s=2.6+4*random()**2
    const at=[cx+x*d*Math.max(rx,70),cy+y*d*Math.max(ry,70)]
    if(outlines.some(outline=>inside(at,outline)))continue
    if(taken.some(q=>Math.hypot(q[0]-at[0],q[1]-at[1])<s*1.7+5))continue
    if(placed.some(q=>Math.hypot(q.at[0]-at[0],q.at[1]-at[1])<(q.s+s)*1.7+4))continue
    placed.push({at,s})
  }
  return placed.map(({at:[x,y],s})=>{
    if(form===0)return oval('motes',x,y,s)
    if(form===1)return contour('motes',Array.from({length:8},(_,i)=>{
      const [u,v]=polar(i%2?s*.5:s*1.7,i*TAU/8)
      return corner([x+u,y+v])
    }))
    // Droplets point upward.
    return contour('motes',[[x,y-s*1.8,1],[x-s*.85,y+s*.1],[x,y+s],[x+s*.85,y+s*.1]])
  })
}

const builders={wisp,gale,halo,frost}

export function generateSpirit({seed='npc-482',type='wisp',revisions={},overrides={}}){
  if(!spiritTypes.includes(type))throw Error('Invalid spirit type')
  const base=sampleGroups(spiritGroups,seed,revisions)
  const {p,corrections}=traits(base,overrides,forms)
  // Fading thins the strands and scatters more light.
  const thin=1.08-.5*((p.fade+1)/2)**1.5
  const {body,flow,L}=builders[type](p,thin,stream(seed,'strands',revisions.flow))
  const parts=[...flow,...motes(p,[body,...flow],stream(seed,'lights',revisions.motes))]
  for(const part of parts)part.free=true
  center([body,...parts],L)
  const inactive=formOf(p.eyes)===0?['gaze']:[]
  return {kind:'spirit',seed,type,base,p,corrections,inactive,body,L,paths:validate(body,parts,corrections)}
}
