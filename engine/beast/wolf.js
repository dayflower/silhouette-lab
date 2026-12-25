import {formOf} from '../common/random.js'
import {contour,turn} from '../common/geometry.js'
import {CROP,blade,tufts} from './parts.js'

export function wolf(p){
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
