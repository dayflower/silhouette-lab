import {generateAvatar,renderAvatar} from '../engine/index.js'
import {ages} from '../engine/model.js'
import {canTie} from '../engine/layers.js'
import {$,options,genders,view,setView} from './view.js'
import {categories} from './categories.js'
import {formOf} from '../engine/common/random.js'

const humanFields={
 'Head & bones':{aspect:'Skull aspect ratio',length:'Face length',strength:'Bone strength',flesh:'Fleshiness',round:'Face roundness',slope:'Forehead slope',brow:'Brow projection',depth:'Eye depth'},
 'Nose & mouth':{noseLength:'Nose length',reach:'Nose projection',bridge:'Bridge curvature',tip:'Nose tip angle',lips:'Lip thickness',muzzle:'Mouth projection'},
 'Chin & neck':{chinLength:'Chin length',chin:'Chin projection',square:'Jaw squareness',sag:'Under-chin sag',neck:'Neck width',posture:'Posture'},
 'Hair':{volume:'Volume',hairLength:'Hair length',curl:'Curl',evenness:'End evenness',fringe:'Fringe length',flow:'Sweep',lift:'Crown height',tie:'Tied hair',tieY:'Tie position',gather:'Gathered amount',tension:'Tie tension'},
 'Facial hair & clothing':{density:'Beard density',beardLength:'Beard length',collar:'Collar height',hood:'Hood size',drape:'Hood drape'}
}
const flags={skull:'Skull ellipse',lines:'Reference lines',points:'Landmarks',names:'Names',controls:'Control points',handles:'Handles',outline:'Outline',guide:'Hair guides',layers:'Layer colors',box:'Bounding box'}
let config,original,avatar,timeout
const debug={}
function notify(message){
  const el=$('[role=status]')
  el.hidden=false
  el.textContent=message
  clearTimeout(timeout)
  timeout=setTimeout(()=>el.hidden=true,2500)
}
function pack(){return {...config,view:{...view,bg:$('#bg').value}}}
function save(text,ext,type){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type}))
  a.download='avatar-'+config.seed+'.'+ext
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function copy(text){
  try{await navigator.clipboard.writeText(text);notify('Copied')}
  catch{prompt('Copy this text',text)}
}
const validValue=(key,value)=>Number.isFinite(value)||(key==='tie' && typeof value==='boolean')
function parse({seed,kind='human',type,gender,age,revisions={},overrides={},view:v={}}){
  if(typeof seed!=='string'||!seed.length||!v||!/^#[0-9a-f]{6}$/i.test(v.color??'#303238'))throw Error()
  const category=Object.hasOwn(categories,kind)?categories[kind]:undefined
  if(category){
    type=category.normalize(type)
    if(!Object.hasOwn(category.types,type))throw Error()
  }else if(kind!=='human'||!Object.hasOwn(genders,gender)||!(Object.hasOwn(ages,age)||Number.isFinite(age)))throw Error()
  for(const obj of [revisions,overrides]){
    if(!obj||typeof obj!=='object'||Array.isArray(obj)||!Object.entries(obj).every(([k,v])=>obj===overrides?validValue(k,v):Number.isFinite(v)))throw Error()
  }
  const result=category?{kind,type,seed,revisions,overrides}:{seed,gender,age,revisions,overrides}
  generateAvatar(result)
  return result
}
function preview(sync=false){
  avatar=generateAvatar(config)
  $('#large').innerHTML=renderAvatar(avatar,{...view,debug})
  const available=!categories[avatar.kind] && canTie(avatar.p)
  const tied=available && avatar.p.tie
  if($('#tieHint'))$('#tieHint').textContent=!available?'Increase volume and hair length to tie the hair.':
    tied?'Move the tie position left to raise it or right to lower it.':''
  for(const input of document.querySelectorAll('[data-param]')){
    const key=input.dataset.param
    if(key==='tie'){
      input.disabled=!available
      input.checked=tied
      continue
    }
    // Some types have controls of their own.
    input.parentElement.hidden=!(key in avatar.p)
    if(input.parentElement.hidden)continue
    if(['tieY','gather','tension'].includes(key))input.disabled=!tied
    if(config.kind==='robot'){
      const worker=config.type==='worker'
      if(key==='antenna')$('#handleHint').hidden=!worker
      if(key==='angle'||key==='spacing')input.disabled=worker && !avatar.L.handle
    }
    if(avatar.inactive)input.disabled=avatar.inactive.includes(key)
    const value=avatar.p[key]
    if(sync){
      input.value=value
      input.parentElement.firstChild.textContent=
        categories[config.kind]?.typeLabels[config.type]?.[key]??input.dataset.label
    }
    const absent=config.type==='worker' && ((key==='antenna' && !avatar.L.handle) || (key==='neckLength' && value===-1))
    const names=categories[config.kind]?.forms?.[config.type]?.[key]
    input.nextElementSibling.textContent=absent?'None':
      names?.[formOf(value,names.length)]??value.toFixed(2)
  }
  $('#params').textContent=JSON.stringify({base:avatar.base,sex:avatar.sex,aged:avatar.aged,final:avatar.p,landmarks:avatar.L},null,2)
  $('#fix').textContent=avatar.corrections.map(([k,a,b])=>k+'  '+a+' → '+b).join('\n')||'No corrections'
}
function sync(){
  $('#person').value=config.seed
  const category=categories[config.kind]
  if(category){
    $('#type').value=config.type
    const titles=category.typeTitles[config.type]
    for(const el of document.querySelectorAll('[data-title]'))
      el.textContent=titles?.[el.dataset.title]??el.dataset.title
  }
  else{
    $('#gender').value=config.gender
    $('#age').value=ages[config.age]??config.age
    $('#years').textContent=$('#age').value
  }
  preview(true)
}
function control([key,label]){
  if(key==='tie')return `<label>${label}<input type="checkbox" data-param="tie" aria-describedby="tieHint"></label><small id="tieHint"></small>`
  const hint=key==='antenna'?'<small id="handleHint">A height of 0 or less removes the handle. Head roundness ranges from a box at −1 to a dome at 1.</small>':
    key==='evenness'?'<small id="cutHint">With tied hair off, a length of 0 reaches the chin and 1 the shoulders. A curl of −1 is straight, and an end evenness of 1 gives a level cut.</small>':''
  return `<label>${label}<input type="range" min="-1" max="1" step=".01" data-param="${key}" data-label="${label}"><output></output></label>${hint}`
}
function open(c,loadRecipe){
  const category=categories[c.kind]
  const fields=category?.fields??humanFields
  config=c
  original=structuredClone(c)
  const settings=category?
    `<label>${category.typeLabel}<select id="type">${options(category.types,c.type)}</select></label>`:
    `<select aria-label="Gender" id="gender">${options(genders,c.gender)}</select>
    <label>Age<input id="age" type="range" min="4" max="95"></label><output id="years"></output>`
  $('#extra').innerHTML=`<div class="row"><label>${category?.subject??'Person'} seed<input class="field" id="person" size="14"></label>
    ${settings}<button id="reset">Reset</button></div>`
  $('#content').innerHTML=`<div class="editor"><div class="preview"><div id="large"></div>
    <div class="row actions" id="roll">Reroll</div><div class="row actions" id="exports"></div>
    <input hidden type="file" id="file" accept=".json"></div>
    <div class="sliders"><details open><summary>Debug overlays</summary><div class="row actions" id="flags"></div></details>
    ${Object.entries(fields).map(([title,group],i)=>`<details ${i===0?'open':''}><summary data-title="${title}">${title}</summary>${Object.entries(group).map(control).join('')}</details>`).join('')}
    <details><summary>Shape parameters &amp; landmarks</summary><pre id="params"></pre></details>
    <details><summary>Constraint corrections</summary><pre id="fix"></pre></details></div></div>`
  for(const [key,label] of Object.entries(flags)){
    if(category && ['skull','lines','guide'].includes(key))continue
    const el=document.createElement('label')
    el.innerHTML='<input type="checkbox">'+label
    el.firstChild.checked=!!debug[key]
    el.onchange=e=>{debug[key]=e.target.checked;preview()}
    $('#flags').append(el)
  }
  function button(parent,title,fn){
    const b=document.createElement('button')
    b.textContent=title
    b.onclick=fn
    $(parent).append(b)
    return b
  }
  const rolls=category?Object.fromEntries(Object.entries(category.rolls).map(([label,key])=>[label,[key]])):
    {Face:['face','nose','mouth','jaw'],Hair:['hair'],'Facial hair':['facialHair'],Clothing:['clothing']}
  const groups=Object.values(humanFields)
  const clear={Face:['brow','depth',...Object.keys(groups[1]),'chinLength','chin','square','sag'],Hair:Object.keys(groups[3]),'Facial hair':['density','beardLength'],Clothing:['collar','hood','drape']}
  for(const [label,keys] of Object.entries(rolls)){
    const rollButton=button('#roll',label,()=>{
      for(const key of keys)config.revisions[key]=(config.revisions[key]??0)+1
      const resetKeys=category?category.groupsFor(config.type)[keys[0]].split(' '):clear[label]
      for(const key of resetKeys)delete config.overrides[key]
      sync()
    })
    if(category)rollButton.innerHTML=`<span data-title="${label}">${label}</span>`
  }
  button('#exports','Save SVG',()=>save(renderAvatar(avatar,view),'svg','image/svg+xml')).className='primary'
  button('#exports','Copy SVG',()=>copy(renderAvatar(avatar,view)))
  button('#exports','Save JSON',()=>save(JSON.stringify({...pack(),parameters:avatar.p},null,2),'json','application/json'))
  button('#exports','Load JSON',()=>$('#file').click())
  button('#exports','Copy share URL',()=>copy(location.href.split('#')[0]+'#'+encodeURIComponent(JSON.stringify(pack()))))
  $('#file').onchange=async e=>{
    try{
      const data=JSON.parse(await e.target.files[0].text())
      const next=parse(data)
      if(data.parameters){
        const generated=generateAvatar(next).p
        for(const key of Object.keys(generated)){
          const value=data.parameters[key]
          if(value===undefined || value===generated[key]) continue
          if(!validValue(key,value)) throw Error()
          next.overrides[key]=value
        }
        generateAvatar(next)
      }
      setView(data.view)
      loadRecipe(next)
    }catch{notify('Could not load the JSON file')}
    e.target.value=''
  }
  $('#reset').onclick=()=>{Object.assign(config,structuredClone(original));sync()}
  $('#person').onchange=e=>{config.seed=e.target.value.trim()||config.seed;sync()}
  if(category)$('#type').onchange=e=>{config.type=e.target.value;sync()}
  else{
    $('#gender').onchange=e=>{config.gender=e.target.value;sync()}
    $('#age').oninput=e=>{config.age=+e.target.value;sync()}
  }
  $('.sliders').oninput=e=>{
    if(!e.target.dataset.param)return
    // Keep a currently loose cut loose when the length first permits tying.
    if(['hairLength','volume'].includes(e.target.dataset.param) && !canTie(avatar.p) && !Object.hasOwn(config.overrides,'tie')){
      config.overrides.tie=false
    }
    config.overrides[e.target.dataset.param]=e.target.type==='checkbox'?e.target.checked:+e.target.value
    preview()
  }
  sync()
}
export const editor={open,preview,parse}
