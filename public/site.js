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
