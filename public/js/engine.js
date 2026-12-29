// 공통 엔진. 방 자료(window.GusanRoom)를 읽어 장면, 이동, 충돌, 카메라를 처리한다.
;async function start(){
const {id,rooms,data}=window.GusanRoom,cls=id==='classroom',custom=!cls&&id!=='clinic'
const {width:W,depth:D,spawn}=rooms[id], other=cls?'clinic':'classroom'
const [nodes,fixed,items,featureData={}]=data,T=THREE,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.055,74),plan=new T.OrthographicCamera(-5,5,5,-5,.1,60)
if(id==='sports_courts'){
 // 실내용으로 자동 생성한 벽 4개와 천장 제거
 nodes[2][4].splice(0,5);scene.background=new T.Color(0x94d6f6);cam.far=350;cam.updateProjectionMatrix();plan.far=160;plan.updateProjectionMatrix()
}
let ren
try{ren=new T.WebGLRenderer({antialias:true})}catch(e){$('hint').textContent='WebGL을 사용할 수 없어요. 다른 브라우저에서 열어 주세요.';throw e}
document.body.append(ren.domElement)
ren.setClearColor(0x193344)
T.Object3D.DEFAULT_UP.set(0,0,1);cam.up.set(0,0,1);plan.up.set(0,1,0)
function resize(){ren.setPixelRatio(Math.min(2.25,Math.max(devicePixelRatio,1.35),Math.max(1,Math.sqrt(4100000/(innerWidth*innerHeight)))));ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?78:62;cam.updateProjectionMatrix()}
onresize=resize;resize()
let sun=new T.DirectionalLight(0xfff0da,1.75);sun.position.set(3,-5,8);scene.add(sun,new T.HemisphereLight(0xfffcfa,0xc5ccde,1.94))
const groups=[],dummy=new T.Object3D(),shapes=[new T.BoxGeometry(),new T.SphereGeometry(.5,16,12)],mat=new T.MeshStandardMaterial({roughness:.84})
for(let [name,parent,pos,h,parts,tilt] of nodes){
 let g=new T.Group();groups.push(g);(groups[parent]||scene).add(g);g.position.set(...pos);g.rotation.z=h*Math.PI/180
 if(tilt){g.rotation.order="ZXY";g.rotation.x=tilt[0]*Math.PI/180;g.rotation.y=tilt[1]*Math.PI/180}
 if(cls&&name==='blade'){g.rotation.z=0;g.rotation.y=h*Math.PI/180}
 if(cls&&name==='fan'){
 g.rotation.order='ZXY';g.rotation.x=-.663
 for(let r of [.1,.16,.23]){let ring=new T.Mesh(new T.TorusGeometry(r,.004,5,32),new T.MeshStandardMaterial({color:0x8394a8}));ring.rotation.x=Math.PI/2;ring.position.y=-.064;g.add(ring)}
 }
 shapes.forEach((geo,k)=>{
 let list=parts.filter(p=>p[7]===k);if(list.length>1){const unique=new Map();for(const p of list)unique.set(p.slice(0,6).join(","),p);list=[...unique.values()]}if(!list.length)return
 let mesh=new T.InstancedMesh(geo,mat,list.length)
 list.forEach(([x,y,z,w,d,h,c],j)=>{dummy.position.set(x,y,z);dummy.scale.set(w,d,h);dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix);mesh.setColorAt(j,new T.Color('#'+c))});g.add(mesh)
 })
}
if(!custom){let tex=new T.TextureLoader().load(window.GusanRoom.texture);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy())
let floor=new T.Mesh(new T.PlaneGeometry(cls?8.1:W,D),new T.MeshBasicMaterial({map:tex}));floor.position.set(cls?4.05:W/2,D/2,0);scene.add(floor)}
let shadow=new T.Mesh(new T.CircleGeometry(.24,30),new T.MeshBasicMaterial({color:0x182636,transparent:true,opacity:.24}));scene.add(shadow)
const H=nodes.findIndex(n=>n[0]==='student'),hero=groups[H],buttons=[...document.querySelectorAll('nav button')],keys=new Set(),{sin,cos,max,min,hypot}=Math
// 공간 파일에 들어 있는 기본 학생과 공통 이동 관절을 사용한다.
let student=GusanStudent.dress(T,groups.slice(H,H+7),GusanStudent.saved())
{
  // 위쪽 막대에서 성별과 옷을 바로 바꾼다.
  const link=(text,change)=>{
    const a=document.createElement('button');a.type='button';a.className='wear';a.textContent=text
    a.onclick=()=>{const v=GusanStudent.saved();change(v);GusanStudent.save(v);student=GusanStudent.dress(T,groups.slice(H,H+7),v);tell(text==='가방'?(v.bag?'가방 메기':'가방 벗기'):GusanStudent.name(v));a.blur()}
    $('area').before(a)
  }
  link('남 · 여',v=>v.sex=v.sex==='m'?'f':'m')
  link('옷 바꾸기',v=>GusanStudent.next(v))
  link('머리 바꾸기',v=>GusanStudent.hair(v))
  link('모습 바꾸기',v=>GusanStudent.look(v))
  link('가방',v=>v.bag=v.bag===false)
}

let hdDistance=0,hdCut=true,hdView=-1,hdPos=new T.Vector3()
const hdShadow=document.createElement('canvas');hdShadow.width=hdShadow.height=128
const hdCtx=hdShadow.getContext('2d'),hdGrad=hdCtx.createRadialGradient(64,64,0,64,64,64)
hdGrad.addColorStop(0,'#fff');hdGrad.addColorStop(.44,'#ffffffae');hdGrad.addColorStop(1,'#ffffff00')
hdCtx.fillStyle=hdGrad;hdCtx.fillRect(0,0,128,128)
shadow.scale.set(1.12,.92,1);shadow.material.map=new T.CanvasTexture(hdShadow);shadow.material.depthWrite=false
shadow.material.polygonOffset=true;shadow.material.polygonOffsetFactor=-1;shadow.material.polygonOffsetUnits=-1
let x,y,z,v,face,yaw,pitch,mode,held,walls,zoom,jx=0,jy=0,run=false,msg='',until=0
let activity=null,roomFeature=null,seatFacing=0,orbitY;
let seat=null,stored=false,spin=false,angle=0,rot=0
if(!custom&&Object.hasOwn(rooms,other)){
 $('other').href=other+'.html'
 $('other').textContent=rooms[other].name+' 이동 ↗'
}else $('other').hidden=true
$('extra').hidden=!cls
document.title=rooms[id].name+' · 구산고'
function small(){return cls&&held&&['Pen','Book','Tissue'].includes(nodes[held][0])}
function sit(){
 if(seat){[x,y,z]=seat;seat=null;return tell('일어났어요')}
 if(held||z||v)return tell('빈손으로 바닥에서 시도하세요')
 let d=1.03,p
 for(let [i] of items)if(label(i)==='의자'){
 let a=groups[i].position,r=hypot(a.x-x,a.y-y)
 if(r<d&&clear(a.x,a.y,i)){d=r;p=a}}
 if(!p)return tell('의자에 가까이 가세요')
 seat=[x,y,z];x=p.x;y=p.y-.065;z=-.09;yaw=face=0;tell('F · 일어나기')
}
function phone(){
 if(held||seat||hypot(x-4.05,y-7.01)>1.23)return tell('빈손으로 교탁의 검은 가방에 가까이 가세요')
 stored=!stored;tell(stored?'휴대폰을 제출했어요':'휴대폰을 돌려받았어요')
}
function fan(){spin=!spin;tell(spin?'선풍기 켜짐':'선풍기 꺼짐')}
$('sit').onclick=sit;$('phone').onclick=phone;$('fan').onclick=fan
const fixtures=nodes.map(([name],i)=>({name,g:groups[i]})).filter(o=>['sliding door','rotor','fan'].includes(o.name))
function updateClass(dt,q){
 if(spin){angle+=dt*Math.PI/4;rot+=dt*Math.PI*3}
 let j=0
 for(let {name,g} of fixtures){
 if(cls&&name==='fan'){g.visible=mode<3;g.rotation.z=angle}
 else if(name==='rotor')g.rotation.y=rot
 else{let b=j<2?1.35:6.75;g.position.y=b+(j%2?1:-1)*.4125;g.visible=mode<3&&!(Math.abs(x-8.1)<1.25&&Math.abs(y-b)<1.57);j++}}
 groups[H+3].rotation.x=groups[H+6].rotation.x=seat?-Math.PI/2:0
 if(seat){groups[H+2].rotation.x=groups[H+5].rotation.x=Math.PI/2;groups[H+1].rotation.x=groups[H+4].rotation.x=.68}
 if(small())groups[H+1].rotation.x=-q
 $('sit').textContent=seat?'F 일어나기':'F 앉기'
 $('fan').classList.toggle('on',spin);$('phone').classList.toggle('on',stored)
}

