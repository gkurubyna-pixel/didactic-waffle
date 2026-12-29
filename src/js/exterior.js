// 구산고등학교 전경. 드론 수직 사진에서 잰 평면(px)과 2026학년도 배치도의 층 구성으로 만든 모형이다.
// 평면 좌표는 드론 사진 px 그대로 쓴다. x 오른쪽 = 운동장 쪽, y 아래 = 가야로 쪽, 10.2px = 1m.
// 높이 z와 화면 속 길이의 단위는 1 = 약 0.126m, 한 층 F = 31(약 3.9m).
;(function(g){
'use strict'

// ── 색과 높이: 실제와 다르면 여기를 고칩니다 ───────────────────
const 색={벽돌:'#ad7a62',벽돌진한:'#966450',자주:'#6d2630',줄:'#e4dccf',창틀:'#f1eee7',유리:'#7fa0af',계단유리:'#93b5b9',기둥:'#b98a72',어둠:'#4a3f3d',
  초록지붕:'#4a9e63',체육관지붕:'#55a5b2',패널:'#c9ccd1',태양광:'#26314a',바닥:'#cfc6b9',모래:'#d9b987',옹벽:'#a9a59c',잔디:'#6fa257',아스팔트:'#5f656e',
  빨강:'#e0472f',파랑:'#2e6fd6',노랑:'#f2b632'}
const F=31, 진입로=-1.5*F, 광장=0, 운동장=F
const 학생동높이=운동장+4*F+8, 교사동높이=4*F+8, 체육관높이=112, 계단탑높이=5*F+14, 연결로높이=4*F+4
// ───────────────────────────────────────────────────────────
const {sin,cos,PI,min,max,round,floor,hypot,sqrt}=Math
const LOW=진입로,L1=운동장,ZB=학생동높이,ZC=교사동높이,ZG=체육관높이,ZT=계단탑높이,ZBR=연결로높이
const K=2000/2576, X=x=>x*K-1050, Y=y=>600-y*K               // 사진 px → 화면 속 좌표
const clamp=(v,a=0,b=1)=>max(a,min(b,v)), mix=(a,b,t)=>a+(b-a)*t
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
const ring=(cx,cy,rx,ry,n=40)=>Array.from({length:n},(_,i)=>[cx+rx*cos(i*2*PI/n),cy+ry*sin(i*2*PI/n)])
const random=seed=>()=>(seed=seed*16807%2147483647)/2147483647

// 학교 부지 경계
const SITE=[[405,715],[440,645],[760,638],[1425,108],[1775,45],[2300,40],[2300,1290],[405,1290]]
function inside(x,y,p=SITE){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c}
function edge(x,y){let m=1e9;for(let i=0;i<SITE.length;i++){const [a,b]=SITE[i],[c,d]=SITE[(i+1)%SITE.length],u=c-a,v=d-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v));m=min(m,hypot(x-a-t*u,y-b-t*v))}return m}

// 땅 높이: 부지 가까이는 학교 바닥 높이에 맞추고, 멀어질수록 실제 고도를 따른다
const N=31,DEM=(()=>{
  const a=g.GusanMap.dem,at=(b,i,j)=>b[clamp(j,0,30)*N+clamp(i,0,30)]
  const around=(b,i,j)=>{const r=[];for(let v=max(0,j-1);v<=min(30,j+1);v++)for(let u=max(0,i-1);u<=min(30,i+1);u++)r.push(at(b,u,v));return r}
  const low=a.map((v,k)=>{const i=k%N,j=floor(k/N);return -4500+400*j>1300&&v<60?min(...around(a,i,j)):v})   // 시내는 건물 높이가 섞여 있다
  return low.map((_,k)=>{const r=around(low,k%N,floor(k/N));return r.reduce((p,q)=>p+q)/r.length})
})()
function metres(x,y){const a=clamp((x+4500)/400,0,29.999),b=clamp((y+4500)/400,0,29.999),i=floor(a),j=floor(b),u=a-i,v=b-j;return (DEM[j*N+i]*(1-u)+DEM[j*N+i+1]*u)*(1-v)+(DEM[j*N+N+i]*(1-u)+DEM[j*N+N+i+1]*u)*v}
const zero=metres(1290,915)
function land(x,y){
  const base=y>=1190&&(y>=1290||inside(x,y))?LOW:x>2200?(y<938?L1:mix(L1,LOW,clamp((y-938)/352))):(y<715?L1:mix(L1,LOW,clamp((y-715)/575)))
  if(inside(x,y))return base
  let w=clamp((edge(x,y)-100)/600);w=w*w*(3-2*w)
  return mix(base,(metres(x,y)-zero)*F/3.9,w)
}
const wooded=(x,y)=>{const r=metres(x,y)-zero;return r>7||(y<1290&&x<2300)||(y<-200&&r>2)}

