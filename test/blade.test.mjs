import assert from 'node:assert/strict'
import {generateAvatar as gen,renderAvatar as svg} from '../engine/index.js'
import {bladeGroups,bladeTypes} from '../engine/blade.js'
import {stream,formOf} from '../engine/common/random.js'
import {flatten,crossing} from '../engine/common/check.js'
import {categories} from '../app/categories.js'

assert.throws(()=>gen({kind:'blade',type:'unknown'}))
assert.throws(()=>gen({kind:'blade',overrides:{length:'large'}}))
assert.equal(gen({kind:'blade'}).type,'sword')
const category=categories.blade
const keys=Object.values(bladeGroups).join(' ').split(' ')
const formKeys=['damage','guardForm','pommelForm','wrapForm']
assert.deepEqual(Object.keys(category.types),bladeTypes)
assert.deepEqual(Object.values(category.rolls),Object.keys(bladeGroups))
assert.deepEqual(Object.values(category.fields).flatMap(Object.keys),keys)

// Pass type names to check only those, for example in parallel processes.
const selected=process.argv.length>2?process.argv.slice(2):bladeTypes
assert.ok(selected.every(type=>bladeTypes.includes(type)))
for(const type of selected){
  for(const key of Object.keys(category.typeLabels[type]??{}))assert.ok(keys.includes(key))
  for(const title of Object.keys(category.typeTitles[type]??{}))assert.ok(category.fields[title])
  assert.deepEqual(Object.keys(category.forms[type]).sort(),[...formKeys].sort())
  // Chipped edges and cloth keep every control active.
  const recipe={kind:'blade',type,seed:'0034',overrides:{damage:0,wrapForm:0}}
  const blade=gen(recipe)
  assert.deepEqual(blade.inactive,[])
  assert.equal(svg(blade),svg(gen(JSON.parse(JSON.stringify(recipe)))))
  assert.equal(svg(blade,{showHilt:false,showWrap:false}),svg({...blade,paths:[blade.body]}))
  assert.match(svg(blade,{direction:'right',debug:{layers:true,box:true,points:true}}),/scale\(-1 1\)/)
  const at=overrides=>svg(gen({...recipe,overrides:{...recipe.overrides,...overrides}}))
  for(const key of keys)assert.notEqual(at({[key]:-1}),at({[key]:1}),type+' '+key)
  for(const key of formKeys)assert.equal(new Set([-1,0,1].map(v=>at({[key]:v}))).size,3,type+' '+key)
  const plain={damage:-1,wrapForm:-1}
  for(const key of gen({...recipe,overrides:plain}).inactive)
    assert.equal(at({...plain,[key]:-1}),at({...plain,[key]:1}),type+' '+key)
  for(const [group,fields] of Object.entries(bladeGroups)){
    const rerolled=gen({kind:'blade',type,seed:'0034',revisions:{[group]:1}})
    const first=gen({kind:'blade',type,seed:'0034'})
    for(const key of keys)assert.equal(first.p[key]===rerolled.p[key],!fields.split(' ').includes(key))
  }
  const seen=Object.fromEntries(formKeys.map(key=>[key,[0,0,0]]))
  for(let i=0;i<4000;i++){
    const seed=type+'-'+i,r=stream(seed,'stress')
    const overrides=i<3000?{}:Object.fromEntries(keys.map(k=>[k,i===3000?-1:i===3001?1:formKeys.includes(k)?Math.floor(r()*3)-1:r()<.5?-1:1]))
    const a=gen({kind:'blade',type,seed,overrides})
    if(i<3000)for(const key in seen)seen[key][formOf(a.p[key])]++
    // No path may be clipped, repaired or removed.
    assert.ok(a.corrections.every(([key])=>keys.includes(key)),seed+' '+JSON.stringify(a.corrections))
    const names=['body','hilt']
    if(formOf(a.p.wrapForm))names.push('wrap')
    if(formOf(a.p.damage)===2)names.push('shards')
    assert.deepEqual(new Set(a.paths.map(path=>path.name)),new Set(names),seed)
    for(const path of a.paths){
      const outer=flatten(path,16)
      assert.ok(!crossing(outer),seed+' '+path.name)
      for(const hole of path.holes??[]){
        const inner=flatten(hole,16)
        assert.ok(!crossing(inner),seed+' hole')
        // A hole must stay inside its path with some clearance.
        assert.ok(contained(outer,inner),seed+' '+path.name+' hole')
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
console.log('Blade profiles passed:',selected.length*4000)
