import assert from 'node:assert/strict'
import {generateAvatar as gen,renderAvatar as svg} from '../engine/index.js'
import {groupsForRobot,robotTypes} from '../engine/robot.js'
import {stream} from '../engine/common/random.js'
import {flatten,crossing} from '../engine/common/check.js'
import {data} from '../engine/common/geometry.js'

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