g.GusanExterior=function(canvas,{hero=false}={}){
  const T=g.THREE,phone=min(screen.width,screen.height)<700
  const ren=new T.WebGLRenderer({canvas,antialias:true})
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,2,40000);cam.up.set(0,0,1)
  scene.fog=new T.Fog(0xc4dcea,3200,15000)
  const sky=new T.Mesh(new T.SphereGeometry(30000,24,14),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    vertexShader:'varying float h;void main(){h=position.z/30000.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.80,.90,.96),vec3(.25,.58,.90),smoothstep(0.,.42,h)),1.);}'}))
  sky.renderOrder=-5;scene.add(sky)
  const amb=new T.HemisphereLight(0xffffff,0xb9b3a4,1.9);amb.position.set(0,0,1);scene.add(amb)
  const sun=new T.DirectionalLight(0xfff1d8,2.3);sun.position.set(1100,-1500,1500);sun.target.position.set(0,60,0);scene.add(sun,sun.target)
  sun.castShadow=true;sun.shadow.mapSize.set(phone?2048:4096,phone?2048:4096);sun.shadow.normalBias=2.5
  Object.assign(sun.shadow.camera,{left:-1050,right:1050,top:900,bottom:-900,near:200,far:4200})

  // ── 면 모으기: 네모와 다각형을 한 덩어리로 묶어 한 번에 그린다 ──
  const tint={};const lin=c=>tint[c]||(tint[c]=new T.Color(c).toArray())
  function sheet(){
    const p=[],c=[],n=[],v=(q,m,k)=>{p.push(...q);n.push(...m);c.push(...k)}
    const s={
      get count(){return p.length/3},
      tri(a,b,d,color,m){
        if(!m){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=hypot(...m)||1;m=m.map(e=>e/l)}
        const k=lin(color);v(a,m,k);v(b,m,k);v(d,m,k)
      },
      quad(a,b,d,e,color){s.tri(a,b,d,color);s.tri(a,d,e,color)},
      // 바닥 다각형(사진 좌표)
      flat(pts,z,color){
        const q=pts.map(([x,y])=>new T.Vector2(X(x),Y(y)));if(T.ShapeUtils.area(q)<0)q.reverse()
        for(const [a,b,d] of T.ShapeUtils.triangulateShape(q,[]))s.tri([q[a].x,q[a].y,z],[q[b].x,q[b].y,z],[q[d].x,q[d].y,z],color,[0,0,1])
      },
      // 상자(사진 좌표)
      box(x0,x1,y0,y1,z0,z1,color,top=color){
        const a=X(x0),b=X(x1),d=Y(y1),e=Y(y0)
        s.quad([a,d,z0],[b,d,z0],[b,d,z1],[a,d,z1],color);s.quad([b,d,z0],[b,e,z0],[b,e,z1],[b,d,z1],color)
        s.quad([b,e,z0],[a,e,z0],[a,e,z1],[b,e,z1],color);s.quad([a,e,z0],[a,d,z0],[a,d,z1],[a,e,z1],color)
        if(top)s.quad([a,d,z1],[b,d,z1],[b,e,z1],[a,e,z1],top)
      },
      // 띠: 꺾은선을 폭 w로
      line(pts,z,w,color,close){
        const q=close?[...pts,pts[0]]:pts
        for(let i=0;i+1<q.length;i++){const [a,b]=q[i],[d,e]=q[i+1],l=hypot(d-a,e-b)||1,u=-(e-b)/l*w/2,t=(d-a)/l*w/2;s.flat([[a+u,b+t],[d+u,e+t],[d-u,e-t],[a-u,b-t]],z,color)}
      },
      mesh(cast,more={}){
        const o=new T.BufferGeometry();for(const [k,d] of [['position',p],['normal',n],['color',c]])o.setAttribute(k,new T.Float32BufferAttribute(d,3))
        const m=new T.Mesh(o,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...more}));m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m
      }
    };return s
  }
  const S=sheet(),G=sheet(),C=sheet()      // 학교, 학교 바닥, 주변 건물
  function decal(a,b,d,e,w,h,paint){       // 그림을 붙인 네모
    const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d,...e],3));o.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));o.setIndex([0,1,2,0,2,3]);o.computeVertexNormals()
    const m=new T.Mesh(o,new T.MeshLambertMaterial({map:t,transparent:true,side:T.DoubleSide}));scene.add(m);return m
  }
  function emblem(p,x,y,w){                // 교표
    p.save();p.translate(x,y);p.scale(w/610,w/610);p.translate(-45,-25)
    const f=(c,...r)=>{p.fillStyle=c;for(const q of r)p.fillRect(...q)},s=(c,q)=>{p.fillStyle=c;p.beginPath();q.forEach(e=>p.lineTo(...e));p.fill()}
    f('#1f2be0',[45,25,478,36],[45,420,607,36]);s('#1f2be0',[[468,25],[523,25],[652,385],[590,385]])
    f('#127a1e',[45,98,135,32],[114,98,66,287],[195,98,64,32]);s('#f01414',[[283,100],[382,385],[312,385],[266,248],[238,385],[183,385]])
    p.fillStyle='#1f2be0';p.beginPath();p.arc(265,375,30,0,7);p.fill();f('#e8e800',[380,98,66,287],[380,345,190,40],[446,130,48,36]);p.restore()
  }
  const name=(ink,gap)=>(p,w,h)=>{
    p.fillStyle='#fff';p.fillRect(0,h*.08,h*1.12,h*.84);emblem(p,h*.08,h*.16,h*.96)
    p.fillStyle=ink;p.textBaseline='middle';p.font=`900 ${h*.8}px "Apple SD Gothic Neo","Malgun Gothic",sans-serif`
    const x=h*1.4;[...'구산고등학교'].forEach((c,i)=>p.fillText(c,x+(w-x)*i/6,h*.54,(w-x)/6-gap))
  }

  // ── 벽면: u는 밖에서 볼 때 왼쪽 0 → 오른쪽 1 ──
  const DIR={S:[0,-1],E:[1,0],N:[0,1],W:[-1,0]}
  class Face{
    constructor(side,A,B){this.side=side;this.A=A;this.B=B;this.n=DIR[side];this.L=hypot(B[0]-A[0],B[1]-A[1])}
    at(u,z,off){return [mix(this.A[0],this.B[0],u)+this.n[0]*off,mix(this.A[1],this.B[1],u)+this.n[1]*off,z]}
    q(u0,u1,z0,z1,c,off=.6){S.quad(this.at(u0,z0,off),this.at(u1,z0,off),this.at(u1,z1,off),this.at(u0,z1,off),c)}
    bands(zs,u0=0,u1=1){for(const z of zs)this.q(u0,u1,z-1.2,z+1.2,색.줄,u0>0?1.4:.65)}
    // 한 층의 창 n칸. z는 그 층 바닥, over는 창 위 색띠
    wins(z,n,u0=0,u1=1,{w=.64,sill=.3,h=.46,over,mull=true,off=0}={}){
      const b=(u1-u0)/n,m=1.3/max(this.L,1),a=z+sill*F,t=a+h*F
      for(let i=0;i<n;i++){
        const c=u0+(i+.5)*b,k=b*w/2
        this.q(c-k,c+k,a-1.3,t+1.3,색.창틀,1+off);this.q(c-k+m,c+k-m,a,t,색.유리,1.5+off)
        if(mull){this.q(c-m*.5,c+m*.5,a,t,색.창틀,1.9+off);this.q(c-k+m,c+k-m,a+(t-a)*.36,a+(t-a)*.36+1,색.창틀,1.9+off)}
        const o=over&&over[i%over.length];if(o)this.q(c-k,c+k,t+2,t+4.4,o,2)
      }
    }
    glass(u0,u1,z0,z1,cols=2,rows=max(2,floor((z1-z0)/15))){     // 계단실 유리면
      const m=1.2/max(this.L,1);this.q(u0,u1,z0,z1,색.창틀,1);this.q(u0+m,u1-m,z0+1.2,z1-1.2,색.계단유리,1.5)
      for(let k=1;k<rows;k++){const z=mix(z0,z1,k/rows);this.q(u0,u1,z-.7,z+.7,색.창틀,1.9)}
      for(let k=1;k<cols;k++){const u=mix(u0,u1,k/cols);this.q(u-m*.45,u+m*.45,z0,z1,색.창틀,1.9)}
    }
    open(u0,u1,z0,z1,n=3,back=색.어둠){                          // 기둥만 있고 뚫린 층
      this.q(u0,u1,z0,z1,back,1);const w=4/max(this.L,1)
      for(let k=0;k<n;k++){const u=clamp(mix(u0,u1,k/(n-1)),u0+w,u1-w);this.q(u-w,u+w,z0,z1,색.기둥,2.2)}
    }
    sign(u,top,w,h,paint){const e=w/this.L;decal(this.at(u,top-h,2.6),this.at(u+e,top-h,2.6),this.at(u+e,top,2.6),this.at(u,top,2.6),1024,round(1024*h/w),paint)}
  }
  const bays=(L,w=40)=>max(1,round(L/w)),FL=[0,1,2,3].map(k=>L1+k*F),FC=[0,F,2*F,3*F],F5=[0,F,2*F,3*F,4*F]
  const strip=[색.노랑,0,색.파랑,0,색.빨강,0,색.노랑,0],turn=k=>[...strip.slice(k),...strip.slice(0,k)]
  const small={w:.5,h:.4}

  // 건물마다의 벽 꾸미기
  const 꾸밈={
    barN(f,s){       // 학생동 북쪽 교실
      if(s==='E'){f.bands([...FL.slice(1),ZB-8]);FL.forEach((z,k)=>f.wins(z,10,.075,.985,{over:turn(k)}));f.q(.022,.05,FL[3]+12,FL[3]+25,색.창틀,1);f.q(.027,.045,FL[3]+14,FL[3]+23,'#3c4657',1.5)}
      if(s==='N'){f.bands([...FL.slice(1),ZB-8]);f.glass(.3,.48,L1+4,ZB-14);for(const z of FL)f.wins(z,2,.58,.95,{w:.5})}
      if(s==='W'){f.bands([...FL.slice(1),ZB-8]);for(const z of FL)f.wins(z,bays(f.L,44),.04,.96,small)}
    },
    barNW(f,s){
      f.bands([...FL.slice(1),ZB-8])
      if(s==='W'){f.glass(.04,.13,L1+3,ZB-14);for(const z of FL)f.wins(z,6,.17,.9,{w:.52,h:.4});f.glass(.92,.985,L1+3,ZB-14,1)}
      if(s==='N')for(const z of FL)f.wins(z,1,.2,.8,{w:.6,h:.4})
      if(s==='S')for(const z of FL)f.wins(z,1,.25,.75,{w:.7,h:.4})
    },
    barM(f,s){if(s==='E'){f.glass(.06,.94,L1+2,ZB-12,4,8);f.q(0,1,ZB-10,ZB,색.벽돌,1.6)}},     // 중앙 현관
    barMW(f,s){
      f.bands([F,2*F,3*F,4*F,ZB-8])
      if(s==='W'){f.glass(.08,.3,4,ZB-14);for(const z of F5)f.wins(z,2,.4,.95,small)}
      if(s==='N')for(const z of FL)f.wins(z,1,.2,.8,{w:.6,h:.4})
    },
    barSe(f,s){      // 학생동 남쪽 교실, 교명
      if(s==='E'){
        f.bands(FL.slice(1));f.q(0,.25,2*F,ZB,색.자주,.9);f.q(0,1,ZB-17,ZB+5,색.자주,1);f.open(0,.25,0,2*F-4)
        f.wins(0,6,.25,.99,{w:.62,sill:.2,h:.55});FL.forEach((z,k)=>{f.wins(z,6,.25,.99,{over:k<3&&turn(k+2)});if(k)f.wins(z,2,.01,.25)})
        f.sign(.07,ZB+4,136,16.5,name('#fff',14))
      }
      if(s==='S'){
        f.q(0,1,2*F-4,ZB+4,색.자주,.9);f.q(.07,.93,2*F+4,ZB-12,색.벽돌,1.1);f.bands([3*F,4*F,5*F-2],.07,.93)
        for(const z of FL.slice(1))f.wins(z,1,.09,.33,{w:.86,off:.5});f.open(0,1,0,2*F-4);f.q(.3,.72,0,2*F-4,색.벽돌진한,1.6);f.wins(0,2,.32,.7,{w:.7,sill:.25,h:.5,off:1})
      }
    },
    barSw(f,s){
      f.bands([F,2*F,3*F,4*F,ZB-8])
      if(s==='W'){f.glass(.02,.09,4,ZB-14,1);for(const z of F5)f.wins(z,7,.12,.84,small);f.glass(.87,.95,4,ZB-14,1)}
      if(s==='S')f.glass(.52,.92,4,ZB-14)
    },
    cenE(f,s){       // 교사동
      if(s==='E'){f.bands([F,2*F,3*F,ZC-8]);f.q(0,.2,F,ZC+3,색.자주,.9);f.q(0,1,ZC-12,ZC+3,색.자주,1);f.glass(.215,.265,4,ZC-14,1);for(const z of FC){f.wins(z,7,.28,.97,small);if(z)f.wins(z,2,.01,.2)}}
      if(s==='S'){f.q(0,1,F-4,ZC+3,색.자주,.9);f.q(.08,.92,F+4,ZC-12,색.벽돌,1.1);f.bands([2*F,3*F,4*F-2],.08,.92);for(const z of FC.slice(1))f.wins(z,1,.1,.36,{w:.86,off:.5});f.open(0,1,0,F-4,4)}
      if(s==='N')f.bands([F,2*F,3*F])
      if(s==='W'){f.q(0,1,0,ZC,색.패널);for(const z of FC)f.wins(z,bays(f.L,42),.04,.96,small)}
    },
    cenW(f,s){
      if(s==='W'||s==='N'){f.q(0,1,0,ZC,색.패널);for(const z of FC)f.wins(z,bays(f.L),.06,.94,small)}
      if(s==='S'){f.bands([F,2*F,3*F,ZC-8]);f.glass(.06,.24,4,ZC-12,1);for(const z of FC)f.wins(z,2,.34,.94,small)}
    },
    cenN(f){for(const z of [0,F])f.wins(z,bays(f.L),.06,.94,small)},
    tower(f,s){
      f.bands([2,3,4,5].map(k=>k*F).concat(ZT-8))
      if(s==='S')for(const z of F5)f.wins(z,1,.1,.42,{w:.8,sill:.25,h:.5})
      if(s==='N')for(const z of FL)f.wins(z,1,.1,.42,{w:.8,sill:.25,h:.5})
      if(s==='E')f.glass(.1,.3,ZBR+4,ZT-12,1)
      if(s==='W')f.glass(.7,.86,L1+4,ZT-12,1)
    },
    junction(f,s){f.bands([F,2*F,3*F]);if(s==='N')for(const z of FC)f.wins(z,2,.1,.9,{w:.4,h:.36})},
    podW(f,s){if(s==='S'){f.open(0,1,LOW,-14,6,'#5b5450');f.q(0,1,-14,0,'#f1eee7',2.4);f.q(0,1,0,7,'#8e97a8',2.4)}if(s==='E')f.q(0,1,-5,0,색.줄,1)},
    podE(f,s){if(s==='S'){f.q(0,1,-12,0,'#e9e4da',1);f.wins(LOW+6,4,.3,.95,{w:.3,sill:.45,h:.3,mull:false});f.q(.03,.26,LOW,LOW+30,'#3e3836',1)}if(s==='E')f.q(0,1,-5,0,색.줄,1)},
    bridge(f,s){     // 연결로: 1층 휴게공간, 2·3층 스터디룸
      if(s!=='S'&&s!=='N')return
      for(let k=0;k<3;k++){
        const z=L1+k*F;f.q(0,1,z,z+7.5,'#9aa3b5',1);f.q(.015,.985,z+8.5,z+F-2.5,색.계단유리,1);f.q(.015,.985,z+17.5,z+18.5,색.창틀,1.5)
        for(let i=1;i<16;i++){const u=.015+.97*i/16;f.q(u-.0025,u+.0025,z+8.5,z+F-2.5,색.창틀,1.5)}
        for(const [u,c] of [[.045,색.빨강],[.46,색.파랑],[.88,색.노랑]])f.q(u,u+.05,z+8.5,z+F-2.5,c,2)
      }
      f.q(0,1,ZBR-5,ZBR,'#c4cad3',1)
    },
    gym(f,s){        // 체육관
      if(s==='S'){
        f.q(0,1,-3,ZG+3,색.자주,.9);f.q(.04,.6,3,ZG-9,'#f2efe8',1.1);f.q(.6,.96,3,ZG-9,색.벽돌,1.1)
        for(const [u,c] of [[.17,색.빨강],[.36,색.노랑]])f.q(u,u+.055,3,ZG-9,c,1.5)
        f.q(.04,.42,46,51,색.파랑,1.9);f.bands([40,76],.6,.96);f.wins(12,2,.62,.86,{w:.86,sill:0,h:.62,off:.5});f.q(.87,.95,12,31,색.파랑,1.5)
        f.open(0,1,LOW,-3,5,'#5b5450');f.q(0,1,-22,-17,'#f1eee7',2.4);f.sign(.1,87,165,25,name('#2340b8',4))
      }else{
        f.q(0,1,72,ZG+3,색.자주,.9)
        if(s==='E'){f.bands([40]);f.q(.04,.96,50,63,색.창틀,1);f.q(.045,.955,51.5,61.5,색.유리,1.5);for(const [u,c] of [[.22,색.노랑],[.42,색.빨강],[.72,색.파랑]])f.q(u,u+.035,51.5,61.5,c,2);f.wins(2,9,.05,.95,{w:.5,h:.6})}
        if(s==='N')f.wins(74,5,.1,.9,{w:.5,sill:.1,h:.5})
      }
    },
    gymSW(f,s){f.bands([0,31,62]);if(s==='S')f.glass(.25,.8,LOW+6,86)},
    gymN(f,s){f.bands([L1]);if(s==='N'||s==='W')f.wins(s==='N'?L1:4,bays(f.L,60),.05,.95,{w:.45,sill:.25,h:.45})}
  }

  // 지붕 높이에서 잰 사진 좌표를 바닥 위치로 바꾼다(높은 곳일수록 바깥으로 밀려 찍힌다)
  const px=(x,z)=>1288+(x-1288)*(1-z/990),py=(y,z)=>724+(y-724)*(1-z/990)
  const B=Object.fromEntries(Object.entries({w:1437,m:1525,r:1642,e:1712,q:1530}).map(([k,v])=>[k,px(v,ZB)]))
  const b=Object.fromEntries(Object.entries({n:108,a:462,b:622,c:697,d:800,s2:1205,s:1283}).map(([k,v])=>[k,py(v,ZB)]))
  const D=Object.fromEntries(Object.entries({w:915,w1:922,m:1015,e:1180}).map(([k,v])=>[k,px(v,ZC)]))
  const d=Object.fromEntries(Object.entries({n:790,a:905,b:1012,s2:1180,s:1252}).map(([k,v])=>[k,py(v,ZC)]))
  const [t0,t1]=[px(900,ZT),px(1062,ZT)],[t2,t3]=[py(607,ZT),py(742,ZT)],[r0,r1]=[py(680,ZBR),py(800,ZBR)]
  const [g0,g1]=[px(452,ZG),px(732,ZG)],[g2,g3]=[py(775,ZG),py(1232,ZG)],초=색.초록지붕,체=색.체육관지붕,벽=색.벽돌
  // [꾸밈, x0, x1, y0, y1, 바닥, 꼭대기, 벽색, 지붕색, 난간을 두를 쪽]
  const 건물=[
    ['gym',g0,g1,g2,g3,LOW,ZG,벽,체,'NESW'],['gymN',483,788,708,g2,0,66,벽,초,'NEW'],['gymN',466,g0,g2,1110,LOW,52,벽,초,'W'],['gymSW',500,g0,1110,g3,LOW,92,벽,초,'WSN'],
    ['',797,964,717.5,785.6,0,64,색.벽돌진한,체,''],['',805,937,804,909,46,62,'#3e9aa5',체,''],
    ['podW',g1,D.m,d.s2,d.s,LOW,0,'#8f8a84','#bdb3a7',''],['podE',D.m,D.e,1020,d.s,LOW,0,색.벽돌진한,'#bdb3a7',''],
    ['cenE',D.m,D.e,r1,d.s,0,ZC,벽,초,'ES'],['cenW',D.w1,D.m,d.n,d.a,0,ZC,벽,초,'WNS'],['cenN',D.w,D.m,d.a,d.b,0,64,색.패널,'#b9bec6','W'],['cenW',D.w,D.m,d.b,d.s2,0,ZC,벽,초,'WNS'],
    ['tower',t0,t1,t2,t3,0,ZT,벽,초,'NESW'],['junction',t1,D.e,r0,r1,0,ZBR,벽,초,'N'],['bridge',D.e,B.w,r0,r1,L1,ZBR,'#dde1e6',초,'NS'],
    ['barNW',B.w,B.m,b.n,b.a,L1,ZB,벽,초,'NWS'],['barN',B.m,B.e,b.n,b.c,L1,ZB,벽,초,'NES'],['barMW',B.w,B.m,b.b,b.d,0,ZB,벽,초,'WN'],['barM',B.m,B.r,b.c,b.d,0,ZB,벽,초,'E'],
    ['barSw',B.w,B.q,b.d,b.s2,0,ZB,벽,초,'WS'],['barSe',B.q,B.e,b.d,b.s,0,ZB,벽,초,'ESN']]
  for(const [kind,x0,x1,y0,y1,z0,z1,wall,roof,rim] of 건물){
    S.box(x0,x1,y0,y1,z0,z1,wall,roof)
    const f=꾸밈[kind],a=X(x0),e=X(x1),n=Y(y0),s=Y(y1)
    if(f)for(const [k,A,Z] of [['S',[a,s],[e,s]],['E',[e,s],[e,n]],['N',[e,n],[a,n]],['W',[a,n],[a,s]]])f(new Face(k,A,Z),k)
    const c=/gym$|barSe|cenE/.test(kind)?색.자주:'#d5d2cb',h=z1+6,w=5
    if(rim.includes('N'))S.box(x0,x1,y0,y0+w,z1-1,h,c);if(rim.includes('S'))S.box(x0,x1,y1-w,y1,z1-1,h,c)
    if(rim.includes('W'))S.box(x0,x0+w,y0,y1,z1-1,h,c);if(rim.includes('E'))S.box(x1-w,x1,y0,y1,z1-1,h,c)
  }
  for(let i=1;i<26;i++){const y=mix(g2,g3,i/26);S.box(g0+6,g1-6,y-1,y+1,ZG,ZG+1.4,'#3f8d9a')}
  const units=(x,y,n,z,dx=0,dy=22)=>{for(let j=0;j<n;j++)S.box(x+dx*j,x+dx*j+16,y+dy*j,y+dy*j+16,z,z+11,'#dadde2','#aeb4bd')}   // 실외기
  units(B.w+22,b.n+22,5,ZB);units(B.w+24,b.d+30,5,ZB);units(D.w1+14,d.n+30,3,ZC);units(500,716,4,66,24,0)
  for(const x of [1236,1303,1370])for(const y of [r0+7,r1-7])S.box(x-3.2,x+3.2,y-3.2,y+3.2,0,L1,'#b5654f')

  // 줄무늬 지붕. arch는 가운데가 솟은 높이, dir은 줄이 늘어선 방향
  function canopy(x0,x1,y0,y1,z,colors,dir,n,arch=0,posts=[],ground=0,ink='#7d8899'){
    for(const [x,y] of posts)S.box(x-1.3,x+1.3,y-1.3,y+1.3,ground,z,ink)
    const m=arch?8:1,top=v=>z+arch*(1-(2*v-1)**2)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u0=i/n,u1=(i+1)/n,v0=j/m,v1=(j+1)/m,p=(u,v)=>dir==='x'?[X(mix(x0,x1,u)),Y(mix(y0,y1,v)),top(v)]:[X(mix(x0,x1,v)),Y(mix(y0,y1,u)),top(v)]
      S.quad(p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1),colors[i%colors.length])
    }
  }
  const cx0=px(1135,150),cx1=px(1400,150),mint=['#5dbb63','#d9ddd6','#7cc8a4','#bfc4c9']
  canopy(cx0,cx1,708,738,ZBR+15,['#63c23c','#f4f6f2'],'x',16,6,[0,1,2,3,4,5].flatMap(k=>[709,737].map(y=>[mix(cx0,cx1,k/5),y])),ZBR)
  canopy(t1+2,cx0-2,704,739,ZBR+20,[색.노랑,'#f2a12e',색.파랑,색.노랑],'x',4)
  canopy(g1+1,D.m-1,d.s2+4,d.s-1,30,mint,'x',14,0,[0,1,2,3,4].map(k=>[g1+6+k*62,d.s-3]))
  canopy(805,937,786,804,60,mint,'x',8);canopy(D.w+6,D.w+30,d.a+6,d.b-6,66,mint,'y',6)
  const orange=['#ec7440','#fff3e8']
  canopy(1700,1750,492,586,L1+20,orange,'y',8,12,[[1702,494],[1748,494],[1702,584],[1748,584]],L1,'#7a4a36')
  canopy(B.r+6,B.e-4,b.c+8,b.d-8,L1+20,[...orange,'#c9ced4'],'y',6,5,[[B.e-6,b.c+10],[B.e-6,b.d-10]],L1,'#666')
  canopy(2032,2080,980,1226,30,['#2f6fd6','#f4f7fb'],'y',18,10,[2034,2078].flatMap(x=>[982,1103,1224].map(y=>[x,y])))

  // 태양광 지붕: 운동장 쪽으로 둥글게 내려온다
  const panel=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d');p.fillStyle=색.태양광;p.fillRect(0,0,64,64);p.strokeStyle='#9aa8bd';p.lineWidth=3;p.strokeRect(0,0,64,64)
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshLambertMaterial({map:t,side:T.DoubleSide})})()
  function solar(x0,x1,y0,y1,hi,lo){
    const n=16,o=new T.PlaneGeometry(1,1,n,1),q=o.attributes.position,t=o.attributes.uv,top=u=>ZB+lo+(hi-lo)*max(0,cos(.5*PI*u))**.8
    for(let i=0;i<q.count;i++){const u=q.getX(i)+.5,v=q.getY(i)+.5;q.setXYZ(i,X(mix(x0,x1,u)),Y(mix(y1,y0,v)),top(u));t.setXY(i,u*round((x1-x0)/14),v*round((y1-y0)/20))}
    o.computeVertexNormals();const m=new T.Mesh(o,panel);m.castShadow=m.receiveShadow=true;scene.add(m)
    const k=max(2,round((y1-y0)/55));for(let j=0;j<=k;j++)for(const u of [.02,.45,.97]){const x=mix(x0,x1,u),y=mix(y0+2,y1-2,j/k);S.box(x-1.2,x+1.2,y-1.2,y+1.2,ZB,top(u)-.5,'#5d8f7c')}
  }
  solar(1480,1634,221,666,46,12);solar(1470,1578,676,791,36,10);solar(1466,1626,803,1172,46,12)

  // ── 학교 바닥 ──
  let lift=0;const paint=(pts,z,c)=>G.flat(pts,z+(lift+=.06),c),white='#f7f3ea'
  function clip(x0,x1,y0,y1){let q=SITE;for(const [i,v,s] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const r=[];q.forEach((a,k)=>{const e=q[(k+1)%q.length],A=(a[i]-v)*s>=0,E=(e[i]-v)*s>=0;if(A)r.push(a);if(A!==E){const t=(v-a[i])/(e[i]-a[i]);r.push([mix(a[0],e[0],t),mix(a[1],e[1],t)])}});q=r}return q}
  const wall=(x0,y0,x1,y1,z0,z1,c)=>G.quad([X(x0),Y(y0),z0],[X(x1),Y(y1),z0],[X(x1),Y(y1),z1],[X(x0),Y(y0),z1],c)
  function stairs(x0,x1,y0,y1,n,z0,z1,c1,c2){for(let i=0;i<n;i++){const a=mix(y0,y1,i/n),e=mix(y0,y1,(i+1)/n),z=mix(z0,z1,(i+1)/(n+1));G.flat(rect(x0,a,x1,e),z,i%2?c1:c2);wall(x0,a,x1,a,z,mix(z0,z1,i/(n+1)),c2);wall(x1,a,x1,e,min(z0,z1),z,c2);wall(x0,a,x0,e,min(z0,z1),z,c2)}wall(x0,y1,x1,y1,z1,mix(z0,z1,n/(n+1)),c2)}
  // 진입로 높이
  paint(rect(405,1020,1315,1290),LOW,색.바닥);paint(rect(405,1205,1195,1268),LOW,색.아스팔트);paint(rect(1200,1196,1315,1290),LOW,'#d9d2c6')
  G.quad([X(405),Y(1290),LOW],[X(466),Y(1290),LOW],[X(466),Y(715),L1],[X(405),Y(715),L1],색.아스팔트)
  G.quad([X(466),Y(1290),LOW],[X(466),Y(715),L1],[X(466),Y(715),-1],[X(466),Y(1290),LOW],색.옹벽)
  stairs(1210,1315,1020,1195,18,0,LOW,'#b9b2a6','#a59e93');G.quad([X(1194),Y(1195),LOW+4],[X(1210),Y(1195),LOW+4],[X(1210),Y(1020),5],[X(1194),Y(1020),5],색.잔디)
  wall(1315,1020,1315,1290,LOW,0,색.옹벽)
  // 광장 높이
  paint([[405,715],[440,645],[760,638],[1425,108],[1775,45],[2300,40],[2300,1290],[1315,1290],[1315,1020],[1194.4,1020],[1194.4,1182],[466,1182],[466,715]],0,색.바닥)
  paint(rect(D.e,r0,B.w,r1),0,'#b0a79b');paint(rect(D.e,r1,B.w,1020),0,'#7e756c')
  for(const [s,c] of [[68,'#bfc3c7'],[54,'#7e766e'],[40,'#c9cdd1'],[25,'#7e766e'],[11,'#5f6b7a']])paint(rect(1292-s,915-s,1292+s,915+s),0,c)
  paint(rect(1315,1020,B.w,1290),0,'#b79f90');paint(rect(g1,786,D.m,d.s2),0,'#a3a3a1');for(let i=0;i<6;i++)paint(rect(912,984+i*25,962,986+i*25),0,white)
  paint(rect(g1,d.s2,D.m,d.s),0,'#bdb3a7');paint(rect(B.w,b.s2,1812,1290),0,'#bfa595');paint(rect(B.e,938,1812,1290),0,'#bfa595')
  const square=lift+.04
  // 농구장과 풋살장
  paint(rect(1812,946,2284,1236),0,'#2a78d8');paint(rect(1838,978,1987,1210),0,'#2b3750');paint(rect(2090,980,2234,1212),0,'#3f8a44')
  const mark=(p,z,close,w=2.4)=>G.line(p,z+(lift+=.06),w,white,close),arc=(cx,cy,r,q,s)=>Array.from({length:21},(_,k)=>[cx+r*cos(k*PI/20),cy+s*q*sin(k*PI/20)])
  for(const y of [978,1166])paint(rect(1880,y,1945,y+44),0,'#2f8fe8')
  for(const [x0,x1,y0,y1,r] of [[1838,1987,978,1210,17],[2090,2234,980,1212,24]]){const m=(y0+y1)/2;mark(rect(x0,y0,x1,y1),0,true);mark([[x0,m],[x1,m]],0);mark(ring((x0+x1)/2,m,r,r,28),0,true)}
  mark(arc(1912,978,62,66,1),0);mark(arc(1912,1210,62,66,-1),0);mark([[2128,980],[2128,1026],[2196,1026],[2196,980]],0);mark([[2128,1212],[2128,1166],[2196,1166],[2196,1212]],0)
  // 운동장 높이(한 층 위)
  for(const [x0,x1,y0,y1] of [[B.e,2300,40,938],[B.r,B.e,b.c,b.d],[B.w,B.e,40,b.n],[1198,B.w,40,520],[t0,1198,40,t2],[405,t0,40,708]])G.flat(clip(x0,x1,y0,y1),L1,색.바닥)
  wall(B.e,938,2300,938,0,L1,색.옹벽);wall(1198,520,1198,t2,0,L1,색.벽돌진한);wall(t0,t2,1198,t2,0,L1,색.벽돌진한);wall(405,708,t0,708,0,L1,색.옹벽)
  G.box(B.w,B.m,b.a,b.b,0,L1,색.벽돌진한,'#77787c');stairs(1198,B.w,520,636,8,L1,0,'#a8714c','#84553a')
  G.box(B.e+6,1702,938,941,0,L1,색.옹벽);stairs(B.e+6,1702,941,1000,8,L1,0,'#d2cbbf','#aaa399')
  for(const p of [[[405,715],[440,645],[760,638],[1425,108],[1775,45],[1775,80],[1436,143],[778,672],[466,680],[466,715]]])paint(p,L1,색.아스팔트)
  for(const [y0,y1] of [[150,480],[600,840]])paint(rect(1704,y0,1744,y1),L1,색.잔디)
  paint(rect(1750,72,2262,932),L1,색.모래)
  const sand=L1+lift
  paint(ring(1329,352,74,78),L1,색.잔디);paint(ring(1322,352,30,34),L1,'#cfc8bc');paint(rect(1010,420,1198,t2-4),L1,색.잔디);paint(rect(1050,455,1170,545),L1,'#dad6cd')
  const yardZ=L1+lift
  // 부지 가장자리: 옹벽, 가야로 쪽 비탈
  const level=(x,y)=>y>1289?(x>1315?0:LOW):x>2299?(y<938?L1:0):x<406?mix(L1,LOW,clamp((y-715)/575)):L1
  SITE.forEach(([x0,y0],i)=>{const [x1,y1]=SITE[(i+1)%SITE.length],n=Math.ceil(hypot(x1-x0,y1-y0)/40);for(let k=0;k<n;k++){
    const a=mix(x0,x1,k/n),e=mix(y0,y1,k/n),c=mix(x0,x1,(k+1)/n),f=mix(y0,y1,(k+1)/n),m=(a+c)/2,q=(e+f)/2,z=max(level(m,q),land(m,q-(q<100?6:0)));if(level(m,q)>LOW+1)wall(a,e,c,f,LOW-30,z,'#b3aea4')}})
  G.box(1315,2300,1286,1291,0,6,'#96594a');G.box(2296,2301,938,1291,0,6,'#96594a')
  for(let z=LOW+22;z<0;z+=6)wall(1315,1290.6,2300,1290.6,z,z+.8,'#8f8a80')
  const slope=LOW*.52;G.quad([X(1400),Y(1291),slope],[X(2300),Y(1291),slope],[X(2300),Y(1343),LOW+1],[X(1400),Y(1343),LOW+1],'#5d8f49');G.tri([X(1315),Y(1291),LOW+1],[X(1400),Y(1291),slope],[X(1400),Y(1343),LOW+1],'#5d8f49')
  paint(rect(478,1290,1400,1343),LOW+.6,'#6f9f57');paint(rect(405,1286,478,1347),LOW+.8,'#cfc8bc')
  // 가야로 정문. 차량 통로와 오른쪽 보행 통로를 나누는 석재 문주
  {
    const stone='#dedbd7', trim='#292632', metal='#7e8288'
    const block=(a,b,h,t,c,y=1310,d=8)=>S.box(a,b,y,y+d,LOW+h,LOW+t,c)
    paint(rect(380,1290,539,1347),LOW+1,'#bc9990')
    paint(rect(405,1289,466,1348),LOW+1.2,색.아스팔트)
    for(let x=406;x<465;x+=6)paint(rect(x,1322,x+3,1333),LOW+1.4,'#eeeae0')
    for(const [x,s] of [[405,-1],[466,1],[529,-1]]){
      const panel=(a,b,h,t,c,y,d)=>block(x+min(s*a,s*b),x+max(s*a,s*b),h,t,c,y,d)
      panel(8,20,0,4,trim)
      panel(8,20,4,22,stone)
      panel(0,9,13,22,stone)
      panel(6,13,3,30,trim,1309,10)
      panel(13,20,4,29,stone)
      for(let h=8;h<29;h+=4)panel(h>=16&&h<=20?0:8,20,h,h+.12,'#969395',1318,.1)
      for(let i=0;i<14;i++)panel(6+i,7+i,28.9,33-i*.29,i<7?trim:stone)
      panel(14,17,15,23,'#285853',1318,.4)
    }
    for(const [a,b] of [[405,466],[478,517]]){
      for(let x=a;x<b;x+=3){
        block(x,x+.45,1,10,metal,1313,.6)
        for(const [l,r] of [[3,7],[7,3],[9,11],[11,9]]){
          const p=(u,v)=>[X(u),Y(1313.7),LOW+v]
          S.quad(p(x,l),p(x+3,r),p(x+3,r+.5),p(x,l+.5),metal)
        }
      }
      block(a,b,2,2.6,metal,1313,.8)
    }
  }
  // 보도 옆 벽화
  const pop=['#e9b44c','#d9583f','#3f7fb8','#7fb7a4','#e58f6a'],dice=random(77);for(let x=640;x<2300;x+=52){G.box(x,x+52,1343,1346,LOW,LOW+15,'#f0ece4');const w=8+dice()*26,o=x+dice()*22;G.box(o,o+w,1345.8,1346.6,LOW+3+dice()*3,LOW+8+dice()*5,pop[floor(dice()*5)])}
  // 골대, 농구대, 정자
  for(const [x0,x1,y,z,h] of [[1951,2053,110,L1,19],[1980,2082,908,L1,19],[2138,2186,986,0,16],[2138,2186,1206,0,16]]){for(const x of [x0,x1])S.box(x-1.2,x+1.2,y-1.2,y+1.2,z,z+h,'#fff');S.box(x0,x1,y-1.2,y+1.2,z+h-2,z+h,'#fff')}
  for(const [y,s] of [[992,1],[1198,-1]]){S.box(1910.8,1913.2,y-9*s-1.2,y-9*s+1.2,0,27,'#2f4fa8');S.box(1910.8,1913.2,min(y,y-9*s),max(y,y-9*s),25,27,'#2f4fa8');S.box(1903,1921,y-.6,y+.6,21,31,'#fff')}
  for(const [x,y] of [[1086,518],[1132,490]]){
    for(const e of [-20,20])for(const f of [-20,20])S.box(x+e-1.8,x+e+1.8,y+f-1.8,y+f+1.8,L1,L1+22,'#6b4a35')
    const q=rect(x-28,y-28,x+28,y+28).map(p=>[X(p[0]),Y(p[1]),L1+21]);q.forEach((p,k)=>S.tri(p,q[(k+1)%4],[X(x),Y(y),L1+37],k%2?'#9b5b3a':'#b06c46'))
  }
  // 뒤뜰 오른쪽 정자 아래 벤치와 그 앞 급식 자리
  const yardX=1132,yardY=526
  for(const x of [1123,1141]){
    S.box(x-1,x+1,501,506,yardZ,yardZ+3.5,'#384450')
    S.box(x-1,x+1,500,501,yardZ,yardZ+7,'#384450')
  }
  for(let i=0;i<3;i++)S.box(1120,1144,501+i*2,502.8+i*2,yardZ+3.4,yardZ+4,'#97603e','#c28a58')
  S.box(1120,1144,501,502,yardZ+5,yardZ+7,'#a56b45')
  S.mesh(true);G.mesh(true)

  // 초록 울타리
  const net=[],bars=[]
  for(const [x0,y0,x1,y1,z,h] of [[1812,1236,2284,1236,0,46],[2284,946,2284,1236,0,46],[1812,942,2284,942,L1,40],[1812,946,1812,1236,0,46],[2268,60,2268,938,L1,30],[1560,1284,1812,1284,0,30],[1780,62,2268,62,L1,22]]){
    const a=[X(x0),Y(y0)],e=[X(x1),Y(y1)],n=round(hypot(e[0]-a[0],e[1]-a[1])/24);net.push(...a,z,...e,z,...e,z+h,...a,z,...e,z+h,...a,z+h)
    for(let i=0;i<=n;i++){const x=mix(a[0],e[0],i/n),y=mix(a[1],e[1],i/n);bars.push(x,y,z,x,y,z+h)}for(let q=0;q<=h;q+=h/4)bars.push(...a,z+q,...e,z+q)
  }
  const from=p=>{const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));return o}
  scene.add(new T.Mesh(from(net),new T.MeshBasicMaterial({color:0x3e9e61,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false})),new T.LineSegments(from(bars),new T.LineBasicMaterial({color:0x2f8a52,transparent:true,opacity:.75})))

  // ── 주변: 지도를 땅 위에 칠한다 ──
  const key={h:'road',b:'building',L:'levels',u:'use',n:'nature',e:'play',r:'rail',a:'place',N:'name',t:'tunnel'}
  const map=g.GusanMap.osm.map(l=>{const [a,c]=l.split('|'),t={},v=c.split(',').map(Number),p=[];for(const e of a.split(';')){const [k,q]=e.split('=');if(key[k])t[key[k]]=q}for(let i=0;i<v.length;i+=2)p.push([v[i],v[i+1]]);return {t,p}})
  const wide={primary:250,secondary:210,tertiary:140,secondary_link:90,tertiary_link:80,residential:80,unclassified:70,living_street:60,service:48}
  const roads=map.filter(({t})=>wide[t.road]&&t.tunnel!=='yes').sort((a,e)=>wide[a.t.road]-wide[e.t.road]),houses=map.filter(({t,p})=>t.building&&t.building!=='train_station'&&p.length>2&&!inside(...p[0]))
  const A0=-4500,AS=12000
  function draw2d(size,work){const c=document.createElement('canvas');c.width=c.height=size;const p=c.getContext('2d',{willReadFrequently:size<1000});p.scale(size/AS,size/AS);p.translate(-A0,-A0);p.lineJoin=p.lineCap='round';work(p);return c}
  const path=(p,q)=>{p.beginPath();q.forEach(e=>p.lineTo(...e))}
  const shift=(p,o)=>p.map((a,i)=>{const e=p[min(i+1,p.length-1)],c=p[max(i-1,0)],u=e[0]-c[0],v=e[1]-c[1],l=hypot(u,v)||1;return [a[0]-v/l*o,a[1]+u/l*o]})
  const streets=roads
  const ground=draw2d(phone?2048:4096,p=>{
    const r=random(31),cell=100
    for(let x=A0;x<A0+AS;x+=cell)for(let y=A0;y<A0+AS;y+=cell){const a=x+50,e=y+50;p.fillStyle=wooded(a,e)?'#3b5f36':a>2300&&a<4000&&e>-600&&e<1290?['#8fae6b','#a3a878','#a48d68','#86a663'][floor(r()*4)]:['#cfcabf','#cbc6bb','#d2cdc3'][floor(r()*3)];p.fillRect(x,y,cell+4,cell+4)}
    for(const {t,p:q} of map){const c=t.nature==='water'?'#7fb3d5':t.play==='park'||t.play==='playground'?'#8fbd78':t.play==='pitch'?'#6fae73':t.place==='parking'?'#b9b7b2':t.place==='school'&&t.name!=='구산고등학교'?'#d9cbb4':0;if(c){path(p,q);p.fillStyle=c;p.fill()}}
    const pen=(q,w,c,dash=[])=>{path(p,q);p.setLineDash(dash);p.lineWidth=w;p.strokeStyle=c;p.stroke()}
    for(const {t,p:q} of streets)if(wide[t.road]>=140)pen(q,wide[t.road]+50,'#b98a72')
    for(const {t,p:q} of streets)pen(q,wide[t.road],wide[t.road]>=80?'#5b6069':'#85898f')
    p.lineCap='butt'
    for(const {t,p:q} of streets)if(/^(primary|secondary)$/.test(t.road)){pen(q,6,'#f2c230');for(const o of [-.25,.25])pen(shift(q,o*wide[t.road]),4,'#fff',[40,40])}else if(t.road==='tertiary')pen(q,4,'#fff',[40,40])
    p.setLineDash([]);p.fillStyle='#8f959c';p.beginPath();p.moveTo(2302,40);for(const e of [[2350,40],[2350,1240],[2420,1345],[2360,1345],[2302,1250]])p.lineTo(...e);p.fill()   // 운동장 옆 농로
  })
  {
    const n=phone?100:150,o=new T.PlaneGeometry(1,1,n,n),q=o.attributes.position,t=o.attributes.uv
    for(let i=0;i<q.count;i++){const u=t.getX(i),v=t.getY(i),x=A0+u*AS,y=A0+(1-v)*AS;q.setXYZ(i,X(x),Y(y),land(x,y)-.5)}
    o.computeVertexNormals();const tex=new T.CanvasTexture(ground);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
    const m=new T.MeshLambertMaterial({map:tex})
    // 학교 부지 안쪽은 비워 둔다
    m.onBeforeCompile=s=>{s.uniforms.site={value:SITE.map(p=>new T.Vector2(X(p[0]),Y(p[1])))}
      s.vertexShader='varying vec2 spot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nspot=position.xy;')
      s.fragmentShader='varying vec2 spot;uniform vec2 site[8];\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nbool hit=false;for(int i=0;i<8;i++){vec2 a=site[i],b=site[(i+7)%8];if((a.y>spot.y)!=(b.y>spot.y)&&spot.x<(b.x-a.x)*(spot.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}if(hit)discard;')}
    const mesh=new T.Mesh(o,m);mesh.receiveShadow=true;scene.add(mesh)
    // 지도 바깥 땅과 먼 산
    const far=new T.Mesh(new T.CircleGeometry(26000,48),new T.MeshLambertMaterial({color:0xb7bfae}));far.position.z=-260;scene.add(far)
    const p=[],idx=[],r=random(12),k=140;let h=0
    for(let row=0;row<2;row++)for(let i=0;i<=k;i++){const a=i/k*2*PI,R=11500+row*4500,z=700+row*900+(row?700:420)*(sin(a*5+row*2)+.6*sin(a*11+1)+.3*sin(a*23));p.push(R*cos(a),R*sin(a),-300,R*cos(a),R*sin(a),max(120,z))}
    for(let row=0;row<2;row++)for(let i=0;i<k;i++){const a=(row*(k+1)+i)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
    const e=from(p);e.setIndex(idx);scene.add(new T.Mesh(e,new T.MeshBasicMaterial({color:0x5f8a78,side:T.DoubleSide})))
  }
  // 주변 건물
  const hr=random(9),starts=[]
  // 같은 건물의 창문, 벽, 지붕은 항상 함께 표시한다.
  for(const {t,p} of houses){
    const apt=t.building==='apartments',m=p.reduce((a,e)=>[a[0]+e[0]/p.length,a[1]+e[1]/p.length],[0,0]),lh=apt&&m[0]>-1700&&m[0]<2400&&m[1]>1550&&m[1]<3800
    const lv=parseInt(t.levels)||(apt?15:{school:4,kindergarten:2,commercial:4}[t.building]||2),fh=apt?.75*F:.95*F,z0=min(...p.map(q=>land(...q)))-4,z1=z0+5+lv*fh
    starts.push(C.count)
    const wallc=apt?(lh?'#f0eeea':'#e4e2dc'):['#e8e2d6','#d9d2c4','#e2ddd3','#d6d9de'][floor(hr()*4)],q=p.map(e=>new T.Vector2(e[0],e[1]));if(T.ShapeUtils.area(q)>0)q.reverse()
    for(let i=0;i<q.length;i++){
      const a=q[i],e=q[(i+1)%q.length],l=hypot(e.x-a.x,e.y-a.y);C.quad([X(a.x),Y(a.y),z0],[X(e.x),Y(e.y),z0],[X(e.x),Y(e.y),z1],[X(a.x),Y(a.y),z1],wallc);if(l<(apt?170:40))continue
      const u=(e.y-a.y)/l*1.2,v=-(e.x-a.x)/l*1.2,at=(s,z,o)=>[X(mix(a.x,e.x,s))-u*o,Y(mix(a.y,e.y,s))+v*o,z]
      for(let k=0;k<lv;k++){const z=z0+5+k*fh+fh*.3;const n=lh?max(2,round(l/75)):1,g=n>1?.1:0;for(const o of [1,-1])for(let j=0;j<n;j++){const u0=.04+.92*(j+g)/n,u1=.04+.92*(j+1-g)/n;C.quad(at(u0,z,o),at(u1,z,o),at(u1,z+fh*.45,o),at(u0,z+fh*.45,o),'#8aa2b2')}}
    }
    C.flat(q.map(e=>[e.x,e.y]),z1,lh?'#c14a40':apt?'#cfcdc8':['#6f8fb0','#a7a49c','#7f8c99','#b8b2a6'][floor(hr()*4)])
    if(lh&&q.length===4){const w=hypot(q[1].x-q[0].x,q[1].y-q[0].y)>hypot(q[2].x-q[1].x,q[2].y-q[1].y)?q:[...q.slice(1),q[0]],at=(s,v)=>[mix(mix(w[0].x,w[1].x,s),mix(w[3].x,w[2].x,s),v),mix(mix(w[0].y,w[1].y,s),mix(w[3].y,w[2].y,s),v)]
      for(const s of [.2,.62]){const c=[at(s,.25),at(s+.16,.25),at(s+.16,.75),at(s,.75)];c.forEach((a,i)=>{const e=c[(i+1)%4];C.quad([X(a[0]),Y(a[1]),z1],[X(e[0]),Y(e[1]),z1],[X(e[0]),Y(e[1]),z1+42],[X(a[0]),Y(a[1]),z1+42],'#efede8')});C.flat(c,z1+42,'#e4e2dd')}}
  }
  for(const [x0,x1,y0,y1,h] of [[2390,2560,130,245,30],[2400,2530,275,375,26],[2410,2560,780,900,28],[2430,2560,1010,1130,26],[2425,2550,420,520,24]]){const z=land((x0+x1)/2,(y0+y1)/2);starts.push(C.count);C.box(x0,x1,y0,y1,z-20,z+h,'#e9e6e0','#4d86c4')}
  for(const {t,p} of map)if(t.rail)for(let i=0;i+1<p.length;i++){starts.push(C.count);const [a,e]=[p[i],p[i+1]],l=hypot(e[0]-a[0],e[1]-a[1]),u=-(e[1]-a[1])/l*52,v=(e[0]-a[0])/l*52,z=70;for(const s of [1,-1])C.quad([X(a[0]+u*s),Y(a[1]+v*s),z-14],[X(e[0]+u*s),Y(e[1]+v*s),z-14],[X(e[0]+u*s),Y(e[1]+v*s),z],[X(a[0]+u*s),Y(a[1]+v*s),z],'#c7cbd1');C.flat([[a[0]+u,a[1]+v],[e[0]+u,e[1]+v],[e[0]-u,e[1]-v],[a[0]-u,a[1]-v]],z,'#dadde2')
    for(let k=0;k<l;k+=260){const x=mix(a[0],e[0],k/l),y=mix(a[1],e[1],k/l);C.box(x-12,x+12,y-12,y+12,-120,z-14,'#aeb4bc',null)}}
  // 가야로 가운데 방음벽
  const gaya=roads.filter(r=>r.t.name==='가야로').map(r=>r.p).sort((a,e)=>e.length-a.length).find(p=>p.some(q=>q[0]>400&&q[0]<2400))
  const long=(p,step)=>{const r=[];for(let i=0;i+1<p.length;i++){const [a,e]=[p[i],p[i+1]],l=hypot(e[0]-a[0],e[1]-a[1]);for(let k=0;k<l;k+=step)r.push([mix(a[0],e[0],k/l),mix(a[1],e[1],k/l)])}return r}
  const lane=gaya?long(gaya,40):[];lane.forEach((a,i)=>{const e=lane[i+1];if(!e||a[0]<900||a[0]>2350)return;starts.push(C.count);const z=land(...a),q=land(...e);C.quad([X(a[0]),Y(a[1]),z],[X(e[0]),Y(e[1]),q],[X(e[0]),Y(e[1]),q+22],[X(a[0]),Y(a[1]),z+22],i%6===3?'#7aa7a0':'#3f8d68')})
  const town=C.mesh(false),geoTown=town.geometry,positions=geoTown.attributes.position
  // 반투명 건물은 앞면 한 겹만 그려 여러 벽과 창문이 겹쳐도 짙어지지 않게 한다.
  const glass=town.material.clone()
  Object.assign(glass,{transparent:true,opacity:.29,depthWrite:false,forceSinglePass:true})
  town.material=[town.material,glass]
  const depth=new T.Mesh(geoTown,[null,new T.MeshBasicMaterial({
    transparent:true,colorWrite:false,side:T.DoubleSide,forceSinglePass:true
  })])
  depth.renderOrder=3
  town.renderOrder=4
  scene.add(depth)
  const point=new T.Vector3()
  const blocks=starts.map((start,i)=>{
    const end=starts[i+1]??positions.count,box=new T.Box3()
    for(let j=start;j<end;j++)box.expandByPoint(point.fromBufferAttribute(positions,j))
    return {start,end,box}
  })
  const sight=new T.Frustum(),projection=new T.Matrix4(),limit={value:0}
  const targets=건물.map(([,x0,x1,y0,y1,z0,z1])=>
    new T.Box3(new T.Vector3(X(x0),Y(y1),z0),new T.Vector3(X(x1),Y(y0),z1)))
  // 운동장과 정문도 시야 판정에 포함한다.
  targets.push(new T.Box3(new T.Vector3(X(1750),Y(932),L1),new T.Vector3(X(2262),Y(72),L1+3)),
    new T.Box3(new T.Vector3(X(380),Y(1320),LOW),new T.Vector3(X(540),Y(1300),LOW+33)))
  const samples=Array.from({length:31*21},()=>({ray:new T.Ray(),depth:0,central:false}))
  const previous=new T.Matrix4()
  function clearView(distance){
    cam.updateMatrixWorld()
    limit.value=distance
    for(const {c} of cars){
      point.copy(c.position).applyMatrix4(cam.matrixWorldInverse)
      c.visible=-point.z>=distance||hypot(point.x,point.y)>20+max(0,-point.z)*.035
    }
    projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    if(previous.equals(projection))return
    previous.copy(projection)
    sight.setFromProjectionMatrix(projection)
    // 화면에서 실제 학교까지 닿는 광선만 모은다. 빈 하늘과 도로는 제외한다.
    let count=0
    for(let y=-10;y<=10;y++)for(let x=-15;x<=15;x++){
      const sample=samples[count],ray=sample.ray
      ray.origin.copy(cam.position)
      ray.direction.set(x/15.5,y/10.5,.5).unproject(cam).sub(cam.position).normalize()
      let nearest=Infinity
      for(const target of targets)if(ray.intersectBox(target,point))
        nearest=min(nearest,point.distanceToSquared(cam.position))
      if(nearest===Infinity)continue
      sample.depth=nearest
      sample.central=Math.abs(x)<=2&&Math.abs(y)<=2
      count++
    }
    geoTown.clearGroups()
    let first=0
    for(const {start,end,box} of blocks){
      if(!sight.intersectsBox(box))continue
      let hits=0,center=0
      for(let i=0;i<count;i++){
        const {ray,depth,central}=samples[i]
        if(ray.intersectBox(box,point)&&point.distanceToSquared(cam.position)<depth){
          hits++
          if(central)center++
        }
      }
      const hide=box.containsPoint(cam.position)||center>=9||hits>=max(6,count*.25)
      if(!hide&&!hits)continue
      if(start>first)geoTown.addGroup(first,start-first,0)
      if(!hide)geoTown.addGroup(start,end-start,1)
      first=end
    }
    if(first<positions.count)geoTown.addGroup(first,positions.count-first,0)
  }

  // ── 나무 ──
  const tall=draw2d(600,p=>{p.fillStyle='#000';p.fillRect(A0,A0,AS,AS);p.fillStyle=p.strokeStyle='#fff';for(const r of streets){path(p,r.p);p.lineWidth=wide[r.t.road]+90;p.stroke()}for(const h of houses){path(p,h.p);p.fill();p.lineWidth=50;p.closePath();p.stroke()}path(p,SITE);p.closePath();p.fill();p.lineWidth=46;p.stroke();p.fillRect(2300,-60,330,1400)})
  const bits=tall.getContext('2d').getImageData(0,0,600,600).data,free=(x,y)=>{const i=floor((x-A0)/20),j=floor((y-A0)/20);return i>=0&&j>=0&&i<600&&j<600&&bits[(j*600+i)*4]<128}
  const leaf=new T.IcosahedronGeometry(1,1),lp=leaf.attributes.position,jag={},jr=random(3)
  for(let i=0;i<lp.count;i++){const k=[lp.getX(i),lp.getY(i),lp.getZ(i)].map(v=>v.toFixed(2)).join(),s=jag[k]||(jag[k]=.82+jr()*.3);lp.setXYZ(i,lp.getX(i)*s,lp.getY(i)*s,lp.getZ(i)*s)}
  leaf.computeVertexNormals()
  const trees=[],w=random(2015),greens=['#4a7c3f','#5a8f49','#3f6f3b','#6d9c50','#7fa655'],pines=['#33593a','#3b6440','#2e5236']
  const plant=(x,y,z,r,c,squash=1)=>trees.push([X(x),Y(y),z,r*K,c,squash])
  for(let i=0;i<(phone?6000:13000);i++){const near=i%5,x=near?-2300+w()*6600:A0+w()*AS,y=near?-2600+w()*3950:A0+w()*6000,r=near?30+w()*24:44+w()*26;if(!wooded(x,y)||!free(x,y))continue;const pine=w()<.42;plant(x,y,land(x,y),r,(pine?pines:greens)[floor(w()*(pine?3:5))],pine?1.35:1)}
  for(let i=0;i<260;i++){const x=-1700+w()*4100,y=1600+w()*2200;if(free(x,y))plant(x,y,land(x,y),10+w()*9,greens[floor(w()*5)])}      // 아파트 단지 조경
  for(let i=0;i<260;i++){const x=2360+w()*1500,y=-300+w()*1500;if(free(x,y))plant(x,y,land(x,y),10+w()*22,greens[floor(w()*5)])}
  for(let i=0;i<22;i++)plant(1420+i*40,1308+w()*18,slope*.7,7+w()*6,greens[floor(w()*5)]);for(let i=0;i<20;i++)plant(554+i*42,1312+w()*16,LOW,10+w()*7,greens[floor(w()*5)])
  for(let i=0;i<24;i++)plant(1825+i*19.5,1258+w()*14,0,8+w()*6,['#7da84d','#8fb457','#5f9446'][i%3]);for(let i=0;i<17;i++)plant(2283,230+i*42,L1,11+w()*8,['#7da84d','#5f9446'][i%2])
  for(const [x,y,r] of [[1300,300,17],[1352,322,16],[1372,372,15],[1318,402,16],[1268,362,14],[1392,292,14],[1232,432,15],[1168,560,18],[1128,578,17],[1178,592,15],[1058,566,16],[1022,592,15],[1212,492,13]])plant(x,y,L1,r,greens[r%5])
  for(let i=0;i<30;i++){const y=160+i*23;if(y<480||y>600)plant(1712+w()*24,y,L1-3,7+w()*8,greens[floor(w()*5)],.9)}for(const y of [1000,1050,1085])plant(1712,y,0,14,greens[1])
  for(let i=0;i<7;i++)plant(1203,1035+i*22,LOW*(i*22+15)/175,7,greens[i%5]);for(let i=0;i<60;i++){const a=lane.length&&lane[floor(i/60*lane.length)];if(a&&a[0]>-1500&&a[0]<3000)plant(a[0]+w()*30,a[1]+150+w()*20,land(a[0],a[1]+150),24+w()*12,greens[floor(w()*5)])}
  const o=new T.Object3D(),paintc=new T.Color(),put=(m,i,x,y,z,a,e,c)=>{o.position.set(x,y,z);o.scale.set(a,a,e);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(c)m.setColorAt(i,paintc.set(c))}
  const close=q=>hypot(q[0],q[1])<1500,many=(geo,mat,list)=>{const m=new T.InstancedMesh(geo,mat,list.length);m.frustumCulled=false;scene.add(m);return m}
  const near=trees.filter(close),away=trees.filter(q=>!close(q))
  const trunk=many(new T.CylinderGeometry(.12,.17,1,6).rotateX(PI/2),new T.MeshLambertMaterial({color:0x6b4f3a}),near)
  for(const [list,geo] of [[near,leaf],[away,new T.IcosahedronGeometry(1.05,0)]]){                 // 먼 나무는 면을 줄인다
    const m=many(geo,new T.MeshLambertMaterial({flatShading:true}),list);m.castShadow=m.receiveShadow=list===near
    // 가까운 나무는 줄기와 잎을 같은 기준점으로 판정한다.
    const centers=new T.InstancedBufferAttribute(new Float32Array(list.length*4),4)
    list.forEach(([x,y,z,r,,s],i)=>centers.setXYZW(i,x,y,z+r*(.75+s*.55),r*max(1,s)))
    for(const part of list===near?[m,trunk]:[m]){
      part.geometry.setAttribute('treeCenter',centers)
      part.material.onBeforeCompile=shader=>{
        shader.uniforms.focusDepth=limit
        shader.vertexShader='attribute vec4 treeCenter; uniform float focusDepth;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          vec3 centerView=(viewMatrix*vec4(treeCenter.xyz,1.)).xyz;
          float depth=-centerView.z;
          if(depth<focusDepth && length(centerView.xy)<treeCenter.w+max(depth,0.)*.045)
            gl_Position=vec4(2.,2.,2.,1.);
        `)
      }
    }
    list.forEach(([x,y,z,r,c,s],i)=>{o.rotation.set(0,0,i*2.4);put(m,i,x,y,z+r*(.75+s*.55),r,r*s,c);if(list===near)put(trunk,i,x,y,z+r*.5,r,r*1.3)})
  }

  // 학생 전체를 한 번에 그린다. 정적 그림자 지도에는 움직이는 인물을 굽지 않는다.
  const pupils=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({flatShading:true}),1000)
  pupils.frustumCulled=false;pupils.receiveShadow=true;scene.add(pupils)

  // 운동장, 두 건물 사이 광장, 뒤뜰 순서. 운동장에는 새 선을 그리지 않는다.
  const friends=[[1890,482,0],[1902,478,2.6],[1900,490,-2],[1990,589,1],[1997,601,-2],[1985,602,-1]]
  const plaza=[[1262,893,.6],[1276,890,2.2],[1270,905,-1.6],[1317,943,0],[1330,940,2.6],[1295,877,1.4],[1298,890,-1.8]]
  // 기존 남쪽 출입구의 학생 위치 유지
  const kid=random(5),entrance=[]
  for(let i=0;i<30;i++)kid()
  for(let i=0;i<7;i++){
    const x=1480+kid()*290,y=1225+kid()*50
    if(x>=1735||y>=b.s+8)entrance.push([x,y,i*2])
  }

  // student.js의 교복과 두 체육복을 전경용으로 축소한 옷감. 가운데가 앞섶이다.
  function jackets(accent){
    const cloth=document.createElement('canvas')
    cloth.width=512;cloth.height=256
    const ctx=cloth.getContext('2d')
    function strip(color,width,...points){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath()
      for(const [x,y] of points)ctx.lineTo(x,y)
      ctx.stroke()
    }
    ctx.fillStyle=accent?'#20232f':'#1b2032';ctx.fillRect(0,0,512,256)
    if(accent){
      for(const x of [128,384]){
        strip(accent,42,[x,0],[x,80]);strip(accent,24,[x,80],[x,110])
        strip(accent,30,[x,229],[x,256])
      }
      strip('#c3c8cf',5,[256,0],[256,256])
      ctx.fillStyle='white';ctx.fillRect(280,64,30,21)
      strip('#1f2be0',3,[281,66],[306,66],[309,83],[281,83])
      strip('#127a1e',4,[285,69],[285,80]);strip('#f01414',3,[289,80],[293,69],[297,80])
      strip('#e8c800',4,[301,69],[301,79],[306,79])
    }else{
      ctx.fillStyle='#fafbfc';ctx.beginPath();ctx.moveTo(215,0);ctx.lineTo(297,0);ctx.lineTo(256,119);ctx.fill()
      strip('#8a1c2b',15,[256,0],[256,101])
      strip('#f5f4ef',5,[195,0],[204,48],[218,48],[213,62],[256,134],[299,62],[294,48],[308,48],[317,0])
      for(const y of [150,188,226]){
        ctx.fillStyle='#d2a640';ctx.beginPath();ctx.arc(256,y,6,0,2*PI);ctx.fill()
      }
    }
    const map=new T.CanvasTexture(cloth);map.colorSpace=T.SRGBColorSpace
    const geo=new T.CylinderGeometry(1,.88,1,20).rotateX(PI/2).rotateZ(-PI/2)
    const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({map}),32)
    mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh)
    return mesh
  }
  const suits=[jackets(null),jackets('#b4d62a'),jackets('#1f55d8')]
  const skirts=new T.InstancedMesh(new T.CylinderGeometry(.76,1,1,16).rotateX(PI/2),new T.MeshLambertMaterial({color:0xb5a38e,flatShading:true}),16)
  skirts.receiveShadow=true;skirts.frustumCulled=false;scene.add(skirts)
  const part=new T.Object3D()
  let colorsReady=false
  function recess(t){
    let n=0
    skirts.count=0
    for(const suit of suits)suit.count=0
    // u는 앞, v는 오른쪽, h는 지면에서의 높이
    function model(x,y,z,a){
      const cx=X(x),cy=Y(y),ca=cos(a),sa=sin(a)
      return (u,v,h,w,b,d,c,tilt=0)=>{
        part.position.set(cx+u*ca-v*sa,cy-u*sa-v*ca,z+h)
        part.rotation.set(0,tilt,-a,'ZYX');part.scale.set(w,b,d);part.updateMatrix()
        pupils.setMatrixAt(n,part.matrix)
        if(!colorsReady)pupils.setColorAt(n,paintc.set(c))
        n++
      }
    }
    function student(i,pos,z,phase=null,watch=false,feed=false){
      const run=phase!==null,step=run?sin(phase):0
      const [x,y,a]=pos,piece=model(x,y,z,a)
      const bob=feed?-4+.08*sin(2*t):run?.48*step*step:.07*sin(t*2+i)
      const gym=z===sand,navy=gym?'#20232f':'#1b2032',skin='#f7d2b7'
      const trim=i%2?'#1f55d8':'#b4d62a',skirt=!gym&&i%2
      const pants=gym?navy:skirt?'#23232a':'#b5a38e'
      piece(-.65,1,.08,3,2,.07,gym?'#b49269':'#90877d')
      const suit=suits[gym?1+i%2:0]
      part.position.set(X(x)+.25*cos(a),Y(y)-.25*sin(a),z+8.5+bob)
      part.rotation.set(0,run?.13:.03,-a,'ZYX')
      part.scale.set(1.52,2.13,4.65);part.updateMatrix()
      suit.setMatrixAt(suit.count++,part.matrix)
      piece(.45,0,10.94+bob,1.22,1.46,.54,gym?'#1b1e29':'#fafbfc')
      if(gym)piece(.46,0,11.16+bob,1.18,1.38,.15,trim)
      if(skirt){
        part.position.set(X(x),Y(y),z+4.94+bob)
        part.scale.set(1.74,2.32,3.12);part.updateMatrix()
        skirts.setMatrixAt(skirts.count++,part.matrix)
      }
      piece(.8,0,12.3+bob,1.65,1.65,1.95,skin)
      piece(.35,0,13.3+bob,1.95,1.95,1.55,'#34232a')
      if(i%2)piece(-1.25,0,12+bob,1.1,1.6,1.85,'#34232a',-.35)
      for(const side of [-1,1]){
        piece(2.22,side*.62,(watch?11.85:12.4)+bob,.16,.14,.21,'#322535')
        if(feed){
          // 무릎을 굽히고 두 손을 그릇 위로 내민다.
          piece(1.28,side,2.35,1,.82,1.93,pants,1.48)
          piece(1.46,side,1.47,.76,.78,1.65,pants,.92)
          piece(.95,side,.55,1.34,.8,.57,'#1d1a1a')
          const pour=.5+.5*sin(2*t+side*PI/2)
          piece(.69,side*2.06,5.24,.74,.7,1.86,navy,-.35)
          piece(2.4,side*2.06,3.85+.38*pour,.62,.64,1.74,navy,-1.23-.29*pour)
          piece(3.9,side*2.06,3.38+.77*pour,.67,.63,.58,skin)
          piece(4.44,side*2.06,3.31+.77*pour,.78,.59,.25,'#f1cc85',.54-.6*pour)
          for(let j=0;j<4;j++){
            const u=(t*2.8+j/4)%1,r=max(.0001,.13*clamp((.52-pour)*7))
            piece(4.99,side*2.06+.13*sin(j*4),2.98-2.11*u*u,r,r,r,'#8d4c21')
          }
          continue
        }
        const swing=side*step,foot=3*swing,lift=run?2*max(0,-side*cos(phase)):0
        const knee=1.5*swing+lift*.8
        piece(knee/2,side,5+bob,.87,.85,2.12,pants,-Math.atan2(knee,3))
        piece((knee+foot)/2,side,2.1+lift*.63,.77,.75,1.98,pants,Math.atan2(knee-foot,3-lift*.6))
        piece(foot+.45,side,.58+lift,1.35,.8,.61,gym?'#f0f1f2':'#1d1a1a')
        piece(-swing,side*2.1,8+bob,.76,.76,2.55,navy,swing*.55)
        if(gym){
          piece(-.12*swing,side*2.59,9.73+bob,.53,.19,.9,trim,swing*.55)
          piece(foot,side*1.64,1.12+lift,.38,.21,.23,trim)
        }else{
          for(const h of [6.7,7.07])piece(0,side*2.1,h+bob,.75,.75,.123,'#f5f4ef')
        }
        piece(-2*swing+.35,side*2.1,6.1+bob+.7*step*step,.7,.68,.75,skin)
      }
    }
    // 모래 운동장 양쪽에서 짝을 지어 왕복한다.
    for(const [i,x] of [1810,1825,1860,1876,2075,2092,2154,2172].entries()){
      const pair=floor(i/2),speed=28+pair*2
      const d=(speed*t+pair*338+i%2*14+80)%1200
      const y=196+min(d,1200-d),a=PI/2+PI*(clamp((d-594)/12)+clamp((d-1194)/6))
      student(i,[x,y,a],sand,t*speed*.32+i)
    }
    entrance.forEach((p,i)=>student(i,p,1.1))
    friends.forEach((p,i)=>student(i,p,sand))
    plaza.forEach(([x,y,a],i)=>student(i,[x,y,a+.16*sin(t+i)],square))
    student(1,[yardX-12,yardY-11,1.03],yardZ,null,true)
    student(0,[yardX,yardY-5/K,PI/2],yardZ,null,true,true)
    // 각자 그릇에서 먹다가 번갈아 고개를 든다.
    for(const side of [-1,1]){
      const phase=2.3*t+(side>0?PI:0)
      const dip=clamp(.75+sin(phase*.62)*.81)*(.96+.04*sin(phase*4))
      const bowl=model(yardX+side*2.06/K,yardY,yardZ,0)
      bowl(0,0,.29,1.38,1.38,.42,side<0?'#53aab1':'#ec8260')
      bowl(0,0,.61,1.18,1.18,.16,'#fff5da')
      for(let j=0;j<18;j++){
        const r=.85*sqrt(j/18)
        bowl(r*cos(j*2.4),r*sin(j*2.4),.77-.15*r,.2,.18,.16,j%2?'#985427':'#bc7634')
      }
      const white='#fff5df',ginger='#f19035',ink='#393437',calico=side>0,fur=calico?white:ginger
      const cat=model(yardX+side*4.75/K,yardY+.45,yardZ,side<0?-.12:PI+.12)
      const head=(u,v,h,...rest)=>cat(u+.18*dip,v,h-dip*(.83+.22*(u-1.4)),...rest)
      cat(0,.35,.06,2.5,1.1,.05,'#9c9388')
      cat(0,0,1.6,1.85,.94,.91,fur)
      head(1.43,0,2.34,1.04,1.08,1,fur)
      head(2.18,0,2.07,.42,.7,.42,white)
      head(2.59,0,2.26,.12,.16,.1,'#bc6962')
      for(const k of [-1,1]){
        // 삼색이의 양쪽 귀와 등, 옆구리 무늬
        const ear=calico&&k>0?ink:ginger
        if(calico){
          head(1.33,k*.58,2.75,.71,.53,.6,ear)
          cat(-.82,k*.35,1.97,.78,.57,.54,k<0?ink:ginger)
          cat(.32,k*.68,1.83,.55,.31,.51,k<0?ginger:ink)
        }else{
          for(const u of [-.85,-.27,.3])cat(u,k*.53,2.08,.13,.34,.38,'#bd5d22',-.18)
        }
        head(1.4,k*.63,3.12,.46,.4,.55,ear,-.25)
        head(1.32,k*.76,3.54,.24,.21,.42,ear,-.24)
        head(2.34,k*.43,2.55,.13,.13,.18,'#171820')
        for(const leg of [-1,1]){
          const paw=leg>0?.14*dip:0
          cat(leg*1.05+.52*paw,k*.52,.89+.52*paw,.33,.32,.81,fur,-paw)
          cat(leg*1.05+.14+1.06*paw,k*.52,.25+.98*paw,.43,.33,.26,white)
        }
      }
      for(let j=0;j<9;j++)cat(-1.35-.94*sin(j*.32),.54*j/8*sin(phase),1.65+j*.28,.29,.28,.38,j>6?white:calico&&j<4?ink:ginger)
    }
    skirts.instanceMatrix.needsUpdate=true
    for(const suit of suits)suit.instanceMatrix.needsUpdate=true
    pupils.count=n;pupils.instanceMatrix.needsUpdate=true
    if(!colorsReady){pupils.instanceColor.needsUpdate=true;colorsReady=true}
  }

  // 가야로를 달리는 차
  const cars=[];if(lane.length)for(let i=0;i<12;i++){
    const c=new T.Group(),m=new T.MeshLambertMaterial({color:['#f4f4f4','#2c2f36','#c9ccd1','#d94f4f','#3d6fd8','#f2b632'][i%6]}),y=new T.Mesh(new T.BoxGeometry(34,14,7),m),t=new T.Mesh(new T.BoxGeometry(18,12.5,6),new T.MeshLambertMaterial({color:0x39424d}));y.position.z=6;t.position.z=12;c.add(y,t);scene.add(c);cars.push({c,side:i%2?1:-1,at:i*lane.length/12,row:.14+.22*(floor(i/2)%2),pace:3.2+i%3*.4})}
  function drive(t){for(const {c,side,at,row,pace} of cars){
    const n=lane.length-1,s=((at-side*t*pace)%n+n)%n,i=floor(s),[a,e]=[lane[i],lane[i+1]],f=s-i,l=hypot(e[0]-a[0],e[1]-a[1])||1,u=(e[0]-a[0])/l,v=(e[1]-a[1])/l,k=side*row*210,x=mix(a[0],e[0],f)+v*k,y=mix(a[1],e[1],f)-u*k
    c.position.set(X(x),Y(y),land(x,y)+.5);c.rotation.z=Math.atan2(-v,u)}}

  // ── 카메라 ── 대문에서는 천천히 움직이고, 단독 보기에서는 끌어서 돌린다
  let yaw=hero?.74:.72,pitch=hero?.27:.42,dist=hero?1680:2100,trip=0,alive=true,visible=true,still=matchMedia('(prefers-reduced-motion:reduce)').matches
  const aim=[X(1420),Y(760),hero?70:30]
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
    ren.setPixelRatio(min(2,devicePixelRatio||1));ren.setSize(w,h,false);cam.aspect=w/h
    // 대문은 왼쪽에 제목이 있어서 학교를 오른쪽으로 민다
    if(hero&&cam.aspect>1.2)cam.setViewOffset(w,h,-w*.17,-h*.02,w,h);else if(hero)cam.setViewOffset(w,h,0,-h*.2,w,h)
    cam.updateProjectionMatrix();draw(performance.now())
  }
  function draw(now){
    const t=still?0:now/1000,a=yaw+(hero?.1*sin(t*.12):0),frame=max(1,1.35/cam.aspect)
    // 세로 화면의 근접 시점은 나무 뒤로 물러나지 않고 화각을 넓힌다.
    const portrait=clamp((1-cam.aspect)*3)*clamp((70-dist)/20)
    // 정문은 길 건너 건물 안까지 물러나지 않도록 한다.
    const gate=clamp((aim[1]-Y(1100))/(Y(1314)-Y(1100)))*clamp((260-dist)/80)
    const d=dist*mix(mix(frame,1,gate),.57,portrait)
    const zoom=mix(mix(1,1/max(1,1.55/cam.aspect),gate),.57/max(1,.86/cam.aspect),portrait)
    const near=clamp(dist*.12,1,60)
    if(cam.near!==near||cam.zoom!==zoom){cam.near=near;cam.zoom=zoom;cam.updateProjectionMatrix()}
    const cx=aim[0]+d*sin(a)*cos(pitch),cy=aim[1]-d*cos(a)*cos(pitch)
    const cz=max(land((cx+1050)/K,(600-cy)/K)+10,aim[2]+d*sin(pitch))
    cam.position.set(cx,cy,cz);cam.lookAt(aim[0],aim[1],cz-d*sin(pitch));sky.position.copy(cam.position);drive(t);recess(t);clearView(d);ren.render(scene,cam)
  }
  if(!hero){
    const touch=new Map();canvas.style.touchAction='none';const gap=()=>{const [a,e]=[...touch.values()];return hypot(a[0]-e[0],a[1]-e[1])}
    const lift=dy=>{aim[2]=clamp(aim[2]-dy*dist*.0015,LOW+10,500)}
    // 화면에서 끈 거리만큼 학교를 옮긴다. 정문 앞 보도도 허용한다.
    const inCampus=(x,y)=>inside(x,y)||(x>=380&&x<=540&&y>=1290&&y<=1347)
    function pan(dx,dy){
      const scale=2*dist*max(1,1.35/cam.aspect)*Math.tan(cam.fov*PI/360)/(canvas.clientHeight*K)
      const u=(-dx*cos(yaw)-dy*sin(yaw))*scale,v=(dx*sin(yaw)-dy*cos(yaw))*scale
      let x=(aim[0]+1050)/K,y=(600-aim[1])/K
      // 경계에 닿으면 남은 방향으로 계속 움직인다.
      const n=max(1,Math.ceil(hypot(u,v)/8))
      for(let i=0;i<n;i++){
        if(inCampus(x+u/n,y))x+=u/n
        if(inCampus(x,y+v/n))y+=v/n
      }
      aim[0]=X(x);aim[1]=Y(y)
    }
    canvas.oncontextmenu=e=>e.preventDefault()
    canvas.onpointerdown=e=>{trip++;canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY])}
    canvas.onpointermove=e=>{
      const p=touch.get(e.pointerId);if(!p)return
      if(touch.size===2){const a=gap();lift((e.clientY-p[1])/2);touch.set(e.pointerId,[e.clientX,e.clientY]);dist=clamp(dist*a/max(1,gap()),24,5200);return}
      if(e.buttons===2)lift(e.clientY-p[1])
      else if(e.shiftKey||canvas.dataset.pan==='true')pan(e.clientX-p[0],e.clientY-p[1])
      else{yaw-=(e.clientX-p[0])*.005;pitch=clamp(pitch+(e.clientY-p[1])*.005,-.65,1.55)}
      touch.set(e.pointerId,[e.clientX,e.clientY])}
    canvas.onlostpointercapture=e=>touch.delete(e.pointerId)
    canvas.onwheel=e=>{e.preventDefault();trip++;dist=clamp(dist*Math.exp(e.deltaY*.001),24,5200)}
  }
  ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=true
  new ResizeObserver(resize).observe(canvas);resize()
  new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(canvas)
  let last=0
  ;(function loop(now){if(!alive)return;requestAnimationFrame(loop);if(visible&&!document.hidden&&now-last>(hero?30:14)){last=now;draw(now)}})(0)
  // 부드럽게 옮겨 가기
  function fly(a,p,d,x,y,z){
    const from=[yaw,pitch,dist,...aim],to=[yaw+Math.atan2(sin(a-yaw),cos(a-yaw)),p,d,X(x),Y(y),z],t0=performance.now(),wait=still?1:1100,id=++trip
    ;(function go(){if(id!==trip)return;const u=min(1,(performance.now()-t0)/wait),k=u*u*(3-2*u),v=from.map((q,i)=>mix(q,to[i],k));[yaw,pitch,dist,aim[0],aim[1],aim[2]]=v;if(u<1)requestAnimationFrame(go)})()
  }
  return {fly,stop(){alive=false;ren.dispose()},view(a,p,d){yaw=a;pitch=p;dist=d;still=true;draw(0)}}
}
})(window)
