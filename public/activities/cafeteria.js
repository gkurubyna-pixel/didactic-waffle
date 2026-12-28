;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules,title}=window.GusanKit

modules.cafeteria=(c,ui)=>{
 const {group,box,ball,cylinder,panel}=ui.kit,{game}=ui
 const dishes=['쌀밥','미역국','달걀말이','제육볶음','배추김치']
 const colors=[0xfff8e7,0x416244,0xffc03c,0xb14021,0xe6532c]
 // Draw each portion on the tray so all devices show the same meal.
 function icon(i){
  const a=stage(184,112),p=a.getContext('2d')
  p.scale(2,2)
  function oval(x,y,rx,ry,color,angle=0){
   p.fillStyle=color;p.beginPath();p.ellipse(x,y,rx,ry,angle,0,Math.PI*2);p.fill()
  }
  function rect(x,y,w,h,r,color){p.fillStyle=color;p.beginPath();p.roundRect(x,y,w,h,r);p.fill()}
  oval(46,35,35,18,'#9b622937')
  if(i===0){
   oval(46,29,33,22,'#dfcdb4')
   for(let j=1;j<=113;j++){
    const theta=2.4*j,d=Math.sqrt(j/113)
    oval(46+30*d*Math.sin(theta),26+19*d*Math.cos(theta),4.2,2.1,['#fffefd','#f5ebd5','#fff9ec'][j%3],theta)
   }
  }else if(i===1){
   oval(46,28,36,24,'#71888b');oval(46,27,34,22,'#94a475')
   for(let j=1;j<=20;j++){
    const theta=2.4*j,d=Math.sqrt(j/20)
    oval(46+27*d*Math.sin(theta),27+16*d*Math.cos(theta),6,3.5,j%5?j%2?'#285443':'#476331':'#fbecce',theta)
   }
  }else if(i===2){
   for(let j=0;j<3;j++){
    p.save();p.translate(15+j*21,9);p.rotate(.17)
    rect(0,1,25,33,6,'#c88619');rect(0,0,22,28,6,'#ffce45');rect(3,4,16,20,5,'#ffebb5')
    rect(5,6,11,16,4,'#ffcf46');rect(8,8,4,5,2,'#5c8a41');rect(12,16,4,4,1,'#c6531e');p.restore()
   }
  }else{
   for(let j=0;j<19;j++){
    const theta=2.4*j,d=Math.sqrt(j/19)
    p.save();p.translate(45+27*d*Math.sin(theta),28+17*d*Math.cos(theta));p.rotate(.53*Math.cos(theta))
    rect(-9,-6,19,13,4,(i===3?['#8c361b','#bd4724','#d96022']:['#e84020','#fa7b36','#ec5224'])[j%3])
    rect(-6,-4,13,i===3?2:5,1,i===3?'#fd9858':'#ffc163')
    if(j%3===0)rect(1,1,6,3,1,'#669431')
    p.restore()
   }
  }
  return a
 }
 const icons=dishes.map((_,i)=>icon(i))
 function dish(g,i){
  if(!i){
   ball(g,colors[i],0,0,.02,.141,.116,.057)
   for(let j=0;j<13;j++)ball(g,0xffffff,.049*Math.cos(j*2.4),.037*Math.sin(j*2.4),.034,.023,.021,.016)
  }else if(i===1){
   cylinder(g,colors[i],0,0,.012,.128,.02)
   for(let j=0;j<8;j++)box(g,j%3?0x173d2f:0xf1dfb2,.04*Math.cos(j*2.4),.04*Math.sin(j*2.4),.024,.021,.014,.004).rotation.z=j
  }else for(let j=-1;j<=1;j++){
   const p=group(g,j*.029,0,.018+.005*Math.abs(j));p.rotation.z=i===2?.08:j*.25
   box(p,colors[i],0,0,0,.028,.065,.029);box(p,i===2?0x577e39:0xffbc6e,0,.009,.015,.018,.009,.003)
  }
 }
 const counter=group(c.groups[2],11.85,37.9)
 box(counter,0x39685e,0,0,.42,2.84,.66,.84)
 box(counter,0xb3c2ce,0,0,.84,2.92,.7,.055)
 c.fixed.push([10.39,13.31,37.55,38.25,.87])
 const sign=stage(900,100),ctx=sign.getContext('2d')
 ctx.fillStyle='#14544e';ctx.fillRect(0,0,900,100);ctx.font='bold 38px sans-serif';ctx.fillStyle='white';ctx.textAlign='center'
 dishes.forEach((name,i)=>{
  const x=(i-2)*.55
  box(counter,0x47545b,x,0,.875,.49,.48,.03)
  const food=group(counter,x,0,.89);food.scale.setScalar(i<2?3:4);dish(food,i)
  ctx.fillText(name,90+180*i,65)
 })
 panel(counter,sign,0,.29,1.25,2.75,.31)
 const trays=new Map()
 for(const [i,pos] of c.items)if(c.nodes[i][0]==='Tray'){
  const food=dishes.map((name,j)=>{
   const p=group(c.groups[i],j<2?(j-.5)*.188:(j-3)*.125,j<2?-.054:.084,.022)
   dish(p,j);p.visible=false;return p
  })
  trays.set(i,{pos,food,i,served:false})
 }
 const held=()=>trays.get(c.state.held)
 function render(t){
  const n=t.food.filter(f=>f.visible).length
  if(n===5)t.served=true
  const eating=t.served&&n&&c.state.seat
  const tray=el('div','ex-tray')
  dishes.forEach((name,i)=>{
   const full=t.food[i].visible
   const b=btn('',()=>{
    t.food[i].visible=!eating
    render(t)
   })
   b.disabled=t.served?!eating||!full:full
   b.style.gridColumn='span '+(i<2?3:2);b.style.gridRow=i<2?'2':'1'
   b.append(full?icons[i]:el('span','','＋'),el('b','',name+(eating&&full?' 먹기':'')))
   if(full)b.className='filled'
   else if(t.served)b.replaceChildren(el('b','','✓'))
   tray.append(b)
  })
  const msg=!t.served?'빈칸을 눌러 음식을 담아 봐.  '+n+' / 5':!n?'깨끗하게 다 먹었어!':eating?'먹고 싶은 음식을 눌러 봐.  '+(5-n)+' / 5':'배식 완료! 식판을 들고 자리로 가자.'
  const actions=line(btn('식판 들고 이동',()=>{game.stand();ui.close()}))
  if(t.served&&n&&!eating)actions.append(btn('자리에 앉기',()=>{
   const p=c.groups[326].position
   game.place(p.x,p.y+.83,Math.PI)
   const ok=c.sitAt(p,Math.PI,.46)
   ui.close();if(ok)c.tell('Z · 식사하기를 눌러 밥을 먹어 봐')
  },'ex-primary'))
  if(t.served&&!n)actions.replaceChildren(btn('식판 반납',()=>{
   game.stand();game.place(11.85,36.72);c.groups[t.i].position.set(...t.pos);c.groups[t.i].rotation.z=0
   c.release();t.served=false;ui.close();c.tell('식판 반납 완료 · 잘 먹었습니다!')
  },'ex-primary'))
  ui.open(eating?'맛있게 먹자':t.served?'오늘의 급식':'배식대',el('p','ex-status',msg),tray,actions)
 }
 function start(){
  if(held())return render(held())
  if(c.state.held)return c.tell('먼저 E로 들고 있는 물건을 내려놓아 줘')
  ui.open('오늘의 급식',add(el('div','ex-surface'),el('div','ex-digits','🍚 🥣 🥢'),el('b','',dishes.join(' · '))),
   hint('식판을 들면 배식대로 이동해. 음식 다섯 가지를 담고 앉아서 먹은 뒤 식판을 반납해 봐.'),
   btn('식판 들기',()=>{
    const t=Array.from(trays.values()).find(t=>!t.served&&!t.food.some(f=>f.visible))||trays.values().next().value
    game.place(11.85,36.72);c.take(t.i);render(t)
   },'ex-primary'))
 }
 return {start,reset(){for(const t of trays.values()){t.served=false;t.food.forEach(o=>o.visible=false)}},
  frame(){
   const t=held(),{x,y,z,face,seat}=c.state
   ui.caption(!t?title.cafeteria:!t.served?'배식 받기':!t.food.some(f=>f.visible)?'식판 반납':seat?'식사하기':'자리 찾기')
   if(t)c.groups[t.i].position.set(x+.49*Math.sin(face),y+.49*Math.cos(face),seat?.835:z+.83)
  }}
}
})()
