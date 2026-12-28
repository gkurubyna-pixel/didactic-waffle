;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules,styles}=window.GusanKit

modules.shoe_lockers=(c,ui,shoes)=>({start(){
 let i=shoes.current
 const cv=stage(650,222),p=cv.getContext('2d')
 function show(){
  const [,a,b]=styles[i],css=n=>'#'+n.toString(16).padStart(6,'0')
  p.fillStyle='#0b1c28';p.fillRect(0,0,650,222)
  p.fillStyle='#050d13';p.beginPath();p.ellipse(325,184,178,12,0,0,Math.PI*2);p.fill()
  const top=i===2?32:63
  p.fillStyle=css(a);p.beginPath();p.moveTo(158,165);p.lineTo(169,top);p.lineTo(275,top);p.quadraticCurveTo(351,110,441,121);p.quadraticCurveTo(495,125,495,165);p.fill()
  p.fillStyle=css(b);p.fillRect(170,top,105,14)
  p.beginPath();p.moveTo(202,143);p.lineTo(291,103);p.lineTo(277,126);p.lineTo(337,113);p.lineTo(247,155);p.lineTo(254,133);p.fill()
  p.lineCap='round';p.strokeStyle='#f9f6ed';p.lineWidth=21;p.beginPath();p.moveTo(166,168);p.lineTo(487,168);p.stroke()
  p.lineWidth=8
  for(let n=0;n<4;n++){p.beginPath();p.moveTo(315+n*21,86+n*8);p.lineTo(299+n*21,106+n*8);p.stroke()}
 }
 show()
 ui.open('신발 갈아 신기',cv,choice(styles.map(a=>a[0]),i,j=>{i=j;show()}),hint('고른 신발은 같은 탭에서 다른 공간으로 이동해도 유지돼.'),
 btn('신고 나가기',()=>{shoes.apply(i);ui.close();c.tell(styles[i][0]+' 착용 완료')},'ex-primary'))
}})
})()
