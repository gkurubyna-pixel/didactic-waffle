;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules,title}=window.GusanKit

modules.classroom=modules.art_room=(c,ui)=>{
 const pixel=c.id==='art_room',bg=pixel?'#fff8e9':'#18504a',key='board-'+c.id
 const palette=[pixel?'#182938':'#fcf7e4','#ffc851','#ff715e','#e781b7','#b898ff','#6dc7ff','#71e9a0',bg]
 const w=720,h=pixel?510:400,cv=stage(w,h),p=cv.getContext('2d',{willReadFrequently:true})
 const panel=ui.kit.panel(c.groups[2],cv,...(pixel?[3.24,12.028,1.66,1.44,1.02]:[4.05,7.91,1.53,2.31,1.28]))
 panel.visible=false
 const history=[]
 let index=0,prev=null,active=null,changed=false
 function clear(){p.fillStyle=bg;p.fillRect(0,0,w,h)}
 function hang(){
  panel.visible=true;panel.material.map.needsUpdate=true;store(key,cv.toDataURL())
 }
 clear()
 const saved=load(key,null)
 if(saved){
  const img=new Image()
  img.onload=()=>{if(!changed){p.drawImage(img,0,0);panel.visible=true;panel.material.map.needsUpdate=true}}
  img.src=saved
 }
 cv.style.cssText='touch-action:none;display:block;margin:auto;max-height:none;max-width:'+(pixel?63:81)+'dvh;box-shadow:0 0 0 4px #b28d5a'
 function remember(){
  changed=true;history.push(p.getImageData(0,0,w,h))
  if(history.length>10)history.shift()
 }
 function paint(e){
  if(active!==e.pointerId)return
  const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*w,y=(e.clientY-r.top)/r.height*h
  const [a,b]=prev||[x,y]
  p.fillStyle=p.strokeStyle=palette[index]
  if(pixel){
   const steps=Math.ceil(Math.hypot(x-a,y-b)/10)||1
   for(let i=1;i<=steps;i++)p.fillRect(30*Math.floor((a+(x-a)*i/steps)/30),30*Math.floor((b+(y-b)*i/steps)/30),30,30)
  }else{
   p.lineWidth=index===7?32:6;p.lineCap='round'
   p.beginPath();p.moveTo(a,b);p.lineTo(x+.01,y);p.stroke()
  }
  prev=[x,y]
 }
 cv.onpointerdown=e=>{
  if(active!==null)return
  cv.setPointerCapture(e.pointerId);active=e.pointerId;prev=null;remember();paint(e)
 }
 cv.onpointermove=paint
 cv.onlostpointercapture=()=>active=null
 return {start(){
  const colors=line()
  const pick=i=>{index=i;[...colors.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}
  palette.forEach((color,i)=>{
   const b=btn(i===7?'지우개':'',()=>pick(i),i===7?'':'ex-dot')
   if(i!==7)b.style.background=color
   b.setAttribute('aria-label',[pixel?'남색':'흰색','노랑','빨강','분홍','보라','파랑','초록','지우개'][i]);colors.append(b)
  });pick(index)
  const save=el('a','ex-link','그림 저장');save.download=c.id+'.png';save.onclick=()=>save.href=cv.toDataURL()
  ui.open(title[c.id],hint(pixel?'한 칸씩 칠하거나 손가락으로 그어서 작품을 만들어 봐.':'분필 색을 고르고 손가락이나 마우스로 써 봐.'),colors,cv,
   line(btn('되돌리기',()=>{if(history.length)p.putImageData(history.pop(),0,0)}),btn('전체 지우기',()=>{remember();clear()}),save,
   btn(pixel?'작품 전시':'칠판에 남기기',()=>{hang();ui.close();c.tell(pixel?'앞쪽 벽에 작품을 걸었어':'교실 앞 칠판에 남겼어')},'ex-primary')))
  ui.cleanup(()=>{active=null})
 }}
}

})()
