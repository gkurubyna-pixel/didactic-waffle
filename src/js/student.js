// 학생 캐릭터. 남·여 × 교복·체육복(연두 배색, 파랑 배색).
// 방 자료의 'student' 마디(몸통, 왼팔, 왼다리, 왼무릎, 오른팔, 오른다리, 오른무릎)에 옷을 입힌다.
// 1 = 1 m, 앞쪽은 +Y, 위쪽은 +Z.
;(function(g){
'use strict'

// ── 여기만 고치면 옷 색이 바뀝니다 ─────────────────────────
// 실제 체육복 사진 기준: 짙은 남색, 세운 깃, 은색 지퍼, 어깨·밑단 옆의 배색, 왼쪽 가슴 마크
const 체육복={겉옷:0x20232f, 깃:0x1b1e29, 지퍼:0xc3c8cf, 하의:0x20232f, 신발:0xf0f1f2}
// 교복: 남색 재킷(흰 테두리 깃, 소매 흰 줄 둘, 금색 단추), 남색 줄 V넥 조끼, 와인색 넥타이, 베이지 하의
const 교복={겉옷:0x1b2032, 테두리:0xf5f4ef, 단추:0xd2a640, 셔츠:0xfafbfc, 조끼:0xf1ede2, 넥타이:0x8a1c2b, 하의:0xb5a38e, 타이츠:0x23232a, 신발:0x1d1a1a}
const 배색={gymLime:0xb4d62a, gymBlue:0x1f55d8}
const 옷={uniform:'교복', gymLime:'체육복(연두)', gymBlue:'체육복(파랑)'}
const 살색=0xf7d2b7, 머리색=0x261e1d
const 체형={
  m:{이름:'남학생', 어깨:.172, 가슴:.156, 허리:.136, 골반:.144},
  f:{이름:'여학생', 어깨:.150, 가슴:.136, 허리:.112, 골반:.142}
}
// 머리 부피(클수록 두툼하다)와 다발 굵기
const 머리부피=1.1, 다발굵기=2.15
// 머리 모양. 맨 앞이 기본
const 머리={m:{as:'애즈펌', part:'가르마펌', sport:'스포츠머리'}, f:{layer:'레이어드', long:'긴머리', pony:'포니테일', bob:'단발'}}
// 모습: 폭·키는 몸 크기, 머리는 머리 크기, 목은 턱이 놓이는 높이, 모양은 머리의 [좌우, 앞뒤, 위아래] 비
//       눈은 [사이, 높이, 반폭, 반높이], 턱은 갸름한 정도(1보다 작을수록 뾰족)
const 비율={
  std:{이름:'기본', 목:1.512, 모양:[1,1,1], 눈:[.0385,-.024,.0165,.0218], 턱:1, 홍조:1, 코:1, m:{폭:.90, 키:.90, 머리:1.225}, f:{폭:.86, 키:.86, 머리:1.205}},
  sd:{이름:'귀염 3등신', 목:1.452, 모양:[1.09,1.03,.94], 눈:[.0425,-.031,.0186,.0238], 턱:1.05, 홍조:1.45, 코:.72, m:{폭:.84, 키:.58, 머리:2.02}, f:{폭:.82, 키:.56, 머리:2.02}},
  manga:{이름:'만화 주인공', 목:1.51, 모양:[.98,1,1.03], 눈:[.0385,-.023,.0188,.0258], 턱:.8, 홍조:.7, 코:.5, m:{폭:.88, 키:.965, 머리:1.2}, f:{폭:.83, 키:.92, 머리:1.18}}
}
// ───────────────────────────────────────────────

const KEY='gusan.student.v1'
function saved(){
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&체형[v.sex]&&옷[v.wear])return {bag:v.bag!==false,sex:v.sex,wear:v.wear,look:비율[v.look]?v.look:'std',hair:머리[v.sex][v.hair]?v.hair:Object.keys(머리[v.sex])[0]}}catch{}
  return {sex:'m',wear:'uniform',look:'std',hair:'as'}
}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}

// 교표 (가슴 마크)
function mark(p,x,y,w){
  p.save();p.translate(x-w/2,y-w*.36);p.scale(w/610,w/610);p.translate(-45,-25)
  const f=(c,...r)=>{p.fillStyle=c;for(const q of r)p.fillRect(...q)},s=(c,q)=>{p.fillStyle=c;p.beginPath();q.forEach(e=>p.lineTo(...e));p.fill()}
  f('#fff',[15,-5,670,492]);f('#1f2be0',[45,25,478,36],[45,420,607,36]);s('#1f2be0',[[468,25],[523,25],[652,385],[590,385]])
  f('#127a1e',[45,98,135,32],[114,98,66,287],[195,98,64,32]);s('#f01414',[[283,100],[382,385],[312,385],[266,248],[238,385],[183,385]])
  f('#e8c800',[380,98,66,287],[380,345,190,40]);p.restore()
}

