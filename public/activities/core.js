// Gusan school activities. One controller per game iframe.
;(()=>{
'use strict'
const el=(tag,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e}
const btn=(text,handler,cls='')=>{const b=el('button',cls,text);b.type='button';b.onclick=handler;return b}
const add=(parent,...children)=>{parent.append(...children);return parent}
const line=(...children)=>add(el('div','ex-row'),...children)
const hint=text=>el('p','ex-tip',text)
const flex=(...children)=>add(el('div','ex-stack'),...children)
const store=(key,val)=>{try{sessionStorage.setItem('after-school:'+key,JSON.stringify(val))}catch{}}
const load=(key,def)=>{try{return JSON.parse(sessionStorage.getItem('after-school:'+key))??def}catch{return def}}
const stage=(w,h,cls='')=>{const a=el('canvas',cls);a.width=w;a.height=h;return a}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
const range=(label,min,max,val,fn,step=1)=>{
 const e=el('input');Object.assign(e,{type:'range',min,max,step,value:val});e.setAttribute('aria-label',label);e.oninput=()=>fn(+e.value);return e
}
const choice=(list,selected,fn)=>{
 const wrap=line()
 list.forEach((text,i)=>wrap.append(btn(text,()=>{[...wrap.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));fn(i)})))
 ;[...wrap.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
 return wrap
}
const title={
 cafeteria:'급식 받기',classroom:'칠판 쓰기',art_room:'픽셀 공방',tech_lab:'풍력 발전기',shoe_lockers:'신발 갈아 신기',
 clinic:'시력표 게임',science_lab:'빛 합성 실험',studyroom:'집중 타이머',computer_lab:'코딩 미로',
 music_room:'연주 녹음',auditorium:'내 발표 자료',broadcast_room:'아나운서 체험',gymnasium:'5슛 챌린지',sports_courts:'페널티킥'
}
const modules={}
function meshKit(T){
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,14,10),cyl=new T.CylinderGeometry(.5,.5,1,22)
 const mats=new Map()
 function put(g,geo,color,x,y,z,w,d,h){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.64}))
  const o=new T.Mesh(geo,mats.get(color));g.add(o);o.position.set(x,y,z);o.scale.set(w,d,h);return o
 }
 return {
  group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g},
  box:(g,...args)=>put(g,cube,...args),ball:(g,...args)=>put(g,sphere,...args),
  cylinder(g,c,x,y,z,w,h){const m=put(g,cyl,c,x,y,z,w,h,w);m.rotation.x=Math.PI/2;return m},
  panel(parent,canvas,x,y,z,w,h,angle=0){
   const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
   const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}))
   o.position.set(x,y,z);o.rotation.set(Math.PI/2,0,angle,'ZXY');parent.add(o)
   return o
  }
 }
}
const style=el('style','','#activityOpen{position:fixed;top:71px;left:16px;display:flex;align-items:center;gap:8px;padding:8px 14px 8px 8px;min-height:41px;background:#112a39f5;border:1px solid #f4cd7ca6;border-radius:15px;color:#ffe0a2;font-size:14px;z-index:4;box-shadow:0 4px 14px #03152142;touch-action:manipulation;max-width:46vw}\n.ex-key{width:24px;line-height:24px;background:#ffda91;color:#1a3041;border-radius:8px;font:800 14px/24px system-ui;flex:none}\n#activityOpen[data-area=music_room],#activityOpen[data-area=gymnasium]{top:141px}\n#activityOpen[hidden],body:is(.jumpMode,.projecting,.playing) #activityOpen{display:none!important}\n#activity,#activity *{box-sizing:border-box;touch-action:manipulation}\n#activity{color-scheme:dark;font:600 15px/1.5 system-ui,sans-serif;color:#f0f6ff;background:#102536;border:1px solid #517288;border-radius:22px;padding:0;width:min(96vw,640px);max-width:96vw;max-height:94dvh;overflow:auto;overscroll-behavior:contain;box-shadow:0 20px 80px #0207118f;word-break:keep-all}\n#activity::backdrop{background:#041320a3}\n#activity .ex-head,#activity .ex-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n#activity .ex-head{position:sticky;top:0;z-index:2;justify-content:space-between;padding:15px 21px 14px;background:#132c3d;border-bottom:1px solid #375365}\n#activity .ex-sub{font-size:12px;color:#89f2d4;letter-spacing:.05em}\n#activity h2{font-size:21px;line-height:1.4;letter-spacing:-.04em;margin:0}\n#activity .ex-body,#activity .ex-stack{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}\n#activity .ex-body{padding:20px}\n#activity .ex-row{justify-content:center}\n#activity button,#activity .ex-link{background:#244459;color:white;border:1px solid #426179;min-height:42px;line-height:1.3;font:700 14px/1.4 system-ui,sans-serif;padding:9px 14px;border-radius:12px;touch-action:manipulation;transition:background .12s}\n#activity button.ex-close{font-size:25px;line-height:1;min-width:42px;padding:3px;background:#ffffff0a}\n#activity button.ex-primary,#activity button[aria-pressed=true]{background:#7cf0ce;color:#0b2c32;border-color:#7cf0ce}\n#activity button:hover{border-color:#abffe5}\n#activity button:active{transform:scale(.97)}\n#activity button:disabled{opacity:.42;cursor:default}\n#activity :focus-visible,#activityOpen:focus-visible{outline:3px solid #ffd98d;outline-offset:2px}\n#activity p{margin:0}\n#activity .ex-tip,#activity .ex-status{text-align:center;font-size:14px;color:#c2ddea}\n#activity .ex-status{font-weight:750;color:#ffda91}\n#activity canvas{width:100%;height:auto;max-height:48dvh;object-fit:contain;border-radius:12px}\n#activity .ex-surface{padding:16px;background:#091b29;border-radius:16px;display:grid;gap:12px;justify-items:center}\n#activity input,#activity textarea{font:500 16px/1.5 system-ui,sans-serif;background:#071c29;color:white;user-select:text;border:1px solid #497087;padding:10px;border-radius:10px;min-width:0;width:100%;accent-color:#77e9cb}\n#activity input[type=range]{padding:0;min-height:28px;cursor:pointer;touch-action:none}\n#activity textarea{resize:vertical;min-height:94px}\n#activity button.ex-dot{border-radius:50%;min-height:32px;width:32px;height:32px;padding:0;border:2px solid #ffffff6e}\n#activity .ex-dot[aria-pressed=true]{box-shadow:0 0 0 2px #0e2434,0 0 0 4px #a2f7de}\n#activity .ex-digits{font:800 38px/1.2 system-ui;letter-spacing:.01em;color:#8beed8;font-variant-numeric:tabular-nums}\n@media(max-width:760px){#activityOpen{top:110px;left:7px;font-size:12px;padding:6px 9px 6px 6px;gap:5px;min-height:37px}#activityOpen[data-area=music_room]{top:161px}#activityOpen[data-area=gymnasium]{top:222px}#activity .ex-body{padding:14px}#activity button{padding:8px 10px}}\n@media(min-width:641px) and (max-width:760px){#activityOpen{top:65px}#activityOpen[data-area=gymnasium],#activityOpen[data-area=music_room]{top:127px}}\n@media(max-height:540px){#activity .ex-head{padding:7px 14px}#activity .ex-sub{display:none}#activity h2{font-size:18px}#activity .ex-body{padding:10px 14px;gap:9px}#activity button{min-height:36px;font-size:13px;padding:8px}#activity .ex-tip{font-size:13px}}\n#activity .ex-tray{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;background:linear-gradient(155deg,#e1ebed,#81949f 50%,#d1dce4);border-radius:23px;padding:12px;border:3px solid #bdcbd4}\n#activity .ex-tray button{display:grid;place-content:center;gap:3px;color:#294658;background:#c5d6df;border:2px solid #d9e8ed;box-shadow:inset 1px 3px 8px #374b5f60;min-height:clamp(78px,15dvh,136px);padding:4px;font-size:clamp(12px,2.3vw,16px);border-radius:16px}\n#activity .ex-tray button.filled{background:#fff8e4}\n#activity .ex-tray button span{font-size:clamp(24px,5.5dvh,52px)}\n#activity .ex-tray button:disabled{opacity:1}\n.ex-drink{height:108px;width:75px;border-radius:6px 6px 18px 18px;border:3px solid #fafcfb;box-shadow:0 -6px #eee;margin-top:7px}\n#music-play .rec-bar{display:none}\nbody.playing #music-play .rec-bar{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px}\n#music-play .rec-bar button{padding:7px 10px;min-height:34px;white-space:nowrap;font-size:13px}\n#music-play .rec-bar button:first-child{background:#b34452}\n#music-play .rec-bar button:disabled{opacity:.4}\nbody.playing #music-play{max-height:96dvh;overflow:auto}\n#activity .ex-prompter{background:#03090e;border-radius:12px;height:clamp(112px,28dvh,212px);overflow:hidden;padding:0 20px;color:#f3fffa;font-size:clamp(18px,3vw,26px);white-space:pre-line;overflow-wrap:anywhere}\n.ex-prompter>div{padding-top:48px}\n.ex-slide{border:1px solid #366081;background:#102a40;color:#cae5fb;overflow-wrap:anywhere;padding:18px 28px;white-space:pre-line;border-radius:12px}\n.ex-slide strong{display:block;font-size:22px;color:#86f4ce;margin-bottom:5px}\n#activity b{font-size:inherit;color:inherit}\n#activity .ex-tray button b{color:#183746}\n#activity .ex-tray button.filled b{color:#5c3d18}\n#activity .ex-tray button.filled{background:radial-gradient(ellipse,#fffdfa 40%,#f6e5c6)}\n#activity .ex-tray button{grid-template-rows:auto auto;justify-items:center;align-items:center}\n#activity .ex-tray canvas{height:clamp(41px,8.5dvh,78px);width:auto;max-width:100%;border-radius:0}\n#activity .ex-tray button:not(:disabled){cursor:pointer}\n#activity .ex-tray button:not(:disabled):hover{box-shadow:inset 0 0 0 3px #3b9883}\n#activityOpen:disabled{cursor:wait;opacity:.8}\n@media(max-height:480px) and (min-width:641px){body:has(#extra:not([hidden])) #activityOpen{top:113px}#activityOpen[data-area=gymnasium]{top:116px}}\n@media(max-width:640px) and (max-height:490px){#activityOpen[data-area=gymnasium]{top:158px}}\n')
document.head.append(style)
let handle=null
// Intercept only the new shortcut or an active dialog before old window handlers.
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>handle?.(e),true)
window.gusanActivities=(c,game)=>{
 const {id,T}=c,kit=meshKit(T)
 const dialog=el('dialog','ex-dialog'),body=el('div','ex-body'),head=el('h2'),sub=el('div','ex-sub',c.meta.name)
 dialog.id='activity';head.id='activityTitle';dialog.setAttribute('aria-labelledby',head.id)
 const exit=btn('×',()=>close(),'ex-close');exit.setAttribute('aria-label','활동 닫기')
 dialog.append(add(el('div','ex-head'),add(el('div'),sub,head),exit),body)
 const launch=btn('',start,'ex-launch'),tag=el('span','',title[id]);launch.id='activityOpen'
 launch.append(el('span','ex-key','Z'),tag);launch.dataset.area=id;launch.setAttribute('aria-keyshortcuts','Z')
 document.body.append(launch,dialog)
 const blocked=()=>game.music?.()||document.body.matches('.jumpMode,.projecting,.playing')||document.querySelector('dialog[open]:not(#activity)')||!document.querySelector('#book-panel')?.hidden||game.feature?.busy?.()
 let cancel=null,shortcuts=null,controller
 function clean(){if(cancel)cancel();cancel=shortcuts=null}
 function close(){
  clean()
  if(dialog.open)dialog.close()
  body.replaceChildren();game.clear();launch.blur()
 }
 function open(name,...children){
  clean();head.textContent=name;body.replaceChildren(...children)
  if(!dialog.open){game.clear();dialog.showModal()}
  dialog.scrollTop=0
 }
 function start(){
  if(dialog.open||blocked())return
  if(game.powers?.flying||game.gym?.busy()){c.tell('착지하거나 공이 돌아온 뒤에 눌러 주세요');return}
  game.clear();game.powers?.stop()
  controller.start()
 }
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.addEventListener('wheel',e=>e.stopPropagation())
 handle=e=>{
  if(dialog.open){
   e.stopImmediatePropagation()
   if(e.type==='keydown'&&e.code==='Escape'){e.preventDefault();close()}
   else if(e.type==='keydown'&&shortcuts)shortcuts(e)
   return
  }
  if(e.target.matches?.('input,textarea,select,[contenteditable]')||e.metaKey||e.ctrlKey||e.altKey||blocked())return
  if(e.code==='KeyZ'){
   e.preventDefault();e.stopImmediatePropagation()
   if(e.type==='keydown'&&!e.repeat)start()
  }else controller?.key?.(e)
 }
 const ui={kit,open,close,dialog,game,body,tag,
  cleanup:f=>cancel=f,hotkeys:f=>shortcuts=f,
  caption:text=>{if(text!==tag.textContent)tag.textContent=text}}
 const shoes=outfit(c,kit)
 controller=modules[id](c,ui,shoes)
 return {paused:()=>dialog.open,
  frame(dt,now){const hide=!!blocked();if(launch.hidden!==hide)launch.hidden=hide;controller.frame?.(dt,now)},
  reset(){if(dialog.open)close();controller.reset?.()}}
}

