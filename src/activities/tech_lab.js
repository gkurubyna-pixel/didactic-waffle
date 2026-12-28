;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

modules.tech_lab=(c,ui)=>{
 const {group,box,ball,cylinder}=ui.kit
 const model=group(c.scene,4.09,9.42,.76),rotor=group(model,0,-.075,.55)
 const lamp=ball(model,0xffce5e,.15,0,.08,.08,.08,.085)
 box(model,0x214166,0,0,.02,.44,.31,.04)
 cylinder(model,0xaccbd8,0,0,.29,.047,.5)
 ball(model,0xffae56,0,-.045,.55,.11,.15,.11)
 const blades=Array.from({length:6},()=>{const arm=group(rotor);ball(arm,0x80e5d4,0,0,.144,.064,.026,.252);return arm})
 let [step,n,wind]=load('wind',[0,3,5])
 function apply(){
  model.visible=step===3
  blades.forEach((o,i)=>{o.visible=i<n;o.rotation.y=2*Math.PI*i/n})
  lamp.visible=wind>0;lamp.material.emissive.setHex(wind?0xd99a17:0)
  store('wind',[step,n,wind])
 }
 apply()
 return {frame(dt){if(model.visible)rotor.rotation.y+=dt*wind*2/n},start(){
  const cv=stage(620,260),p=cv.getContext('2d'),text=el('p','ex-status'),parts=line(),status=hint('')
  const labels=['기둥 세우기','날개 달기','전구 연결']
  const finish=btn('실습대에 놓기',()=>{apply();ui.close();c.tell('실습대에 발전기를 설치했어')},'ex-primary')
  let angle=0,raf,last=performance.now()
  function info(){
   ;[...parts.children].forEach((b,j)=>{b.disabled=j!==step;b.textContent=(j<step?'✓ ':'')+labels[j]})
   finish.disabled=step!==3
   text.textContent='풍속 '+wind+' m/s　·　예상 출력 '+(step===3?(.5*1.225*.23*wind**3*(n===3?.35:n===4?.32:.27)).toFixed(1):'0.0')+' W'
   status.textContent=step<3?'순서대로 부품을 조립해 봐.':'날개 수와 바람 세기를 바꿔 출력 변화를 확인해 봐.'
  }
  function draw(t){
   angle+=(t-last)*wind*.002/n;last=t
   p.fillStyle='#12344b';p.fillRect(0,0,620,260);p.fillStyle='#628ca2';p.fillRect(110,221,400,11)
   if(step){p.fillStyle='#e9f4f5';p.fillRect(249,103,12,118)}
   if(step>=2){
    p.save();p.translate(255,107);p.rotate(angle)
    for(let j=0;j<n;j++){p.rotate(2*Math.PI/n);p.fillStyle='#86ecd2';p.beginPath();p.ellipse(0,-51,12,46,-.12,0,Math.PI*2);p.fill()}
    p.fillStyle='#ffb45e';p.beginPath();p.arc(0,0,15,0,Math.PI*2);p.fill();p.restore()
   }
   if(step===3){
    p.save();p.fillStyle='#c1d4da';p.fillRect(408,179,24,42)
    p.fillStyle=wind?'#ffdf73':'#607385';p.shadowColor='#ffc24b';p.shadowBlur=wind*4;p.beginPath();p.arc(420,160,29,0,Math.PI*2);p.fill();p.restore()
   }
   raf=requestAnimationFrame(draw)
  }
  labels.forEach((s,i)=>parts.append(btn(s,()=>{if(step===i)step++;info()})))
  ui.open('풍력 발전기 조립',cv,status,parts,choice(['날개 3개','4개','6개'],[3,4,6].indexOf(n),i=>{n=[3,4,6][i];info()}),text,range('풍속',0,12,wind,v=>{wind=v;info()}),line(btn('분해',()=>{step=0;apply();info()}),finish))
  info();draw(last);ui.cleanup(()=>{cancelAnimationFrame(raf);apply()})
 }}
}

})()
