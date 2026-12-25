import {path} from './shape.js'
import {clamp,stream} from './model.js'
const unit=x=>(x+1)/2
const plus=([x,y],dx,dy)=>[x+dx,y+dy]

// A tapered ribbon follows a sinusoidal centerline under gravity.
function lock(name,root,w,h,drift,wave,bend,cut){
  const [x,y]=root, a=path(name,root)
  const center=t=>x+drift*t+wave*Math.sin(t*bend)
  const slope=t=>drift+wave*bend*Math.cos(t*bend)
  const steps=Math.ceil(bend/2)
  const side=(t,s)=>[center(t)+s*w*(1-t*cut),y+t*h]
  for(const s of [1,-1]){
    if(s>0) a.line(side(0,s))
    else {
      const radius=Math.min(w*(1-cut),h*.17,245-y-h)
      a.c(plus(side(1,1),0,radius),plus(side(1,-1),0,radius),side(1,-1))
    }
    const dt=s/steps
    for(let i=0;i<steps;i++){
      const t=s>0?i/steps:1-i/steps, u=t+dt
      a.c(plus(side(t,s),dt*(slope(t)-s*w*cut)/3,dt*h/3),
          plus(side(u,s),-dt*(slope(u)-s*w*cut)/3,-dt*h/3),side(u,s))
    }
  }
  return a
}
export function canTie(p){
  return unit(p.hairLength)**1.55>.37 && unit(p.volume)**.65>=.09
}
export function hair({skull:{cx,cy,rx,ry},L},p,seed,rev){
  const r=stream(seed,'locks',rev), parts=[], guide=[]
  const mass=unit(p.volume)**.65, len=unit(p.hairLength)**1.55
  const tied=canTie(p) && p.tie
  const gathered=tied ? .2+.8*unit(p.gather) : 0
  const tight=tied?unit(p.tension):0
  const curl=unit(p.curl)**2, wave=unit(p.wave), neat=unit(p.groom)
  const amount=mass*(.18+Math.min(1,len*5))*(1+.22*p.thickness)
  if(mass<.09) return {parts,guide}
  const start=-1.16+.26*p.hairline+.24*p.exposure+Math.max(0,p.recession)*1.3+(1-mass)**4*1.6
  const end=2.28+.15*p.nape
  const n=Math.round(17+7*p.count-5*p.width-5*curl)
  const cap=path('hair',[cx,cy])
  const polar=(t,h)=>[cx+(rx+h)*Math.sin(t),cy-(ry+h)*Math.cos(t)]
  const surface=t=>{
    const height=amount*(11+6*p.lift+4*Math.cos(4*t+4*wave)*wave+Math.max(0,t)*(4+4*p.fullness))*(1-gathered*(.2+.55*tight))
    return polar(t,Math.max(1,height))
  }
  cap.line(surface(start))
  for(let i=0;i<n;i++){
    const t=start+(end-start)*i/n, step=(end-start)/n
    guide.push(polar(t,0))
    const loft=amount*(1-neat*.75)*(3+13*curl+9*r()*unit(p.scatter))
    const drift=step*(.23+.22*p.flow)
    const base=surface(t), next=surface(t+step)
    const out=(q,h)=>plus(surface(q),h*Math.sin(q),-h*Math.cos(q))
    cap.c(out(t+step*.22,loft),out(t+step*.82,loft),next)
    if(!tied && loft>2 && curl<.43){
      const tuft=path('hair',polar(t,-8))
      const tip=out(t+step+drift,loft*(.65+unit(p.lift)))
      tuft.c(base,out(t+step*.28,loft),tip)
      tuft.c(out(t+step*.65,-2),polar(t+step,-3),polar(t+step,-9))
      parts.push(tuft)
    }
  }
  parts.unshift(cap)
  if(start<-.58 && len>.07 && p.flow<.62){
    const fall=unit(p.fringe)*(1-unit(p.flow)*.76)*Math.sqrt(len)*mass
    const [x,y]=L.frontal
    for(let i=0;i<5;i++){
      const depth=fall*(36+23*r())-i*2
      const a=path('hair',[x+25,y+4])
      const tip=[x-6-depth*.38+i*2+9*p.flow,Math.min(L.brow[1]+5,y+depth)]
      a.c([x+42,y-40],[x-18*amount,y-21],tip)
      a.c(plus(tip,6,-5),[x+12,y-5],[x+19,y+12])
      parts.push(a)
    }
  }
  // Draw the loose lengths first so their random flow survives tying.
  const h=(16+150*len+17*p.nape)*(.55+.55*mass)
  const loose=1-gathered
  for(let i=0;i<9 && loose>0;i++){
    const x=cx+rx*(.42+i*.067*loose+.18*gathered),y=cy-4+i
    const drop=h*(1+(.5-r())*unit(p.scatter)*.31)-i*1.4+5*Math.sin(i*.45)
    const length=Math.min(242-y,Math.max(4,drop))*Math.sqrt(loose)
    parts.push(lock('hair',[x,y],(5+mass*10)*Math.sqrt(loose),length,len*(16*p.flow+10*r())*loose,wave*(2+9*curl)*len*loose,4+14*curl,.35+.6*(1-neat)))
  }
  if(tied){
    const t=1.56+.86*p.tieY
    const bundle=(8+mass*16)*Math.sqrt(gathered)
    const size=4+bundle*(.48+.55*tight)
    const [x,y]=polar(t,size*.64-2)
    const bun=path('hair',[x+size,y])
    for(let i=0;i<9;i++){
      const at=(u,h)=>[x+h*Math.cos(u*Math.PI*2/9),y+h*Math.sin(u*Math.PI*2/9)]
      bun.c(at(i+.27,size*1.13),at(i+.72,size*(1.12+curl*.2)),at(i+1,size))
    }
    parts.push(bun)
    // Wind the ends into the bun while their width and travel decrease.
    const tail=stream(seed,'tail',rev)
    const free=1-tight*tight
    for(let i=0;i<6 && free>0;i++){
      const length=Math.min(229-y,65+115*len)*(.70+.3*tail())*free
      const drift=(17+13*tail())*free
      parts.push(lock('hair',[x,y],bundle*.75*Math.sqrt(free),length,drift,(6*wave+3)*free,4+9*curl,.93))
    }
  }
  return {parts,guide}
}

