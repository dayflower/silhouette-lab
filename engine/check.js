import {sample} from './shape.js'
import {clamp} from './model.js'

export function flatten(path,n=8){
  const points=[path.start]
  for(let i=0;i<path.segments.length;i++)
    for(let j=1;j<=n;j++) points.push(sample(path,i,j/n))
  points.push(path.start)
  return points
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function crosses(a,b,c,d){
  if(Math.max(a[1],b[1])<Math.min(c[1],d[1])||Math.min(a[1],b[1])>Math.max(c[1],d[1])) return false
  return cross(a,b,c)*cross(a,b,d)<-1e-9 && cross(c,d,a)*cross(c,d,b)<-1e-9
}
export function crossing(points){
  const order=[]
  for(let i=1;i<points.length;i++)order.push({i,min:Math.min(points[i-1][1],points[i][1]),max:Math.max(points[i-1][1],points[i][1])})
  order.sort((a,b)=>a.min-b.min)
  for(let k=0;k<order.length;k++){
    const {i,max}=order[k]
    for(let t=k+1;t<order.length&&order[t].min<=max;t++){
      const j=order[t].i
      if(Math.abs(i-j)>1&&crosses(points[i-1],points[i],points[j-1],points[j])) return [j,i]
    }
  }
}
function inside([x,y],polygon){
  let odd=false
  for(let i=1;i<polygon.length;i++){
    const [a,b]=polygon[i-1],[c,d]=polygon[i]
    if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b)) odd=!odd
  }
  return odd
}
export function validate({body,L},parts,log){
  const order=['crown','frontal','brow','root','bridge','tip','subnasal','philtrum','upper','mouth','lower','groove','chin','under']
  for(let i=1;i<order.length;i++)
    if(L[order[i]][1]<=L[order[i-1]][1]) throw Error(order[i])
  if(L.throat[0]>=L.back[0]||L.tip[0]>=L.upper[0]||L.nape[1]>=L.back[1])throw Error('Invalid anatomy')
  const paths=[]
  let outline
  for(const a of [body,...parts]){
    for(const xy of [a.start,...a.segments.flat()]){
      for(let i=0;i<2;i++){
        if(!Number.isFinite(xy[i])) throw Error('Invalid coordinate')
        const v=clamp(xy[i],2,254)
        if(xy[i]!==v) log.push([a.name+' bound',xy[i],v])
        xy[i]=v
      }
    }
    let poly=flatten(a,12)
    let hit=crossing(poly)
    if(hit){
      const n=12
      for(const index of hit){
        const i=Math.floor((index-1)/n)
        if(!a.segments[i]) continue
        const s=a.segments[i]
        s[0]=i?a.segments[i-1][2]:a.start
        s[1]=s[2]
      }
      log.push([a.name+' handles',hit,'straightened'])
      poly=flatten(a,n)
      if(crossing(poly)){
        if(a===body) throw Error('Body intersection')
        log.push([a.name,'crossing','removed'])
        continue
      }
    }
    if(a===body)outline=poly
    if(a!==body && !poly.some(pt=>inside(pt,outline)) &&
      !paths.slice(1).some(b=>b.name===a.name && poly.some(pt=>inside(pt,b.poly)))){
      log.push([a.name,'detached','removed'])
      continue
    }
    paths.push({a,poly,name:a.name})
  }
  return paths.map(item=>item.a)
}
