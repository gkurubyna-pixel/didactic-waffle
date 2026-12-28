;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

modules.science_lab=(c,ui)=>{
 let values=[160,120,100],level=0
 const targets=[[240,160,40],[60,210,220],[195,90,245],[255,255,255],[245,125,165]]
 return {start(){
  const cv=stage(620,300),p=cv.getContext('2d'),controls=flex(),msg=el('p','ex-status')
  const advance=btn('다음 색',()=>{level=(level+1)%targets.length;draw()},'ex-primary')
  function draw(){
   const target=targets[level],dist=Math.max(...values.map((v,i)=>Math.abs(v-target[i])))
   p.globalCompositeOperation='source-over';p.fillStyle='black';p.fillRect(0,0,620,300)
   p.globalCompositeOperation='lighter'
   values.forEach((v,i)=>{
    p.fillStyle='rgb('+values.map((_,n)=>i===n?v:0).join(',')+')';p.beginPath();p.arc([169,115,223][i],[101,196,196][i],95,0,Math.PI*2);p.fill()
    controls.children[i].firstChild.textContent=['빨강','초록','파랑'][i]+' '+v
   })
   p.globalCompositeOperation='source-over';p.font='bold 22px sans-serif'
   ;[target,values].forEach((a,i)=>{
    p.fillStyle='#f5f8ff';p.fillText(i?'합성한 빛':'목표 색',371,45+132*i)
    p.fillStyle='rgb('+a.join(',')+')';p.fillRect(371,61+132*i,208,73)
   })
   advance.disabled=dist>12
   msg.textContent=(level+1)+' / '+targets.length+'　·　'+(dist<=12?'성공! 색이 일치해.':'일치도 '+Math.round((1-dist/255)*100)+'%')
  }
  values.forEach((v,i)=>{
   const r=range(['빨강','초록','파랑'][i],0,255,v,x=>{values[i]=x;draw()})
   r.style.cssText='width:70%;accent-color:'+['#f96c60','#6ceaa7','#649dff'][i]
   controls.append(line(el('b'),r))
  })
  ui.open('빛의 삼원색',hint('세 빛이 겹치는 가운데 색을 목표 색과 맞춰 봐.'),cv,controls,msg,line(btn('힌트',()=>{msg.textContent='목표 RGB　'+targets[level].join(' · ')}),advance))
  draw()
 }}
}
})()
