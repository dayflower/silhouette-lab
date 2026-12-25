import {generateAvatar,renderAvatar} from './engine/index.js'
import {ages} from './engine/model.js'
import {canTie} from './engine/layers.js'
import {$,options,genders,view,setView} from './view.js'

const fields={
 '頭部・骨格':{aspect:'頭蓋の縦横比',length:'面長度',strength:'骨格の強さ',flesh:'肉付き',round:'顔の丸み',slope:'額の傾斜',brow:'眉弓の突出量',depth:'目元の深さ'},
 '鼻・口元':{noseLength:'鼻の長さ',reach:'鼻の突出量',bridge:'鼻背の曲率',tip:'鼻先の角度',lips:'唇の厚さ',muzzle:'口元の突出量'},
 '顎・首':{chinLength:'顎の長さ',chin:'顎の突出量',square:'顎の角張り',sag:'顎下のたるみ',neck:'首の太さ',posture:'姿勢'},
 '髪':{volume:'毛量',hairLength:'髪の長さ',curl:'巻き具合',evenness:'毛先の揃い方',fringe:'前髪の長さ',flow:'毛流れ',lift:'頭頂の高さ',tie:'結髪',tieY:'結髪位置',gather:'束ねる毛量',tension:'結束の強さ'},
 '髭・衣服':{density:'髭の密度',beardLength:'髭の長さ',collar:'襟の高さ',hood:'フードの大きさ',drape:'フードの垂れ方'}
}
const flags={skull:'頭蓋楕円',lines:'基準線',points:'特徴点',names:'名称',controls:'制御点',handles:'ハンドル',outline:'輪郭線',guide:'髪の基準線',layers:'レイヤー色',box:'境界枠'}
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
  try{await navigator.clipboard.writeText(text);notify('コピーしました')}
  catch{prompt('コピーしてください',text)}
}
const validValue=(key,value)=>Number.isFinite(value)||(key==='tie' && typeof value==='boolean')
function parse({seed,gender,age,revisions={},overrides={},view:v={}}){
  if(typeof seed!=='string'||!seed.length||!Object.hasOwn(genders,gender)||
    !(Object.hasOwn(ages,age)||Number.isFinite(age))||!v||!/^#[0-9a-f]{6}$/i.test(v.color??'#303238'))throw Error()
  for(const obj of [revisions,overrides]){
    if(!obj||typeof obj!=='object'||Array.isArray(obj)||!Object.entries(obj).every(([k,v])=>obj===overrides?validValue(k,v):Number.isFinite(v)))throw Error()
  }
  const result={seed,gender,age,revisions,overrides}
  generateAvatar(result)
  return result
}
function preview(sync=false){
  avatar=generateAvatar(config)
  $('#large').innerHTML=renderAvatar(avatar,{...view,debug})
  const available=canTie(avatar.p)
  const tied=available && avatar.p.tie
  $('#tieHint').textContent=!available?'毛量と髪の長さを増やすと結べます。':
    tied?'結髪位置は左ほど高く、右ほど低くなります。':''
  for(const input of document.querySelectorAll('[data-param]')){
    const key=input.dataset.param
    if(key==='tie'){
      input.disabled=!available
      input.checked=tied
      continue
    }
    if(['tieY','gather','tension'].includes(key))input.disabled=!tied
    const value=avatar.p[key]
    if(sync)input.value=value
    input.nextElementSibling.textContent=value.toFixed(2)
  }
  $('#params').textContent=JSON.stringify({base:avatar.base,sex:avatar.sex,aged:avatar.aged,final:avatar.p,landmarks:avatar.L},null,2)
  $('#fix').textContent=avatar.corrections.map(([k,a,b])=>k+'  '+a+' → '+b).join('\n')||'補正なし'
}
function sync(){
  $('#person').value=config.seed
  $('#gender').value=config.gender
  $('#age').value=ages[config.age]??config.age
  $('#years').textContent=$('#age').value+'歳'
  preview(true)
}
function control([key,label]){
  if(key==='tie')return `<label>${label}<input type="checkbox" data-param="tie" aria-describedby="tieHint"></label><small id="tieHint"></small>`
  const hint=key==='evenness'?'<small id="cutHint">結髪をオフにすると、長さは 0 で顎、1 で肩まで。巻き具合を −1 にするとストレートになり、毛先は 1 で水平に揃います。</small>':''
  return `<label>${label}<input type="range" min="-1" max="1" step=".01" data-param="${key}"><output></output></label>${hint}`
}
function open(c){
  config=c
  original=structuredClone(c)
  $('#extra').innerHTML=`<div class="row"><label>人物シード<input class="field" id="person" size="14"></label>
    <select aria-label="性別" id="gender">${options(genders,c.gender)}</select>
    <label>年齢<input id="age" type="range" min="4" max="95"></label><output id="years"></output>
    <button id="reset">リセット</button></div>`
  $('#content').innerHTML=`<div class="editor"><div class="preview"><div id="large"></div>
    <div class="row actions" id="roll">再生成</div><div class="row actions" id="exports"></div>
    <input hidden type="file" id="file" accept=".json"></div>
    <div class="sliders"><details open><summary>デバッグ表示</summary><div class="row actions" id="flags"></div></details>
    ${Object.entries(fields).map(([title,group],i)=>`<details ${i===0?'open':''}><summary>${title}</summary>${Object.entries(group).map(control).join('')}</details>`).join('')}
    <details><summary>形態パラメータ・特徴点</summary><pre id="params"></pre></details>
    <details><summary>制約による補正</summary><pre id="fix"></pre></details></div></div>`
  for(const [key,label] of Object.entries(flags)){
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
  for(const [label,keys] of Object.entries({顔:['face','nose','mouth','jaw'],髪:['hair'],髭:['facialHair'],衣服:['clothing']})){
    button('#roll',label,()=>{
      for(const key of keys)config.revisions[key]=(config.revisions[key]??0)+1
      const groups=Object.values(fields)
      const clear={顔:['brow','depth',...Object.keys(groups[1]),'chinLength','chin','square','sag'],髪:Object.keys(groups[3]),髭:['density','beardLength'],衣服:['collar','hood','drape']}
      for(const key of clear[label])delete config.overrides[key]
      sync()
    })
  }
  button('#exports','SVG 保存',()=>save(renderAvatar(avatar,view),'svg','image/svg+xml')).className='primary'
  button('#exports','SVG コピー',()=>copy(renderAvatar(avatar,view)))
  button('#exports','JSON 保存',()=>save(JSON.stringify({...pack(),parameters:avatar.p},null,2),'json','application/json'))
  button('#exports','JSON 読込',()=>$('#file').click())
  button('#exports','共有URL',()=>copy(location.href.split('#')[0]+'#'+encodeURIComponent(JSON.stringify(pack()))))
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
      Object.assign(config,next)
      original=structuredClone(config)
      setView(data.view)
      sync()
    }catch{notify('JSONを読み込めませんでした')}
    e.target.value=''
  }
  $('#reset').onclick=()=>{Object.assign(config,structuredClone(original));sync()}
  $('#person').onchange=e=>{config.seed=e.target.value.trim()||config.seed;sync()}
  $('#gender').onchange=e=>{config.gender=e.target.value;sync()}
  $('#age').oninput=e=>{config.age=+e.target.value;sync()}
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
