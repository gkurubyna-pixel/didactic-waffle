// 학생 캐릭터. 남·여 × 교복·체육복(연두 배색, 파랑 배색).
// 방 자료의 'student' 마디(몸통, 왼팔, 왼다리, 왼무릎, 오른팔, 오른다리, 오른무릎)에 옷을 입힌다.
// 1 = 1 m, 앞쪽은 +Y, 위쪽은 +Z.
;(function(g){
'use strict'

// ── 여기만 고치면 옷 색이 바뀝니다 ─────────────────────────
const 교복={겉옷:0x1d1e23, 깃:0x2b2d34, 셔츠:0xf4f5f6, 넥타이:0x3a3d46, 하의:0x18191d, 단추:0x8d9199, 신발:0x141416, 타이츠:0x202126}
// 실제 체육복 사진 기준: 짙은 남색, 세운 깃, 은색 지퍼, 어깨·밑단 옆의 배색, 왼쪽 가슴 마크
const 체육복={겉옷:0x20232f, 깃:0x1b1e29, 지퍼:0xc3c8cf, 하의:0x20232f, 신발:0xf0f1f2}
const 배색={gymLime:0xb4d62a, gymBlue:0x1f55d8}
const 옷={uniform:'교복', gymLime:'체육복(연두)', gymBlue:'체육복(파랑)'}
const 살색=0xf0c3a0, 머리색=0x1c1a1b
const 체형={
  m:{이름:'남학생', 키배율:.95, 어깨:.172, 가슴:.156, 허리:.136, 골반:.144},
  f:{이름:'여학생', 키배율:.90, 어깨:.150, 가슴:.136, 허리:.112, 골반:.142}
}
// ───────────────────────────────────────────────

const KEY='gusan.student.v1'
function saved(){
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&체형[v.sex]&&옷[v.wear])return v}catch{}
  return {sex:'m',wear:'uniform'}
}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}