function view(i){orbitY=undefined;mode=i;zoom=1;pitch=i===3?1.03:.19;if(i===4)yaw=0;groups[2].visible=i<3;groups[3].scale.z=i===4?.12:1;buttons.forEach((b,j)=>b.classList.toggle('on',j===i-1))}
function sync(){walls=fixed.slice();for(let [i,p,w,d,h] of items){
 roomFeature?.alignItem?.(groups[i],i===held)
 if(i!==held){let {x:a,y:b,z:c}=groups[i].position;walls.push([a-w/2,a+w/2,b-d/2,b+d/2,c+h,i])}
}}
function reset(){activity?.reset?.();powers?.stop();gymShots?.reset();roomFeature?.reset?.();[x,y]=spawn;seat=null;stored=spin=false;angle=rot=0;v=face=yaw=held=0;z=roomFeature?.floor?.(x,y)??0;if(id==='cafeteria')face=yaw=-Math.PI/2;run=false;$('runbtn').className='';view(2);for(let [i,p] of items){scene.add(groups[i]);groups[i].position.set(...p);groups[i].rotation.z=0}sync();tell('방향키 또는 드래그로 둘러보세요')}
function tell(s){msg=s;until=performance.now()+2200}
buttons.forEach((b,i)=>b.onclick=()=>{i===4?reset():view(i+1);b.blur()})
function hit(a,b,[l,r,u,t],rad=.162){return max(l-a,0,a-r)**2+max(u-b,0,b-t)**2<rad*rad}
function ground(a,b,r=.162){if(a<r||b<minY+r||a>W-r||b>D-r)return 3;let h=roomFeature?.elevation?.(a,b,r)??0;for(let w of walls)if(w[4]>h&&hit(a,b,w,r))h=w[4];return h}
function jump(){if(powers?.flying||document.body.matches('.jumpMode,.projecting,.playing'))return;if(roomFeature?.busy?.())return;if(!seat&&!v&&z<(roomFeature?.jumpLimit?.(x,y)??.99)-.01&&Math.abs(z-ground(x,y))<.001)v=4.45}
function clear(a,b,i){for(let j=1;j<=16;j++)if(walls.some(w=>w[5]!==i&&w[4]>z+1&&hit(x+(a-x)*j/16,y+(b-y)*j/16,w,.02)))return false;return true}
function near(){if(roomFeature?.candidate)return roomFeature.candidate();let n=0,m=1.18;for(let [i] of items){let p=groups[i].position,d=hypot(p.x-x,p.y-y)+(cls&&label(i)==="의자"?.16:0);if(d<m&&Math.abs(p.z-z)<1&&clear(p.x,p.y,i)){n=i;m=d}}return n}
function label(i){if(custom)return ({Tray:'식판',Chopsticks:'젓가락',Spoon:'숟가락',Phone:'휴대폰',Chair:'의자',Seat:'의자',Stool:'의자',Book:'책',Pen:'펜'})[nodes[i][0]]||nodes[i][0];if(cls)return ({Chair:'의자',Pen:'펜',Book:'책',Bag:'가방',Tissue:'휴지'})[nodes[i][0]];return i===5?'구급가방':i===6?'책':'의자'}
function useItem(){
 if(gymShots?.busy())return
 if(v||seat||roomFeature?.busy?.())return
 if(held&&roomFeature?.drop)return roomFeature.drop()
 if(!held){held=near();if(!held&&roomFeature?.use)return roomFeature.use();if(!held)return tell('옮길 물건에 가까이 가세요');sync();until=0;return}
 let [i,p,w,d]=items.find(k=>k[0]===held),ang=mode===1?yaw:face
 for(let dist of [.6,.46,.78,.93]){
 let a=x+sin(ang)*dist,b=y+cos(ang)*dist
 if(cls&&Math.abs(a-8.1)<w/2+.11||a<w/2||a>W-w/2||b<d/2||b>D-d/2||hit(x,y,[a-w/2,a+w/2,b-d/2,b+d/2])||!clear(a,b,-1))continue
 let hits=walls.filter(([l,r,u,t])=>a+w/2>l&&a-w/2<r&&b+d/2>u&&b-d/2<t)
 let h=0;if(hits.length){let [l,r,u,t,k]=hits[0];if(hits[0][5]||hits.length>1||label(i)==='의자'||k>.88||a-w/2<l||a+w/2>r||b-d/2<u||b+d/2>t)continue;h=k}
 groups[i].position.set(a,b,h);groups[i].rotation.z=0;held=0;sync();return tell('내려놓았어요')
 }tell('앞이 좁아요. 빈 곳을 향해 이동하세요')
}
onkeydown=e=>{if(e.target.matches?.('textarea,input')){if(e.code==='Escape'){roomFeature?.key?.(e.code);e.target.blur()}return}if(!document.getElementById('book-panel')?.hidden){keys.clear();if(e.code==='Escape')roomFeature?.key?.(e.code);return}if(id==="cafeteria"&&e.code==="Tab")e.preventDefault();if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.target.tagName==='BUTTON')e.target.blur();if(e.code==='Escape'){if(roomFeature?.key?.(e.code))return;if(!$('toRooms').hidden)location.href=$('toRooms').href;}if(cls)({KeyF:sit,KeyP:phone,KeyG:fan})[e.code]?.();else if(roomFeature?.key?.(e.code)){keys.delete(e.code);return;}if(e.code==='Space')jump();if(e.code==='KeyE')useItem();if(e.code==='KeyR')reset();if(/^Digit[1-4]$/.test(e.code))view(+e.code[5])}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();jx=jy=0}
$('use').onclick=useItem;$('hop').onpointerdown=jump;$('runbtn').onclick=()=>{$('runbtn').classList.toggle('on',run=!run)}
function drag(el,move,end){el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);let a=e.clientX,b=e.clientY;el.onpointermove=f=>{if(f.pointerId!==e.pointerId)return;move(f.clientX-a,f.clientY-b,f);a=f.clientX;b=f.clientY};el.onlostpointercapture=()=>{el.onpointermove=null;end?.()}}}
// 드래그와 방향키가 같은 범위에서 움직이도록 한다.
function tiltCamera(delta){
 const low=mode===3?(roomFeature?.minPitch??.12):mode===2?-1.18:-1.42
 pitch=max(low,min(mode===3?1.55:mode===2?1.14:1.45,pitch+delta))
}
drag(ren.domElement,(a,b)=>{if(mode!==4){yaw+=a*.007;tiltCamera(b*.006)}})
function stick(a,b){let k=max(1,hypot(a,b)/36);jx=a/k/36;jy=-b/k/36;$('joy').firstChild.style.transform='translate('+a/k+'px,'+b/k+'px)'}
drag($('joy'),(a,b,e)=>{let r=$('joy').getBoundingClientRect();stick(e.clientX-r.left-57,e.clientY-r.top-57)},()=>stick(0,0))
onwheel=e=>zoom=min(1.5,max(.52,zoom*Math.exp(e.deltaY*.001)))
const featureContext={
 sportMove(a,b){x=a;y=b;z=v=yaw=face=0;view(2)},
 sportAim(){return [yaw,keys.has('ShiftLeft')||keys.has('ShiftRight')||run]},
  T,scene,groups,nodes,items,fixed,featureData,id,meta:rooms[id],canvas:ren.domElement,
  hero, H, tell, label, sync, clear, take(i){held=i;sync()}, release(){held=0;sync()}, get state(){return {x,y,z,held,seat:!!seat,mode,face,v,yaw}},
  get camera(){return mode===4?plan:cam},
  position(i){return groups[i]?.getWorldPosition(new T.Vector3())},
  sitAt(p,heading=0,height=.45){
    if(seat){[x,y,z]=seat;seat=null;tell('일어났어요');return true}
    if((held&&!roomFeature?.canSitHolding?.(held))||Math.abs(v)>.01||Math.abs(z-(roomFeature?.floor?.(x,y)??0))>.1){tell('빈손으로 바닥에서 시도하세요');return false}
    if(!p||hypot(p.x-x,p.y-y)>1.45){tell('의자 가까이에서 시도하세요');return false}
    seat=[x,y,z];x=p.x;y=p.y;z=height-.54;yaw=face=seatFacing=heading;
    tell('F · 일어나기');return true
  },
  overview(heading,angle,scale,focusY){
    view(3);yaw=heading;pitch=angle;zoom=scale;orbitY=focusY
  },
  view, get group(){return groups[1]},
};
try{roomFeature=window.RoomFeatures?.attach(featureContext)||null}catch(e){console.warn('공간 기능 초기화 오류',e);tell('공간 기능을 불러오지 못했어요')}
// 부속 복도가 음수 Y 쪽에 있는 공간도 같은 원점과 실측 깊이를 유지한다.
const minY=roomFeature?.minY??0,viewDepth=D-minY,centerY=(minY+D)/2
// 음악실 연주 모드. 연주 중에는 탐방 위치와 카메라 상태를 보존한다.
function musicPanel(){
 let audio,out,noise,active='',oct=0
 const voices=new Map(),ui=document.createElement('section')
 ui.id='music-play'
 ui.innerHTML=`<style>
 #music-play{position:fixed;top:78px;left:14px;z-index:12;color:white;font:600 14px system-ui;display:flex;gap:5px;background:#112432f5;padding:6px;border-radius:16px}
 #music-play [hidden]{display:none!important}
 #music-play button{touch-action:none;-webkit-tap-highlight-color:transparent}
 #music-play button.selected{background:#86f2d4;color:#103044}
 body.playing #music-play{top:auto;left:50%;bottom:3vh;transform:translateX(-50%);width:min(96vw,760px);padding:12px;display:block;box-shadow:0 10px 36px #0005}
 body.playing :is(header,nav,footer,#joy,#actions,#hint,#room-tools){display:none!important}
 #music-play .row{display:flex;gap:5px;align-items:center}
 #music-play #closeMusic{margin-left:auto}
 #music-play #tones{position:relative;display:flex;height:clamp(110px,25vh,208px);margin-top:12px;gap:2px}
 #music-play #tones button{flex:1;min-width:0;background:linear-gradient(#e2e4ea,white);color:#243044;border-radius:4px 4px 9px 9px;box-shadow:inset 0 -6px #b3bdc8;display:flex;align-items:center;justify-content:end;flex-direction:column;gap:4px;padding:0 0 14px}
 #music-play #tones .sharp{position:absolute;top:0;width:8%;transform:translateX(-50%);height:60%;background:linear-gradient(#15212e,#314359);color:white;box-shadow:inset 0 -6px #070e18,0 4px 6px #0004}
 #music-play #tones.kit{display:grid;grid-template-columns:repeat(3,1fr);height:clamp(128px,29vh,240px);gap:7px}
 #music-play #tones.kit button{background:#33465b;color:white;box-shadow:inset 0 -5px #172838;justify-content:center;padding:0;border-radius:12px;border-top:3px solid #fead64}
 #music-play #tones.kit button:nth-child(n+4){border-color:#8cbaff}
 #music-play #tones button.hit{background:#83f3ce!important;color:#142434;transform-origin:top;box-shadow:inset 0 -3px #39b69a!important}
 #music-play small{opacity:.72;font-size:11px}
 #music-play #oct{margin-left:auto;display:flex;align-items:center;gap:7px}
 @media(max-width:640px){#music-play{top:108px;left:6px;font-size:12px}#music-play button{padding:8px}#music-play #oct{gap:3px}body.playing #music-play{padding:7px}}
 </style><div class="row"><button id="pianoBtn">피아노</button><button id="drumBtn">드럼</button></div>
 <div id="oct" hidden><button aria-label="한 옥타브 아래">−</button><span>C4</span><button aria-label="한 옥타브 위">＋</button></div>
 <button id="closeMusic" hidden>닫기</button><div id="tones" hidden></div>`
 document.body.append(ui)
 const piano=$('pianoBtn'),drum=$('drumBtn'),close=$('closeMusic'),tones=$('tones'),octave=$('oct')
 piano.parentNode.append(octave,close)
 const notes='AWSEDFTGYHUJK',pads='QWEASD'
 function init(){
   if(!audio){
     audio=new (window.AudioContext||window.webkitAudioContext)()
     out=audio.createDynamicsCompressor();out.connect(audio.destination)
     noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
     const a=noise.getChannelData(0)
     for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   }
   if(audio.state!=='running')audio.resume()
 }
 function stop(k){
   if(voices.has(k))recorder?.note(k,-1)
   const voice=voices.get(k)
   if(!voice)return
   voices.delete(k)
   if(![...voices.values()].some(v=>v.el===voice.el))voice.el.classList.remove('hit')
   if(voice.keys)voice.g.gain.setTargetAtTime(.0001,audio.currentTime,.058)
 }
 function silence(){
   for(const k of [...voices.keys()])stop(k)
   if(out){out.disconnect();out=audio.createDynamicsCompressor();out.connect(audio.destination)}
 }
 let recorder
 function strike(i,k){
   if(!active||i<0||voices.has(k))return
   recorder?.note(k,i)
   init()
   const el=tones.children[i],t=audio.currentTime,g=audio.createGain()
   g.connect(out);el.classList.add('hit')
   voices.set(k,{el,g,keys:active==='piano'})
   function layer(freq,level,duration,end=0,cut=0){
     const a=audio.createGain(),src=cut?audio.createBufferSource():audio.createOscillator()
     if(cut){
       src.buffer=noise
       const filter=audio.createBiquadFilter();filter.type='highpass';filter.frequency.value=cut
       src.connect(filter).connect(a)
     }else{
       src.frequency.value=freq
       if(end){src.frequency.setValueAtTime(freq,t);src.frequency.exponentialRampToValueAtTime(end,t+.078)}
       src.connect(a)
     }
     a.connect(g);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(level,t+.004)
     a.gain.exponentialRampToValueAtTime(.0001,t+duration)
     src.start(t);src.stop(t+duration+.01)
   }
   if(active==='piano'){
     const f=261.6256*2**(oct+i/12)
     ;[1,.55,.24,.13,.065,.04].forEach((s,j)=>layer(f*(j+1)*(1+.00014*j*j),.16*s,3.7/(1+j*.52)))
     layer(f*1.002,.075,3.6);layer(0,.014,.045,0,2300)
   }else{
     if(i===0)layer(0,.24,.105,0,7400)
     if(i===1){layer(0,.23,.91,0,4300);for(const f of [2830,3760,4541,5881])layer(f,.028,.63)}
     if(i===2)layer(0,.21,.43,0,6800)
     if(i===3){layer(158,.63,.74,46);layer(0,.13,.04,0,800)}
     if(i===4){layer(224,.28,.27,166);layer(0,.4,.32,0,1350)}
     if(i===5){layer(193,.43,.59,105);layer(302,.13,.34,194)}
   }
 }
 function select(which){
   recorder?.stop()
   if(which)powers?.stop();silence();active=which;keys.clear();jx=jy=0;run=false;$('runbtn').classList.remove('on')
   document.body.classList.toggle('playing',!!active)
   piano.classList.toggle('selected',which==='piano');drum.classList.toggle('selected',which==='drum')
   tones.hidden=close.hidden=!active;octave.hidden=which!=='piano'
   tones.replaceChildren()
   if(!active)return
   init()
   const kit=which==='drum',names=kit?['하이햇','크래시','오픈 햇','킥','스네어','탐']:['도','','레','','미','파','','솔','','라','','시','도']
   tones.classList.toggle('kit',kit)
   let whites=0
   names.forEach((n,i)=>{
     const b=document.createElement('button'),key=(kit?pads:notes)[i]
     if(!n){b.className='sharp';b.style.left=whites*12.5+'%'}else whites++
     b.innerHTML=n+'<small>'+key+'</small>'
     b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);strike(i,e.pointerId)}
     b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>stop(e.pointerId)
     b.oncontextmenu=e=>e.preventDefault()
     tones.append(b)
   })
 }
 piano.onclick=()=>select('piano');drum.onclick=()=>select('drum');close.onclick=()=>select('')
 octave.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{oct=max(-1,min(2,oct+(i?1:-1)));octave.children[1].textContent='C'+(4+oct)})
 function key(e){
   if(!active||e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='Escape'){e.stopImmediatePropagation();e.preventDefault();select('');return}
   if(!/^Key|^Digit|^Arrow|^Space/.test(e.code))return
   e.stopImmediatePropagation();e.preventDefault()
   if(e.type==='keyup')stop(e.code)
   else if(!e.repeat&&e.code.startsWith('Key'))strike((active==='piano'?notes:pads).indexOf(e.code.slice(3)),e.code)
 }
 window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true)
 window.addEventListener('blur',silence)
 document.addEventListener('visibilitychange',silence)
 recorder=window.gusanRecorder({ui,select,strike,stop,silence,get active(){return active},get oct(){return oct},set oct(n){oct=n;octave.children[1].textContent='C'+(n+4)}})
 return Object.assign(()=>!!active,{select})
}