const mix2=(a,b,t)=>a+(b-a)*t
function dress(T,joints,{sex,wear,look='std',hair:cut,bag=true}){
  if(!머리[sex][cut])cut=Object.keys(머리[sex])[0]
  const 몸=비율[look][sex],{목,모양,눈,턱,홍조,코}=비율[look],manga=look==='manga'
  const [body,armL,legL,kneeL,armR,legR,kneeR]=joints,b=체형[sex],gym=!!배색[wear],c=gym?체육복:교복,girl=sex==='f',{PI,sin,cos,abs,min,max,sign,sqrt}=Math
  const hex=n=>'#'+n.toString(16).padStart(6,'0'),point=gym?hex(배색[wear]):''
  for(const j of joints)for(const o of [...j.children]){
    if(o.userData.student){j.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()})}
    else if(o.isMesh)o.visible=false
  }
  const mats=new Map(),mat=(color,rough=.82)=>{const k=color+'/'+rough;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:rough,side:T.DoubleSide}));return mats.get(k)}
  const holder=j=>{const h=new T.Group();h.userData.student=true;j.add(h);return h}
  const put=(p,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,typeof m==='number'?mat(m):m);o.position.set(x,y,z);p.add(o);return o}
  const ball=(p,m,x,y,z,w,d,h)=>put(p,new T.SphereGeometry(1,24,16).scale(w,d,h),m,x,y,z)
  // 그림을 옷감으로 쓴다. draw(p, x, z)의 x, z는 미터를 그림 좌표로 바꾸는 함수. 보는 사람 쪽에서 본 모양 그대로 그린다
  const picture=(x0,x1,z0,z1,draw,size=1400,flip=1)=>{
    const v=document.createElement('canvas');v.width=Math.round((x1-x0)*size);v.height=Math.round((z1-z0)*size);const p=v.getContext('2d')
    draw(p,x=>(flip>0?x1-x:x-x0)*size,z=>(z1-z)*size,size)
    const map=new T.CanvasTexture(v);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    const m=new T.MeshStandardMaterial({map,roughness:.82,side:T.DoubleSide});m.userData.uv=(x,y,z)=>[(flip>0?x1-x:x-x0)/(x1-x0),(z-z0)/(z1-z0)];return m
  }
  // 단면 [높이, 반폭, 반두께, 앞뒤 치우침]을 부드럽게 이은 곡면. n이 클수록 단면이 네모에 가깝다
  const between=(list,t)=>{
    const k=min(list.length-1.0001,t*(list.length-1)),i=Math.floor(k),u=k-i,at=j=>list[max(0,min(list.length-1,j))],A=at(i-1),B=at(i),C=at(i+1),D=at(i+2)
    return [0,1,2,3].map(j=>{const p=A[j]||0,q=B[j]||0,r=C[j]||0,s=D[j]||0,v=.5*(2*q+(r-p)*u+(2*p-5*q+4*r-s)*u*u+(3*q-p-3*r+s)*u*u*u);return j===1||j===2?max(.0008,v):v})
  }
  const loft=(p,list,m,{n=2.2,seg=40,from=0,to=2*PI,rows=list.length*4,warp}={})=>{
    const P=(a,t)=>{const [z,w,d,y=0]=between(list,t),C=cos(a),S=sin(a),v=[w*sign(C)*abs(C)**(2/n),y+d*sign(S)*abs(S)**(2/n),z];return warp?warp(v,a,t):v}
    if(typeof m==='number')m=mat(m)
    const pos=[],nor=[],uv=[],idx=[],up=list[list.length-1][0]>list[0][0]?1:-1,e=1e-3
    for(let i=0;i<=rows;i++)for(let j=0;j<=seg;j++){
      const t=i/rows,a=from+(to-from)*j/seg,v=P(a,t),q=P(a-e,t),r=P(a+e,t),f=P(a,max(0,t-e)),g=P(a,min(1,t+e)),A=r.map((x,k)=>x-q[k]),B=g.map((x,k)=>x-f[k])
      let N=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]].map(x=>x*up);const l=Math.hypot(...N)||1
      pos.push(...v);nor.push(...N.map(x=>x/l));uv.push(...(m.userData.uv?.(...v)||[0,0]))
      if(i<rows&&j<seg){const k=i*(seg+1)+j,s=k+seg+1;idx.push(...(up>0?[k,k+1,s,k+1,s+1,s]:[k,s,k+1,k+1,s,s+1]))}
    }
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.setIndex(idx);return put(p,o,m)
  }

  body.scale.set(몸.폭,몸.폭,몸.키)
  const root=holder(body),HIP=.88,SHOULDER=1.375,W=b.어깨,hem=girl&&!gym?.88:.8,skirt=girl&&!gym

  // ── 몸통 ──
  const torso=girl?
    [[hem,gym?.142:.146,gym?.1:.116],[.93,gym?.139:.137,gym?.094:.107],[1.05,b.허리+.004,.084],[1.2,b.가슴,.104,.004],[1.31,W*.985,.094],[1.37,W*.93,.082],[1.415,W*.68,.068,-.004],[1.45,.058,.052,-.006],[1.462,.045,.044,-.006]]:
    [[hem,b.골반+(gym?.008:.013),gym?.102:.116],[.9,b.골반+(gym?.005:.009),gym?.1:.112],[1.05,b.허리+.006,gym?.092:.097],[1.21,b.가슴+.004,.108,.004],[1.32,W*.985,.102],[1.375,W*.93,.09],[1.42,W*.68,.074,-.004],[1.455,.062,.056,-.006],[1.467,.048,.047,-.006]]
  const X0=-.2,X1=.2,Z0=.78,Z1=1.49,cloth=hex(c.겉옷),shade='rgba(0,0,0,.35)',light='rgba(255,255,255,.10)'
  const line=(p,X,Z,q,color,w)=>{p.strokeStyle=color;p.lineWidth=w;p.lineCap=p.lineJoin='round';p.beginPath();for(const [x,z] of q)p.lineTo(X(x),Z(z));p.stroke()}
  const side=(p,X,Z)=>{for(const s of [-1,1]){                 // 체육복 배색: 어깨에서 겨드랑이로 내려오는 조각과 밑단 옆
    p.fillStyle=point;p.beginPath();p.moveTo(X(s*W*.62),Z(1.425));p.quadraticCurveTo(X(s*W*.66),Z(1.33),X(s*W*1.1),Z(1.225));p.lineTo(X(s*W*1.1),Z(1.262));p.quadraticCurveTo(X(s*W*.84),Z(1.335),X(s*W*.8),Z(1.425));p.fill()
    p.beginPath();p.moveTo(X(s*W*.62),Z(hem-.01));p.quadraticCurveTo(X(s*W*.8),Z(hem+.02),X(s*W*1.1),Z(hem+.085));p.lineTo(X(s*W*1.1),Z(hem-.01));p.fill()}}
  const poly=(p,X,Z,q,fill)=>{p.fillStyle=fill;p.beginPath();for(const [x,z] of q)p.lineTo(X(x),Z(z));p.closePath();p.fill()}
  const blazer=(p,X,Z,S)=>{
    const open=girl?1.16:1.13,navy='#20284a',trim=hex(교복.테두리)
    // 셔츠, 넥타이, 조끼
    poly(p,X,Z,[[-.075,1.49],[.075,1.49],[.09,1.35],[0,open],[-.09,1.35]],hex(교복.셔츠))
    poly(p,X,Z,[[-.0105,1.402],[.0105,1.402],[.02,1.24],[-.02,1.24]],hex(교복.넥타이));poly(p,X,Z,[[-.0165,1.432],[.0165,1.432],[.0105,1.4],[-.0105,1.4]],'#741624')
    poly(p,X,Z,[[-.1,1.44],[-.052,1.44],[0,1.262],[.052,1.44],[.1,1.44],[.1,1.3],[0,open-.02],[-.1,1.3]],hex(교복.조끼))
    for(const o of [.006,.015])line(p,X,Z,[[-.052-o*.7,1.44],[0,1.262-o*1.6],[.052+o*.7,1.44]],navy,.0034*S)
    for(const s of [-1,1]){poly(p,X,Z,[[0,1.436],[s*.05,1.478],[s*.057,1.43],[s*.031,1.39]],'#fff');line(p,X,Z,[[0,1.436],[s*.031,1.39],[s*.057,1.43]],'#c9ced6',.002*S)}
    // 재킷: 앞섶은 왼쪽(여자는 오른쪽)이 위로 온다
    for(const s of girl?[-1,1]:[1,-1]){
      poly(p,X,Z,[[s*.055,1.49],[s*.2,1.49],[s*.2,.78],[-s*.012,.78],[-s*.006,open-.01],[s*.05,1.385]],cloth)
      line(p,X,Z,[[s*.056,1.47],[s*.052,1.385],[-s*.004,open]],trim,.0042*S)
      line(p,X,Z,[[s*.082,1.45],[s*.098,1.378],[s*.076,1.364],[s*.095,1.34],[-s*.003,open-.004]],trim,.0062*S)
      line(p,X,Z,[[s*.052,1.385],[s*.076,1.364]],trim,.003*S)
      poly(p,X,Z,[[s*.055,hem+.115],[s*.115,hem+.122],[s*.115,hem+.098],[s*.055,hem+.091]],'#141828');line(p,X,Z,[[s*.055,hem+.115],[s*.115,hem+.122]],light,.002*S)
    }
    line(p,X,Z,[[girl?.006:-.006,open-.015],[girl?.012:-.012,.78]],'rgba(0,0,0,.5)',.004*S)
    line(p,X,Z,[[-.066,1.262],[-.108,1.269]],trim,.006*S)
    for(let i=0;i<3;i++){const x=X(0),z=Z(open-.03-i*(girl?.08:.095));p.fillStyle='#8c6a20';p.beginPath();p.arc(x,z,.0095*S,0,7);p.fill();p.fillStyle=hex(교복.단추);p.beginPath();p.arc(x,z,.008*S,0,7);p.fill();p.fillStyle='rgba(255,250,215,.8)';p.beginPath();p.arc(x-.0025*S,z-.0025*S,.0026*S,0,7);p.fill()}
  }
  const front=picture(X0,X1,Z0,Z1,(p,X,Z,S)=>{
    p.fillStyle=cloth;p.fillRect(0,0,1e4,1e4)
    if(!gym){blazer(p,X,Z,S);return}
    side(p,X,Z);line(p,X,Z,[[0,1.49],[0,.78]],hex(c.지퍼),.009*S);line(p,X,Z,[[0,1.49],[0,.78]],'#8d939c',.002*S)
    for(const s of [-1,1])line(p,X,Z,[[s*.07,1.02],[s*.105,.9]],shade,.004*S)
    mark(p,X(-W*.5),Z(1.268),.05*S);line(p,X,Z,[[-.2,hem+.022],[.2,hem+.022]],shade,.003*S)
  })
  const back=picture(X0,X1,Z0,Z1,(p,X,Z,S)=>{p.fillStyle=cloth;p.fillRect(0,0,1e4,1e4);if(gym){side(p,X,Z);line(p,X,Z,[[-.2,1.36],[.2,1.36]],light,.002*S)}else{line(p,X,Z,[[0,1.44],[0,hem]],shade,.003*S);if(!girl)line(p,X,Z,[[0,hem+.16],[0,hem]],'#000',.005*S)}},900)
  loft(root,torso,front,{n:2.5,from:0,to:PI,seg:36,rows:44});loft(root,torso,back,{n:2.5,from:PI,to:2*PI,seg:28,rows:36})
  loft(root,[[hem,torso[0][1],torso[0][2]],[hem+.004,.02,.02]],c.하의,{n:2.5,rows:2})
  loft(root,[[1.43,.05,.05,-.004],[1.48,.044,.046,-.002],[1.56,.044,.047,.002]],살색)
  if(gym){                                                             // 세운 깃
    loft(root,[[1.432,.068,.062,-.004],[1.47,.061,.06,-.002],[1.505,.06,.061,.002],[1.507,.054,.055,.002],[1.47,.054,.054,0]],c.깃)
    loft(root,[[1.497,.0612,.0622,.002],[1.509,.0608,.0618,.002],[1.51,.053,.054,.002]],배색[wear])
  }else{                                                               // 셔츠 깃과 재킷 뒷깃
    loft(root,[[1.437,.064,.058,-.006],[1.466,.055,.055,-.003],[1.467,.05,.05,-.003],[1.44,.05,.05,-.003]],교복.셔츠)
    loft(root,[[1.425,.078,.068,-.008],[1.452,.063,.061,-.006]],c.겉옷,{from:PI*1.02,to:PI*1.98,rows:6});loft(root,[[1.4525,.0632,.0612,-.006],[1.4555,.0618,.0602,-.006]],교복.테두리,{from:PI*1.02,to:PI*1.98,rows:2})
  }

  // ── 머리 ──
  const head=new T.Group();head.position.z=목+.103*몸.머리/몸.키;head.scale.set(...[몸.폭,몸.폭,몸.키].map((k,i)=>몸.머리*모양[i]/k));root.add(head)
  const skull=[[-.111,.008*턱,.006,.044],[-.106,.032*턱,.028,.038],[-.088,(girl?.058:.061)*턱,.058,.024],[-.052,(girl?.082:.083)*(.5+.5*턱),.086,.008],[-.008,.0925,.097,0],[.035,.092,.1,-.003],[.08,.077,.088,-.006],[.112,.044,.052,-.007],[.124,.004,.004,-.007]]
  const skin=hex(살색),drawFace=closed=>(p,X,Z,S)=>{
    p.fillStyle=skin;p.fillRect(0,0,1e4,1e4)
    const glow=(x,z,w,h,c,o)=>{p.save();p.translate(X(x),Z(z));p.scale(w*S,h*S);const g=p.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${c},${o})`);g.addColorStop(1,`rgba(${c},0)`);p.fillStyle=g;p.fillRect(-1,-1,2,2);p.restore()}
    const shape=(q,fill)=>{p.fillStyle=fill;p.beginPath();p.moveTo(X(q[0][0]),Z(q[0][1]));for(const [a,b2,c2,d] of q.slice(1))p.quadraticCurveTo(X(a),Z(b2),X(c2),Z(d));p.closePath();p.fill()}
    glow(0,-.112,.06,.022,'226,150,118',.3)
    const arcs=(q,c,l)=>{p.strokeStyle=c;p.lineWidth=l*S;p.beginPath();p.moveTo(X(q[0][0]),Z(q[0][1]));for(const e of q.slice(1))p.quadraticCurveTo(X(e[0]),Z(e[1]),X(e[2]),Z(e[3]));p.stroke()}
    p.lineCap='round'
    for(const s of [-1,1]){
      glow(s*.06,-.05,.022,.014,'250,130,125',(girl?.5:.3)*홍조)
      const [E,ez]=눈,w=눈[2]*(girl?1:.95),h=눈[3]*(girl?1:.9),at=(u,v)=>[s*(E+u*w),ez+v*h]      // u: 안쪽 -1 → 바깥 1
      if(closed){
        arcs([at(-1,-.15),[...at(0,.32),...at(1.1,-.1)]],'#402720',.003)
      }else{
      const lid=[at(-1,.1),[...at(-.85,1.02),...at(0,1)],[...at(.9,.98),...at(1.02,.12)]],low=[[...at(.95,-.95),...at(.05,-.98)],[...at(-.85,-.95),...at(-1,.1)]]
      p.save();shape([...lid,...low],'#fffefc');p.clip()
      const x=X(s*(E-.0012)),z=Z(ez-.0004),a=w*.8*S,b=h*.93*S,g=p.createLinearGradient(0,z-b,0,z+b)
      g.addColorStop(0,'#2a1712');g.addColorStop(.42,'#5b3526');g.addColorStop(.75,'#96603f');g.addColorStop(1,'#d09a68')
      p.fillStyle='#2a1712';p.beginPath();p.ellipse(x,z,a,b,0,0,7);p.fill();p.fillStyle=g;p.beginPath();p.ellipse(x,z+b*.02,a*.9,b*.92,0,0,7);p.fill()
      p.fillStyle='#1a0e0b';p.beginPath();p.ellipse(x,z-b*.06,a*.44,b*.46,0,0,7);p.fill()
      p.fillStyle='rgba(255,226,186,.45)';p.beginPath();p.ellipse(x,z+b*.62,a*.52,b*.18,0,0,7);p.fill()
      const sh=p.createLinearGradient(0,Z(ez+h),0,Z(ez+h*.35));sh.addColorStop(0,'rgba(60,28,28,.5)');sh.addColorStop(1,'rgba(60,28,28,0)');p.fillStyle=sh;p.fillRect(X(s*E)-w*1.3*S,Z(ez+h*1.1),w*2.6*S,h*.8*S)
      p.fillStyle='#fff';p.beginPath();p.ellipse(x+a*.34,z-b*.42,a*.32,b*.26,0,0,7);p.fill();p.beginPath();p.arc(x-a*.4,z+b*.38,a*.15,0,7);p.fill();p.restore()
      // 윗눈꺼풀 선은 바깥으로 갈수록 굵게, 여자는 눈꼬리를 살짝 올린다
      const k=girl?1:.55
      shape([at(-1.02,.08),[...at(-.85,1.02),...at(0,1)],[...at(.9,.98),...at(1.0,.05)],[...at(1.12,.3),...at(1.12+.2*k,.42+.1*k)],[...at(1.0,1.16+.1*k),...at(.05,1.12+.08*k)],[...at(-.9,1.14),...at(-1.02,.08)]],'#33201b')
      }
      const y=ez+h+(girl?.0195:.0165);if(manga&&!girl)shape([[s*(E-.014),y-.004],[s*(E+.002),y+.004,s*(E+.018),y+.0045],[s*(E+.004),y,s*(E-.014),y-.0085]],'#33241f');else arcs([[s*(E-.0105),y],[s*(E+.0005),y+(girl?.0065:.005),s*(E+.0115),y+.0008]],girl?'rgba(74,48,40,.8)':'rgba(52,36,31,.92)',girl?.003:.0046)
    }
    // 살짝 벌어진 웃는 입
    const lz=look==='sd'?-.071:-.069,m=(girl?.0135:.0145)*(manga?.85:1)
    shape([[-m*.72,lz-.0012],[0,lz-.0052,m*.72,lz-.0012],[0,lz-(girl?.0165:.0145),-m*.72,lz-.0012]],girl?'#d9656a':'#c96a62')
    arcs([[-m,lz+.0012],[0,lz-.0068,m,lz+.0012]],'#8e4744',.0019)
  }
  // 눈을 감을 때만 미리 그린 캔버스를 교체한다. 발광 지도도 같은 텍스처를 쓴다.
  const face=picture(-.1,.1,-.13,.13,drawFace(false),3000)
  const awake=face.map.image,closed=document.createElement('canvas')
  closed.width=awake.width;closed.height=awake.height
  drawFace(true)(closed.getContext('2d'),x=>(.1-x)*3000,z=>(.13-z)*3000,3000)
  let nextBlink=performance.now()/1000+2
  function blink(t){
    if(t>nextBlink+.14)nextBlink=t+2.6+Math.random()*3
    const frame=t>=nextBlink?closed:awake
    if(face.map.image!==frame){face.map.image=frame;face.map.needsUpdate=true}
  }
  face.roughness=.7;{const m=mat(살색,.7);m.emissive=new T.Color(살색);face.emissive=new T.Color(0xffffff);face.emissiveMap=face.map;m.emissiveIntensity=face.emissiveIntensity=.13}
  loft(head,skull,face,{from:0,to:PI,seg:40,rows:40});loft(head,skull,mat(살색,.7),{from:PI,to:2*PI,seg:28,rows:28})
  loft(head,[[-.0525,.0085,.003,.0935],[-.05,.0095,.0085,.0935],[-.044,.0065,.0085,.0935],[-.038,.002,.002,.095]],mat(0xf4b99c,.7),{n:2.1,seg:24,rows:16}).scale.set(.8*코,1,.8*코);head.children.at(-1).position.z=-.0495+.04*코
  for(const s of [-1,1]){const e=ball(head,mat(살색,.7),s*.0905,-.008,-.012,.009,.019,.027);e.rotation.z=s*.35;ball(head,mat(0xe6ae8e,.8),s*.0965,-.003,-.012,.0035,.011,.017).rotation.z=s*.35}

  // 머리카락: 정수리에서 내려오는 결이 있는 곡면. edge는 얼굴 쪽 0 → 뒤통수 π에서 끝나는 각도
  const hair=mat(머리색,.5),shine=new T.MeshStandardMaterial({color:머리색,roughness:.5,side:T.DoubleSide,vertexColors:true}),steps={
    bob:[[0,1.3],[.55,1.33],[.8,1.42],[1.02,1.8],[1.35,1.95],[PI,2.1]],
    layer:[[0,.98],[.3,1.06],[.62,1.3],[.9,1.62],[1.1,1.86],[1.35,1.95],[PI,2.1]],
    long:[[0,.98],[.4,1.05],[.72,1.26],[.95,1.66],[1.1,1.86],[1.35,1.95],[PI,2.1]],
    pony:[[0,.98],[.4,1.05],[.75,1.24],[1.0,1.52],[1.25,1.56],[1.45,1.5],[1.7,1.72],[2.0,2.0],[PI,2.12]],
    as:[[0,.95],[.6,1.05],[.9,1.35],[1.12,1.72],[1.3,1.72],[1.42,1.5],[1.62,1.62],[1.85,1.98],[PI,2.16]],
    part:[[0,.96],[.5,1.06],[.85,1.32],[1.1,1.7],[1.3,1.72],[1.42,1.5],[1.62,1.62],[1.85,1.98],[PI,2.16]],
    sport:[[0,1.06],[.5,1.08],[.78,1.16],[.95,1.4],[1.12,1.62],[1.3,1.6],[1.42,1.44],[1.62,1.58],[1.85,1.9],[PI,2.08]]}[cut]
  const edge=f=>{let i=1;while(i<steps.length-1&&steps[i][0]<f)i++;const [a,p]=steps[i-1],[d,q]=steps[i],u=max(0,min(1,(f-a)/(d-a)));return p+(q-p)*u*u*(3-2*u)}
  {
    const A=260,R=34,pos=[],idx=[],ink=[]
    for(let i=0;i<=R+1;i++)for(let j=0;j<=A;j++){
      const f=j/A*2*PI-PI,F=abs(f),v=min(1,i/R),bang=max(0,1-F/.95)
      const saw=(n,o)=>{const u=((f*n+o)%1+1)%1;return u<.68?u/.68:(1-u)/.32},tip=bang*(cut==='bob'?.15*saw(2.6,.2)+.02*saw(5.2,.4)-.05:0)+(1-bang)*.035*sin(f*19)                       // 앞머리 끝은 갈래지게
      const th=v*(edge(F)+tip*.6),comb=1+v*(.022*sin(f*17+2.2*sin(f*2+.6))+.013*sin(f*41)+bang*.03*saw(girl?2.6:1.9,girl?.2:.35)),k=(i>R?.88:1)*(1+(comb-1)*.6)*(cut==='sport'?1.03:1.0+(머리부피-1)*.75)*(1+(girl?.012:.03)*sin(min(PI,th*1.7))*(1-bang*.4))
      const band=Math.exp(-(((th-.82-.05*sin(f*23))/.13)**2))*(.65+.35*sin(f*41))*(.55+.45*cos(f));ink.push(.85+1.6*band,.82+1.35*band,.8+1.2*band)
      pos.push(.1005*k*sin(th)*sin(f),-.009+.1175*k*sin(th)*cos(f),.006+.132*(i>R?.985:1)*(1+(girl?0:.02)*(1-v))*cos(th))
      if(i<=R&&j<A){const q=i*(A+1)+j,w=q+A+1;idx.push(q,w,q+1,q+1,w,w+1)}
    }
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('color',new T.Float32BufferAttribute(ink,3));o.setIndex(idx);o.computeVertexNormals();put(head,o,shine)
  }
  // 머리 다발: 길 at(u)를 따라 끝이 가늘어지는 납작한 관을 모아 한 번에 그린다
  {
    const pos=[],idx=[],ink=[],V=(a,q)=>[a[0]-q[0],a[1]-q[1],a[2]-q[2]],X3=(a,q)=>[a[1]*q[2]-a[2]*q[1],a[2]*q[0]-a[0]*q[2],a[0]*q[1]-a[1]*q[0]],U=a=>{const l=Math.hypot(...a)||1;return a.map(e=>e/l)}
    let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
    const on=(th,f,k)=>[.1005*k*sin(th)*sin(f),-.009+.1175*k*sin(th)*cos(f),.006+.132*k*cos(th)]
    let turn=0;const M=8,vol=cut==='sport'?1.04:girl?머리부피:1+(머리부피-1)*.55
    const tuft=(at,size,{N=9,flat=.62,gloss=.42,fat=.2,glow=1.1,keep=false}={})=>{
      if(!keep&&cut!=='sport'&&turn++%2)return
      size*=다발굵기*(cut==='sport'?.56:girl?1:.86)
      const base=pos.length/3,tone=.88+rnd()*.26
      for(let i=0;i<=N;i++){
        const u=i/N,c=at(u),T1=U(V(at(min(1,u+.02)),at(max(0,u-.02)))),O=U([c[0],c[1]+.009,c[2]<-.02?0:c[2]-.006]),B=U(X3(T1,O)),Q=X3(B,T1),w=size*max(.03,sin(PI*(fat+(.95-fat)*u))**.62),g=(1+glow*Math.exp(-(((u-gloss)/.16)**2)))*tone
        for(let j=0;j<M;j++){const a=j/M*2*PI;const v=c.map((e,k)=>e+B[k]*w*cos(a)+Q[k]*w*flat*sin(a));pos.push(v[0]*vol,-.009+(v[1]+.009)*vol,v[2]>0?v[2]*vol:v[2]);ink.push(g,g*.94,g*.9);if(i<N){const q=base+i*M+j,n=base+i*M+(j+1)%M;idx.push(q,n,q+M,n,n+M,q+M)}}
      }
    }
    // 두상을 따라 흐르는 굽은 다발
    const lock=(th,f,len,size,bend,lift,wave=.2)=>{const ph=rnd()*2*PI;tuft(u=>{const h=th+len*u;return on(h,f+(bend*u*u+wave*sin(u*5.2+ph)*u)/max(.35,sin(h)),1.03+lift*sin(PI*min(1,.18+u*.8)))},size)}
    const crown=(rows,skip=()=>false)=>{for(const [th,n,len,size,lift,wave] of rows)for(let i=0;i<n;i++){const f=(i+rnd()*.7)/n*2*PI-PI,front=max(0,1-abs(f)/1.1),b=(rnd()<.5?-1:1)*(.1+rnd()*.22),L=len*(1+.12*rnd())-(th>.9?.12*(1-front):0),s=size*(.85+rnd()*.3),o=th+rnd()*.1;if(!skip(f,th))lock(o,f,L,s,b,lift,wave)}}
    // 숱: 정수리부터 아래로 층층이 겹치는 가는 가닥. rows = [시작, 가닥 수, 떠 있는 정도]
    const coat=(rows,{from=0,size=.0085,over=.1,curl=.05,skip=0}={})=>{for(const [th,n,up] of rows)for(let i=0;i<n;i++){
      const f=(i+rnd())/n*2*PI-PI,F=abs(f);if(F<from||rnd()<skip)continue;const a=th+rnd()*.2,e=edge(F)+over*(rnd()-.35),p1=rnd()*6,k=1.025+up*(.55+.7*rnd()),w=curl*(rnd()-.5)*2;if(e-a<.18)continue
      tuft(u=>on(a+(e-a)*u,f+(w*u+.035*sin(u*5+p1)*u)/max(.4,sin(a+(e-a)*u)),1+(k-1)*(.35+.65*sin(PI*min(1,.12+u*.78)))),size*(.7+rnd()*.65),{N:9,flat:.55,fat:.3,gloss:.38+.12*rnd()})}}
    if(!girl)coat(cut==='sport'?[[.95,95,-.045],[1.2,95,-.05],[1.45,70,-.055]]:[[1.0,90,.02],[1.25,90,0],[1.5,70,-.015]],{from:.95,size:.0068,over:.2,curl:.04})
    if(girl&&cut!=='pony')coat([[.95,70,.05],[.62,95,.075],[.3,85,.095],[.04,60,.11]],{from:cut==='layer'?.55:.62})
    if(cut==='as'){                                                    // 애즈펌: 굽이치는 다발이 이마를 살짝 덮는다
      crown([[1.02,40,.5,.0115,.07],[.86,38,.52,.012,.1],[.68,34,.54,.0125,.125],[.5,28,.55,.013,.145],[.3,20,.55,.0135,.16],[.1,12,.55,.014,.165]])
      for(let i=0;i<26;i++)lock(.6+rnd()*.25,-.85+i*.068,.6+.16*rnd(),.0105,(i<12?-1:1)*(.05+rnd()*.2),.1+.05*rnd())
    }
    if(cut==='part'){                                                  // 가르마펌: 가르마에서 양옆으로 넘어가며 이마가 보인다
      crown([[1.02,40,.5,.0115,.07],[.84,36,.54,.012,.1],[.64,32,.56,.0125,.12],[.42,24,.56,.013,.135],[.2,16,.55,.0135,.14]],(f,th)=>abs(f)<(th>.6?.85:.5))
      for(const s of [-1,1])for(let i=0;i<26;i++){const q=i/26,a=.12+q*.72+rnd()*.05,f0=.12+s*(.02+.1*q),f1=.12*(1-q)+s*(1.12-.5*q+.12*rnd()),h1=1.5-.3*q+rnd()*.12,l=.1+.07*rnd(),p1=rnd()*6;tuft(u=>on(mix2(a,h1,u**1.25),mix2(f0,f1,sin(u*PI/2)**1.5)+.07*sin(u*6+p1)*u,1.03+l*sin(PI*min(1,.14+u*.8))),.0115*(.8+rnd()*.4),{N:12})}
    }
    if(cut==='sport'){                                                 // 스포츠머리: 짧고 촘촘하게, 앞은 살짝 세운다
      for(let q=0;q<10;q++){const th=1.04-q*.097,n=Math.round(6.28*sin(th)/.125);for(let i=0;i<n;i++){const f=(i+rnd()*.8)/n*2*PI-PI,up=max(0,1-abs(f)),a=th+rnd()*.07,s=(rnd()-.5)*.22;tuft(u=>on(a+(.27-.1*up)*u,f+s*u,.968+(.035+.03*up)*sin(PI*(.1+.62*u))),.0072,{N:6,flat:.6,fat:.3,gloss:.5,glow:.8})}}
    }
    // 뒤로 늘어지는 머리. L은 길이, 3등신은 몸이 짧아 줄인다
    const short=look==='sd'?.6:1
    const fall=(L,curl,n)=>{
      const wave=(v,a,u)=>{const k=1+.018*sin(a*21+1.5*sin(a*3))+.01*sin(a*47);return [v[0]*k,-.009+(v[1]+.009)*k,v[2]-(u<.12?.012*abs(sin(a*9)):0)]},m=-.05-(L-.05)*.5
      loft(head,[[-L-.004,.088,.096,-.012],[-L+.008,.107,.116,-.012],[m,.116,.126,-.011],[-.05,.117,.13,-.01],[.01,.113,.13,-.009],[.05,.1,.119,-.009]],hair,{from:PI*.87,to:PI*2.13,seg:110,rows:22,warp:wave})
      loft(head,[[-L+.002,.078,.084,-.012],[m,.094,.1,-.011],[0,.094,.1,-.009]],mat(0x120e0f,.9),{from:PI*.87,to:PI*2.13,seg:50,rows:10})
      for(let i=0;i<n;i++){const a=PI*(.9+1.2*(i+.3*rnd())/(n-1)),l=L*(1.0+.08*rnd()),k=.99+.11*rnd(),p2=rnd()*6;tuft(u=>{const z=.1-(l+.1)*u,o=sqrt(1-min(.99,max(0,z)/.137)**2)*(k+curl*max(0,u-.7)**2*8+.012*sin(u*6+p2));return [.106*o*cos(a+.05*sin(u*5+p2)),-.01+.119*o*sin(a+.05*sin(u*5+p2)),z]},.0078*(.75+rnd()*.6),{N:12,flat:.6,fat:.35,gloss:.3,glow:.9})}
    }
    // 앞머리에서 볼 옆으로 흘러내리는 다발
    const frame=(end,curl)=>{for(const s of [-1,1])for(let i=0;i<30;i++){const q=i/30,a=.08+q*.62+rnd()*.05,h1=end-.42*q+.1*rnd(),f1=.86+.32*(1-q)+.14*rnd(),l=.05+.075*rnd();tuft(u=>{const e=on(mix2(a,h1,u**1.12),s*mix2(.015+.05*q,f1,sin(u*PI/2)**1.55),1.03+l*sin(PI*min(1,.14+u*.8))),d=max(0,u-.72)/.28;return [e[0]+s*d*d*curl,e[1]-.004*d,e[2]]},.0088*(.75+rnd()*.5),{N:14,flat:.55,gloss:.45})}}
    if(cut==='layer'){fall(.2*(short<1?.85:1),.16,120);frame(2.0,.012)
      for(const s of [-1,1])for(let i=0;i<3;i++)tuft(u=>[s*(.094+.012*sin(u*PI)+.016*u*u-i*.002),.042-.014*i+.012*u,.02-(.15+.035*i)*u],.0125,{N:12,flat:.55,fat:.3,gloss:.3,glow:1})}
    const wisps=n=>{const full=cut==='bob';for(let i=0;i<n;i++){const f=-.82+1.64*(i+rnd())/n,e=(full?1.46:1.36)+.12*rnd()+.16*abs(f)**2,a=(cut==='pony'?.4:.12)+.45*rnd()*(cut==='pony'?.5:1),k=(.045+.055*rnd())*(cut==='pony'?.45:1),b=(rnd()-.5)*.12;tuft(u=>on(mix2(a,e,u),f*(.6+.42*u)+b*u*u,(cut==='pony'?.985+.035*min(1,u*3):1.02)+k*sin(PI*min(1,.2+u*.72))),.0068+.0035*rnd(),{N:10,flat:.5,fat:.35,gloss:.45})}}
    if(cut==='long'){fall(.36*short,.05,130);wisps(44)
      for(const s of [-1,1])for(let i=0;i<3;i++)tuft(u=>[s*(.092+.008*sin(u*PI)-i*.002-.012*u),.036-.012*i+.05*u,.03-(.29+.02*i)*short*u],.0125,{N:14,flat:.55,fat:.3,gloss:.25,glow:1})}
    if(cut==='pony'){wisps(52);const P=[0,-.128,.062]
      ball(head,0x7d1f2c,0,P[1]+.004,P[2]+.002,.021,.013,.021)
      for(let i=0;i<64;i++){const a=i*2.4,q=.031*Math.sqrt(i/64),l=(.25+.05*rnd())*(short<1?.72:1);tuft(u=>{const w=sin(PI*min(1,.1+u*.75));return [q*cos(a)*(1+1.1*w)+.008*sin(u*5+a),P[1]-.058*sin(min(1,u*2.6)*PI/2)+.018*u*u+q*sin(a)*(1+w),P[2]+q*sin(a)*.6+.03*sin(PI*min(1,u*3.2))-l*u**1.35]},.0082*(.8+rnd()*.5),{N:14,flat:.7,fat:.35,gloss:.3})}
      for(const s of [-1,1])tuft(u=>[s*(.09+.006*sin(u*5)),.034+.006*u,.03-.12*u],.005,{N:9,fat:.3,keep:true})
      for(const [n,from,k] of [[110,0,1.0],[70,0,1.02]])for(let i=0;i<n;i++){const f=(i+rnd())/n*2*PI-PI,F=abs(f);if(F<from)continue;const h=k+.03*rnd(),s0=max(0,min(1,(F-.35)/.7)),b=on(mix2(.62+.25*rnd(),min(1.95,edge(F)-.02-.35*rnd()*rnd()),s0*s0*(3-2*s0)),f,1),c=[P[0],P[1]+.012,P[2]];tuft(u=>{const m=b.map((e,q)=>mix2(e,c[q],u)),d=[m[0]/.1005,(m[1]+.009)/.1175,(m[2]-.006)/.132],l=Math.hypot(...d)||1,g=1.01+(h-1.01)*sin(PI*min(1,.15+u*.7));return [d[0]/l*.1005*g,-.009+d[1]/l*.1175*g,.006+d[2]/l*.132*g]},.0078*(.75+rnd()*.5),{N:9,flat:.45,fat:.35,keep:true})}}
    if(cut==='bob'){fall(.158,-.05,120);wisps(56)}
    if(pos.length){const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('color',new T.Float32BufferAttribute(ink,3));o.setIndex(idx);o.computeVertexNormals();put(head,o,shine)}
    
  }

  // ── 팔 ── 어깨 관절 아래에 살짝 굽은 팔꿈치를 둔다
  const elbows=[],R=girl?.88:1
  const sleeve=()=>!gym?mat(c.겉옷):picture(-.09,.09,-.3,.07,(p,X,Z)=>{p.fillStyle=cloth;p.fillRect(0,0,1e4,1e4);p.fillStyle=point;p.beginPath();p.moveTo(X(-.05),Z(.07));p.quadraticCurveTo(X(-.034),Z(-.07),X(0),Z(-.17));p.quadraticCurveTo(X(.034),Z(-.07),X(.05),Z(.07));p.fill();p.strokeStyle=cloth;p.lineWidth=7;p.beginPath();p.moveTo(X(0),Z(.07));p.lineTo(X(0),Z(-.13));p.stroke()},900)
  for(const [arm,s] of [[armL,-1],[armR,1]]){
    arm.position.set(s*(W-.027*R),-.002,SHOULDER-.03)
    const a=holder(arm);a.rotation.y=-s*.05;const m=sleeve();if(gym)m.userData.uv=(x,y,z)=>[x*s>0?.5+y/.18:.0,(z+.3)/.37]
    loft(a,[[-.285,.041*R,.043*R],[-.2,.046*R,.05*R],[-.09,.052*R,.058*R],[-.01,.054*R,.061*R],[.03,.045*R,.054*R],[.052,.026*R,.034*R],[.06,.002,.002]],m,{seg:32,rows:26})
    const f=new T.Group();f.position.z=-.275;a.add(f);elbows.push(f)
    loft(f,[[-.225,.034*R,.037*R],[-.212,.0365*R,.039*R],[-.11,.039*R,.042*R],[-.02,.0415*R,.0435*R],[.015,.036*R,.038*R],[.03,.004,.004]],c.겉옷,{seg:28,rows:18})
    if(!gym){                                                          // 소매 끝 셔츠, 흰 줄 둘, 단추
      loft(f,[[-.236,.028*R,.031*R],[-.235,.0315*R,.0345*R],[-.215,.0325*R,.0355*R]],교복.셔츠,{seg:28,rows:6})
      for(const z of [-.178,-.16])loft(f,[[z-.0038,.0383*R,.0409*R],[z+.0038,.0386*R,.0412*R]],교복.테두리,{seg:28,rows:2})
      for(const z of [-.205,-.192])ball(f,mat(교복.단추,.4),s*.026*R,-.0305*R,z,.0045,.0045,.0045)
    }else loft(f,[[-.228,.031*R,.033*R],[-.226,.0355*R,.038*R],[-.2,.0372*R,.0398*R],[-.198,.034*R,.036*R]],배색[wear],{seg:28,rows:8})
    // 손: 손바닥, 살짝 말린 네 손가락, 엄지
    const h=new T.Group();h.position.z=-.232;h.scale.setScalar(girl?.88:1);f.add(h);const sk=mat(살색,.7)
    loft(h,[[-.062,.0125,.029,.002],[-.04,.0155,.034,.002],[-.015,.0165,.029],[.004,.0175,.021],[.02,.017,.02]],sk,{n:2.6,seg:20,rows:12})
    for(let i=0;i<4;i++){const y=.0265-i*.0165,l=[.036,.041,.038,.03][i],g=new T.Group();g.position.set(0,y,-.058);g.rotation.y=s*.28;h.add(g);loft(g,[[-l,.0025,.0025],[-l+.006,.0068,.007],[-l*.4,.008,.0082],[.008,.0085,.0085]],sk,{seg:10,rows:8})}
    const t=new T.Group();t.position.set(-s*.006,.026,-.016);t.rotation.set(.62,s*.18,0);h.add(t);loft(t,[[-.046,.003,.003],[-.039,.0078,.0082],[-.018,.0092,.0095],[.006,.0095,.01]],sk,{seg:10,rows:8})
  }

  // ── 다리와 신발 ──
  const G=girl?.93:1,ANKLE=.4,ankles=[]
  for(const [leg,knee,s] of [[legL,kneeL,-1],[legR,kneeR,1]]){
    leg.position.set(s*(girl?.066:.073),0,HIP);knee.position.set(0,0,-.42)
    const t=holder(leg),k=holder(knee),pants=skirt?mat(교복.타이츠,.7):mat(c.하의)
    if(skirt){
      loft(t,[[-.445,.046,.05],[-.42,.048,.053],[-.3,.055,.061],[-.12,.066,.076],[0,.068,.082],[.05,.06,.075]],pants,{seg:32,rows:20})
      loft(k,[[-.41,.028,.031,-.002],[-.36,.029,.033,-.004],[-.22,.041,.048,-.008],[-.12,.043,.05,-.006],[-.02,.046,.051],[.015,.047,.052],[.045,.036,.04]],pants,{seg:32,rows:20})
    }else{
      loft(t,[[-.445,.05*G,.052*G],[-.42,.055*G,.057*G],[-.3,.061*G,.062*G],[-.12,.069*G,.064*G],[0,.071*G,(gym?.068:.065)*G],[.05,.064*G,(gym?.064:.060)*G]],pants,{n:2.3,seg:32,rows:20})
      loft(k,[[-.415,.047*G,.055*G,.004],[-.4,.048*G,.056*G,.003],[-.2,.0515*G,.057*G],[-.04,.0545*G,.0565*G],[.015,.0545*G,.0565*G],[.045,.04*G,.045*G]],pants,{n:2.3,seg:32,rows:20})
      if(gym)loft(k,[[-.4,.0485*G,.0565*G,.003],[-.37,.0492*G,.0568*G,.002]],배색[wear],{n:2.3,rows:3,from:s>0?-.5:PI-.5,to:s>0?.5:PI+.5,seg:8,warp:v=>[v[0]*1.03,v[1],v[2]]})
    }
    const an=new T.Group();an.position.z=-ANKLE;an.userData.ankle=true;k.add(an);ankles.push(an);const up=l=>l.map(([z,...e])=>[z+ANKLE,...e])
    // 신발: 발등이 뒤에서 앞으로 낮아지는 모양 + 밑창
    const foot=[[-.447,.04,.118,.043],[-.435,.043,.123,.043],[-.415,.041,.115,.04],[-.393,.035,.08,.018],[-.37,.031,.045,-.004],[-.36,.029,.04,-.006]],toe=v=>{const u=(v[1]-.043)/.12;return [v[0]*(1+.13*u-.16*max(0,u)**6),v[1],v[2]]}
    loft(an,up(foot).map(([z,w,d,y])=>[z,w*(girl?.92:1),d*(girl?.93:1),y]),mat(c.신발,gym?.75:.4),{n:2.4,seg:36,rows:20,warp:toe})
    loft(an,up([[-.462,.038,.12,.043],[-.46,.0445,.126,.043],[-.446,.0445,.126,.043],[-.444,.04,.12,.043]]).map(([z,w,d,y])=>[z,w*(girl?.92:1),d*(girl?.93:1),y]),gym?0xdfe3e8:0x0f0e0e,{n:2.4,seg:36,rows:6,warp:toe})
    if(gym)for(const e of [-1,1])loft(an,up([[-.432,.0432,.05,.04],[-.408,.0405,.034,.028]]).map(([z,w,d,y])=>[z,w*(girl?.94:1.015),d,y]),배색[wear],{seg:6,rows:4,from:e>0?-.35:PI-.35,to:e>0?.35:PI+.35,warp:toe})
  }
  // 무릎길이 치마: 앞쪽에 맞주름 두 줄
  let drape=null,sway=()=>{}
  if(skirt){
    drape=new T.Group();drape.position.z=.98;root.add(drape)
    const fold=(v,a,t)=>{let f=0;for(const m of [PI*.36,PI*.64,PI*1.5]){const u=(a-m)/.05;f+=Math.exp(-u*u)}const k=1-(1-t)*(.055*f)+(1-t)*.012*cos(a*8);return [v[0]*k,v[1]*k,v[2]]}
    loft(drape,[[-.475,.186,.168],[-.3,.17,.148],[-.16,.147,.12],[-.09,.128,.096],[0,.110,.078],[.03,.105,.074]],mat(c.하의,.9),{seg:240,rows:18,warp:fold})
    const at=drape.children[0].geometry.attributes.position,rest=at.array.slice()
    // 치마는 허벅지에 닿는 만큼만 밀리고, 가운데와 옆으로 갈수록 완만하게 퍼진다
    sway=(l,q)=>{for(let i=0;i<at.count;i++){const x=rest[i*3],y=rest[i*3+1],h=max(0,.02-.12-rest[i*3+2]);let push=0
      for(const [a,at0] of [[l,-.066],[q,.066]]){const u=min(1,abs(x-at0)/.17),d=sign(y)*min(h,.43*cos(a))*Math.tan(max(-.7,min(1.05,a)))+.088*(1-u*u*.6)/cos(a)+.014+.05*max(0,a-.5)-abs(y)-.13*u*u*u,e=.05;push=max(push,d<=-e?0:d<e?(d+e)**2/(4*e):d)}
      at.setY(i,y+sign(y)*push*min(1,abs(y)*14)*max(0,min(1,(-.085-rest[i*3+2])/.05)))}at.needsUpdate=true}
  }
  // 숨쉬기와 걸음: 팔꿈치와 무릎을 자연스럽게 굽힌다
  const chest=root.children[0],spine=root.children[1],arms=[armL,armR],arm0=arms.map(o=>o.position.clone()),leg0=[legL.position.x,legR.position.x],pivot=new T.Vector3()
  const foot=(i,a)=>{ankles[i].rotation.x=a;for(const o of [kneeL,kneeR][i].children)if(o.userData.ankle)o.rotation.x=a}     // 신발장에서 신은 운동화도 함께
  // 윗옷 자락: 허벅지가 앞뒤로 나가면 그만큼 밀려 들린다(바지가 옷을 뚫지 않게)
  const hems=skirt?[]:[chest,spine].map(o=>{const at=o.geometry.attributes.position,list=[];for(let i=0;i<at.count;i++)if(at.getZ(i)<HIP+.06)list.push([i,at.getX(i),at.getY(i),at.getZ(i)]);return {at,list}})
  const flap=(l,q)=>{for(const {at,list} of hems){for(const [i,x,y,z] of list){
      const side=y<0?-1:1;let push=0
      ;[[l,leg0[0]],[q,leg0[1]]].forEach(([a,at0])=>{const u=min(1,abs(x-at0)/(.088*G)),d=side*max(0,HIP-z)*Math.tan(a)+(.071*G)*(1-u**3)/cos(a)+.006-abs(y),e=.014;push=max(push,d<=-e?0:d<e?(d+e)**2/(4*e):d)})
      at.setY(i,y+side*push*min(1,abs(y)*22)*min(1,(HIP+.06-z)/.06))}
    at.needsUpdate=true}}
  // 등교 가방. 등판과 앞주머니를 따로 만들고 앉을 때 벗는다.
  const pack=new T.Group()
  root.add(pack)
  if(bag){
    const fabric=gym?0x344158:0x476479,accent=gym?배색[wear]:0xe9a64d
    loft(pack,[[.93,.01,.01,-.153],[.94,.13,.064,-.153],[.98,.148,.079,-.153],[1.25,.14,.075,-.146],[1.33,.117,.064,-.134],[1.36,.07,.04,-.13],[1.37,.005,.004,-.13]],fabric,{n:4})
    loft(pack,[[.977,.01,.002,-.224],[.99,.114,.03,-.224],[1.09,.119,.03,-.224],[1.124,.1,.023,-.224],[1.13,.01,.003,-.224]],0x253549,{n:5})
    const bar=(x,y,z,w,d,h,col)=>put(pack,new T.BoxGeometry(w,d,h),col,x,y,z)
    bar(0,-.255,1.08,.195,.004,.006,0x93a5ac)
    bar(.081,-.259,1.064,.012,.006,.036,accent)
    bar(0,-.225,1.223,.065,.009,.045,0xf6edce).rotation.y=.785
    for(const s of [-1,1]){
      bar(s*.009,-.232,1.223,.005,.004,.022,fabric)
      const curve=new T.CatmullRomCurve3([[.1,-.15,1.3],[.108,-.04,1.427],[.105,.054,1.41],[.127,.094,1.24],[.155,.013,1.08],[.115,-.14,1.01]].map(([x,y,z])=>new T.Vector3(s*x,y,z)))
      put(pack,new T.TubeGeometry(curve,28,.018,8),0x263246)
    }
  }
  const gait=g.GusanMotion.create({sy:몸.폭,sz:몸.키,skirt})
  return {sex,wear,look,scale:몸.키,hip:HIP*몸.키,eye:(girl?1.4:1.46),
    pose(seated){
      pack.visible=bag&&!seated
      root.position.set(0,0,0);root.rotation.set(0,0,0);arms.forEach((o,i)=>{o.position.copy(arm0[i]);o.rotation.y=0});[legL,legR].forEach((l,i)=>{l.position.set(leg0[i],0,HIP);l.rotation.y=0});foot(0,0);foot(1,0);head.rotation.y=0
      if(drape)drape.scale.z=seated?.5:1
      const t=performance.now()/1000,k=1+.008*sin(t*1.9);blink(t);chest.scale.y=spine.scale.y=k;head.rotation.x=.012*sin(t*1.9+.6);head.rotation.z=.03*sin(t*.43)
    },
    // s = {dt, dist:이번 프레임에 간 거리(m), pace:빠르기(m/s), turn:도는 빠르기(rad/s), vz:오르내리는 빠르기, air, seat, held, free:팔을 다른 코드가 쓰는 중}
    walk(s){
      const m=gait.step(s),X=m.shift/몸.폭,Z=m.bob/몸.키,tilt=root.rotation
      if(s.seat){sway(0,0);flap(0,0);for(const e of elbows)e.rotation.x=s.held?.35:.5;return}
      root.position.set(X,0,Z)
      // 윗몸은 골반을 축으로 기울고 비튼다
      tilt.order='ZXY';tilt.set(-m.lean,m.roll,m.twist);pivot.set(0,0,HIP);root.position.add(pivot).sub(pivot.applyEuler(tilt))
      arms.forEach((o,i)=>{o.position.copy(arm0[i]).applyEuler(tilt).add(root.position)})
      head.rotation.x+=m.head.x;head.rotation.y=m.head.y;head.rotation.z+=m.head.z
      ;[[legL,kneeL,m.L,0],[legR,kneeR,m.R,1]].forEach(([l,k,q,i])=>{l.position.set(leg0[i]+X,0,HIP+Z);l.rotation.x=q.hip;l.rotation.y=q.out;k.rotation.x=q.knee;foot(i,q.ankle)})
      sway(m.L.hip+m.lean,m.R.hip+m.lean);flap(m.L.hip+m.lean,m.R.hip+m.lean)
      if(!s.free&&!s.held){armL.rotation.x=m.armL.x;armL.rotation.y=m.armL.y;armR.rotation.x=m.armR.x;armR.rotation.y=m.armR.y}
      if(!s.free){elbows[0].rotation.x=s.held?.35:m.armL.elbow;elbows[1].rotation.x=s.held?.35:m.armR.elbow}
    }}
}
g.GusanStudent={dress,saved,save,name:v=>체형[v.sex].이름+' · '+옷[v.wear]+' · '+(머리[v.sex][v.hair]||Object.values(머리[v.sex])[0])+' · '+비율[v.look].이름,
  hair(v){const k=Object.keys(머리[v.sex]);v.hair=k[(k.indexOf(v.hair)+1)%k.length];return 머리[v.sex][v.hair]},
  look(v){const k=Object.keys(비율);v.look=k[(k.indexOf(v.look)+1)%k.length]},
  next(v){const k=Object.keys(옷);v.wear=k[(k.indexOf(v.wear)+1)%k.length]}}
})(window)
