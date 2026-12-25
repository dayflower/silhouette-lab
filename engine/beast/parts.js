import {path,sample,contour} from '../common/geometry.js'

// Common bottom edge of all figures.
export const CROP=244

// Pointed shape on the base a-b. A positive bend bows it toward its left side.
export function blade(name,a,b,tip,bend=0,belly=0){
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
export function tufts(body,first,last,{count,length,width,lean,bend=0}){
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
export function horn(at,angle,length,width,curl){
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