const playingMusic=id==='music_room'?musicPanel():null
const gymShots=id==='gymnasium'?createGymShots():null
const powers=null // 예전 캐릭터의 특수 기술 자리. 학생 캐릭터는 쓰지 않는다.

function makeLongJump(){
 const X=19.09,line=8.896,startY=line-.16
 let state='',source=null,began=0,power=0,elapsed=0,duration=0,speed=0,best=0,count=0,heldVisible
 const root=document.createElement('div')
 root.id='lj'
 root.innerHTML=`<style>
 #lj{position:fixed;z-index:7;right:16px;top:84px}
 #lj button{color:#fff;background:#14293bfa;padding:13px 18px;border:1px solid #ffffff42;border-radius:15px;box-shadow:0 3px 12px #0002;-webkit-tap-highlight-color:transparent}
 #lj [hidden]{display:none!important}
 #lj #ljOpen{color:#92ffdc}
 body.jumpMode :is(#gym-basket,header,nav,footer,#joy,#actions,#hint,#room-tools){display:none!important}
 body.jumpMode #lj{inset:0;pointer-events:auto}
 #ljTop,#ljBar{position:absolute;display:flex;align-items:center;background:#102537f5;border-radius:18px;padding:10px 14px;gap:17px;box-shadow:0 4px 18px #0002}
 #ljTop{left:50%;transform:translateX(-50%);top:3vh;white-space:nowrap}
 #ljTop strong{font-size:20px;color:#99ffda}
 #ljTop span{color:#ffbc82}
 #lj #ljExit{background:#ffffff16;padding:10px}
 #ljBar{bottom:4vh;left:50%;transform:translateX(-50%);width:min(94vw,540px)}
 #ljBar section{flex:1;text-align:center}
 #lj #ljGo{background:#ff702e;color:#1c202b;min-width:106px;font-size:17px;padding:17px 10px;font-weight:800}
 #lj #ljGo:disabled{background:#768ea2}
 #ljTrack{position:relative;margin:12px 0 4px;background:linear-gradient(90deg,#526679 74%,#8fe0d0 74% 88%,#ffba74 88% 94%,#66ffa3 94%);border-radius:8px;height:12px}
 #ljTrack div{position:absolute;width:5px;height:20px;top:-4px;box-shadow:0 0 0 2px #15242f;border-radius:6px;background:white}
 @media(max-width:640px){#lj{top:111px;right:6px}#ljTop,#ljBar{font-size:11px;gap:8px;padding:8px}#ljTop strong{font-size:15px}#lj #ljGo{min-width:85px;font-size:14px}}
 @media(max-height:460px){#ljTop,#ljBar{padding:5px 10px;top:6px;font-size:12px}#ljBar{top:auto;bottom:6px}#lj #ljGo{padding:10px}}
 </style><button id="ljOpen">제자리멀리뛰기</button>
 <div id="ljTop" hidden><div>제자리멀리뛰기</div><strong id="ljScore">— cm</strong><span id="ljBest">최고 —</span><button id="ljExit">종료</button></div>
 <div id="ljBar" hidden><section><div id="ljText" role="status"></div><div id="ljTrack"><div></div></div></section><button id="ljGo">뛰기</button></div>`
 document.body.append(root)
 const open=$('ljOpen'),go=$('ljGo'),topBar=$('ljTop'),bottom=$('ljBar'),note=$('ljText'),score=$('ljScore'),record=$('ljBest'),needle=$('ljTrack').firstChild
 const side=new T.PerspectiveCamera(40,1,.05,48);side.up.set(0,0,1)
 function mark(color){
   const mesh=new T.Mesh(new T.BoxGeometry(.75,.036,.008),new T.MeshBasicMaterial({color}))
   scene.add(mesh);mesh.visible=false;return mesh
 }
 const maxJump=powers?.limit||0
 const runway=new T.Group()
 scene.add(runway);runway.visible=false
 let flashTime=0
 const bolts=new T.Group();runway.add(bolts);bolts.visible=false
 if(maxJump){
   topBar.firstElementChild.textContent='제멀 · '+maxJump+' m'
   const c=document.createElement('canvas');c.width=4096;c.height=192
   const ctx=c.getContext('2d'),length=21,px=c.width/length
   ctx.fillStyle='#102840';ctx.fillRect(0,0,c.width,c.height)
   ctx.translate(c.width,c.height);ctx.rotate(Math.PI);ctx.textAlign='center';ctx.font='bold 40px sans-serif'
   for(let n=0;n<210;n++){
     const a=c.width-n*px/10
     ctx.fillStyle=n/10===maxJump?'#ffba59':n%10===0?'#a3fff2':'#81a1be'
     let h=n%10===0?58:n%5===0?38:21
     ctx.fillRect(a-2,0,n%10?2:5,h);ctx.fillRect(a,192-h,n%10?2:5,h)
     if(n%10===0&&n>0)ctx.fillText(n/10+'m',a,111)
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
   tex.anisotropy=min(8,ren.capabilities.getMaxAnisotropy())
   const strip=new T.Mesh(new T.PlaneGeometry(length,.96),new T.MeshBasicMaterial({map:tex}))
   strip.rotation.z=Math.PI/2;strip.position.set(X,line+length/2,.023);runway.add(strip)
   if(powers.who==='thor'){
     const material=new T.MeshBasicMaterial({color:0xc1ffff,transparent:true,depthWrite:false})
     for(let j=0;j<9;j++){
       const path=[]
       for(let i=0;i<=8;i++)path.push(new T.Vector3(.13*sin(i*12+j),i*.24,(i%2?.27:.04)*Math.abs(sin(i*1.7+j))+.05))
       const bolt=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),16,.021,5,false),material)
       bolt.rotation.z=j*2*Math.PI/9;bolts.add(bolt)
     }
   }
 }
 function jumpFX(dt){
   if(!powers)return
   powers.burn(state==='air',elapsed)
   flashTime=max(0,flashTime-dt)
   bolts.visible=flashTime>0
   if(bolts.visible){
     const opacity=flashTime/.46
     bolts.scale.setScalar(1.2-opacity)
     bolts.children[0].material.opacity=opacity
   }
 }

 const landing=mark(0x52ffbe),bestLine=mark(0xffac48)
 function ready(){
   flashTime=0;bolts.visible=false;state='ready';source=null;power=0;needle.style.left='0%';landing.visible=false
   go.disabled=false;go.textContent='뛰기';score.textContent='— cm'
   note.textContent='꾹 누르고 오른쪽 초록색에서 놓기'
 }
 function toggle(on){
   keys.clear();jx=jy=0;run=false;$('runbtn').classList.remove('on')
   powers?.stop();runway.visible=on&&!!maxJump
   document.body.classList.toggle('jumpMode',on)
   open.hidden=on;topBar.hidden=bottom.hidden=!on
   if(on){
     if(held){heldVisible=groups[held].visible;groups[held].visible=false}
     groups[2].visible=true;groups[3].scale.z=1;hero.visible=true;bestLine.visible=best>0
     ready()
   }else{
     if(held)groups[held].visible=heldVisible
     state='';source=null;landing.visible=bestLine.visible=false
     groups[2].visible=mode<3;groups[3].scale.z=mode===4?.12:1
     for(let i=1;i<=6;i++)groups[H+i].rotation.x=0
     hdView=-1;until=0
   }
 }
 function enter(){
   if(state||gymShots?.busy()||v||powers?.flying)return tell('착지하거나 공이 돌아오면 시작하세요')
   for(let i=0;i<=max(32,maxJump*10+3);i++)if(ground(X,startY+i*.1,.2)>.03)return tell('매트 위 물건을 먼저 옮겨 주세요')
   toggle(true)
 }
 function gauge(time){
   const t=max(0,time-began)/970%2
   return 1-Math.abs(1-t)
 }
 function press(k,time){
   if(state==='result')ready()
   if(state!=='ready')return
   source=k;began=time;state='charge';note.textContent='초록색에서 손을 떼세요'
 }
 function release(k,time){
   if(source!==k||state!=='charge')return
   power=gauge(time);source=null;state='air';elapsed=0
   duration=.43+.28*power;speed=1.75+2.47*power
   if(maxJump){
     const distance=.52+(maxJump-.52)*Math.pow(min(1,power/.96),1.38)
     duration=.47+.49*Math.sqrt(distance/20)
     speed=(distance+.24)/duration
   }
   needle.style.left=power*99+'%';go.disabled=true;go.textContent='점프 중';note.textContent='착지 거리 측정 중'
 }
 function render(dt){
   if(!state)return false
   let py=startY,pz=maxJump?.032:.016,arm=0,leg=0,knee=0
   if(state==='charge'){
     power=gauge(performance.now());needle.style.left=power*99+'%'
     arm=-1.2*power;leg=.85*power;knee=-1.65*power
     pz-=.26*power*power
   }
   if(state==='air'||state==='result'){
     elapsed+=dt
     const t=min(duration,elapsed),f=t/duration
     py+=speed*t;pz+=4.905*t*(duration-t)
     const tuck=Math.sin(Math.PI*f)
     leg=.86*tuck;knee=-1.16*tuck;arm=powers?.who==='iron'?-.8*tuck:2.48*tuck
     if(state==='air'&&elapsed>=duration){
       state='result';count++
       const heel=py-.08,cm=maxJump?Math.round(100*(heel-line)):Math.floor(100*(heel-line)),improved=cm>best
       if(powers?.who==='thor'){flashTime=.46;bolts.position.set(X,py,.08)}
       landing.position.set(X,heel,.036);landing.visible=true
       if(improved){best=cm;bestLine.position.set(X,heel,.033);bestLine.visible=true}
       score.textContent=cm+' cm';record.textContent='최고 '+best+' cm'
       note.textContent=count+'회 · '+(improved?'최고 기록!':'착지 완료')+'  다시 꾹 눌러 도전'
       go.disabled=false;go.textContent='다시 뛰기'
     }
   }
   student.pose(false);hero.position.set(X,py,pz);hero.rotation.z=0
   shadow.position.set(X,py,.029)
   for(const i of [1,4]){groups[H+i].rotation.x=arm;groups[H+i+1].rotation.x=leg;groups[H+i+2].rotation.x=knee}
   jumpFX(dt)
   side.aspect=innerWidth/innerHeight
   const focus=maxJump?py+min(.58,side.aspect*.44):side.aspect<1?py+.12:line+1.27
   const dist=min(6,max(4.3,5.7/side.aspect))
   side.position.set(X-dist,focus-.44,2.35);side.lookAt(X,focus,maxJump?1.03+max(0,pz)*.52:.86)
   side.updateProjectionMatrix();ren.render(scene,side);return true
 }
 open.onclick=enter;$('ljExit').onclick=()=>toggle(false)
 go.onpointerdown=e=>{if(e.button===0){e.preventDefault();go.setPointerCapture(e.pointerId);press(e.pointerId,e.timeStamp)}}
 go.onpointerup=e=>release(e.pointerId,e.timeStamp)
 go.onpointercancel=go.onlostpointercapture=e=>{if(source===e.pointerId)ready()}
 go.oncontextmenu=e=>e.preventDefault()
 window.addEventListener('blur',()=>{if(state==='charge')ready()})
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||(!state&&e.code!=='KeyJ'))return
   e.preventDefault();e.stopImmediatePropagation()
   if(e.repeat)return
   if(type==='keyup'){if(e.code==='Space')release('space',e.timeStamp);return}
   if(e.code==='Escape'&&state)toggle(false)
   else if(e.code==='KeyJ'&&!state)enter()
   else if(e.code==='Space')press('space',e.timeStamp)
 },true)
 return render
}
function createStageScreen(){
 const panel=document.createElement('section')
 panel.innerHTML=`<style>
 #stageOpen,#stageDesk{position:fixed;z-index:8;background:#112432f5;color:#a0ffe0;box-shadow:0 4px 16px #0003;border:1px solid #ffffff35;border-radius:15px}
 #stageOpen{right:16px;top:142px;padding:12px 18px}
 #stageDesk{bottom:max(3vh,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);padding:9px;display:flex;gap:6px;align-items:center;white-space:nowrap}
 #stageDesk[hidden],body.jumpMode #stageOpen,body.projecting :is(#stageOpen,header,nav,footer,#gym-basket,#lj,#actions,#joy,#hint,#room-tools){display:none!important}
 #stageDesk button{font-size:14px;padding:12px}
 #stageDesk button:disabled{opacity:.45}
 #stageDesk #stagePhoto{background:#89f6cf;color:#102d36}
 #stageDesk #stageRoll{background:#ffb366;color:#362416}
 #stageInfo{position:absolute;bottom:calc(100% + 9px);left:50%;transform:translateX(-50%);background:#112432eb;padding:7px 12px;border-radius:10px}
 #stageInfo:empty{display:none}
 @media(max-width:640px){#stageOpen{top:111px;right:164px;padding:13px 11px}#stageDesk{padding:5px;gap:3px}#stageDesk button{font-size:12px;padding:11px 7px}}
 @media(max-height:480px){#stageDesk{bottom:3px;padding:4px}#stageDesk button{padding:7px;font-size:12px}}
 </style>
 <button id="stageOpen">무대 스크린</button>
 <div id="stageDesk" hidden>
 <span id="stageInfo" role="status"></span>
 <button id="stageRoll">내리기 ↓</button><button id="stagePhoto">사진 선택</button>
 <button id="stageClear" disabled>사진 지우기</button><button id="stageClose">돌아가기</button>
 <input type="file" id="stageFile" accept="image/*" hidden></div>`
 document.body.append(panel)
 const desk=$('stageDesk'),roll=$('stageRoll'),file=$('stageFile'),clearPhoto=$('stageClear'),info=$('stageInfo')
 const mid=22.33,top=5.27,width=7.36,height=width*9/16
 const group=new T.Group();scene.add(group)
 const metal=new T.MeshStandardMaterial({color:0x242931})
 function rail(w,h,z){
   const o=new T.Mesh(new T.BoxGeometry(.16,w,h),metal)
   o.position.set(20.47,mid,z);group.add(o);return o
 }
 rail(width+.38,.2,top+.1)
 const bottom=rail(width+.09,.073,top)
 const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 function paint(img){
   ctx.fillStyle=img?'#10141a':'#f5f4ed';ctx.fillRect(0,0,1920,1080)
   if(img){
     const k=Math.min(1920/img.naturalWidth,1080/img.naturalHeight)
     const w=k*img.naturalWidth,h=k*img.naturalHeight
     ctx.drawImage(img,(1920-w)/2,(1080-h)/2,w,h)
   }
   texture.needsUpdate=true
   clearPhoto.disabled=!img
   $('stagePhoto').textContent=img?'사진 변경':'사진 선택'
 }
 paint(null)
 const sheet=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}))
 sheet.rotation.order='ZXY';sheet.rotation.set(Math.PI/2,0,-Math.PI/2)
 sheet.position.set(20.47,mid,top);sheet.visible=false;group.add(sheet)
 const eye=new T.PerspectiveCamera(45,1,.05,75);eye.up.set(0,0,1)
 let target=0,travel=0,serial=0
 function setTarget(n){target=n;roll.textContent=n?'올리기 ↑':'내리기 ↓'}
 roll.onclick=()=>setTarget(1-target)
 $('stagePhoto').onclick=()=>file.click()
 clearPhoto.onclick=()=>{serial++;paint(null);info.textContent=''}
 file.onchange=async()=>{
   const picked=file.files[0];file.value=''
   if(!picked)return
   if(!picked.type.startsWith('image/')||picked.type.includes('svg')){info.textContent='JPG 또는 PNG 사진을 선택해 줘';return}
   const n=++serial,url=URL.createObjectURL(picked)
   info.textContent='사진 불러오는 중…'
   try{
     const img=new Image();img.src=url;await img.decode()
     if(n!==serial)return
     paint(img);setTarget(1);info.textContent=''
   }catch{if(n===serial)info.textContent='사진을 열 수 없어. JPG나 PNG로 다시 선택해 줘'}
   finally{URL.revokeObjectURL(url)}
 }
 function show(on){
   keys.clear();jx=jy=0;run=false;$('runbtn').classList.remove('on')
   if(on)powers?.stop();desk.hidden=!on;document.body.classList.toggle('projecting',on)
   groups[2].visible=on||mode<3;groups[3].scale.z=!on&&mode===4?.12:1
   hero.visible=!on&&mode!==1;shadow.visible=!on
   if(held)groups[held].visible=!on
   if(!on){hdView=-1;until=0}
 }
 $('stageOpen').onclick=()=>{if(gymShots?.busy())return tell('슛이 끝나면 다시 눌러 줘');show(true)}
 $('stageClose').onclick=()=>show(false)
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
   if(desk.hidden||e.ctrlKey||e.metaKey||e.altKey)return
   e.stopImmediatePropagation()
   if(type==='keydown'&&e.code==='Escape'){e.preventDefault();show(false)}
 },true)
 return dt=>{
   travel+=Math.sign(target-travel)*Math.min(Math.abs(target-travel),Math.max(0,dt)/1.85)
   const f=travel*travel*(3-2*travel)
   sheet.visible=f>.0001;sheet.scale.y=f;sheet.position.z=top-height*f/2
   texture.repeat.y=f;bottom.position.z=top-height*f
   group.visible=!desk.hidden||mode<3
   if(desk.hidden)return false
   eye.aspect=innerWidth/innerHeight
   eye.fov=2*Math.atan(Math.max(3.94,4.3/eye.aspect)/8.6)*180/Math.PI
   eye.position.set(11.87,mid,2.75);eye.lookAt(20.47,mid,innerHeight<480?2.45:2.81)
   eye.updateProjectionMatrix();ren.render(scene,eye);return true
 }
}
const stageScreen=id==='gymnasium'?createStageScreen():null

