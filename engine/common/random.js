export const clamp=(x,l=-1,h=1)=>Math.max(l,Math.min(h,x))
export function stream(seed,name,revision=0){
  let s=2166136261
  for(const c of JSON.stringify([String(seed),name,revision]))
    s=Math.imul(s^c.codePointAt(0),16777619)
  return ()=>{
    s=(s+0x6D2B79F5)|0
    let t=Math.imul(s^(s>>>15),1|s)
    t^=t+Math.imul(t^(t>>>7),61|t)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}
export function sampleGroups(groups,seed,revisions={}){
  const p={}
  for(const [key,fields] of Object.entries(groups)){
    const r=stream(seed,key,revisions[key])
    for(const k of fields.split(' ')) p[k]=(r()+r()-1)
  }
  return p
}
