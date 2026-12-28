;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules,title}=window.GusanKit

modules.studyroom=(c,ui)=>{
 let data=load('timer',{length:300,left:300,end:0,task:''})
 const save=()=>store('timer',data)
 function tick(){
  if(data.end){
   data.left=clamp(Math.ceil((data.end-Date.now())/1000),0,data.length)
   if(!data.left){data.end=0;save();c.tell('집중 시간 완료!')}
  }
  ui.caption(data.end?'집중 '+clock(data.left):!data.left?'집중 완료':title.studyroom)
 }
 return {frame:tick,start(){
  const task=el('input'),text=el('div','ex-digits'),meter=el('progress')
  Object.assign(task,{placeholder:'오늘 할 일 한 가지',maxLength:60,value:data.task})
  task.oninput=()=>{data.task=task.value;save()};meter.style.cssText='width:90%;accent-color:#70ebc9'
  const toggle=btn('',()=>{
   tick()
   if(data.end)data.end=0
   else{if(!data.left)data.left=data.length;data.end=Date.now()+1000*data.left}
   save();update()
  },'ex-primary')
  function update(){tick();meter.value=1-data.left/data.length;text.textContent=clock(data.left);toggle.textContent=data.end?'일시정지':data.left===data.length?'시작':'다시 시작'}
  function reset(n){data.end=0;data.left=data.length=n;save();update()}
  ui.open('집중 타이머',task,add(el('div','ex-surface'),text,meter),line(...[1,5,15,25].map(n=>btn(n+'분',()=>reset(60*n)))),line(toggle,btn('초기화',()=>reset(data.length)),btn('자습하러 가기',()=>ui.close())),hint('이 창을 닫거나 다른 공간에 가도 같은 탭에서 시간은 계속 흘러.'))
  update();const timer=setInterval(update,250);ui.cleanup(()=>clearInterval(timer))
 }}
}

})()