const longJump=id==='gymnasium'?makeLongJump():null

function walkable(a,b){
 const h=ground(a,b)
 if(powers?.flying&&(a<.17||a>W-.17||b<minY+.17||b>D-.17||h>=1.38||z>powers.ceiling(a,b)+.02))return false
 if(h>z+.00001 && !(v<=0 && h-z<.17 && roomFeature?.step?.(a,b,h)))return false
 return !roomFeature?.ceiling || max(z,h)+1.41<roomFeature.ceiling(a,b)
}
activity=window.gusanActivities(featureContext,{
 feature:roomFeature, gym:gymShots, music:playingMusic, powers,
 clear(){keys.clear();jx=jy=0;stick(0,0);run=false;$('runbtn').className=''},
 place(a,b,dir=0){
   seat=null;x=a;y=b;z=ground(a,b);yaw=face=dir;v=0;view(2);hdView=-1
 },
 stand(){if(seat)featureContext.sitAt(null)},
 ground
})
reset()
// 탭을 유지하는 동안 각 공간의 위치와 물건을 따로 보관한다.
const slot='gusan-team-'+id+'-'+nodes.length+(roomFeature?.layoutKey??'')
onpagehide=()=>{
 try{sessionStorage.setItem(slot,JSON.stringify({x,y,z:powers?.flying?ground(x,y):z,v:powers?.flying?0:v,face,yaw,pitch,mode,held,seat,seatFacing,stored,spin,angle,rot,zoom,orbitY,points:items.map(([i])=>groups[i].position.toArray())}))}catch{}
}
try{
 const old=id==="cafeteria"?null:JSON.parse(sessionStorage.getItem(slot))
 if(old&&old.points.length===items.length){
 view(old.mode)
 ;({x,y,z,v,face,yaw,pitch,held,seat,seatFacing,stored,spin,angle,rot,zoom,orbitY}=old)
 items.forEach(([i],j)=>groups[i].position.fromArray(old.points[j]))
 sync();tell('이전 위치에서 이어서 탐방해요')
 }
}catch{reset()}

