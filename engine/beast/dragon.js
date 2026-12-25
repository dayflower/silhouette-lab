import {formOf} from '../common/random.js'
import {contour,turn} from '../common/geometry.js'
import {CROP,tufts,horn} from './parts.js'

export function dragon(p){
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
