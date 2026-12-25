import {stream} from '../engine/common/random.js'
import {$,view,genders,labels,options,read,setView} from './view.js'
import {generateAvatar,renderAvatar} from '../engine/index.js'
import {ages} from '../engine/model.js'
import {editor} from './editor.js'
import {categories} from './categories.js'
const icons={
 robot:'M5 7h14v13H5z M12 7V3 M10 3h4 M2 12v4 M22 12v4 M9 12v2 M15 12v2',
 beast:'M4 3l5 4h6l5-4v9l-5 9H9l-5-9z M9 12h.6 M14.5 12h.6 M10.5 17h3',
 blade:'M12 2l3 4v9H9V6z M5 15h14 M12 15v7',
 wear:'M9 22V9l3 2 3-3v14z M9 5l3-3 3 2-3 3z',
 spirit:'M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-4 3-5 4-8 1 1 2 2 2 3 1-2 2-5 1-8z M10 16h.6 M14 16h.6',
 fade:'M12 3a9 9 0 0 0 0 18z M15 4.5h.6 M18 8h.6 M19.5 12h.6 M18 16h.6 M15 19.5h.6',
 mane:'M5 21C5 12 8 6 12 3c4 3 7 9 7 18 M9 21c0-5 1-8 3-11 2 3 3 6 3 11',
 armor:'M12 2L3 6v5q0 7 9 11 9-4 9-11V6z M12 3v18',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 age:'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v5l4 2',
 gender:'M12 9a5 5 0 1 1-10 0a5 5 0 1 1 10 0 M7 14v7 M4 18h6 M12 8a5 5 0 1 1 1 7 M18 6l4-4m-5 0h5v5',
 edit:'M14 5l5 5M4 15L17 2l5 5L9 20l-6 1z',
 dice:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2z M7 7h.6M16.5 7h.6M12 12h.6M7 17h.6M16.5 17h.6',
 refresh:'M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6M21 13a9 9 0 0 1-16 5l-2-3m0 6v-6h6',
 flip:'M12 2v20M8 5L2 18h6zM16 5l6 13h-6z'
}
const icon=k=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
$('#logo').innerHTML=renderAvatar(generateAvatar({seed:1,gender:'female'}),{showClothing:false})
const tabs=[...document.querySelectorAll('nav button')]
let kind='human'
const selections={}
let page=0,master=$('#master').value,size=128,compareAge='adult',live=42
const seeds=new Map()
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]%1000000
const num=n=>String(n).padStart(6,'0')
const seed=i=>seeds.get(i)??num(Math.floor(stream(master,'slot',i)()*1000000))
const content=$('#content'),extra=$('#extra')
const sizes=[32,64,128,256]
for(const s of sizes){
  const b=document.createElement('button')
  b.textContent=s+'px'
  b.onclick=()=>{size=s;layout()}
  $('.segments').append(b)
}
function layout(){
  document.documentElement.style.setProperty('--size',size+'px')
  document.querySelectorAll('.segments button').forEach((b,i)=>b.classList.toggle('active',sizes[i]===size))
  const width=content.clientWidth
  const cols=Math.min(8,Math.max(1,Math.floor((width+13)/Math.max(116,size+15))))
  content.style.setProperty('--cols',cols>=8?8:cols>=4?4:cols>=2?2:1)
}
window.addEventListener('resize',layout)
function update(){read(); if(page===3) editor.preview(); else draw()}
$('#tools').oninput=update
$('#flip').onclick=()=>{
  view.direction=view.direction==='left'?'right':'left'
  setView({...view,bg:$('#bg').value})
  update()
}
$('#dice').onclick=()=>{$('#master').value=num(random());$('#batch').requestSubmit()}
$('#batch').onsubmit=e=>{
  e.preventDefault()
  const value=$('#master').value
  master=value===master?num(random()):value
  $('#master').value=master
  seeds.clear()
  draw()
}
function group(title,cols){
  const h=document.createElement('h2'),grid=document.createElement('div')
  h.innerHTML=title
  grid.className='grid'
  if(cols){grid.classList.add('compare');grid.style.setProperty('--cols',cols)}
  content.append(h,grid)
  return grid
}
function card(grid,i,recipe,caption){
  const {gender,age,type}=recipe
  const config={seed:seed(i),revisions:{},overrides:{},...recipe}
  const title=type?[categories[kind].types[type],page===2?caption:null,config.seed].filter(Boolean).join(' · '):[genders[gender],labels[age]??'Age '+age,config.seed].join(' · ')
  const el=document.createElement('article')
  el.innerHTML=`<button class="portrait" title="${title}" aria-label="${title}">${renderAvatar(generateAvatar(config),view)}</button><footer><span>${caption??config.seed}</span><button class="reroll" title="Reroll this one">${icon('refresh')}</button></footer>`
  el.querySelector('.portrait').onclick=()=>{selections[kind]=config;switchPage(3)}
  el.querySelector('.reroll').onclick=()=>{seeds.set(i,num(random()));draw()}
  grid.append(el)
}
function compare(){
  extra.innerHTML=page===1?'<div class="row"><label>Continuous age <input type="range" min="4" max="95" value="'+live+'"></label><output>'+live+'</output></div>':'<div class="row"><label>Age <select>'+options(labels,compareAge)+'</select></label></div>'
  extra.querySelector('input,select').oninput=e=>{
    if(page===1){live=+e.target.value;$('#extra output').textContent=live}
    else compareAge=e.target.value
    rows()
  }
  rows()
}
function rows(){
  content.replaceChildren()
  for(let i=0;i<9;i++){
    const g=Object.keys(genders)[i%3]
    const grid=group(seed(i)+' <span>/</span> '+(page===1?genders[g]:labels[compareAge]),page===1?5:3)
    if(page===1){
      for(const age in ages)card(grid,i,{gender:g,age},labels[age])
      card(grid,i,{gender:g,age:live},'Age '+live)
    }else for(const gender in genders)card(grid,i,{gender,age:compareAge},genders[gender])
  }
}
function typed(){
  const {types,levels,levelKeys}=categories[kind]
  const keys=Object.keys(types)
  if(page===0){
    let i=0
    for(const [k,type] of keys.entries()){
      const grid=group(types[type])
      // Share the 96 seeds as evenly as the number of types allows.
      while(i<Math.round(96*(k+1)/keys.length))card(grid,i++,{kind,type})
    }
    return
  }
  for(let i=0;i<9;i++){
    if(page===1){
      const grid=group(seed(i),keys.length)
      for(const type in types)card(grid,i,{kind,type},types[type])
    }else{
      const type=keys[i%keys.length]
      const grid=group(seed(i)+' <span>/</span> '+types[type],3)
      for(const [n,caption] of levels.entries()){
        const level=n-1
        card(grid,i,{kind,type,overrides:Object.fromEntries(levelKeys.map(key=>[key,level]))},caption)
      }
    }
  }
}
function loadRecipe(recipe){
  kind=recipe.kind??'human'
  selections[kind]=recipe
  switchPage(3)
}
function draw(){
  content.replaceChildren()
  extra.replaceChildren()
  if(page===3){
    const defaults=categories[kind]?{kind,type:categories[kind].defaultType}:{gender:'neutral',age:'adult'}
    const selected=selections[kind]??={seed:seed(0),...defaults,overrides:{},revisions:{}}
    editor.open(selected,loadRecipe)
  }else if(categories[kind])typed()
  else if(page) compare()
  else{
    let i=0
    for(const gender in genders)for(const age in labels){
      const grid=group(genders[gender]+' <span>/</span> '+labels[age])
      for(let n=0;n<8;n++)card(grid,i++,{gender,age})
    }
  }
  layout()
}
function switchPage(i){
  page=i
  const category=categories[kind]
  const captions=category?.tabs??[['age','Compare ages'],['gender','Compare genders']]
  $('#kind').value=kind
  document.querySelectorAll('[data-layers]').forEach(el=>el.hidden=el.dataset.layers!==kind)
  captions.forEach(([name,label],j)=>tabs[j+1].innerHTML=icon(name)+label)
  tabs.forEach((b,j)=>b.classList.toggle('active',i===j))
  $('h1').textContent=tabs[i].textContent
  $('#batch').hidden=$('#count').hidden=$('#sizes').hidden=i===3
  $('#count').textContent=(i?9:96)+' avatars'
  draw()
  window.scrollTo(0,0)
}
$('#kind').onchange=e=>{kind=e.target.value;switchPage(page)}
tabs.forEach((b,i)=>b.onclick=()=>switchPage(i))
read()
function restore(){
  try{
    if(location.hash){
      const file=JSON.parse(decodeURIComponent(location.hash.slice(1)))
      const selected=editor.parse(file)
      setView(file.view)
      loadRecipe(selected)
      return
    }
  }catch{alert('Could not load the shared data')}
  switchPage(0)
}
window.onhashchange=restore
restore()
