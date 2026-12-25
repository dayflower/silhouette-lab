import assert from 'node:assert/strict'
import {generateAvatar as gen,renderAvatar as svg} from '../engine/index.js'
import {groupsForBeast,beastTypes} from '../engine/beast.js'
import {robotTypes} from '../engine/robot.js'
import {stream,formOf} from '../engine/common/random.js'
import {flatten,crossing} from '../engine/common/check.js'
import {categories} from '../app/categories.js'

assert.throws(()=>gen({kind:'beast',type:'unknown'}))
assert.throws(()=>gen({kind:'beast',overrides:{size:'large'}}))
assert.deepEqual(beastTypes,['wolf','raptor','dragon','feline','worm','whale'])
assert.equal(gen({kind:'beast'}).type,'wolf')
for(const [kind,types] of [['robot',robotTypes],['beast',beastTypes]]){
  const category=categories[kind]
  assert.deepEqual(Object.keys(category.types),types)
  for(const type of types){
    const groups=category.groupsFor(type)
    const labelled=Object.values(category.fields).flatMap(Object.keys)
    for(const key of [...labelled,...Object.keys(category.typeLabels[type]??{})])
      assert.ok(labelled.includes(key))
    assert.deepEqual(Object.values(category.rolls),Object.keys(groups))
    for(const title of Object.keys(category.typeTitles[type]??{}))assert.ok(category.fields[title])
  }
}
const keysFor=type=>Object.values(groupsForBeast(type)).join(' ').split(' ')
// Every type names its crest and coat forms, and each one has its own shape.
for(const type of beastTypes)for(const [key,names] of Object.entries(categories.beast.forms[type])){
  const n=names.length
  assert.ok(n===3||n===4)
  assert.equal(new Set(names).size,n)
  const shapes=names.map((_,i)=>(2*i+1)/n-1).map(v=>svg(gen({kind:'beast',type,overrides:{crestForm:0,coat:0,poseForm:0,[key]:v}})))
  assert.equal(new Set(shapes).size,n,type+' '+key)
}
// Pass type names to check only those, for example in parallel processes.
const selected=process.argv.length>2?process.argv.slice(2):beastTypes
assert.ok(selected.every(type=>beastTypes.includes(type)))
for(const type of selected){
  const beastGroups=groupsForBeast(type),beastKeys=keysFor(type)
  const recipe={kind:'beast',type,seed:'0034',overrides:{hook:.33,
    // Select optional parts, so that all of their controls apply.
    ...type==='whale'?{crestForm:.2,coat:.2,pleatForm:0}:{}}}
  const beast=gen(recipe)
  assert.equal(beast.p.hook,.33)
  assert.equal(svg(beast),svg(gen(JSON.parse(JSON.stringify(recipe)))))
  assert.equal(svg(beast,{showCrest:false,showMane:false}),svg({...beast,paths:[beast.body]}))
  assert.match(svg(beast,{direction:'right',debug:{layers:true,box:true,points:true}}),/scale\(-1 1\)/)
  // Every control must change the silhouette of every type.
  for(const key of beastKeys)
    assert.notEqual(svg(gen({...recipe,overrides:{...recipe.overrides,[key]:-1}})),svg(gen({...recipe,overrides:{...recipe.overrides,[key]:1}})),type+' '+key)
  for(const [group,fields] of Object.entries(beastGroups)){
    const rerolled=gen({...recipe,revisions:{[group]:1}})
    for(const key of beastKeys)
      if(!fields.split(' ').includes(key))assert.equal(beast.p[key],rerolled.p[key])
    assert.notEqual(svg(beast),svg(rerolled))
  }
  const names=categories.beast.forms[type]
  const seen=Object.fromEntries(Object.entries(names).map(([key,list])=>[key,list.map(()=>0)]))
  for(let i=0;i<4000;i++){
    const seed=type+'-'+i,r=stream(seed,'stress')
    const overrides=i<3000?{}:Object.fromEntries(beastKeys.map(k=>[k,i===3000?-1:i===3001?1:r()<.5?-1:1]))
    const a=gen({kind:'beast',type,seed,overrides})
    assert.deepEqual(new Set(a.paths.map(path=>path.name)),new Set(['body',
      ...type==='whale'&&!formOf(a.p.crestForm,4)?[]:['crest'],...type==='whale'&&!formOf(a.p.coat,4)?[]:['mane']]),seed)
    if(i<3000)for(const key in seen)seen[key][formOf(a.p[key],names[key].length)]++
    // No path may be clipped or repaired.
    assert.ok(a.corrections.every(([key])=>beastKeys.includes(key)),seed+' '+JSON.stringify(a.corrections))
    for(const path of a.paths.flatMap(path=>[path,...path.holes??[]])){
      assert.deepEqual(path.start,path.segments.at(-1)[2])
      assert.ok(!crossing(flatten(path,16)),seed+' '+path.name)
      assert.ok([path.start,...path.segments.flat()].every(([,y])=>y<=244.001),seed+' '+path.name)
    }
  }
  // The forms should be about equally common among ordinary seeds.
  for(const counts of Object.values(seen))assert.ok(counts.every(n=>Math.abs(n*counts.length/3000-1)<.15),type+' '+counts)
}
console.log('Beast profiles passed:',selected.length*4000)