function dress(T,joints,{sex,wear}){
  const [body,armL,legL,kneeL,armR,legR,kneeR]=joints,b=체형[sex],point=배색[wear],gym=!!point,c=gym?체육복:교복,girl=sex==='f'
  for(const j of joints)for(const o of [...j.children]){
    if(o.userData.student){j.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}
    else if(o.isMesh)o.visible=false
  }
  const mats=new Map()
  const mat=color=>{if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.86,side:T.DoubleSide}));return mats.get(color)}
  const holder=j=>{const h=new T.Group();h.userData.student=true;j.add(h);return h}
  const put=(p,geo,color,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat(color));m.position.set(x,y,z);p.add(m);return m}
  const ball=(p,color,x,y,z,w,d,h)=>put(p,new T.SphereGeometry(1,20,14).scale(w,d,h),color,x,y,z)
  const box=(p,color,x,y,z,w,d,h)=>put(p,new T.BoxGeometry(w,d,h),color,x,y,z)
  const tube=(p,color,x,y,z,top,low,h)=>put(p,new T.CylinderGeometry(top,low,h,18).rotateX(Math.PI/2),color,x,y,z)
  // [반지름, 높이] 목록을 돌려 만든 몸통. 앞뒤는 납작하게 누른다.
  const turned=(p,color,list,depth=.64,pleat=0)=>{
    const geo=new T.LatheGeometry(list.map(([r,z])=>new T.Vector2(r,z)),pleat?96:28).rotateX(Math.PI/2),q=geo.attributes.position
    for(let i=0;i<q.count;i++){
      const x=q.getX(i),y=q.getY(i),k=1+(pleat?pleat*Math.sin(Math.atan2(y,x)*24):0)
      q.setX(i,x*k);q.setY(i,y*k*depth)
    }
    geo.computeVertexNormals();return put(p,geo,color)
  }
  // 옆구리를 감싸는 배색 조각. 앞뒤로 갈수록 좁아진다.
  const patch=(p,color,s,half,list,taper)=>{
    const geo=new T.LatheGeometry(list.map(([r,z])=>new T.Vector2(r,z)),14,Math.PI/2-half,half*2).rotateX(Math.PI/2),q=geo.attributes.position,top=list[list.length-1][1]
    for(let i=0;i<q.count;i++){
      const x=Math.abs(q.getX(i)),y=q.getY(i),u=Math.min(1,Math.abs(Math.atan2(y,x))/half)
      q.setX(i,s*x);q.setY(i,y*.64);q.setZ(i,top-(top-q.getZ(i))*(1-taper*u))
    }
    geo.computeVertexNormals();return put(p,geo,color)
  }
  // 몸통 곡면에 붙는 천 조각. gap은 몸통에서 띄우는 두께
  const plate=(p,color,gap,points)=>{
    const depth=(x,z)=>{let i=1;while(i<torso.length-1&&torso[i+1][1]<z)i++;const [r0,z0]=torso[i],[r1,z1]=torso[Math.min(i+1,torso.length-1)],r=r0+(r1-r0)*Math.min(1,Math.max(0,(z-z0)/(z1-z0||1)));return Math.sqrt(Math.max(.0016,r*r-x*x))*.64+gap}
    const v=points.map(([x,z])=>new T.Vector2(x,z)),out=[],mid=(m,n)=>[(m[0]+n[0])/2,(m[1]+n[1])/2]
    const split=(k,l,m,n)=>{if(!n){for(const [x,z] of [k,l,m])out.push(x,depth(x,z),z);return}const e=mid(k,l),f=mid(l,m),g=mid(m,k);split(k,e,g,n-1);split(e,l,f,n-1);split(g,f,m,n-1);split(e,f,g,n-1)}
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(v,[]))split(points[i],points[j],points[k],3)
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(out,3));geo.computeVertexNormals()
    return put(p,geo,color)
  }

  const torso=[[0,.83],[b.골반,.83],[b.골반+.006,.9],[b.허리,1.05],[b.가슴,1.23],[b.어깨*.93,1.35],[b.어깨*.8,1.415],[.05,1.455],[0,1.455]]
  body.scale.setScalar(b.키배율)
  const root=holder(body),HIP=.88,SHOULDER=1.385
  // 몸통
  turned(root,c.겉옷,torso)
  tube(root,살색,0,0,1.475,.043,.05,.1)
  const front=b.가슴*.64
  if(gym){
    turned(root,c.깃,[[.07,1.425],[.066,1.495],[.058,1.495],[.058,1.45]],.88)
    turned(root,point,[[.067,1.487],[.0675,1.499],[.057,1.499]],.88)
    for(let i=0;i<8;i++){const z=.84+i*.0735;plate(root,c.지퍼,.005,[[-.004,z],[.004,z],[.004,z+.0735],[-.004,z+.0735]])}
    // 어깨 앞뒤의 배색 조각과 밑단 옆 배색
    for(const s of [-1,1]){
      patch(root,point,s,.95,[[b.가슴+.004,1.235],[b.어깨*.93+.004,1.35],[b.어깨*.86+.004,1.385]],.85)
      patch(root,point,s,.6,[[b.골반+.004,.832],[b.골반+.007,.875]],.7)
    }
    // 가슴 마크(입은 사람의 왼쪽)
    const badge=new T.Group();badge.position.set(-b.가슴*.5,front*.9+.008,1.275);badge.rotation.z=.32;root.add(badge)
    box(badge,0xf7f7f5,0,0,0,.05,.008,.032);box(badge,0x2b56b8,0,.002,0,.042,.008,.025);box(badge,0xf7f7f5,0,.004,0,.036,.008,.019)
    for(const [k,q] of [0x2b56b8,0xd8433c,0x2f9a5b].entries())box(badge,q,(1-k)*.0105,.006,0,.006,.008,.012)
  }else{
    plate(root,c.셔츠,.004,[[-.05,1.432],[.05,1.432],[0,1.16]])
    for(const s of [-1,1]){
      plate(root,c.깃,.009,[[s*.052,1.44],[s*.088,1.36],[s*.004,1.135],[s*.012,1.2]])
      plate(root,c.셔츠,.012,[[s*.004,1.425],[s*.046,1.45],[s*.05,1.395]])
    }
    if(girl)for(const s of [-1,1])plate(root,c.넥타이,.016,[[0,1.4],[s*.047,1.425],[s*.047,1.372]])
    else plate(root,c.넥타이,.014,[[-.011,1.41],[.011,1.41],[.017,1.21],[0,1.185],[-.017,1.21]])
    for(const z of [1.09,1.01])ball(root,c.단추,.012,b.허리*.64+.012,z,.008,.005,.008)
    box(root,c.깃,-b.가슴*.52,front*.86,1.255,.052,.014,.008)
  }
  // 머리
  const head=new T.Group();head.position.z=1.605;root.add(head)
  ball(head,살색,0,.004,0,.092,.1,.12)
  for(const s of [-1,1]){
    ball(head,살색,s*.093,-.004,-.012,.014,.021,.029)
    ball(head,0x231f20,s*.035,.096,.004,.0095,.007,.0135)
    box(head,머리색,s*.036,.099,.033,.028,.006,.005)
  }
  ball(head,0xe5b08c,0,.104,-.024,.01,.011,.013)
  box(head,0xb0685e,0,.094,-.057,.03,.007,.005)
  // 머리카락: 얼굴 앞을 비운 덮개 + 앞머리
  const cover=new T.SphereGeometry(1,28,18).scale(.103,.112,.13),hp=cover.attributes.position
  for(let i=0;i<hp.count;i++){
    const y=hp.getY(i),z=hp.getZ(i)
    if(y>.012&&z<.055)hp.setY(i,.012)
    if(z<-.05&&!girl)hp.setZ(i,-.05)
  }
  cover.computeVertexNormals();put(head,cover,머리색,0,-.006,.012)
  for(const [x,w,h] of girl?[[-.03,.046,.028],[0,.044,.026],[.03,.046,.028]]:[[-.03,.045,.031],[.004,.05,.029],[.032,.043,.031]])ball(head,머리색,x,.076,.071,w,.034,h)
  if(girl){
    ball(head,머리색,0,-.052,-.075,.094,.058,.135)
    for(const s of [-1,1])ball(head,머리색,s*.087,.01,-.052,.02,.036,.112)
  }
  // 팔
  for(const [arm,s] of [[armL,-1],[armR,1]]){
    arm.position.set(s*(b.어깨-.004),0,SHOULDER-.02)
    const a=holder(arm)
    ball(a,c.겉옷,-s*.022,0,-.012,.062,.058,.058)
    tube(a,c.겉옷,0,0,-.26,.046,.036,.5)
    if(gym){ball(a,point,s*.0125,0,-.10,.036,.034,.09);tube(a,c.깃,0,0,-.505,.034,.032,.03)}
    else tube(a,c.셔츠,0,0,-.514,.0335,.0335,.016)
    ball(a,살색,0,.004,-.565,.024,.031,.048)
  }
  // 다리
  const skirt=girl&&!gym
  for(const [leg,knee,s] of [[legL,kneeL,-1],[legR,kneeR,1]]){
    leg.position.set(s*(girl?.066:.074),0,HIP);knee.position.set(0,0,-.42)
    const t=holder(leg),k=holder(knee),cloth=skirt?교복.타이츠:c.하의
    ball(t,cloth,-s*.004,0,-.03,.064,.07,.05)
    tube(t,cloth,0,0,-.21,skirt?.066:.073,skirt?.047:.058,.42)
    ball(k,cloth,0,0,0,skirt?.047:.058,skirt?.049:.06,.052)
    tube(k,cloth,0,0,-.195,skirt?.046:.057,skirt?.031:.05,.39)
    ball(k,c.신발,0,.042,-.425,.045,.105,.036)
    box(k,gym?0xc9ced4:0x0d0d0e,0,.042,-.452,.084,.2,.014)
  }
  let cloth=null
  if(skirt){
    cloth=new T.Group();cloth.position.z=1.0;root.add(cloth)
    turned(cloth,c.하의,[[b.허리+.004,.02],[b.골반+.016,-.12],[b.골반+.05,-.4]],.72,.022)
  }
  return {sex,wear,scale:b.키배율,hip:HIP*b.키배율,
    eye:(girl?1.42:1.5),
    pose(seated){if(cloth){cloth.scale.z=seated?.5:1}}}
}
g.GusanStudent={dress,saved,save,name:v=>체형[v.sex].이름+' · '+옷[v.wear],
  next(v){const k=Object.keys(옷);v.wear=k[(k.indexOf(v.wear)+1)%k.length]}}
})(window)
