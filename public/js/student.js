// 학생 캐릭터. 남·여 × 체육복(연두 배색, 파랑 배색).
// 방 자료의 'student' 마디(몸통, 왼팔, 왼다리, 왼무릎, 오른팔, 오른다리, 오른무릎)에 옷을 입힌다.
// 1 = 1 m, 앞쪽은 +Y, 위쪽은 +Z.
;(function(g){
'use strict'

// ── 여기만 고치면 옷 색이 바뀝니다 ─────────────────────────
// 실제 체육복 사진 기준: 짙은 남색, 세운 깃, 은색 지퍼, 어깨·밑단 옆의 배색, 왼쪽 가슴 마크
const 체육복={겉옷:0x20232f, 깃:0x1b1e29, 지퍼:0xc3c8cf, 하의:0x20232f, 신발:0xf0f1f2}
const 배색={gymLime:0xb4d62a, gymBlue:0x1f55d8}
const 옷={gymLime:'체육복(연두)', gymBlue:'체육복(파랑)'}
const 살색=0xf0c3a0, 머리색=0x1c1a1b
const 체형={
  m:{이름:'남학생', 키배율:.95, 어깨:.172, 가슴:.156, 허리:.136, 골반:.144},
  f:{이름:'여학생', 키배율:.90, 어깨:.150, 가슴:.136, 허리:.112, 골반:.142}
}
// ───────────────────────────────────────────────

const KEY='gusan.student.v1'
function saved(){
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&체형[v.sex]&&옷[v.wear])return v}catch{}
  return {sex:'m',wear:'gymLime'}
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

function dress(T,joints,{sex,wear}){
  const [body,armL,legL,kneeL,armR,legR,kneeR]=joints,b=체형[sex],c=체육복,girl=sex==='f',{PI,sin,cos,abs,min,max,sign}=Math
  const hex=n=>'#'+n.toString(16).padStart(6,'0'),point=hex(배색[wear])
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

  body.scale.setScalar(b.키배율)
  const root=holder(body),HIP=.88,SHOULDER=1.375,W=b.어깨,hem=.8

  // ── 몸통 ──
  const torso=girl?
    [[hem,.142,.1],[.93,.139,.094],[1.05,b.허리+.004,.084],[1.2,b.가슴,.104,.004],[1.31,W*.985,.094],[1.37,W*.93,.082],[1.415,W*.68,.068,-.004],[1.45,.058,.052,-.006],[1.462,.045,.044,-.006]]:
    [[hem,b.골반+.008,.102],[.9,b.골반+.005,.1],[1.05,b.허리+.006,.092],[1.21,b.가슴+.004,.108,.004],[1.32,W*.985,.102],[1.375,W*.93,.09],[1.42,W*.68,.074,-.004],[1.455,.062,.056,-.006],[1.467,.048,.047,-.006]]
  const X0=-.2,X1=.2,Z0=.78,Z1=1.49,cloth=hex(c.겉옷),shade='rgba(0,0,0,.35)',light='rgba(255,255,255,.10)'
  const line=(p,X,Z,q,color,w)=>{p.strokeStyle=color;p.lineWidth=w;p.lineCap=p.lineJoin='round';p.beginPath();for(const [x,z] of q)p.lineTo(X(x),Z(z));p.stroke()}
  const side=(p,X,Z)=>{for(const s of [-1,1]){                 // 체육복 배색: 어깨에서 겨드랑이로 내려오는 조각과 밑단 옆
    p.fillStyle=point;p.beginPath();p.moveTo(X(s*W*.62),Z(1.425));p.quadraticCurveTo(X(s*W*.66),Z(1.33),X(s*W*1.1),Z(1.225));p.lineTo(X(s*W*1.1),Z(1.262));p.quadraticCurveTo(X(s*W*.84),Z(1.335),X(s*W*.8),Z(1.425));p.fill()
    p.beginPath();p.moveTo(X(s*W*.62),Z(hem-.01));p.quadraticCurveTo(X(s*W*.8),Z(hem+.02),X(s*W*1.1),Z(hem+.085));p.lineTo(X(s*W*1.1),Z(hem-.01));p.fill()}}
  const front=picture(X0,X1,Z0,Z1,(p,X,Z,S)=>{
    p.fillStyle=cloth;p.fillRect(0,0,1e4,1e4)
    side(p,X,Z);line(p,X,Z,[[0,1.49],[0,.78]],hex(c.지퍼),.009*S);line(p,X,Z,[[0,1.49],[0,.78]],'#8d939c',.002*S)
    for(const s of [-1,1])line(p,X,Z,[[s*.07,1.02],[s*.105,.9]],shade,.004*S)
    mark(p,X(-W*.5),Z(1.268),.05*S);line(p,X,Z,[[-.2,hem+.022],[.2,hem+.022]],shade,.003*S)
  })
  const back=picture(X0,X1,Z0,Z1,(p,X,Z,S)=>{p.fillStyle=cloth;p.fillRect(0,0,1e4,1e4);side(p,X,Z);line(p,X,Z,[[-.2,1.36],[.2,1.36]],light,.002*S)},900)
  loft(root,torso,front,{n:2.5,from:0,to:PI,seg:36,rows:44});loft(root,torso,back,{n:2.5,from:PI,to:2*PI,seg:28,rows:36})
  loft(root,[[hem,torso[0][1],torso[0][2]],[hem+.004,.02,.02]],c.하의,{n:2.5,rows:2})
  loft(root,[[1.43,.05,.05,-.004],[1.48,.044,.046,-.002],[1.56,.044,.047,.002]],살색)
  // 세운 깃
    loft(root,[[1.432,.068,.062,-.004],[1.47,.061,.06,-.002],[1.505,.06,.061,.002],[1.507,.054,.055,.002],[1.47,.054,.054,0]],c.깃)
    loft(root,[[1.497,.0612,.0622,.002],[1.509,.0608,.0618,.002],[1.51,.053,.054,.002]],배색[wear])

  // ── 머리 ──
  const head=new T.Group();head.position.z=1.622;head.scale.setScalar(girl?1.06:1.04);root.add(head)
  const skull=[[-.121,.008,.006,.05],[-.115,.03,.026,.04],[-.096,girl?.05:.055,.052,.025],[-.06,girl?.073:.077,.08,.009],[-.015,.088,.095,.002],[.035,.091,.1,-.003],[.08,.077,.088,-.006],[.112,.044,.052,-.007],[.124,.004,.004,-.007]]
  const skin=hex(살색),face=picture(-.1,.1,-.13,.13,(p,X,Z,S)=>{
    p.fillStyle=skin;p.fillRect(0,0,1e4,1e4)
    for(const s of [-1,1]){const g=p.createRadialGradient(X(s*.05),Z(-.045),0,X(s*.05),Z(-.045),.026*S);g.addColorStop(0,girl?'rgba(236,120,110,.34)':'rgba(226,125,100,.2)');g.addColorStop(1,'rgba(236,120,110,0)');p.fillStyle=g;p.fillRect(0,0,1e4,1e4)}
    for(const s of [-1,1]){
      const x=X(s*.0355),z=Z(-.008),w=.0135*S,h=(girl?.0125:.0105)*S,look=.0008*S
      p.save();p.beginPath();p.ellipse(x,z,w,h,0,0,7);p.fillStyle='#fdfdfd';p.fill();p.clip()
      p.fillStyle='#3a2418';p.beginPath();p.ellipse(x-s*look,z,h*.84,h*.98,0,0,7);p.fill()
      p.fillStyle='#6b4630';p.beginPath();p.ellipse(x-s*look,z+h*.4,h*.56,h*.46,0,0,7);p.fill()
      p.fillStyle='#120c0a';p.beginPath();p.arc(x-s*look,z,h*.42,0,7);p.fill()
      p.fillStyle='rgba(60,35,30,.28)';p.fillRect(x-w,z-h,w*2,h*.42)
      p.fillStyle='#fff';p.beginPath();p.arc(x+h*.3,z-h*.36,h*.25,0,7);p.fill();p.restore()
      p.strokeStyle='#241815';p.lineCap='round';p.lineWidth=(girl?.0034:.0028)*S;p.beginPath();p.ellipse(x,z,w*1.04,h*1.03,0,PI*1.06,PI*1.94);p.stroke()
      if(girl){p.lineWidth=.0022*S;p.beginPath();p.moveTo(x-s*w*.95,z-h*.3);p.lineTo(x-s*w*1.22,z-h*.62);p.stroke()}
      p.strokeStyle='rgba(90,50,40,.35)';p.lineWidth=.0012*S;p.beginPath();p.ellipse(x,z,w*.95,h,0,PI*.2,PI*.8);p.stroke()
      p.strokeStyle='#2b201d';p.lineWidth=(girl?.0034:.0052)*S;p.beginPath();p.moveTo(X(s*.0225),Z(.0185));p.quadraticCurveTo(X(s*.036),Z(.0275),X(s*.0525),Z(girl?.0185:.0195));p.stroke()
    }
    p.strokeStyle='rgba(176,104,78,.55)';p.lineWidth=.002*S;p.beginPath();p.arc(X(0),Z(-.041),.0062*S,PI*.2,PI*.8);p.stroke()
    p.strokeStyle=girl?'#b9524e':'#a05a4c';p.lineWidth=.0029*S;p.beginPath();p.moveTo(X(-.0155),Z(-.068));p.quadraticCurveTo(X(0),Z(-.0765),X(.0155),Z(-.068));p.stroke()
    if(girl){p.strokeStyle='rgba(214,110,104,.6)';p.lineWidth=.003*S;p.beginPath();p.moveTo(X(-.007),Z(-.0755));p.quadraticCurveTo(X(0),Z(-.078),X(.007),Z(-.0755));p.stroke()}
  },3000)
  face.roughness=.7
  loft(head,skull,face,{from:0,to:PI,seg:40,rows:40});loft(head,skull,mat(살색,.7),{from:PI,to:2*PI,seg:28,rows:28})
  ball(head,mat(살색,.7),0,.099,-.035,.0085,.0095,.0115)
  for(const s of [-1,1]){const e=ball(head,mat(살색,.7),s*.0905,-.008,-.012,.009,.019,.027);e.rotation.z=s*.35;ball(head,mat(0xdca07c,.8),s*.0965,-.003,-.012,.0035,.011,.017).rotation.z=s*.35}

  // 머리카락: 정수리에서 내려오는 결이 있는 곡면. edge는 얼굴 쪽 0 → 뒤통수 π에서 끝나는 각도
  const hair=mat(머리색,.5),steps=girl?[[0,1.2],[.55,1.24],[.8,1.42],[1.02,1.8],[1.35,1.95],[PI,2.1]]:[[0,1.0],[.5,1.08],[.8,1.3],[.98,1.7],[1.18,1.8],[1.36,1.5],[1.62,1.66],[1.85,2.02],[PI,2.2]]
  const edge=f=>{let i=1;while(i<steps.length-1&&steps[i][0]<f)i++;const [a,p]=steps[i-1],[d,q]=steps[i],u=max(0,min(1,(f-a)/(d-a)));return p+(q-p)*u*u*(3-2*u)}
  {
    const A=200,R=26,pos=[],idx=[]
    for(let i=0;i<=R+1;i++)for(let j=0;j<=A;j++){
      const f=j/A*2*PI-PI,F=abs(f),v=min(1,i/R),bang=max(0,1-F/.95)
      const saw=(n,o)=>{const u=((f*n+o)%1+1)%1;return u<.68?u/.68:(1-u)/.32},tip=bang*(girl?.15*saw(2.6,.2)+.06*saw(6.1,.5)-.05:.25*saw(1.9,.35)+.08*saw(4.7,.1)-.07)+(1-bang)*.035*sin(f*19)                       // 앞머리 끝은 갈래지게
      const th=v*(edge(F)+tip),comb=1+v*(.022*sin(f*17+2.2*sin(f*2+.6))+.013*sin(f*41)+bang*.03*saw(girl?2.6:1.9,girl?.2:.35)),k=(i>R?.9:1)*comb*(1+(girl?.012:.03)*sin(min(PI,th*1.7))*(1-bang*.4))
      pos.push(.1005*k*sin(th)*sin(f),-.009+.1175*k*sin(th)*cos(f),.006+.132*(i>R?.985:1)*(1+(girl?0:.02)*(1-v))*cos(th))
      if(i<=R&&j<A){const q=i*(A+1)+j,w=q+A+1;idx.push(q,w,q+1,q+1,w,w+1)}
    }
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setIndex(idx);o.computeVertexNormals();put(head,o,hair)
  }
  if(girl){                                                            // 어깨에 닿는 단발
    const wave=(v,a,t)=>{const k=1+.018*sin(a*21+1.5*sin(a*3))+.01*sin(a*47);return [v[0]*k,-.009+(v[1]+.009)*k,v[2]-(t<.12?.012*abs(sin(a*9)):0)]}
    loft(head,[[-.158,.083,.09,-.012],[-.148,.098,.106,-.012],[-.11,.106,.115,-.011],[-.05,.107,.119,-.01],[.01,.103,.119,-.009],[.05,.09,.108,-.009]],hair,{from:PI*.87,to:PI*2.13,seg:110,rows:22,warp:wave})
    loft(head,[[-.156,.078,.084,-.012],[-.1,.094,.1,-.011],[0,.094,.1,-.009]],mat(0x120e0f,.9),{from:PI*.87,to:PI*2.13,seg:50,rows:10})
  }

  // ── 팔 ── 어깨 관절 아래에 살짝 굽은 팔꿈치를 둔다
  const elbows=[],R=girl?.88:1
  const sleeve=()=>picture(-.09,.09,-.3,.07,(p,X,Z)=>{p.fillStyle=cloth;p.fillRect(0,0,1e4,1e4);p.fillStyle=point;p.beginPath();p.moveTo(X(-.05),Z(.07));p.quadraticCurveTo(X(-.034),Z(-.07),X(0),Z(-.17));p.quadraticCurveTo(X(.034),Z(-.07),X(.05),Z(.07));p.fill();p.strokeStyle=cloth;p.lineWidth=7;p.beginPath();p.moveTo(X(0),Z(.07));p.lineTo(X(0),Z(-.13));p.stroke()},900)
  for(const [arm,s] of [[armL,-1],[armR,1]]){
    arm.position.set(s*(W-.027*R),-.002,SHOULDER-.03)
    const a=holder(arm);a.rotation.y=-s*.05;const m=sleeve();m.userData.uv=(x,y,z)=>[x*s>0?.5+y/.18:.0,(z+.3)/.37]
    loft(a,[[-.285,.041*R,.043*R],[-.2,.046*R,.05*R],[-.09,.052*R,.058*R],[-.01,.054*R,.061*R],[.03,.045*R,.054*R],[.052,.026*R,.034*R],[.06,.002,.002]],m,{seg:32,rows:26})
    const f=new T.Group();f.position.z=-.275;a.add(f);elbows.push(f)
    loft(f,[[-.225,.034*R,.037*R],[-.212,.0365*R,.039*R],[-.11,.039*R,.042*R],[-.02,.0415*R,.0435*R],[.015,.036*R,.038*R],[.03,.004,.004]],c.겉옷,{seg:28,rows:18})
    loft(f,[[-.228,.031*R,.033*R],[-.226,.0355*R,.038*R],[-.2,.0372*R,.0398*R],[-.198,.034*R,.036*R]],배색[wear],{seg:28,rows:8})
    // 손: 손바닥, 살짝 말린 네 손가락, 엄지
    const h=new T.Group();h.position.z=-.232;h.scale.setScalar(girl?.88:1);f.add(h);const sk=mat(살색,.7)
    loft(h,[[-.062,.0125,.029,.002],[-.04,.0155,.034,.002],[-.015,.0165,.029],[.004,.0175,.021],[.02,.017,.02]],sk,{n:2.6,seg:20,rows:12})
    for(let i=0;i<4;i++){const y=.0265-i*.0165,l=[.036,.041,.038,.03][i],g=new T.Group();g.position.set(0,y,-.058);g.rotation.y=s*.28;h.add(g);loft(g,[[-l,.0025,.0025],[-l+.006,.0068,.007],[-l*.4,.008,.0082],[.008,.0085,.0085]],sk,{seg:10,rows:8})}
    const t=new T.Group();t.position.set(-s*.006,.026,-.016);t.rotation.set(.62,s*.18,0);h.add(t);loft(t,[[-.046,.003,.003],[-.039,.0078,.0082],[-.018,.0092,.0095],[.006,.0095,.01]],sk,{seg:10,rows:8})
  }

  // ── 다리와 신발 ──
  const G=girl?.93:1
  for(const [leg,knee,s] of [[legL,kneeL,-1],[legR,kneeR,1]]){
    leg.position.set(s*(girl?.066:.073),0,HIP);knee.position.set(0,0,-.42)
    const t=holder(leg),k=holder(knee),pants=mat(c.하의)
    loft(t,[[-.445,.05*G,.054*G],[-.42,.0555*G,.06*G],[-.3,.062*G,.069*G],[-.12,.0715*G,.083*G],[0,.073*G,.09*G],[.05,.066*G,.086*G]],pants,{n:2.3,seg:32,rows:20})
    loft(k,[[-.415,.047*G,.056*G,.004],[-.4,.048*G,.057*G,.003],[-.2,.0515*G,.058*G],[-.04,.0545*G,.0585*G],[.015,.0545*G,.0585*G],[.045,.04*G,.045*G]],pants,{n:2.3,seg:32,rows:20})
    loft(k,[[-.4,.0485*G,.0575*G,.003],[-.37,.0492*G,.0578*G,.002]],배색[wear],{n:2.3,rows:3,from:s>0?-.5:PI-.5,to:s>0?.5:PI+.5,seg:8,warp:v=>[v[0]*1.03,v[1],v[2]]})
    // 신발: 발등이 뒤에서 앞으로 낮아지는 모양 + 밑창
    const foot=[[-.447,.04,.118,.043],[-.435,.043,.123,.043],[-.415,.041,.115,.04],[-.393,.035,.08,.018],[-.37,.031,.045,-.004],[-.36,.029,.04,-.006]],toe=v=>{const u=(v[1]-.043)/.12;return [v[0]*(1+.13*u-.16*max(0,u)**6),v[1],v[2]]}
    loft(k,foot.map(([z,w,d,y])=>[z,w*(girl?.92:1),d*(girl?.93:1),y]),mat(c.신발,.75),{n:2.4,seg:36,rows:20,warp:toe})
    loft(k,[[-.462,.038,.12,.043],[-.46,.0445,.126,.043],[-.446,.0445,.126,.043],[-.444,.04,.12,.043]].map(([z,w,d,y])=>[z,w*(girl?.92:1),d*(girl?.93:1),y]),0xdfe3e8,{n:2.4,seg:36,rows:6,warp:toe})
    for(const e of [-1,1])loft(k,[[-.432,.0432,.05,.04],[-.408,.0405,.034,.028]].map(([z,w,d,y])=>[z,w*(girl?.94:1.015),d,y]),배색[wear],{seg:6,rows:4,from:e>0?-.35:PI-.35,to:e>0?.35:PI+.35,warp:toe})
  }
  // 숨쉬기와 걸음: 팔꿈치와 무릎을 자연스럽게 굽힌다
  const chest=root.children[0],spine=root.children[1]
  return {sex,wear,scale:b.키배율,hip:HIP*b.키배율,eye:(girl?1.42:1.5),
    pose(){
      const t=performance.now()/1000,k=1+.008*sin(t*1.9);chest.scale.y=spine.scale.y=k;head.rotation.x=.012*sin(t*1.9+.6);head.rotation.z=.03*sin(t*.43)
    },
    walk(q,seated,held){
      elbows[0].rotation.x=held?.35:seated?.5:.16+max(0,-q)*.9;elbows[1].rotation.x=held?.35:seated?.5:.16+max(0,q)*.9
      if(!seated){kneeL.rotation.x=min(0,q)*1.05;kneeR.rotation.x=min(0,-q)*1.05}
    }}
}
g.GusanStudent={dress,saved,save,name:v=>체형[v.sex].이름+' · '+옷[v.wear],
  next(v){const k=Object.keys(옷);v.wear=k[(k.indexOf(v.wear)+1)%k.length]}}
})(window)
