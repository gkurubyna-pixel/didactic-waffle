;(()=>{
'use strict'
const all=s=>[...document.querySelectorAll(s)]
// 3D를 못 쓰는 기기에서는 하늘색 배경만 남는다.
try{GusanExterior(document.getElementById('school'),{hero:true})}catch(e){console.warn(e);document.getElementById('school').remove()}
for(const b of all('[data-dialog]'))b.onclick=()=>document.getElementById(b.dataset.dialog).showModal()
for(const d of all('dialog')){d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}}
const filters=all('.filters button'),cards=all('.card')
filters.forEach((b,n)=>b.onclick=()=>{
  filters.forEach(f=>f.setAttribute('aria-pressed',f===b))
  for(const c of cards)c.hidden=n>0&&c.dataset.type!==b.textContent
  document.getElementById('num').textContent=cards.filter(c=>!c.hidden).length
})
})()

function showSection(){
 const creating=location.hash==='#create'
 document.querySelector('.hero').hidden=creating
 document.getElementById('spaces').hidden=creating
 document.getElementById('create').hidden=!creating
 document.title=(creating?'콘텐츠 만들기 · ':'')+'구산고 가상 캠퍼스'
 for(const a of document.querySelectorAll('#nav a')){
   if(a.hash && a.hash===location.hash)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 if(location.hash==='#spaces')document.getElementById('spaces').scrollIntoView({behavior:'instant'})
 else window.scrollTo({top:0,behavior:'instant'})
}
addEventListener('hashchange',showSection)
showSection()

const copyRequest=document.getElementById('copyRequest')
if(copyRequest){
 copyRequest.hidden=false
 copyRequest.onclick=async()=>{
  const example=document.getElementById('requestText')
  const result=document.getElementById('copyResult')
  try{
   await navigator.clipboard.writeText(example.textContent)
   result.textContent='복사했어요. AI 대화창에 붙여 넣으세요.'
  }catch{
   const range=document.createRange()
   range.selectNodeContents(example)
   const selection=window.getSelection()
   selection.removeAllRanges()
   selection.addRange(range)
   result.textContent='선택된 문장을 직접 복사해 주세요.'
  }
 }
}
