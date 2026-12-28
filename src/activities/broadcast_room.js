;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

modules.broadcast_room=(c,ui)=>({start(){
 const script=el('textarea'),screen=el('div','ex-prompter'),ticker=el('div'),status=el('p','ex-status'),speedLabel=hint('')
 script.maxLength=1200;script.value=load('script','안녕하세요, 구산고 방송부입니다.\n오늘 점심시간에는 체육관에서 자유투 대회가 열립니다.\n참여하고 싶은 친구들은 실내화를 꼭 챙겨 주세요.\n이상으로 점심 방송을 마칩니다.')
 script.setAttribute('aria-label','방송 대본');screen.append(ticker)
 let speed=31,offset=0,last=0,raf=0,live=false
 const play=btn('방송 시작',()=>{if(live){pause();return}if(!script.value.trim()){script.focus();return}if(offset>=ticker.offsetHeight)reset();live=true;play.textContent='일시정지';status.textContent='●  방송 연습 중';last=performance.now();raf=requestAnimationFrame(scroll)},'ex-primary')
 function pause(){cancelAnimationFrame(raf);play.textContent='이어 읽기';live=false;status.textContent='일시정지'}
 function reset(){
  pause();offset=0;play.textContent='방송 시작';status.textContent='방송 대기';ticker.textContent=script.value;ticker.style.transform=''
 }
 function scroll(t){
  offset+=Math.min(100,t-last)/1000*speed;last=t;ticker.style.transform='translateY('+(-offset)+'px)'
  if(offset>=ticker.offsetHeight){pause();status.textContent='방송 완료';play.textContent='다시 읽기'}
  else raf=requestAnimationFrame(scroll)
 }
 const speedbar=range('스크롤 속도',10,85,speed,v=>{speed=v;speedLabel.textContent='읽기 속도 '+v})
 speedLabel.textContent='읽기 속도 '+speed
 script.oninput=()=>{store('script',script.value);reset()};reset()
 ui.open('아나운서 체험',hint('대본을 고치고 흘러가는 문장을 따라 읽어 봐. 실제 송출이나 녹음은 없어.'),script,status,screen,speedLabel,speedbar,line(play,btn('처음으로',reset)))
 ui.cleanup(pause)
}})
})()
