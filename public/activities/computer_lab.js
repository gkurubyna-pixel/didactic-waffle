;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

modules.computer_lab=(c,ui)=>{
 const levels=[['...#G','.#.#.','.#...','...#.','S#...'],['....G','.###.','...##','##...','S..#.'],['..#.G','.#..#','...#.','.###.','S....']]
 let level=0
 function start(){
  const map=levels[level],cv=stage(420,420),p=cv.getContext('2d'),program=el('p','ex-status'),msg=hint('이동 명령을 넣고 실행해서 로봇을 깃발로 보내 봐.')
  let x=0,y=4,id=null,queue=[],at=0,won=false
  const arrows=['↑','←','↓','→'],codes=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']
  function render(){
   map.forEach((row,b)=>row.split('').forEach((s,a)=>{
    p.fillStyle=s==='#'?'#516b80':s==='G'?'#99713a':'#0c1b29';p.fillRect(a*84,b*84,82,82)
    if(s==='G'||(x===a&&y===b)){
     p.font='45px system-ui';p.textAlign='center';p.fillStyle='#ffffff';p.fillText(x===a&&y===b?'🤖':'🚩',a*84+42,b*84+57)
    }
   }))
   program.textContent=queue.map((i,n)=>n===at&&id?'['+arrows[i]+']':arrows[i]).join(' ')||'명령 대기 중'
   run.disabled=!queue.length||!!id;run.textContent=won?(level===2?'처음부터':'다음 미로'):'실행'
  }
  function stop(){clearInterval(id);id=null}
  function command(i){
   if(id||won)return
   if(i===-1)queue.pop()
   else if(i===-2)queue=[]
   else if(queue.length<24)queue.push(i)
   x=0;y=4;msg.textContent='명령 '+queue.length+' / 24';render()
  }
  function go(){
   if(id||!queue.length)return
   if(won){level=(level+1)%levels.length;start();return}
   x=0;y=4;at=0;msg.textContent='실행 중'
   id=setInterval(()=>{
    const k=queue[at++],a=x+[0,-1,0,1][k],b=y+[-1,0,1,0][k]
    if(!map[b]?.[a]||map[b][a]==='#'){stop();msg.textContent=at+'번째 명령에서 막혔어.'}
    else{
     x=a;y=b
     if(map[y][x]==='G'){won=true;stop();msg.textContent=at+'번 만에 도착했어!'}
     else if(at===queue.length){stop();msg.textContent='명령을 더 넣어 봐.'}
    }
    render()
   },260)
   render()
  }
  const run=btn('실행',go,'ex-primary')
  cv.style.cssText='max-width:min(38dvh,100%);margin:auto'
  ui.open('코딩 미로　'+(level+1)+' / 3',msg,cv,program,line(...arrows.map((s,i)=>btn(s,()=>command(i)))),line(btn('하나 지우기',()=>command(-1)),btn('초기화',()=>{stop();won=false;command(-2)}),run))
  ui.cleanup(stop);ui.hotkeys(e=>{const i=codes.indexOf(e.code);if(i>=0){e.preventDefault();command(i)}});render()
 }
 return {start}
}
})()
