import {formOf} from '../common/random.js'
import {contour,turn} from '../common/geometry.js'
import {CROP,blade,tufts} from './parts.js'

export function raptor(p){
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
