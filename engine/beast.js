import {sampleGroups,traits} from './common/random.js'
import {validate} from './common/check.js'
import {CROP} from './beast/parts.js'
import {wolf} from './beast/wolf.js'
import {raptor} from './beast/raptor.js'
import {dragon} from './beast/dragon.js'
import {feline} from './beast/feline.js'
import {worm} from './beast/worm.js'
import {whale} from './beast/whale.js'

export const beastGroups={
  head:'size brow jaw pitch',
  muzzle:'length depth hook mouth',
  crest:'crestLength angle curve crestForm',
  mane:'volume spike flow coat',
  frame:'neck chest posture'
}
// Extra traits come last in their group, so the shared ones keep their seeded values.
const wormGroups={...beastGroups,frame:beastGroups.frame+' girth extent rings poseForm'}
const whaleGroups={...beastGroups,frame:beastGroups.frame+' pleats fluke tail headForm pleatForm flukeForm finForm poseForm'}
export const groupsForBeast=type=>({worm:wormGroups,whale:whaleGroups})[type]??beastGroups
export const beastTypes=['wolf','raptor','dragon','feline','worm','whale']

const forms=['crestForm','coat','poseForm','headForm','pleatForm','flukeForm','finForm']
const builders={wolf,raptor,dragon,feline,worm,whale}

// Shrink large animals toward the bottom center instead of cutting off their tips.
function fit(paths,L){
  const points=paths.flatMap(a=>[a,...a.holes??[]]).flatMap(a=>[a.start,...a.segments.flat()])
  let scale=1
  for(const [x,y] of points)
    scale=Math.min(scale,125/Math.max(125,Math.abs(x-128)),(CROP-3)/Math.max(CROP-3,CROP-y))
  if(scale===1)return
  // Paths may share point arrays, so each one is moved only once.
  for(const pt of new Set([...points,...Object.values(L)])){
    pt[0]=128+(pt[0]-128)*scale
    pt[1]=CROP+(pt[1]-CROP)*scale
  }
}

export function generateBeast({seed='npc-482',type='wolf',revisions={},overrides={}}){
  if(!beastTypes.includes(type))throw Error('Invalid beast type')
  const base=sampleGroups(groupsForBeast(type),seed,revisions)
  const {p,corrections}=traits(base,overrides,forms)
  const {body,L,parts,inactive=[]}=builders[type](p)
  for(const key in L)L[key]=L[key].slice(0,2)
  fit([body,...parts],L)
  const paths=validate(body,parts,corrections)
  return {kind:'beast',seed,type,base,p,corrections,inactive,body,L,paths}
}
