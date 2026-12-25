import {formOf} from '../common/random.js'
import {contour,turn} from '../common/geometry.js'
import {CROP,blade,tufts} from './parts.js'

export function feline(p){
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
