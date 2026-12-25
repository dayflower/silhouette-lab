import {debugSvg} from './debug.js'
import {identity,adjust,constrain} from './model.js'
import {anatomy,data} from './shape.js'
import {hair,beard,clothing} from './layers.js'
import {validate} from './check.js'
export function generateAvatar({seed='npc-482',gender='neutral',age='adult',revisions={},overrides={}}={}){
  const base=identity(seed,revisions)
  const {years,sex,aged}=adjust(base,gender,age)
  const {p,corrections}=constrain(aged,overrides)
  const shape=anatomy(p,corrections)
  const {parts,guide}=hair(shape,p,seed,revisions.hair)
  const paths=validate(shape,[...parts,...beard(shape,p,years),...clothing(shape,p)],corrections)
  return {seed,gender,age,years,base,sex,aged,p,corrections,...shape,guide,paths}
}
export function renderAvatar(a,{color='#292d34',direction='left',showHair=true,showFacialHair=true,showClothing=true,debug}={}){
  if(!/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(color)) throw Error('Invalid color')
  const visible={body:true,hair:showHair,facialHair:showFacialHair,clothing:showClothing}
  const paths=a.paths.filter(path=>visible[path.name])
  const colors={hair:'#5285ac',facialHair:'#c98444',clothing:'#669a91',body:color}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><g fill="${color}" transform="${direction==='right'?'translate(256 0) scale(-1 1)':'translate(0 0)'}">${paths.map(path=>`<path${debug?.layers?` fill="${colors[path.name]}"`:``} d="${data(path)}"/>`).join('')}${debug?debugSvg(a,paths,debug,direction==='right'):''}</g></svg>`
}
