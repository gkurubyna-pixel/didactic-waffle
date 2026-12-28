;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

modules.vending_room=(c,ui)=>{
 let a=0,b=2,mix=50
 const names=['딸기','망고','키위','블루베리','우유'],colors=[0xff5261,0xffb62b,0x91c950,0x784193,0xfff8ea]
 function start(){
  let color
  const glass=el('div','ex-drink'),label=el('p','ex-status')
  function blend(){
   const rgb=[16,8,0].map(n=>Math.round(((colors[a]>>n&255)*mix+(colors[b]>>n&255)*(100-mix))/100))
   color=rgb[0]*65536+rgb[1]*256+rgb[2]
   glass.style.background='linear-gradient(105deg,#fff7,transparent 50%),rgb('+rgb.join(',')+')'
   label.textContent=names[a]+' '+mix+'%  +  '+names[b]+' '+(100-mix)+'%'
  }
  blend()
  ui.open('나만의 주스',add(el('div','ex-surface'),glass,label),choice(names,a,i=>{a=i;blend()}),range('첫 번째 재료 비율',10,90,mix,n=>{mix=n;blend()},5),choice(names,b,i=>{b=i;blend()}),
  btn('갈아서 받기',()=>{ui.close();ui.game.feature.smoothie(names[a]+' '+names[b]+' 주스',color)},'ex-primary'),hint('C로 마시고 파란 분리수거함 앞에서 C로 버려 줘.'))
 }
 return {start}
}

})()
