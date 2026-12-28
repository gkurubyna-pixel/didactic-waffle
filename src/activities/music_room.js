;(()=>{
'use strict'
const {el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules}=window.GusanKit

window.gusanRecorder=a=>{
 let mode='',began=0,events=[],queue=[],seq=0
 const held=new Map(),key=()=>'performance-'+a.active
 const record=btn('녹음 시작',()=>{
  if(mode==='record'){stop();return}
  stop();a.silence();events=[];held.clear();began=performance.now();mode='record'
  queue.push(setTimeout(stop,30000),setInterval(show,250));show()
 })
 const play=btn('재생',()=>{
  if(mode==='play'){stop();return}
  stop()
  const notes=load(key(),[])
  if(!notes.length)return
  mode='play';show()
  for(const [t,id,i,oct] of notes)queue.push(setTimeout(()=>{
   const k='rec-'+id
   if(i<0)a.stop(k)
   else{const was=a.oct;a.oct=oct;a.strike(i,k);a.oct=was}
  },t))
  queue.push(setTimeout(stop,notes[notes.length-1][0]+280))
 })
 const clear=btn('지우기',()=>{stop();store(key(),[]);show()})
 const label=el('small')
 const bar=add(el('div','rec-bar'),record,play,clear,label)
 a.ui.append(bar)
 function note(k,i){
  if(mode!=='record')return
  const t=Math.round(performance.now()-began)
  if(i===-1&&!held.has(k))return
  if(i!==-1)held.set(k,seq++)
  events.push([t,held.get(k),i,a.oct])
  if(i===-1)held.delete(k)
  if(events.length>=800)stop()
 }
 function show(){
  const size=load(key(),[]).length
  record.textContent=mode==='record'?'녹음 정지':'녹음 시작';record.disabled=mode==='play'
  play.textContent=mode==='play'?'재생 정지':'재생';play.disabled=mode==='record'||!size
  clear.disabled=!!mode||!size
  label.textContent=mode==='record'?'● '+clock((performance.now()-began)/1000):mode==='play'?'재생 중':size?'녹음됨':'최대 30초'
 }
 function stop(){
  const old=mode;mode=''
  queue.forEach(clearTimeout);queue=[]
  if(old==='record'&&events.length){
   for(const id of held.values())events.push([Math.round(performance.now()-began),id,-1,0])
   store(key(),events)
  }
  if(old==='play')a.silence()
  show();queueMicrotask(show)
 }
 window.addEventListener('blur',stop)
 return {note,stop}
}
modules.music_room=(c,ui)=>({start(){
 const select=kind=>{ui.close();ui.game.music.select(kind)}
 ui.open('연주 녹음',hint('악기를 연 뒤 녹음 시작을 누르고 연주해 봐. 녹음 정지를 누르면 바로 재생할 수 있어.'),line(btn('피아노 열기',()=>select('piano'),'ex-primary'),btn('드럼 열기',()=>select('drum'),'ex-primary')),hint('마이크는 사용하지 않아. 이 탭에서 악기별로 마지막 연주를 30초까지 기억해.'))
}})
})()
