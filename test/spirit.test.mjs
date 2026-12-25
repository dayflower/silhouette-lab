import assert from 'node:assert/strict'
import {generateAvatar as gen,renderAvatar as svg} from '../engine/index.js'
import {spiritGroups,spiritTypes} from '../engine/spirit.js'
import {stream,formOf} from '../engine/common/random.js'
import {flatten,crossing,inside} from '../engine/common/check.js'
import {categories} from '../app/categories.js'

assert.throws(()=>gen({kind:'spirit',type:'unknown'}))
assert.throws(()=>gen({kind:'spirit',overrides:{length:'large'}}))
assert.equal(gen({kind:'spirit'}).type,'wisp')
const category=categories.spirit
const keys=Object.values(spiritGroups).join(' ').split(' ')
const formKeys=['eyes','flowForm','moteForm']
assert.deepEqual(Object.keys(category.types),spiritTypes)
assert.deepEqual(Object.values(category.rolls),Object.keys(spiritGroups))
assert.deepEqual(Object.values(category.fields).flatMap(Object.keys),keys)

// Pass type names to check only those, for example in parallel processes.
const selected=process.argv.length>2?process.argv.slice(2):spiritTypes
assert.ok(selected.every(type=>spiritTypes.includes(type)))
for(const type of selected){
  for(const key of Object.keys(category.typeLabels[type]??{}))assert.ok(keys.includes(key))
  for(const title of Object.keys(category.typeTitles[type]??{}))assert.ok(category.fields[title])
  assert.deepEqual(Object.keys(category.forms[type]).sort(),[...formKeys].sort())
  // Every control must change the silhouette in every form.
  for(const flowForm of [-1,0,1]){
    const recipe={kind:'spirit',type,seed:'0034',overrides:{eyes:1,flowForm}}
    const spirit=gen(recipe)
    assert.deepEqual(spirit.inactive,[])
    assert.equal(svg(spirit),svg(gen(JSON.parse(JSON.stringify(recipe)))))
    assert.equal(svg(spirit,{showFlow:false,showMotes:false}),svg({...spirit,paths:[spirit.body]}))
    assert.match(svg(spirit,{direction:'right',debug:{layers:true,box:true,points:true}}),/scale\(-1 1\)/)
    // Hide the lights, whose positions react to everything else.
    const at=(overrides,showMotes=false)=>svg(gen({...recipe,overrides:{...recipe.overrides,...overrides}}),{showMotes})
    for(const key of keys){
      const lights=spiritGroups.motes.split(' ').includes(key)
      assert.notEqual(at({[key]:-1},lights),at({[key]:1},lights),type+' '+flowForm+' '+key)
    }
    for(const key of formKeys)assert.equal(new Set([-1,0,1].map(v=>at({[key]:v},true))).size,3,type+' '+key)
    assert.equal(at({eyes:-1,gaze:-1},true),at({eyes:-1,gaze:1},true))
    assert.deepEqual(gen({...recipe,overrides:{eyes:-1}}).inactive,['gaze'])
  }
  const first=gen({kind:'spirit',type,seed:'0034'})
  for(const [group,fields] of Object.entries(spiritGroups)){
    const rerolled=gen({kind:'spirit',type,seed:'0034',revisions:{[group]:1}})
    for(const key of keys)assert.equal(first.p[key]===rerolled.p[key],!fields.split(' ').includes(key))
  }
  const seen=Object.fromEntries(formKeys.map(key=>[key,[0,0,0]]))
  for(let i=0;i<4000;i++){
    const seed=type+'-'+i,r=stream(seed,'stress')
    const overrides=i<3000?{}:Object.fromEntries(keys.map(k=>[k,i===3000?-1:i===3001?1:formKeys.includes(k)?Math.floor(r()*3)-1:r()<.5?-1:1]))
    const a=gen({kind:'spirit',type,seed,overrides})
    if(i<3000)for(const key in seen)seen[key][formOf(a.p[key])]++
    // No path may be clipped, repaired or removed.
    assert.ok(a.corrections.every(([key])=>keys.includes(key)),seed+' '+JSON.stringify(a.corrections))
    assert.deepEqual(new Set(a.paths.map(path=>path.name)),new Set(['body','flow','motes']),seed)
    assert.equal(a.body.holes.length,formOf(a.p.eyes),seed)
    const flow=a.paths.filter(path=>path.name==='flow').map(path=>flatten(path,16))
    for(const path of a.paths){
      const outer=flatten(path,16)
      assert.ok(!crossing(outer),seed+' '+path.name)
      for(const hole of path.holes??[]){
        const inner=flatten(hole,16)
        assert.ok(!crossing(inner),seed+' hole')
        assert.ok(contained(outer,inner),seed+' '+path.name+' hole')
        // Strands must not cover an eye.
        assert.ok(!flow.some(strand=>inner.some(pt=>inside(pt,strand))),seed+' covered eye')
      }
    }
  }
  for(const counts of Object.values(seen))assert.ok(counts.every(n=>n>850&&n<1150),type+' '+counts)
}
function contained(outer,inner){
  return inner.every(([x,y])=>{
    let odd=false
    for(let i=1;i<outer.length;i++){
      const [a,b]=outer[i-1],[c,d]=outer[i]
      if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))odd=!odd
      if(Math.hypot(x-c,y-d)<.8)return false
    }
    return odd
  })
}
console.log('Spirit profiles passed:',selected.length*4000)
