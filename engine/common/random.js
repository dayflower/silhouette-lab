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

// Turn a form control into one of several distinct shapes, three by default.
export const formOf=(value,count=3)=>count===3?(value<-1/3?0:value>1/3?2:1):
  Math.min(count-1,Math.floor((value+1)/2*count))

// Apply overrides and widen the seeded values. Form keys use a scale that makes three or four forms about equally likely.
export function traits(base,overrides,forms){
  const p={},corrections=[]
  for(const [key,value] of Object.entries(base)){
    const target=overrides[key]??value*(forms.includes(key)?1.816:1.7)
    if(!Number.isFinite(target))throw Error('Invalid parameter')
    p[key]=clamp(target)
    if(p[key]!==target)corrections.push([key,target,p[key]])
  }
  return {p,corrections}
}
