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
export const data=a=>'M'+coord(a.start)+a.segments.map(s=>'C'+s.map(coord).join(' ')).join('')+'Z'
