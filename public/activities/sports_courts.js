;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules,title}=window.GusanKit

modules.sports_courts=(c,ui)=>{
 const kick=ui.game.feature.penalty
 let tries=[],elapsed=0,before=0,best=load('best-goals',0)
 function reset(){tries=[];elapsed=0}
 const count=()=>tries.filter(Boolean).length
 function start(){
  if(elapsed)return c.tell('공이 골대에 도착할 때까지 기다려 줘')
  if(tries.length===5){
   ui.open('페널티킥 결과',add(el('div','ex-surface'),el('div','ex-digits',count()+' / 5'),el('p','ex-status','최고 기록 '+best+'골')),line(btn('다시 도전',()=>{reset();start()},'ex-primary'),btn('자유 연습',()=>{reset();ui.close()})));return
  }
  const cv=stage(620,250),p=cv.getContext('2d')
  const aim=(Math.random()-.5)*1.94,begin=performance.now()
  let raf,dx=0
  function draw(t){
   dx=2.25*Math.sin((t-begin)*(.002+tries.length*.00035)+1.57)
   p.fillStyle='#132c40';p.fillRect(0,0,620,250);p.fillStyle='#115951';p.fillRect(0,174,620,76)
   p.fillStyle='#ffffff22'
   for(let j=130;j<=490;j+=15)p.fillRect(j,26,2,150)
   for(let j=26;j<=176;j+=15)p.fillRect(130,j,360,2)
   p.fillStyle='#f1fafb';p.fillRect(126,22,368,8);p.fillRect(126,22,8,158);p.fillRect(486,22,8,158)
   p.fillStyle='#ffd675';p.beginPath();p.arc(310+aim*120,101,29,0,2*Math.PI);p.fill()
   p.strokeStyle='#51f6da';p.lineWidth=5;p.beginPath();p.arc(310+dx*120,101,18,0,2*Math.PI);p.stroke()
   p.fillStyle='#eefcff';p.font='34px sans-serif';p.textAlign='center';p.fillText('⚽',310,229)
   raf=requestAnimationFrame(draw)
  }
  function shoot(){
   if(!ui.dialog.open)return
   ui.close();before=kick.goals
   if(kick.shoot(dx)){
    elapsed=.87;ui.caption('슈팅 중')
    if(Math.abs(dx-aim)<.24)c.tell('정확한 조준!')
   }
  }
  draw(begin)
  ui.open('페널티킥　'+(tries.length+1)+' / 5',hint('민트색 원이 골대 안에 올 때 차 봐. 노란 표적을 노려 봐!'),cv,el('div','ex-status',tries.map(ok=>ok?'골':'실패').join('  ·  ')||'5번의 기회'),line(btn('슛!',shoot,'ex-primary'),btn('기록 초기화',()=>{reset();start()})))
  ui.cleanup(()=>cancelAnimationFrame(raf));ui.hotkeys(e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();shoot()}})
 }
 return {start,reset,frame(dt){
  if(elapsed){
   elapsed=Math.max(0,elapsed-dt)
   if(!elapsed){
    tries.push(kick.goals>before)
    if(tries.length===5){best=Math.max(best,count());store('best-goals',best)}
    c.tell((tries.at(-1)?'골!':'아쉬워!')+'　'+count()+'골 / '+tries.length+'회')
   }
  }
  ui.caption(elapsed?'슈팅 중':tries.length===5?'결과 보기':tries.length?'다음 슛 · '+tries.length+'/5':title.sports_courts)
 }}
}
})()