const styles=[['기본',0x555f73,0xe2ecf7],['민트 러너',0x10ac97,0x082751],['레드 하이탑',0xd53331,0xffcd47],['블루 스니커즈',0x3258c4,0xb1ffff],['라일락',0x9c64d4,0xffcaee]]
function outfit(c,k){
 // 발목에 맞춰 함께 움직이도록 발목 높이에 붙인다.
 const pair=[3,6].map(n=>{const ankle=k.group(c.groups[c.H+n]);ankle.position.z=-.4;ankle.userData.ankle=true;return k.group(ankle)})
 // 학생 발 크기에 맞춘다.
 for(const g of pair){g.scale.set(.44,.68,.8);g.position.z=.302}
 let current
 function wear(i){
  current=i
  const [,color,stripe]=styles[i]
  pair.forEach((g,j)=>{
   g.clear();if(!i)return
   k.ball(g,color,0,.049,-.363,.246,.37,.189)
   k.ball(g,0xf4f0df,0,.05,-.419,.252,.367,.071)
   k.cylinder(g,color,0,-.005,-.307,.218,i===2?.175:.1)
   k.cylinder(g,stripe,0,-.005,i===2?-.227:-.263,.222,.024)
   for(let q=0;q<3;q++)k.box(g,0xfffefe,0,.1+q*.03,-.277-q*.012,.116,.014,.012)
   for(const side of [-1,1])k.box(g,stripe,side*.119,.05,-.354,.012,.118,.031).rotation.x=.4
  })
 }
 wear(load('sneakers',0))
 return {get current(){return current},apply(i){wear(i);store('sneakers',i)}}
}
window.GusanKit={el,btn,add,line,hint,flex,store,load,stage,clamp,clock,range,choice,modules,styles,title}
})()
