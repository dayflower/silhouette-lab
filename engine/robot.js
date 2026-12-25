import {sampleGroups,clamp} from './common/random.js'
import {path} from './common/geometry.js'
import {validate} from './common/check.js'

export const robotGroups={
  head:'width height slope rounding jaw',
  visor:'reach thickness tilt',
  sensors:'antenna angle spacing pack',
  armor:'neck shoulders plating'
}
const workerGroups={...robotGroups,armor:robotGroups.armor+' neckLength'}
export const groupsForRobot=type=>type==='worker'?workerGroups:robotGroups

const profiles={
  worker:{width:.55,slope:-.7,antenna:.15,jaw:.7,thickness:.6,neck:.65,pack:.55},
  combat:{slope:.72,rounding:-.48,tilt:.7,plating:.8,shoulders:.68,neck:.52},
  scout:{width:-.42,height:-.75,reach:.78,thickness:-.52,neck:-.64,antenna:.72,shoulders:-.66}
}
export const robotTypes=Object.keys(profiles)

// Trim both incident edges by at most 45% to keep adjacent corners ordered.
function panel(name,points,radius=0){
  const corners=points.map((point,i)=>{
    const toward=([x,y])=>{
      const dx=x-point[0],dy=y-point[1]
      const t=Math.min(.45,radius/Math.hypot(dx,dy))
      return [point[0]+dx*t,point[1]+dy*t]
    }
    return [toward(points.at(i-1)),point,toward(points[(i+1)%points.length])]
  })
  const a=path(name,corners.at(-1)[2])
  for(const [start,corner,end] of corners){
    a.line(start)
    if(radius)a.c(corner,corner,end)
  }
  return a
}

function disc(name,x,y,r){
  const k=.552285*r,a=path(name,[x+r,y])
  a.c([x+r,y-k],[x+k,y-r],[x,y-r])
  a.c([x-k,y-r],[x-r,y-k],[x-r,y])
  a.c([x-r,y+k],[x-k,y+r],[x,y+r])
  a.c([x+k,y+r],[x+r,y+k],a.start)
  return a
}

function worker(p){
  // Blend a short corner radius into a full quarter ellipse on each side.
  const u=(p.rounding+1)/2,k=.552285
  const f=52-9*p.width,b=191+10*p.width,t=58-9*p.height-24*u
  const j=f-5-9*p.jaw,neck=88-10*p.neck,rear=168+10*p.neck
  const w=98+12*p.shoulders,r=5+5*p.rounding
  const cx=(f+b)/2,cy=(t+164)/2
  const radius=6+u*(cy-t-12),front=f+6*p.slope
  const left=front+6+u*(cx-front-6),right=b-6-u*(b-cx-6)
  // Move the shoulder deck and its plates together, keeping the head fixed.
  const deck=180+16*p.neckLength
  const L={crown:[cx,t],chin:[neck,164],throat:[neck,deck],shoulder:[128+w,244],nape:[rear,deck]}
  const body=path('body',L.crown)
  body.line([left,t])
  body.c([left-k*(left-front),t],[front,t+(1-k)*radius],[front,t+radius])
  body.c([front,cy],[j,cy],[j,164-radius])
  body.c([j,164-(1-k)*radius],[j+(1-k)*(neck-j)*u,164],L.chin)
  if(deck>164)body.line(L.throat)
  for(const pt of [[128-w,deck],[128-w,244],L.shoulder,[128+w,deck],L.nape])body.line(pt)
  if(deck>164)body.line([rear,164])
  body.c([b-(1-k)*(b-rear)*u,164],[b,164-(1-k)*radius],[b,164-radius])
  body.line([b,t+radius])
  body.c([b,t+(1-k)*radius],[right+k*(b-right),t],[right,t])
  body.line(L.crown)

  const x=f-24-11*p.reach+5*u,y=94+6*p.tilt,h=18+6*p.thickness
  const tank=b+(24+12*p.pack)*(1-.8*u),rise=deck-21-17*p.plating
  L.visor=[x,y]
  const parts=[
    panel('visor',[[x,y-h],[x,y+h],[f+30,115],[f+30,74]],r+10*u),
    panel('sensors',[[b-28,78],[tank,78],[tank,145-21*u],[b-28,145-21*u]],r+14*u),
    panel('armor',[[23,rise+9],[67,rise+9],[67,deck+13],[183,deck+13],[183,rise],
      [236,rise],[236,211],[128+w+8,219],[128+w+8,244],[128-w-8,244],[128-w-8,219],[23,211]],r)
  ]
  if(p.antenna>0){
    const half=32+10*p.spacing,center=cx+9*p.angle
    const a=center-half,z=center+half,top=t-17-(13-8*u)*p.antenna
    L.handle=[center,top]
    parts.push(panel('sensors',[[a,cy],[a,top],[z,top],[z,cy],[z-11,cy],
      [z-11,top+9],[a+11,top+9],[a+11,cy]],4))
  }
  return {body,L,parts}
}

