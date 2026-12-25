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
const groups={
  anatomy:'size aspect length strength angle flesh round relief projection slope development mandible neck shoulders posture',
  face:'brow depth',
  nose:'noseLength reach bridge tip bulb root',
  mouth:'lips muzzle balance philtrum',
  jaw:'chinLength chin square sag pitch',
  body:'throat back',
  hair:'volume hairLength thickness hairline recession exposure fringe flow lift fullness nape count width scatter wave curl groom tie tieY tension gather evenness',
  facialHair:'density beardLength comb twist trim link moustache goatee cheek side',
  clothing:'collar opening tilt padding spread hood drape',
  aging:'tempo maturity loss',
  expression:'upperBias lowerBias frameBias'
}
export function identity(seed,revisions={}){
  const p={}
  for(const [key,fields] of Object.entries(groups)){
    const r=stream(seed,key,revisions[key])
    for(const k of fields.split(' ')) p[k]=(r()+r()-1)
  }
  return p
}
export const ages={child:7,young:21,adult:42,elderly:78}
export function adjust(base,gender,age){
  const years=typeof age==='number'?clamp(age,4,95):ages[age]
  if(!Number.isFinite(years)||!['male','female','neutral'].includes(gender)) throw Error('Invalid age or gender')
  const child=clamp((21-years)/16+.09*base.maturity,0,1)
  const old=clamp((years-45)/34+.17*base.tempo,0,1)
  const youth=clamp(1-Math.abs(years-20)/21,0,1)
  const bias=b=>(gender==='neutral'?b:((gender==='male'?1:-1)*.78+.32*b))*(1-.88*child)
  const a=bias(base.upperBias), b=bias(base.lowerBias), t=bias(base.frameBias)
  const sex={...base,strength:base.strength+.55*b,slope:base.slope+.53*a,
    brow:base.brow+.62*a,depth:base.depth+.36*a,mandible:base.mandible+.6*b,
    round:base.round-.48*b,square:base.square+.4*b,neck:base.neck+.73*t,
    shoulders:base.shoulders+.61*t,development:base.development+.38*a,
    lips:base.lips-.27*b,length:base.length+.22*b}
  // Taper thinning for sparse hair so aging alone cannot remove the hair layer.
  const thinning=gender==='female'
    ? Math.max(0,sex.volume+.5)*(.22+.16*sex.loss)
    : .72+.7*sex.loss
  const aged={...sex,child,old,youth,
    hairLength:sex.hairLength-(gender==='female'?-.44:gender==='male'?.3:0),
    volume:sex.volume-old*thinning,
    recession:gender==='female'?sex.recession:sex.recession+old*(.73+.48*sex.loss),
    density:sex.density+(gender==='male'?.36:gender==='neutral'?-.1:-.91)-youth*.47,
    posture:sex.posture+.91*old-.32*youth,round:sex.round+.7*child,
    slope:sex.slope-.55*child,brow:sex.brow-.56*child,tip:sex.tip+.8*old-.52*child,
    muzzle:sex.muzzle-.73*old,lips:sex.lips-.51*old,sag:sex.sag+.84*old-.46*youth,
    flesh:sex.flesh+.36*child-.32*youth,neck:sex.neck-.64*child-.25*youth,
    shoulders:sex.shoulders-.75*child,development:sex.development-.33*youth+.3*old,
    mandible:sex.mandible-.45*youth-.62*child}
  return {years,sex,aged}
}
export function constrain(values,overrides={}){
  const p={}, corrections=[]
  for(const [k,v] of Object.entries(values)){
    if(k==='tie'){
      const setting=overrides.tie??v
      // Preserve the decision encoded by numeric recipes from older versions.
      p.tie=typeof setting==='boolean'?setting:setting>-.06
      continue
    }
    const n=Object.hasOwn(overrides,k)? Number(overrides[k]):v
    p[k]=Number.isFinite(n)?clamp(n,['child','youth','old'].includes(k)?0:-1,1):clamp(v)
    if(n!==p[k]) corrections.push([k,n,p[k]])
  }
  return {p,corrections}
}
