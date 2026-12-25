import {groupsForRobot,robotTypes} from '../engine/robot.js'
import {stream} from '../engine/common/random.js'
import assert from 'node:assert/strict'
import {generateAvatar as gen,renderAvatar as svg} from '../engine/index.js'
import {identity,ages} from '../engine/model.js'
import {flatten,crossing} from '../engine/common/check.js'
import {data} from '../engine/common/geometry.js'

const genders=['male','neutral','female']
const keys=Object.keys(identity(0))
const errors=[], fixes={}, samples=[], combos=new Set()
let geometric=0, corrected=0, ms=0, success=0
function vector(points){
  const [x,y]=points[0], h=points.at(-1)[1]-y
  return points.flatMap(([a,b])=>[(a-x)/h,(b-y)/h])
}
function test(config,regular){
  const t=performance.now(), a=gen(config)
  ms+=performance.now()-t
  const out=svg(a)
  assert.match(out,/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 256 256"><g fill="#292d34" transform="translate\(0 0\)">(<path d="M[\d. ]+(C[\d. ]+)+Z"\/>)+<\/g><\/svg>$/)
  assert.ok(a.paths.some(p=>p.name==='clothing'))
  assert.equal(a.paths[0].name,'body')
  assert.deepEqual(a.body.start,a.body.segments.at(-1)[2])
  for(const path of a.paths){
    for(const xy of path.segments.flat())assert.ok(xy.every(n=>n>=0&&n<=256))
    assert.ok(!crossing(flatten(path,12)),path.name+' intersection')
    if(config.age==='child')assert.notEqual(path.name,'facialHair')
  }
  if(a.corrections.length) corrected++
  if(a.corrections.some(([k])=>k.includes(' ')))geometric++
  for(const [k] of a.corrections)fixes[k]=(fixes[k]??0)+1
  success++
  if(regular){
    const all=Object.values(a.L)
    samples.push([vector([...all, ...flatten(a.body,3).slice(1,-2),a.L.shoulder]),vector(all.slice(1,14))])
    combos.add(config.gender+config.age)
  }
}
for(let i=0;i<12000;i++){
  const seed='npc-'+i, gender=genders[i%3], age=Object.keys(ages)[i%4]
  const r=stream(seed,'stress')
  const overrides=i<10800?{}:Object.fromEntries(keys.map(k=>[k,i<10812?-1:i<10824?1:r()<.5?-1:1]))
  try{test({seed,gender,age,overrides},i<10800)}
  catch(e){errors.push([seed,e.message.slice(0,60)])}
}
console.log({success,corrected,geometric,fixes,ms,failures:errors.length,seeds:errors})
assert.equal(combos.size,12)
for(const index of [0,1]){
  const vectors=samples.map(s=>s[index])
  const duplicate=vectors.length-new Set(vectors.map(v=>v.map(n=>n.toFixed(3)).join(','))).size
  const distances=vectors.slice(0,1000).map((a,i)=>{
    let min=Infinity
    for(let j=0;j<vectors.length;j++){
      if(i===j)continue
      let sum=0
      const b=vectors[j]
      for(let k=0;k<a.length&&sum<min;k++)sum+=(a[k]-b[k])**2
      min=Math.min(min,sum)
    }
    return Math.sqrt(min/a.length)
  }).sort((a,b)=>a-b)
  console.log({index,duplicate,min:distances[0],median:distances[500],belowHalfPercent:distances.filter(d=>d<.005).length,near:distances.filter(d=>d<.01).length})
  assert.ok(duplicate===0&&distances[500]>.005)
}
for(let i=0;i<48;i++){
  const cfg={seed:'tést'+i,age:4+i*1.9,gender:genders[i%3],overrides:{reach:.3},revisions:{nose:3}}
  const a=gen(cfg)
  assert.equal(svg(a),svg(gen(JSON.parse(JSON.stringify(cfg)))))
  assert.equal(svg(a),svg(JSON.parse(JSON.stringify(a))))
  assert.deepEqual(a.base,gen({...cfg,age:'child',gender:'female'}).base)
  const hair=b=>b.paths.filter(s=>s.name==='hair').map(data)
  for(const key of ['hair','facialHair','clothing']){
    const b=gen({...cfg,revisions:{...cfg.revisions,[key]:2}})
    assert.equal(data(a.body),data(b.body))
    if(key!=='hair')assert.deepEqual(hair(a),hair(b))
  }
  assert.equal(svg(a,{showHair:false,showClothing:false,showFacialHair:false}).match(/<path/g).length,1)
}
for(let i=0;i<100;i++){
  const config={seed:'npc-'+i,gender:'female'}
  const young=gen({...config,age:21}), old=gen({...config,age:95})
  assert.equal(old.p.recession,young.p.recession)
  assert.ok(old.p.volume<=young.p.volume)
  if(young.paths.some(p=>p.name==='hair'))assert.ok(old.paths.some(p=>p.name==='hair'))
}

const regression=gen({seed:'638588',age:'child',gender:'male'})
assert.ok(regression.L.tip[1]-regression.L.root[1]>10)
assert.equal(errors.length,0)

// Check every slider step, including the old switch at 0.38.
for(const age of Object.keys(ages)){
  const cfg={seed:'npc-482',age}
  const reference=gen(cfg)
  const garment=a=>a.paths.find(path=>path.name==='clothing')
  let previous
  for(let i=-100;i<=100;i++){
    const a=gen({...cfg,overrides:{hood:i/100}})
    assert.equal(data(a.body),data(reference.body))
    const outline=flatten(garment(a),12)
    assert.ok(!crossing(outline))
    if(previous){
      const movement=Math.max(...outline.map(([x,y],j)=>
        Math.hypot(x-previous[j][0],y-previous[j][1])))
      assert.ok(movement>0 && movement<.5,age+' hood step '+i)
    }
    previous=outline
  }
  const draped=drape=>data(garment(gen({...cfg,overrides:{hood:1,drape}})))
  assert.notEqual(draped(-1),draped(1))
}

// Boolean and legacy switches must agree. Inactive controls have no effect.
const hairstyle=overrides=>gen({seed:'npc-482',overrides:{hairLength:1,volume:.3,tie:true,tieY:0,gather:.4,tension:0,...overrides}})
const hairPaths=a=>a.paths.filter(p=>p.name==='hair')
const hairData=a=>hairPaths(a).map(data).join('')
assert.equal(hairData(hairstyle({tie:false})),hairData(hairstyle({tie:-.06})))
assert.equal(hairData(hairstyle({tie:true})),hairData(hairstyle({tie:0})))
for(const cfg of [{tie:false},{hairLength:-.5},{volume:-1}]){
  assert.equal(hairData(hairstyle(cfg)),hairData(hairstyle({...cfg,tie:false,tieY:1,gather:1,tension:1})))
}
for(const key of ['tieY','gather','tension']){
  const unique=new Set()
  let previous
  for(let i=-100;i<=100;i++){
    const a=hairstyle({[key]:i/100})
    unique.add(hairData(a))
    assert.ok(!a.corrections.some(([k,,result])=>k==='hair' && result==='removed'))
    const points=hairPaths(a).flatMap(p=>flatten(p,6))
    const extent=[0,1].map(k=>Math.max(...points.map(point=>point[k])))
    if(previous)assert.ok(extent.every((v,k)=>Math.abs(v-previous[k])<4),key+' jump at '+i)
    previous=extent
  }
  assert.equal(unique.size,201,key)
}

// The outer edge is vertical without flow or curl. A level cut has
// a horizontal run at chin height, independent of the hair volume.
for(const age of Object.keys(ages)){
  for(const volume of [-.7,0,.9]){
    const cut=overrides=>gen({seed:'444480',age,overrides:{
      volume,tie:false,curl:-1,hairLength:0,evenness:1,flow:0,fringe:1,...overrides
    }})
    const bob=cut({})
    const sheet=a=>flatten(hairPaths(a).at(-1),12)
    const points=sheet(bob)
    const chin=bob.L.under[1]
    assert.ok(points.every(([,y])=>y<=chin+1e-6))
    const edge=points.filter(([,y])=>Math.abs(y-chin)<1e-6).map(([x])=>x)
    assert.ok(Math.max(...edge)-Math.min(...edge)>30)
    const back=Math.max(...points.map(([x])=>x))
    assert.ok(points.filter(([x])=>Math.abs(x-back)<1e-6).length>=30)
    assert.equal(hairData(cut({wave:-1})),hairData(cut({wave:1})))
    assert.notEqual(hairData(bob),hairData(cut({evenness:-1})))
    assert.notEqual(hairData(bob),hairData(cut({curl:1})))
    const long=sheet(cut({hairLength:1}))
    assert.ok(Math.abs(Math.max(...long.map(([,y])=>y))-244)<1e-6)
    assert.ok(!crossing(long))
  }
}

// Keep implicit human recipes compatible with explicit category selection.
assert.equal(svg(gen()),svg(gen({kind:'human'})))
assert.throws(()=>gen({kind:'unknown'}))
assert.throws(()=>gen({kind:'robot',type:'unknown'}))
assert.deepEqual(robotTypes,['worker','combat','scout'])
assert.equal(gen({kind:'robot'}).type,'worker')
assert.equal(gen({kind:'robot',type:'humanoid'}).type,'worker')
const workerAt=(rounding,antenna)=>gen({kind:'robot',type:'worker',overrides:{rounding,antenna}})
for(const rounding of [-1,0,1]){
  const bare=workerAt(rounding,0)
  assert.equal(svg(bare),svg(workerAt(rounding,-1)))
  assert.ok(!bare.L.handle)
  assert.ok(bare.paths.some(part=>part.name==='sensors'))
  for(const height of [.01,1]){
    const handled=workerAt(rounding,height)
    assert.ok(handled.L.handle)
    assert.equal(handled.paths.length,bare.paths.length+1)
    assert.equal(data(bare.body),data(handled.body))
  }
}
const crowns=Array.from({length:201},(_,i)=>workerAt(i/100-1,0).L.crown[1])
assert.ok(crowns.every((y,i)=>!i || y<crowns[i-1]))
for(const rounding of [-1,1]){
  for(let i=0;i<=200;i++){
    const neckLength=i/100-1
    const a=gen({kind:'robot',type:'worker',overrides:{rounding,neckLength}})
    assert.ok(Math.abs(a.L.throat[1]-a.L.chin[1]-16*(1+neckLength))<1e-9)
    assert.equal(a.L.nape[1],a.L.throat[1])
    assert.ok(!crossing(flatten(a.body,16)))
  }
}
const robotKeys=Object.values(groupsForRobot('worker')).join(' ').split(' ')
// Each chassis must retain its own outline with neutral traits and no equipment.
const neutralTraits=Object.fromEntries(robotKeys.map(key=>[key,0]))
const chassisOutlines=robotTypes.map(type=>data(gen({kind:'robot',type,overrides:neutralTraits}).body))
assert.equal(new Set(chassisOutlines).size,robotTypes.length)
for(const type of robotTypes){
  const robotKeys=Object.values(groupsForRobot(type)).join(' ').split(' ')
  const recipe={kind:'robot',type,seed:'0034',overrides:{tilt:.33}}
  const robot=gen(recipe)
  assert.equal(robot.p.tilt,.33)
  assert.equal(Object.hasOwn(robot.p,'neckLength'),type==='worker')
  assert.equal(svg(robot),svg(gen(JSON.parse(JSON.stringify(recipe)))))
  assert.match(svg(robot,{direction:'right',debug:{layers:true,box:true,points:true}}),/scale\(-1 1\)/)
  const bare=svg(robot,{showSensors:false,showArmor:false,showVisor:false})
  assert.equal(bare,svg({...robot,paths:[robot.body]}))
  for(const [group,fields] of Object.entries(groupsForRobot(type))){
    const rerolled=gen({...recipe,revisions:{[group]:1}})
    for(const key of robotKeys){
      if(!fields.split(' ').includes(key))assert.equal(robot.p[key],rerolled.p[key])
    }
    assert.notEqual(svg(robot),svg(rerolled))
  }
  for(let i=0;i<4000;i++){
    const seed=type+'-'+i,r=stream(seed,'stress')
    const overrides=i<3000?{}:Object.fromEntries(robotKeys.map(k=>[k,i===3000?-1:i===3001?1:r()<.5?-1:1]))
    const a=gen({kind:'robot',type,seed,overrides})
    assert.deepEqual(new Set(a.paths.map(p=>p.name)),new Set(['body','visor','sensors','armor']),seed)
    assert.ok(a.corrections.every(([key])=>robotKeys.includes(key)),seed+' '+JSON.stringify(a.corrections))
    for(const path of a.paths){
      assert.deepEqual(path.start,path.segments.at(-1)[2])
      assert.ok(!crossing(flatten(path,16)),seed+' '+path.name)
    }
  }
}
console.log('Robot profiles passed:',robotTypes.length*4000)
