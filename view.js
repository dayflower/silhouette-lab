export const $=s=>document.querySelector(s)
export const genders={male:'男性',neutral:'中性',female:'女性'}, labels={child:'幼い',young:'若者',adult:'壮年',elderly:'老人'}
export const view={direction:'left'}
const toggles=['showVisor','showSensors','showArmor','showCrest','showMane','showHilt','showWrap','showFlow','showMotes','showHair','showFacialHair','showClothing']
export function read(){
  for(const k of toggles) view[k]=$('#'+k).checked
  view.color=$('#color').value
  document.documentElement.style.setProperty('--bg',$('#bg').value)
}
export function setView(v={}){
  for(const k of toggles) $('#'+k).checked=v[k]!==false
  $('#color').value=v.color??'#303238'
  $('#bg').value=v.bg??'#ffffff'
  view.direction=v.direction==='right'?'right':'left'
  $('#flip').classList.toggle('active',view.direction==='right')
  $('#flip').setAttribute('aria-pressed',view.direction==='right')
  read()
}
export const options=(obj,val)=>Object.entries(obj).map(([k,v])=>`<option value="${k}" ${k===val?'selected':''}>${v}</option>`).join('')
