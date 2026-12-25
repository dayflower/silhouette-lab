import {coord,data} from './geometry.js'
import {flatten} from './check.js'
const line=(a,b)=>'<path d="M'+coord(a)+'L'+coord(b)+'"/>'
const dot=([x,y],fill)=>`<circle cx="${x}" cy="${y}" fill="${fill}" r="1.1" stroke="white"/>`
export function debugSvg(a,paths,d,right){
  const {cx=128,cy,rx,ry}=a.skull??{}
  let html='<g fill="none" stroke-width=".4" stroke="#3696db">'
  if(d.skull && a.skull) html+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`
  if(d.lines && a.skull) html+=line([cx,0],[cx,256])+[cy,a.L.brow[1],a.L.subnasal[1],a.L.under[1]].map(y=>line([0,y],[256,y])).join('')
  if(d.guide && a.guide) html+='<polyline stroke="#41ce92" points="'+a.guide.map(coord).join(' ')+'"/>'
  if(d.box){
    const points=paths.flatMap(p=>flatten(p,32))
    const x=points.map(p=>p[0]),y=points.map(p=>p[1])
    html+=`<rect x="${Math.min(...x)}" y="${Math.min(...y)}" width="${Math.max(...x)-Math.min(...x)}" height="${Math.max(...y)-Math.min(...y)}"/>`
  }
  for(const path of paths){
    if(d.outline) html+='<path stroke="#e18732" d="'+data(path)+'"/>'
    let prev=path.start
    for(const [u,v,w] of path.segments){
      if(d.handles) html+=line(prev,u)+line(v,w)
      if(d.controls) html+=dot(u,'#39b9ff')+dot(v,'#39b9ff')
      prev=w
    }
  }
  for(const [key,point] of Object.entries(a.L)){
    if(d.points) html+=dot(point,'#fc6051')
    if(d.names){
      const [x,y]=point
      const left=x<cx
      html+=`<text transform="translate(${x+(left?-2:2)} ${y}) scale(${right?-1:1} 1)" text-anchor="${left!==right?'end':'start'}" font-size="3.3" stroke="white" paint-order="stroke" fill="#b33729">${key}</text>`
    }
  }
  return html+'</g>'
}