export function beard({L},p,years){
  if(years<16 || p.density<.09) return []
  const parts=[], size=(6+45*unit(p.beardLength)**2)*(.52+p.density)
  const join=p.link*.45+p.density*.6
  const regions=[
    [p.moustache,L.subnasal,6,7+size*.24,-7],
    [p.goatee,plus(L.chin,1,-3),13,size+13,-1,true],
    [p.cheek,plus(L.under,2,-18),15,19+size*.63,1],
    [p.side,plus(L.jaw,-5,-32),12,35+size*.28,0]
  ]
  for(const [v,point,w,h,flow,chin] of regions){
    if(v+join<0) continue
    if(chin && p.cheek+join>=0){
      const fill=path('facialHair',plus(point,3,-4))
      fill.line(plus(point,4,h*.69))
      fill.line(plus(L.under,13,size*.38))
      fill.line(plus(L.under,15,-16))
      parts.push(fill)
    }
    for(let i=0;i<4;i++){
      const root=plus(point,3+i*w*.43,-2)
      parts.push(lock('facialHair',root,w*(.68+.26*join),Math.min(238-root[1],h*(1-.16*Math.cos(i*4)*unit(p.trim))),flow+p.comb*h*.22+(1.5-i)*w*.22,unit(p.twist)*h*.09,5+2*p.twist,.54+.34*p.trim))
    }
  }
  return parts
}

export function clothing({L},p){
  const x=L.throat[0],back=L.back[0], y=Math.min(218,L.throat[1]+4-9*p.collar)
  const front=x-6-6*p.opening, rear=back+10+6*p.tilt
  const hem=L.chest[0]-8-6*p.spread, shoulder=214-9*p.padding
  const a=path('clothing',[x+9,y+3])
  a.line([front,y+6+6*p.tilt])
  a.line([front+4*p.tilt-4,Math.max(y+15,shoulder)])
  a.c([front-11,Math.max(y+17,shoulder+7)],[hem+4,222-5*p.padding],[hem,244])
  a.line([256-hem,244])
  // Spread the folded hood along the shoulder as its depth increases.
  const hood=unit(p.hood)
  const drop=unit(p.drape)
  const edge=256-hem
  const reach=Math.max(6,Math.min(36,(edge-rear)*.64))
  const foldX=rear+hood*reach
  const foldY=shoulder-8+hood*(6+10*drop)
  const rimY=183-12*p.collar-hood*(10-5*drop)
  const rimX=rear+3+hood*4
  a.c([edge-3,232],[foldX+6,foldY+4],[foldX,foldY])
  const lipX=foldX+hood*5
  const lipY=foldY-hood*(5+4*drop)
  a.c([lipX,foldY-hood],[lipX+hood,lipY+2*hood],[lipX,lipY])
  a.c([lipX-hood*2,lipY-(lipY-rimY)*.55],
      [rimX+hood*6,rimY+hood*(4+10*drop)],[rimX,rimY])
  a.line([back-9,rimY-3])
  return [a]
}