function combat(p){
  const f=44-8*p.width,t=55-9*p.height,b=174+11*p.width
  const j=f+7-11*p.jaw,neck=95-12*p.neck,rear=175+11*p.neck
  const w=97+12*p.shoulders,r=3+3*p.rounding
  const L={crown:[102+14*p.slope,t],chin:[j,175],throat:[neck,191],
    nape:[rear,153],shoulder:[128+w,244]}
  const body=panel('body',[L.crown,[f,99],[f+12,125],L.chin,[neck,154],L.throat,
    [128-w,218],[128-w,244],L.shoulder,[128+w,208],L.nape,
    [b,111],[b+9,73],[b-20,t-5]],r)
  const x=f-19-10*p.reach,y=108+9*p.tilt,h=16+7*p.thickness
  const fin=b+38+15*p.angle,top=t-31-11*p.antenna
  const spur=b+32+16*p.pack,rise=115-22*p.plating
  L.visor=[x,y]
  L.aerial=[fin,top]
  const parts=[
    panel('visor',[[x,y],[x+21,y+h],[111,100],[126,64],[f+10,y-h]],r),
    panel('sensors',[[76,91],[105,t-4],L.aerial,[fin-32,t+8],[136,92]],2),
    panel('sensors',[[118,106],[150,76],[spur,66+12*p.spacing],[spur-35,106],[144,127]],2),
    panel('armor',[[128-w-9,244],[128-w-9,217],[14,164],[79,189],[98,212],
      [154,199],[183,rise+32],[244,rise],[224,173],[247,161],[128+w+7,244]],r)
  ]
  return {body,L,parts}
}

function scout(p){
  const f=88-9*p.width,b=173+11*p.width,t=56-9*p.height
  const bottom=130+7*p.jaw,shaft=10+4*p.neck,w=53+15*p.shoulders
  const r=13+11*p.rounding
  const L={crown:[f+16+7*p.slope,t],chin:[f+13,bottom],hinge:[169,165],
    throat:[126-shaft,211],shoulder:[138+w,244]}
  const body=panel('body',[L.crown,[f,t+18],[f,bottom-14],L.chin,[124-shaft,bottom],
    [167-shaft,165],L.throat,[138-w,223],[138-w,244],L.shoulder,[138+w,221],
    [126+shaft,211],[167+shaft,165],[124+shaft,bottom],[b-12,bottom],[b,bottom-17],
    [b,t+12],[b-14,t]],r)
  const x=27-14*p.reach,y=93+10*p.tilt,h=24+8*p.thickness
  const lens=x+17,a=b+26+15*p.pack
  L.visor=[x,y]
  L.aerial=[b+14+20*p.angle,t-22-8*p.antenna]
  const [ax,ay]=L.aerial,d=10+3*p.spacing
  const rise=207-13*p.plating
  const parts=[
    panel('visor',[[x,y-h],[x,y+h],[lens,y+h],[lens,y+h-9],[f+18,111],
      [f+18,76],[lens,y-h+9],[lens,y-h]],4),
    panel('sensors',[[b-25,93],[ax-4,ay],[ax+4,ay],[b-12,93]],3),
    disc('sensors',ax,ay,d),
    panel('sensors',[[b-15,69],[a,82],[a,106],[b-15,115]],9),
    disc('armor',...L.hinge,19),
    panel('armor',[[138-w-14,244],[138-w,rise],[138+w,rise],[138+w+14,244]],9)
  ]
  return {body,L,parts}
}

const builders={worker,combat,scout}

// Preserve the seed and edits of recipes from the retired humanoid preset.
export const robotType=type=>type===undefined||type==='humanoid'?'worker':type

export function generateRobot({seed='npc-482',type,revisions={},overrides={}}){
  type=robotType(type)
  if(!robotTypes.includes(type))throw Error('Invalid robot type')
  const base=sampleGroups(groupsForRobot(type),seed,revisions)
  const p={},corrections=[]
  for(const [key,value] of Object.entries(base)){
    const scale=key==='neckLength'?1.65:type==='worker' && key==='rounding'?2:1.25
    const target=overrides[key]??(value*scale+(profiles[type][key]??0))
    if(!Number.isFinite(target))throw Error('Invalid robot parameter')
    p[key]=clamp(target)
    if(p[key]!==target)corrections.push([key,target,p[key]])
  }
  const {body,L,parts}=builders[type](p)
  const paths=validate(body,parts,corrections)
  return {kind:'robot',seed,type,base,p,corrections,body,L,paths}
}
