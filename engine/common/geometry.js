export function path(name,start){
  const segments=[]
  return {name,start,segments,
    c(a,b,end){segments.push([a,b,end])},
    line(end){this.c(segments.at(-1)?.[2]??start,end,end)}
  }
}
export function sample(a,i,t){
  const start=i?a.segments[i-1][2]:a.start
  const [u,v,w]=a.segments[i],s=1-t
  return [0,1].map(k=>s**3*start[k]+3*t*s*s*u[k]+3*t*t*s*v[k]+t**3*w[k])
}
export const coord=point=>point.map(x=>+x.toFixed(3)).join(' ')
// Holes are closed subpaths cut out with the even-odd rule.
export const data=a=>[a,...a.holes??[]].map(b=>
  'M'+coord(b.start)+b.segments.map(s=>'C'+s.map(coord).join(' ')).join('')+'Z').join('')

// Smooth closed contour through the points. A truthy third element marks a corner.
export function contour(name,points){
  const n=points.length,a=path(name,points[0].slice(0,2))
  const handle=(i,j)=>{
    const [x,y,corner]=points[i],[u,v]=points[j]
    if(corner)return [x,y]
    const before=points[(i+n-1)%n],after=points[(i+1)%n]
    const dx=after[0]-before[0],dy=after[1]-before[1]
    const reach=.34*Math.hypot(u-x,v-y)/Math.hypot(dx,dy)*(j===(i+1)%n?1:-1)
    return [x+dx*reach,y+dy*reach]
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    a.c(handle(i,j),handle(j,i),points[j].slice(0,2))
  }
  return a
}

// Rotate and scale a point around a center, keeping its corner mark.
export const turn=([x,y,corner],[cx,cy],angle,scale=1)=>{
  const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale
  const point=[cx+c*(x-cx)-s*(y-cy),cy+s*(x-cx)+c*(y-cy)]
  return corner?[...point,1]:point
}

export const corner=([x,y])=>[x,y,1]

export const oval=(name,cx,cy,rx,ry=rx,angle=0)=>contour(name,Array.from({length:8},(_,i)=>{
  const a=i*Math.PI/4
  return turn([cx+rx*Math.sin(a),cy-ry*Math.cos(a)],[cx,cy],angle)
}))
// Cut holes out of a path.
export const pierced=(a,...holes)=>Object.assign(a,{holes})

// Paths may share point arrays, so each one is moved only once.
export function relocate(paths,map,extra=[]){
  const points=paths.flatMap(a=>[a,...a.holes??[]]).flatMap(a=>[a.start,...a.segments.flat()])
  for(const pt of new Set([...points,...extra]))[pt[0],pt[1]]=map(pt)
}

// Center a floating figure and shrink it if its full extent does not fit.
export function center(paths,L){
  const points=paths.flatMap(a=>[a.start,...a.segments.flat()])
  const [x0,x1,y0,y1]=[0,1].flatMap(k=>{
    const values=points.map(pt=>pt[k])
    return [Math.min(...values),Math.max(...values)]
  })
  const scale=Math.min(1.12,240/Math.max(x1-x0,y1-y0))
  relocate(paths,([x,y])=>[128+(x-(x0+x1)/2)*scale,128+(y-(y0+y1)/2)*scale],Object.values(L))
}
