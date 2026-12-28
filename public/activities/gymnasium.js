;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules,title}=window.GusanKit

modules.gymnasium=(c,ui)=>{
 const gym=ui.game.gym
 let base=null,record=load('best-hoops',0)
 const stats=()=>{
  const s=gym.stats
  return {n:s.attempts-base.attempts,points:s.score-base.score,hits:s.made-base.made}
 }
 function start(){
  const s=base&&stats(),done=s&&s.n>=5
  const actions=line(btn(s&&!done?'계속하기':done?'다시 도전':'도전 시작',()=>{
   ui.close()
   if(!s||done){
    if(!gym.beginContest())return c.tell('착지하고 빈손으로 도전해 줘')
    base=gym.stats
   }
   c.tell('슛 버튼으로 도전! 3점 위치로 이동할 수도 있어.')
  },'ex-primary'))
  if(s)actions.append(btn(done?'연습으로':'도전 종료',()=>{base=null;ui.close()}))
  ui.open(done?'5슛 결과':'5슛 챌린지',add(el('div','ex-surface'),el('div','ex-digits',s?s.points+'점':'🏀 × 5'),hint(s?s.n+'회 시도 · '+s.hits+'골':'다섯 번 던져 12점에 도전해 봐.'),el('div','ex-status',(done?(s.points>=12?'목표 달성!':'다음엔 3점도 노려 봐.')+'　':'')+'최고 '+record+'점')),hint('슛을 톡 누르거나 길게 눌러 힘을 조절해. 3점 위치 버튼을 누르면 더 멀리서 던질 수 있어.'),actions)
  if(done)ui.cleanup(()=>{base=null})
 }
 return {start,reset(){base=null},frame(){
  if(!base)return ui.caption(title.gymnasium)
  const s=stats()
  ui.caption(s.n+' / 5슛 · '+s.points+'점')
  if(s.n>=5&&!gym.stats.busy){
   record=Math.max(record,s.points);store('best-hoops',record)
   if(!document.body.matches('.jumpMode,.projecting'))start()
  }
 }}
}
})()
