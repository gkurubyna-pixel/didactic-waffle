;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

modules.auditorium=(c,ui)=>{
 const deck=load('slides',[['구산고에 오신 걸 환영합니다','학교를 소개할게요.'],['내가 좋아하는 공간','가장 자주 가는 장소와 이유를 적어 봐.'],['질문 시간','궁금한 점이 있나요?']])
 let i=0
 return {start(){
  const name=el('input'),body=el('textarea'),preview=el('div','ex-slide'),heading=el('strong'),desc=el('div')
  name.maxLength=36;body.maxLength=120;name.placeholder='제목';body.placeholder='내용'
  preview.append(heading,desc)
  function update(){heading.textContent=name.value;desc.textContent=body.value;deck[i]=[name.value,body.value];store('slides',deck)}
  function go(j){i=j;name.value=deck[i][0];body.value=deck[i][1];update()}
  name.oninput=body.oninput=update;go(i)
  function present(custom){ui.game.feature.present(custom?deck:null,custom?i:0);ui.close();c.tell('B 이전 · N 다음 장')}
  ui.open('내 발표 자료',choice(['1장','2장','3장'],i,go),preview,name,body,
   line(btn('기본 자료로 복원',()=>present(false)),btn('스크린에 띄우기',()=>present(true),'ex-primary')),hint('3장까지 만들 수 있어. 다시 열어서 다른 장을 골라 띄워도 돼.'))
 }}
}

})()
