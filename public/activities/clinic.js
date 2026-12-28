;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

modules.clinic=(c,ui)=>({start(){
 const cv=stage(480,248),p=cv.getContext('2d'),txt=el('p','ex-status'),row=line()
 let round=0,score=0,dir
 const labels=['→','↓','←','↑']
 function next(feedback=''){
  dir=Math.floor(Math.random()*4)
  txt.textContent=feedback+'　'+(round+1)+' / 5　·　정답 '+score+'개'
  p.fillStyle='#fffaf0';p.fillRect(0,0,480,248);p.strokeStyle='#0f2433'
  const r=[82,61,43,29,17][round]
  p.lineWidth=r*.4;p.beginPath();p.arc(240,124,r,dir*Math.PI/2+.32,dir*Math.PI/2+Math.PI*2-.32);p.stroke()
 }
 function answer(i){
  if(round>=5)return
  const good=i===dir
  if(good)score++
  round++
  if(round<5)next(good?'정답!':'방금 정답은 '+labels[dir])
  else ui.open('시력표 게임 결과',add(el('div','ex-surface'),el('div','ex-digits',score+' / 5'),hint(good?'마지막 문제도 맞혔어!':'마지막 정답은 '+labels[dir])),btn('다시 도전',again,'ex-primary'))
 }
 const again=()=>modules.clinic(c,ui).start()
 labels.forEach((s,i)=>{const b=btn(s,()=>answer(i));b.style.cssText='font-size:25px;min-width:54px';row.append(b)})
 ui.open('시력표 게임',hint('고리가 열린 방향을 맞혀 봐. 실제 시력 측정에는 사용할 수 없어.'),cv,txt,row)
 ui.hotkeys(e=>{const i=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(e.code);if(i!==-1&&!e.repeat){e.preventDefault();answer(i)}})
 next()
}})
})()
