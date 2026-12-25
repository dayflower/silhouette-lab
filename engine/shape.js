import {clamp} from './model.js'
export function path(name,start){
  const segments=[]
  return {name,start,segments,
    c(a,b,end){segments.push([a,b,end])},
    line(end){this.c(segments.at(-1)?.[2]??start,end,end)}
  }
}
export function anatomy(p,corrections){
  function limit(k,v,l,h){
    const n=clamp(v,l,h)
    if(n!==v) corrections.push([k,v,n])
    return n
  }
  const L={}, pt=(k,x,y)=>L[k]=[x,y]
  const rx=64+3*p.child+5*p.size+8*p.aspect, ry=65+5*p.size-5*p.aspect
  const cx=Math.max(rx+40,121-8*p.posture-4*p.old), top=29-4*p.size, cy=top+ry
  const f=cx-rx-3*p.projection+2*p.old
  const eye=97+2*p.size+13*p.child
  const brow=f-3.3*p.brow-2*p.strength
  const root=brow+Math.max(1,4.6-1.7*p.child+2.4*p.depth+1.8*p.relief+p.root)
  const base=limit('subnasalX',f-2-4*p.projection+3*p.child,root-10+5*p.child,root+1)
  const ny=eye+30-8*p.child+2*p.old+(5*p.length+5*p.noseLength)*(1-.48*p.child)
  const tip=base-limit('projection',(14+6*p.reach+4*p.development)*(1-.44*p.child),6,24)
  const ty=ny-5.7+1.3*p.child+3.4*p.tip*(1-.47*p.child), radius=(4.3+1.6*p.bulb)*(1-.3*p.child)
  const lip=limit('lipX',base-3-5*p.muzzle+.8*p.old,tip+2,base+2)
  const my=ny+15-3*p.child+3*p.philtrum+p.length
  const u=Math.min(my-ny-3,5+1.6*p.lips+p.balance),d=6+2*p.lips-p.balance
  const ch=lip+4-(6*p.chin+4.5*p.mandible+2*p.strength)*(1-.38*p.child)
  const bottom=limit('chinY',my+32-7*p.child+5*p.length+6*p.chinLength, my+d+17,191)
  const corner=clamp(.5+.34*p.square+.25*p.angle-.25*p.round,0,1)
  const j=ch+16+3*p.child+4*p.mandible+3*p.flesh
  const neck=limit('neckX',cx-20+6*p.child-7*p.neck-4*p.strength+9*p.posture+5*p.old,j+12,145)
  const rear=limit('rearX',cx+39-7*p.child+7*p.neck+4*p.strength+9*p.posture+6*p.old,neck+27,195)
  const span=88-14*p.child+11*p.shoulders+4*p.strength
  const a=path('body',pt('crown',cx,top)), c=a.c
  const fx=f+5+6*p.slope-3*p.round
  c([cx-rx*.57,top],[fx+6+3*p.slope,eye-51],pt('frontal',fx,eye-35))
  c([fx-4-2*p.slope,eye-24],[brow,eye-16],pt('brow',brow,eye-11))
  c([brow,eye-7],[root,eye-5],pt('root',root,eye))
  const bx=(root+tip)*.5-Math.min(5,(root-tip)*.24)*p.bridge,by=(ty+eye)*.5
  const dx=(tip-root)*.16, dy=(ty-eye)*.16
  c([root,eye+dy],[bx-dx,by-dy],pt('bridge',bx,by))
  c([bx+dx,by+dy],[tip,ty-Math.min(dy,2.6)],pt('tip',tip,ty))
  c([tip,ty+Math.min(radius,ny-ty+1)],[tip+radius,ny-1.6],pt('subnasal',base,ny))
  const phil=lip+3+1.6*p.lips
  c([base+1.5,ny+.8],[phil,my-u-3],pt('philtrum',phil,my-u-2))
  c([phil,my-u],[lip-p.balance,my-u+1],pt('upper',lip-p.balance,my-u+2))
  c([lip-p.balance,my-1],[lip+3,my-.7],pt('mouth',lip+3,my))
  c([lip+3,my+.6],[lip+1+p.balance,my+1],pt('lower',lip+1+p.balance,my+d*.42))
  const groove=lip+5+.2*(ch-lip)
  c([lip+1+p.balance,my+d],[groove,my+d],pt('groove',groove,my+d+2))
  const chinY=bottom-12+6*corner
  c([groove,my+d+5],[ch,chinY-5],pt('chin',ch,chinY))
  c([ch,bottom-1*corner],[j-3-4*corner,bottom],pt('under',j,bottom))
  const jy=bottom-6+3*p.child+8*p.pitch+6*p.flesh+7*p.sag+4*p.old
  const jawX=j+(neck-j)*(.67+.11*p.angle)
  c([j+6,bottom],[jawX-6,jy+1],pt('jaw',jawX,jy))
  const throatY=Math.max(193,jy+11)
  c([jawX+6,jy-1],[neck+1+4*p.old,jy+1],pt('throat',neck,throatY))
  const chest=128-span
  c([neck-4-3*p.throat,throatY+15],[chest+9,225],pt('chest',chest,244))
  a.line(pt('shoulder',128+span,244))
  c([128+span-8,219],[rear+5+8*p.old,215+6*p.back-8*p.old],pt('back',rear,183))
  const nx=cx+rx*(.71+.07*p.back)
  c([rear-2,170],[nx-6,158],pt('nape',nx,149))
  c([nx+9,135.5],[cx+rx,cy+28],pt('occiput',cx+rx,cy))
  c([cx+rx,cy-.6*ry],[cx+.59*rx,top],L.crown)
  for(const [key,i,t] of [['forehead',1,.42],['glabella',2,.35],['orbit',2,.78],['neckFront',15,.28],['neckBack',18,.4]]){
    L[key]=sample(a,i,t)
  }
  return {body:a,L,skull:{cx,cy,rx,ry}}
}
export function sample(a,i,t){
  const start=i?a.segments[i-1][2]:a.start
  const [u,v,w]=a.segments[i],s=1-t
  return [0,1].map(k=>s**3*start[k]+3*t*s*s*u[k]+3*t*t*s*v[k]+t**3*w[k])
}
export const coord=point=>point.map(x=>+x.toFixed(3)).join(' ')
export const data=a=>'M'+coord(a.start)+a.segments.map(s=>'C'+s.map(coord).join(' ')).join('')+'Z'
