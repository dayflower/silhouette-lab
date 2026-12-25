import {generateRobot} from './robot.js'
import {generateBeast} from './beast.js'
import {generateBlade} from './blade.js'
import {generateSpirit} from './spirit.js'
export {renderAvatar} from './common/render.js'
import {identity,adjust,constrain} from './model.js'
import {anatomy,validateAnatomy} from './shape.js'
import {hair,beard,clothing} from './layers.js'
import {validate} from './common/check.js'
export function generateAvatar(recipe={}){
  if(recipe.kind==='robot')return generateRobot(recipe)
  if(recipe.kind==='beast')return generateBeast(recipe)
  if(recipe.kind==='blade')return generateBlade(recipe)
  if(recipe.kind==='spirit')return generateSpirit(recipe)
  if(recipe.kind!==undefined && recipe.kind!=='human')throw Error('Invalid avatar kind')
  return generateHuman(recipe)
}

function generateHuman({seed='npc-482',gender='neutral',age='adult',revisions={},overrides={}}={}){
  const base=identity(seed,revisions)
  const {years,sex,aged}=adjust(base,gender,age)
  const {p,corrections}=constrain(aged,overrides)
  const shape=anatomy(p,corrections)
  const {parts,guide}=hair(shape,p,seed,revisions.hair)
  validateAnatomy(shape.L)
  const paths=validate(shape.body,[...parts,...beard(shape,p,years),...clothing(shape,p)],corrections)
  return {seed,gender,age,years,base,sex,aged,p,corrections,...shape,guide,paths}
}