let last=performance.now()
let oldFace=0,turn=0
function frame(now){
 if(activity?.paused()){last=now;requestAnimationFrame(frame);return}
 if(playingMusic?.()){last=now;requestAnimationFrame(frame);return}
 const oldX=x,oldY=y
 let dt=min(.05,(now-last)/1000);last=now
 if(stageScreen?.(dt))return requestAnimationFrame(frame)
 if(longJump?.(dt))return requestAnimationFrame(frame)
 powers?.input(dt)
 if(mode!==4){
   yaw+=dt*2.1*(keys.has('ArrowRight')-keys.has('ArrowLeft'))
   const tilt=keys.has('ArrowDown')-keys.has('ArrowUp')
   if(tilt)tiltCamera(dt*1.25*tilt)
 }
 let a=jx+keys.has('KeyD')-keys.has('KeyA'),b=jy+keys.has('KeyW')-keys.has('KeyS'),s=sin(yaw),c=cos(yaw),speed=(run||keys.has('ShiftLeft')||keys.has('ShiftRight')?4.00*(powers?.who==='cap'?1.4:1):2.10)/max(1,hypot(a,b)),dx=(a*c+b*s)*speed,dy=(b*c-a*s)*speed
 if(powers?.thrust){const flySpeed=5.8/max(1,hypot(a,b));dx=(a*c+b*s)*flySpeed;dy=(b*c-a*s)*flySpeed}
 if(roomFeature?.busy?.()){dx=dy=0}
 roomFeature?.beforeMove?.(dt)
 if(!seat){if(mode===1)face=yaw;else if(dx||dy)face=Math.atan2(dx,dy)
 let count=max(1,Math.ceil(dt*150)),t=dt/count
 for(let j=0;j<count;j++){
   // 경사면을 걷는 동안 발이 바닥을 따라간다. 계단을 내려가거나 점프할 때는 중력을 적용한다.
   const onFloor=!powers?.flying && roomFeature?.floor && !v && Math.abs(z-roomFeature.floor(x,y))<.00001
   if(walkable(x+dx*t,y))x+=dx*t
   if(walkable(x,y+dy*t))y+=dy*t
   const h=ground(x,y)
   if(onFloor && Math.abs(h-roomFeature.floor(x,y))<.00001)z=h
   if(powers?.vertical(t,h))continue
   const cap=roomFeature?.jumpLimit?.(x,y)??.99
   v-=9.81*t;z+=v*t
   if(z<=h){z=h;v=0}else if(z>cap){z=max(h,cap);v=0}
   if(cls&&Math.abs(x-8.1)<.22&&z>.71){z=.71;v=0}
 }
 }else {dx=dy=0;face=cls?0:seatFacing}
 // 충돌 처리 후 실제 보행 거리로 팔과 다리를 교차시킨다.
 const travelled=hypot(x-oldX,y-oldY)
 const pace=dt>0&&!seat?min(6,travelled/dt):0,q=0
 hero.position.set(x,y,z);if(held||seat||mode!==2||hdView!==mode||hdPos.distanceToSquared(hero.position)>1)hero.rotation.z=-face
 else hero.rotation.z+=Math.atan2(sin(-face-hero.rotation.z),cos(-face-hero.rotation.z))*(1-Math.exp(-19*dt));hero.visible=mode!==1
 groups[H+1].rotation.x=groups[H+4].rotation.x=held?.95:0;groups[H+2].rotation.x=groups[H+5].rotation.x=0
 student.pose(!!seat)
 // 앉은키를 의자 높이에 맞춘다.
 if(seat)hero.position.z-=student.hip-.70
 if(cls)updateClass(dt,q)
 else if(roomFeature){
  groups[H+3].rotation.x=groups[H+6].rotation.x=seat?-Math.PI/2:0
  if(seat){groups[H+2].rotation.x=groups[H+5].rotation.x=Math.PI/2;groups[H+1].rotation.x=groups[H+4].rotation.x=.68}
  roomFeature.update?.(dt,now)
 } if(dt>0){const d=-hero.rotation.z-oldFace;turn=Math.atan2(sin(d),cos(d))/dt;oldFace=-hero.rotation.z}
 student.walk({dt,dist:seat?0:travelled,pace,turn,vz:v,air:!!v,seat:!!seat,held:!!held})

 shadow.position.set(x,y,ground(x,y)+.009)
 if(roomFeature?.tilt)shadow.rotation.x=shadow.position.z<roomFeature.floor(x,y)+.012?roomFeature.tilt(y):0
 if(held){let g=groups[held];g.position.set(x+.34*sin(face),y+.34*cos(face),z+(label(held)==='의자'?.24:.69));g.rotation.z=-face;if(small()){g.position.x+=.19*cos(face);g.position.y-=.19*sin(face);g.position.z=z+.805}}
 roomFeature?.after?.(dt)
 activity?.frame(dt,now)
 let ratio=cam.aspect
 if(mode===4){let h=max(viewDepth/2+.48,(W/2+.48)/ratio)*zoom;Object.assign(plan,{left:-h*ratio,right:h*ratio,top:h,bottom:-h});plan.position.set(W/2,centerY,16);plan.updateProjectionMatrix()}
 else if(mode===3){
   const focusY=orbitY??centerY
   const r=(custom?1.15*hypot(W,viewDepth):cls?13:11.6)*zoom*max(1,1/ratio)
   cam.position.set(W/2-s*r*cos(pitch),focusY-c*r*cos(pitch),.6+r*sin(pitch))
   cam.lookAt(W/2,focusY,.6)
 }
 else{
 // 시선 각도에 따라 호를 그리며 이동하고, 천장과 바닥 앞에서 멈춘다.
 const flying=powers?.flying,eye=z+(flying?.62:1.16),angle=pitch+(flying?.10:.20)
 const horizontal=cos(angle),vertical=sin(angle)
 let r=0
 if(mode===2)for(let i=.04;i<=3.14*zoom;i+=.04){
   const u=x-s*i*horizontal,w=y-c*i*horizontal,h=eye+vertical*i
   if(powers?.cameraBlocked(u,w,h)||h>(roomFeature?.ceiling?.(u,w)||rooms[id].height||2.8)-.21||ground(u,w,.115)>h-.12)break
   r=i
 }
 // 장애물 접근 시 즉시 당기고 멀어질 때만 완만하게 복귀
 const snap=hdView!==mode||hdPos.distanceToSquared(hero.position)>1
 hdDistance=snap?r:Math.min(r,hdDistance+(r-hdDistance)*(1-Math.exp(-11*dt)))
 r=hdDistance;hdCut=snap?r<.55:r<(hdCut?.62:.50)
 if(hdCut){hero.visible=false;{const e=z+(seat?1.12:student.eye);cam.position.set(x,y,e);cam.lookAt(x+s,y+c,e-Math.tan(pitch))}}
 else{cam.position.set(x-s*r*horizontal,y-c*r*horizontal,eye+vertical*r);cam.lookAt(x,y,eye)}
 }
 $('area').textContent=custom?rooms[id].name:cls?(x>8.1?'복도':rooms[id].name)+(stored?' · 제출됨':''):x>6.14?(y>4.73?'휴게실 A':y>1.43?'휴게실 B':'인바디'):x<2.3&&y>5.13?'창고':x>2.51&&x<5.31&&y>5.23?'사무실':'진료 공간'
 let n=seat?0:held||near(),hint=$('hint');$('use').textContent=held?'놓기':'집기';hint.textContent=now<until?msg:n?'E · '+label(n)+(held?' 놓기':' 집기'):'';hint.style.display=hint.textContent?'flex':'none'
 gymShots?.frame(dt,now,hint)
 powers?.update(dt)
 hdPos.copy(hero.position);hdView=mode
 ren.render(scene,mode===4?plan:cam);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// 체육관 전용. 기존 농구공 그룹을 그대로 움직여서 공이 중복 생성되지 않는다.
function createGymShots(){
 const item=items.find(([i])=>/농구공|basketball/i.test(label(i))) ||
   items.find(([,p,w,d])=>Math.abs(p[0]-4.63)<.03&&Math.abs(p[1]-10.86)<.03&&Math.abs(w-.238)<.01&&Math.abs(d-.238)<.01)
 if(!item)return null
 const [index,home,diameter]=item,ball=groups[index],r=diameter/2
 const V=T.Vector3,G=9.81,rimZ=3.05,rimR=.225,clamp=(n,lo,hi)=>max(lo,min(n,hi))
 // gymnasium.json 기준. 코트 좌우의 림과 백보드 좌표는 미터 단위.
 const hoops=[new V(1.29,10.86,rimZ),new V(18.41,10.86,rimZ)]
 const boards=hoops.map((h,i)=>{
   const a=h.x+(i ? .388 : -.388)
   return [a-.029,a+.029,h.y-.90,h.y+.90,2.853,3.97]
 })
 const solids=fixed.map(([l,u,b,t,h])=>[l,u,b,t,0,h])
 const contact=new V(),offset=new V()
 let shot=null,charge=null,hadBall=false,score=0,made=0,attempts=0,streak=0,tilt=0
 const target=()=>hoops[+(x>9.85)]
 const distance=()=>hypot(target().x-x,target().y-y)
 const heading=()=>Math.atan2(target().x-x,target().y-y)
 const valid=()=>distance()>=1.85&&distance()<=9.5&&y>6.3&&x>1.45&&x<18.25&&z<1.2
 // 웹용 JSON의 작은 점으로 된 선을 근접 시점에서도 매끈하게 보이도록 연결한다.
 const skin=new T.Mesh(new T.SphereGeometry(r-.0006,40,28),new T.MeshStandardMaterial({color:0xec711f,roughness:.73}))
 skin.position.z=r
 const rubber=new T.MeshStandardMaterial({color:0x292023})
 for(let j=0;j<4;j++){
   const pts=[]
   for(let i=0;i<80;i++){
     const a=i*Math.PI/40,u=cos(a),w=sin(a)
     const pt=j===0?new V(u,w,0):j===1?new V(u,0,w):new V(u,(j===2?-1:1)*(.55+1.29*u*u),w)
     pts.push(pt.setLength(r-.0015))
   }
   skin.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),96,.0033,6,true),rubber))
 }
 for(const part of ball.children)if(part.isInstancedMesh)part.visible=false
 skin.rotation.set(.24,.31,.16)
 ball.add(skin)
 const panel=document.createElement('div')
 panel.id='gym-basket'
 panel.innerHTML=`
 <style>
 #gym-basket{font:600 14px system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
 #gym-score button{pointer-events:auto;color:#b1ffe0;font-size:12px;padding:9px 10px;background:#205047}
 #gym-score:has(button:not([hidden])){padding:5px 6px 5px 11px}
 #gym-basket [hidden]{display:none!important}
 #gym-score,#gym-pad,#gym-power{position:fixed;z-index:4}
 #gym-score,#gym-power,#gym-pad button{background:#112432f2;border-radius:16px;box-shadow:0 4px 14px #10223435;border:1px solid #ffffff28}
 #gym-score{left:16px;top:80px;padding:9px 13px;display:flex;align-items:center;gap:10px;pointer-events:none;font-variant-numeric:tabular-nums}
 #gym-score svg{width:26px;height:26px;color:#ff9756}
 #gym-score strong{color:#fff;font-size:17px}
 #gym-score span{color:#c7d8e5;font-size:12px}
 #gym-score small{border-left:1px solid #ffffff45;padding-left:10px;color:#96fad6;font-size:12px}
 #gym-pad{right:max(22px,env(safe-area-inset-right));bottom:max(34px,env(safe-area-inset-bottom));display:grid;justify-items:center;gap:10px}
 #gym-pad button{font-weight:750;white-space:nowrap;line-height:1.2;padding:10px 15px;min-height:40px}
 #gym-pad #gym-fire{width:92px;height:92px;border-radius:50%;background:linear-gradient(145deg,#ff893e,#e7450a);font-size:18px;border:2px solid #fff7e3;box-shadow:inset 0 0 0 3px #ffffff30,0 4px 0 #973510,0 5px 16px #2224;padding:0}
 #gym-pad #gym-fire.charging{transform:translateY(3px);background:#de470e}
 #gym-pad #gym-fire:disabled{background:#163244dc;box-shadow:none;font-size:14px}
 #gym-power{left:50%;bottom:134px;transform:translateX(-50%);width:min(306px,46vw);padding:10px 16px 14px;text-align:center;pointer-events:none;font-size:13px}
 #gym-power div{height:9px;border-radius:5px;margin-top:9px;background:linear-gradient(90deg,#516374 56%,#6effb7 56% 72%,#516374 72%);position:relative}
 #gym-power em{position:absolute;top:-4px;width:5px;height:17px;transform:translateX(-50%);background:white;box-shadow:0 0 0 2px #163344;border-radius:4px}
 @media(pointer:coarse),(max-width:760px){
 #gym-pad{right:132px;bottom:25px}#gym-score{left:8px;top:62px}#gym-power{bottom:172px}
 }
 @media(max-width:760px){
 #gym-pad{right:106px}#gym-pad #gym-fire{width:77px;height:77px;font-size:16px}
 #gym-pad button{font-size:13px;padding:9px 10px}
 }
 @media(max-width:640px){
 #gym-score{top:111px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:6px 9px;gap:6px}
 #gym-score svg{width:20px;height:20px}#gym-score strong{font-size:14px}#gym-score span,#gym-score small{font-size:11px}
 #gym-power{bottom:172px;width:72vw}
 }
 @media(max-width:385px){#gym-score svg{display:none}#gym-score button{font-size:11px;padding:7px}#gym-score:has(button:not([hidden])){padding:5px 6px}}
 @media(max-width:345px){#gym-pad{right:98px}#gym-pad #gym-fire{width:68px;height:68px;font-size:14px}}
 @media(max-height:480px){#gym-power{bottom:48px;width:32vw;font-size:11px}#gym-score{padding:5px 9px}}
 </style>
 <div id="gym-score" role="status">
 <svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><g transform="rotate(-22 16 16)"><circle cx="16" cy="16" r="14"/><path d="M2 16h28M16 2v28M6 6Q16 16 6 26M26 6Q16 16 26 26"/></g></svg>
 <strong>0점</strong><span></span><small></small><button id="gym-range" hidden>3점 위치</button></div>
 <div id="gym-power" hidden>초록색에서 놓기<div><em></em></div></div>
 <div id="gym-pad"><button id="gym-aim" hidden>조준</button><button id="gym-fire">공 받기</button></div>`
 document.body.append(panel)
 const pad=$('gym-pad'),fire=$('gym-fire'),aim=$('gym-aim'),power=$('gym-power')
 const jumpTo=$('gym-range'),meter=power.querySelector('em'),board=$('gym-score'),points=board.querySelector('strong'),stats=board.querySelector('span'),range=board.querySelector('small')
 const shade=new T.Mesh(new T.CircleGeometry(.165,24),new T.MeshBasicMaterial({color:0x102436,transparent:true,opacity:.28,depthWrite:false}))
 shade.visible=false;scene.add(shade)
 function text(el,s){if(el.textContent!==s)el.textContent=s}
 function hud(){
   const has=held===index
   pad.hidden=!!held&&!has
   aim.hidden=jumpTo.hidden=!has||!!shot
   text(jumpTo,distance()>=6.75&&valid()?'2점 위치':'3점 위치')
   fire.disabled=!!shot
   text(fire,shot?'슛 중':!has?'공 받기':valid()?'슛':'슛 위치')
   text(points,score+'점')
   text(stats,'성공 '+made+' / '+attempts+(streak>1?' · '+streak+'연속':''))
   const d=shot?shot.dist:distance()
   text(range,has?(shot||valid()?(Math.floor(d*100)/100).toFixed(2)+' m · '+(d>=6.75?'3점':'2점'):'코트로 이동'):'농구 연습')
 }
 function cancel(){
   charge=null;power.hidden=true;fire.classList.remove('charging')
 }
 function look(){
   if(shot||held!==index)return
   if(mode>2)view(2)
   yaw=face=heading();pitch=mode===1?-.23:-.14
   hdView=-1
 }
 function spot(far=false){
   if(shot||charge||held!==index)return
   const sign=x>9.85?-1:1,h=target()
   for(const [dx,dy] of far?[[6.85,-1.71],[6.92,-1.15],[7.25,-1.6],[7.1,-2.2],[6.98,-2.7]]:[[3.34,0],[4.1,.7],[4.5,-1.4],[4.9,1.4],[5.5,0]]){
     const a=h.x+sign*dx,b=h.y+dy
     if(ground(a,b)===0){x=a;y=b;z=v=0;look();return}
   }
   tell('코트의 빈 곳으로 이동해 주세요')
 }
 function receive(){
   if(held||seat||shot)return
   held=index;sync();hadBall=true
   look();hud();tell(valid()?'슛을 톡 누르거나 길게 눌러 힘 조절':'슛 위치 버튼으로 골대 앞으로 이동')
 }
 function strength(seconds){
   if(seconds<.23)return .64
   const wave=((seconds-.23)*.94)%2
   return wave>1?2-wave:wave
 }
 function press(source,when){
   if(shot||charge||seat||held&&held!==index)return
   if(!held)return receive()
   if(!valid())return spot()
   if(mode>2)look()
   const error=Math.atan2(sin(yaw-heading()),cos(yaw-heading()))
   if(Math.abs(error)>.6){look();tell('골대 조준 완료 · 한 번 더 눌러 슛');return}
   charge={source,when}
   fire.classList.add('charging')
 }
 function release(source,when){
   if(!charge||charge.source!==source)return
   const force=strength((when-charge.when)/1000)
   cancel()
   if(shot||held!==index||!valid())return
   const h=target(),dir=heading(),diff=Math.atan2(sin(yaw-dir),cos(yaw-dir))
   if(Math.abs(diff)>.6){look();tell('골대를 향해 다시 던져 보세요');return}
   const angle=Math.abs(diff)<.075?dir:yaw
   const f=new V(sin(angle),cos(angle),0)
   const p=new V(x,y,z+1.76).addScaledVector(f,.48)
   if(!clear(p.x,p.y,index)||ground(p.x,p.y,r)>p.z-r){tell('앞이 막혀 있어요. 한 걸음 물러나세요');return}
   const length=hypot(h.x-p.x,h.y-p.y),apex=rimZ+max(1.32,length*.315)
   const rise=Math.sqrt(2*(apex-p.z)/G),fall=Math.sqrt(2*(apex-rimZ)/G)
   const miss=Math.sign(force-.64)*max(0,Math.abs(force-.64)-.08)
   const vel=f.multiplyScalar(length/(rise+fall)*(1+.84*miss))
   vel.z=rise*G*(1+.4*miss)
   shot={p,vel,start:ball.position.clone(),time:0,carry:0,dist:distance(),scored:false,off:angle!==dir,force}
   face=angle;attempts++;until=0;hud()
 }
 // 고정 시간 간격으로 림과 백보드의 충돌을 처리한다.
 function bounce(b,d,rad,restitution){
   const len=d.length()
   if(len>=rad||len<1e-8)return false
   d.multiplyScalar(1/len)
   b.p.addScaledVector(d,rad-len+.00004)
   const speed=b.vel.dot(d)
   if(speed<0)b.vel.addScaledVector(d,-(1+restitution)*speed)
   return speed<0
 }
 function box(b,[lo,hi,bot,top,low,high]){
   const p=b.p
   if(p.x+r<lo||p.x-r>hi||p.y+r<bot||p.y-r>top||p.z+r<low||p.z-r>high)return false
   contact.set(p.x-clamp(p.x,lo,hi),p.y-clamp(p.y,bot,top),p.z-clamp(p.z,low,high))
   return bounce(b,contact,r,.61)
 }
 function simulate(b,dt){
   const {p,vel}=b,step=1/300
   b.carry+=dt
   while(b.carry>=step){
     b.carry-=step;b.time+=step
     const prevZ=p.z
     p.addScaledVector(vel,step);p.z-=G*step*step/2;vel.z-=G*step
     for(let i=0;i<2;i++){
       if(box(b,boards[i]))b.bank=true
       const h=hoops[i],dx=p.x-h.x,dy=p.y-h.y,d=hypot(dx,dy)
       if(d<.39&&d>.0001&&Math.abs(p.z-rimZ)<.15){
         contact.set(dx*(1-rimR/d),dy*(1-rimR/d),p.z-rimZ)
         if(bounce(b,contact,r+.0115,.58))b.rim=true
       }
       if(!b.floor&&!b.scored&&prevZ>=rimZ&&p.z<rimZ&&vel.z<0&&d<=rimR-r){
         b.scored=true;b.hoop=i
         const pts=b.dist>=6.75?3:2
         made++;streak++;score+=pts
         tell('+'+pts+'점 · '+(b.bank?'뱅크 슛!':b.rim?'득점 성공!':'클린 슛!'))
       }
       if(b.scored&&i===b.hoop&&p.z>rimZ-.43&&p.z<rimZ-.02&&vel.z<0){
         const drag=Math.exp(-step*9)
         vel.x*=drag;vel.y*=drag;p.x-=dx*(1-drag)*.39;p.y-=dy*(1-drag)*.39
       }
     }
     for(const wall of solids)box(b,wall)
     if(p.z<r){
       if(!b.floor){
         b.floor=b.time
         if(!b.scored){streak=0;tell(b.off?'아쉬워요 · 조준 후 다시 도전!':b.rim?'림을 맞고 튕겼어요':b.force<.64?'조금 더 세게!':'조금 더 약하게!')}
       }
       p.z=r;vel.z=max(0,-vel.z*.57);vel.x*=.74;vel.y*=.74
     }
     if(b.time>4||b.floor&&b.time-b.floor>.65){
       if(!b.floor&&!b.scored){streak=0;tell('다시 도전해 보세요')}
       return true
     }
   }
   return false
 }
 function frameBall(dt,now,hint){
   const has=held===index
   if(has&&!hadBall)look()
   if(!has&&hadBall){cancel();shot=null}
   hadBall=has
   if(!shot)skin.rotation.x=.24
   if(has&&!shot){
     // 따라가기에서 몸통에 가려지지 않게 오른손 옆에 둔다.
     const arm=charge?1.6:1.03
     groups[H+4].rotation.x=arm
     const forward=.43*sin(arm),side=.248
     ball.position.set(x+forward*sin(face)+side*cos(face),y+forward*cos(face)-side*sin(face),z+1.055-.43*cos(arm)-r)
     if(mode===1||mode===2&&hdCut){
       // 1인칭에서는 화면 오른쪽 아래에 공이 보이게 한다.
       const tan=Math.tan(cam.fov*Math.PI/360)
       const portrait=cam.aspect<.85,depth=portrait ? .94 : .82
       offset.set((portrait ? .27 : .31)*cam.aspect*tan*depth,(portrait?-.04:-.61)*tan*depth,-depth).applyQuaternion(cam.quaternion)
       ball.position.copy(cam.position).add(offset);ball.position.z-=r
     }
   }
   if(charge){
     const t=(performance.now()-charge.when)/1000
     power.hidden=t<.23
     meter.style.left=(strength(t)*100)+'%'
   }
   if(shot&&simulate(shot,dt))shot=null
   let lift=0
   shade.visible=!!shot
   if(shot){
     const b=shot
     // 물체 원점은 밑면, 물리 좌표는 공의 중심이다.
     offset.set(b.p.x,b.p.y,b.p.z-r)
     ball.position.copy(b.start).lerp(offset,min(1,b.time/.115))
     ball.rotation.z=-face
     skin.rotation.x=.24-6.5*b.time
     shade.position.set(b.p.x,b.p.y,.012)
     shade.scale.setScalar(1+b.p.z*.28);shade.material.opacity=.29/(1+.6*b.p.z)
     const reach=max(0,1-b.time/.50)
     groups[H+1].rotation.x=groups[H+4].rotation.x=2.4*reach
     if(mode<=2){
       const slope=Math.atan2(b.p.z-cam.position.z,hypot(b.p.x-cam.position.x,b.p.y-cam.position.y))
       const line=cam.getWorldDirection(offset)
       lift=clamp(slope-Math.asin(clamp(line.z,-1,1))-.27,0,.92)
     }
   }
   tilt+=(lift-tilt)*(1-Math.exp(-dt*14))
   if(mode<=2&&tilt>.001)cam.rotateX(tilt)
   if(has&&now>=until){
     const touch=window.matchMedia?.('(pointer:coarse)')?.matches||innerWidth<=760
     text(hint,shot?'':charge?'':!valid()?'슛 위치를 눌러 골대 앞으로 이동':touch?'슛 · 길게 누르면 힘 조절':'F 슛 · 길게 눌러 힘 조절　Q 조준　E 놓기')
     hint.style.display=hint.textContent?'flex':'none'
   }
   if(charge||has&&!shot&&now>=until&&mode===1)hint.style.display='none'

   hud()
 }
 fire.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();fire.setPointerCapture(e.pointerId);press(e.pointerId,e.timeStamp)}
 fire.onpointerup=e=>release(e.pointerId,e.timeStamp)
 fire.onpointercancel=fire.onlostpointercapture=e=>{if(charge?.source===e.pointerId)cancel()}
 fire.oncontextmenu=e=>e.preventDefault()
 fire.onclick=e=>{if(!e.detail&& !e.pointerType){press('keyboard',e.timeStamp);release('keyboard',e.timeStamp)}}
 aim.onclick=look
 jumpTo.onclick=()=>spot(!(distance()>=6.75&&valid()))
 window.addEventListener('keydown',e=>{
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches?.('textarea,input,[contenteditable]')||!$('book-panel')?.hidden)return
   if(e.code==='KeyF')press('F',e.timeStamp)
   if(e.code==='KeyQ')look()
 })
 window.addEventListener('keyup',e=>{if(e.code==='KeyF')release('F',e.timeStamp)})
 window.addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',cancel)
 return {beginContest(){
   if(seat||v||shot||charge||held&&held!==index)return false
   if(!held)receive()
   spot(false);return true
 },get stats(){return {attempts,score,made,busy:!!shot||!!charge}},frame:frameBall,busy:()=>!!shot||!!charge,reset(){
   cancel();shot=null;hadBall=false;score=made=attempts=streak=tilt=0;shade.visible=false
 }}
}

}
start().catch(e=>{console.error(e);document.getElementById('hint').textContent='공간을 열지 못했습니다. WebGL을 지원하는 브라우저에서 파일을 직접 열어 보세요.'})
