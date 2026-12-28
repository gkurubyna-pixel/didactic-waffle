// 걸음·달리기. 화면 없이 숫자(관절 각도·골반)만 계산한다.
// 디딘 발은 거리 위상에 맞춰 땅에 고정되고, 뜬 발은 곡선으로 넘어온다(역운동학).
;(function(g){
'use strict'
const {sin,cos,atan2,hypot,acos,PI,min,max,abs,exp,tanh}=Math
const HIP=.88,TH=.42,AN=.40,SOLE=.062,HEEL=-.075,TOE=.16,L=TH+AN
const sm=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const fr=x=>x-Math.floor(x)
const clamp=(x,a,b)=>min(b,max(a,x))
function ik(h,d){                                // 발목 위치(앞+, 아래+) -> hip, knee
  const r=clamp(hypot(h,d),abs(TH-AN)+.02,L-.0005)
  const th=acos(clamp((r*r-TH*TH-AN*AN)/(2*TH*AN),-1,1))
  const a=atan2(h,d)+atan2(AN*sin(th),TH+AN*cos(th))
  return {hip:a,knee:-th,shin:a-th}
}
g.GusanMotion={create({sy,sz,skirt}){
  sy=sy||1; sz=sz||1
  let phase=.31,runS=0,on=0,ramp=0,C=null,gV=0,time=0,airMix=0,land=0,landT=9,prevAir=false
  const stride=sy*(skirt?.92:1)
  return {step(s){
    const raw=max(1e-4,s.dt||1/60),dt=min(raw,.05),dist=(s.dist||0)*dt/raw,pace=max(0,s.pace||0)
    const turn=s.turn||0,air=!!s.air,held=!!s.held
    time+=dt
    // 움직임 세기: 0.34초 동안 부드럽게 켜고 끈다
    const target=pace>.06?1:0,starting=target&&ramp===0
    if(target)ramp=min(1,ramp+dt/.34); else ramp=max(0,ramp-dt/.32)
    on=sm(ramp)
    if(starting)gV=pace
    else if(pace>.05)gV+=(pace-gV)*(1-exp(-dt*6))
    const runT=sm((gV-2.55)/.75)
    runS=starting?runT:runS+clamp(runT-runS,-dt*1.8,dt*1.8)          // 걷기와 달리기는 천천히 갈아탄다
    const run=sm(runS)
    // 보폭·디딤 비율. 달리기는 디딤이 짧고 뜸이 있다.
    const S=mix(0.582,0.262,run)
    const Cw=stride*(0.81+0.222*min(gV,2.8))
    const Cr=stride*(0.838+0.267*min(gV,4.6))
    const Ct=mix(Cw,Cr,run)
    if(starting||C==null)C=Ct
    else if(pace>.05)C+=(Ct-C)*(1-exp(-dt*14))
    if(dist)phase+=dist/C
    else if(on>0)phase+=gV*on*on*on*dt/C   // 멈출 때 속도를 이어 받아 부드럽게
    // 발 각도 계획
    const cs=mix(0.255,0.113,run),co=mix(0.917,0.501,run),dip=mix(0.173,0.209,run)
    const rh=mix(0.18,0.225,run),rt=mix(0.307,0.378,run),liftA=mix(0.031,0.152,run),lr=mix(0.278,0.488,run)
    const breath=.0004*sz*sin(time*1.85)
    const bobRest=.0008*sz+breath
    // 발목 목표: 디딤은 땅에 고정, 뜸은 부드러운 곡선
    const E=C*S/sy, offS=-(HEEL*cos(cs)+SOLE*sin(cs))
    const offB=(TOE-HEEL)-(TOE*cos(-co)+SOLE*sin(-co))
    const X0=(E-offB-offS)/2
    const tang=-mix(0.921,0.621,run)*(C/sy)*(1-S)
    const hAnk=c=>c>=0?-(HEEL*sin(c)-SOLE*cos(c)):-(TOE*sin(c)-SOLE*cos(c))
    function legT(u){
      u=fr(u)
      let ay,az,c
      if(u<S){
        const p=u/S
        const cW=p<rh?cs*(1-sm(p/rh)):p>1-rt?-co*sm((p-(1-rt))/rt):0
        const cR=mix(cs,-co,sm(p))
        c=mix(cW,cR,run)
        const xh=X0-(C/sy)*u
        if(c>=0)ay=xh-(HEEL*cos(c)+SOLE*sin(c))
        else ay=xh+(TOE-HEEL)-(TOE*cos(c)+SOLE*sin(c))
        az=hAnk(c)
      }else{
        const q=(u-S)/(1-S)
        c=-co+(cs+co)*sm(q)-dip*sin(PI*q)**2
        const ys=X0-(HEEL*cos(cs)+SOLE*sin(cs))
        const yb=X0-(C/sy)*S+(TOE-HEEL)-(TOE*cos(-co)+SOLE*sin(-co))
        const q2=q*q,q3=q2*q
        const h00=2*q3-3*q2+1,h10=q3-2*q2+q,h01=-2*q3+3*q2,h11=q3-q2
        ay=yb*h00+tang*h10+ys*h01+tang*h11
        az=hAnk(c)+liftA*sm(q/lr)*sm((1-q)/lr)
      }
      return {ay,az,c}
    }
    // 골반 높이: 걷기는 디딘 다리가 받쳐 올리는 만큼, 달리기는 뜸 중간이 높은 물결
    const TL=legT(phase),TR=legT(phase+.5)
    const prop=(T,u)=>{const p=fr(u)/S,b=0.05+0.051*exp(-1*((p>1.3?p-1/S:p)-.27)**2/.029),l2=TH*TH+AN*AN+2*TH*AN*cos(b);return T.az+Math.sqrt(max(.2,l2-T.ay*T.ay))}
    const hL=prop(TL,phase),hR=prop(TR,phase+.5),B=0.031,low=min(hL,hR)
    const bobW=(low-B*Math.log(exp((low-hL)/B)+exp((low-hR)/B))-HIP)*sz
    const bobR=-0.021*sz-0.018*sz*cos(4*PI*(phase-0))
    const bobM=mix(bobW,bobR,run),gap=bobM-bobW+.004*sz*run   // 두 다리가 닿는 높이를 넘지 않는다
    const bob=mix(bobRest,bobM-(gap>0?gap:0),on)
    // 서 있기 자세와 발 위치를 섞은 뒤 역운동학을 한 번만 푼다
    function solve(T,rest){
      const ay=rest?0:mix(0,T.ay,on)
      const c=rest?0:mix(0,T.c,on)
      const az=rest?SOLE:max(mix(SOLE,T.az,on),hAnk(c))
      const j=ik(ay,HIP+bob/sz-az)
      return {hip:j.hip,knee:j.knee,ankle:c-j.shin}
    }
    const bL=solve(TL,on<=0),bR=solve(TR,on<=0)
    // 상체: 팔은 반대쪽 다리와 살짝 늦게, 골반은 디딤 쪽으로
    const q=phase,l1=2*PI*(q-.07)
    const armA=mix(.36,.66,run)*(held?.15:1),armB=mix(-.05,-.24,run)
    const armLx=armB-armA*cos(l1),armRx=armB+armA*cos(l1)
    const elL=mix(.26+.16*max(0,-cos(l1)),1.25+.22*max(0,-cos(l1)),run)
    const elR=mix(.26+.16*max(0,cos(l1)),1.25+.22*max(0,cos(l1)),run)
    const twA=mix(.10,.16,run)*cos(2*PI*(q-.05))
    const roA=-mix(.032,.05,run)*cos(2*PI*(q-S/2))-.07*tanh(turn*.7)
    const lnA=mix(.03+.012*min(gV,2.8),.10+.008*min(gV,4.5),run)+.008*cos(4*PI*(q-.05))
    const shA=.024*sz*(1+.3*run)*cos(2*PI*(q-(S/2+.5)))
    const outX=shA/(.80*sz)
    // 공중·착지
    airMix+=((air?1:0)-airMix)*(1-exp(-dt*12))
    landT=prevAir&&!air?0:landT+dt
    prevAir=air
    land=landT<2?1.25*sm(landT/.09)*exp(-5*landT):0
    const o={bob:bob,shift:shA*on,lean:lnA*on,roll:roA*on,twist:twA*on,
      head:{x:.5*lnA*on+.01*cos(4*PI*(q-.08)),y:-.45*roA*on,z:-.75*twA*on},
      L:{hip:bL.hip,out:outX*on,knee:bL.knee,ankle:bL.ankle},
      R:{hip:bR.hip,out:outX*on,knee:bR.knee,ankle:bR.ankle},
      armL:{x:mix(.03,armLx,on),y:.05+.02*run,elbow:mix(.16,elL,on)},
      armR:{x:mix(.03,armRx,on),y:-.05-.02*run,elbow:mix(.16,elR,on)}}
    if(held){o.armL.x*=.15;o.armR.x*=.15;o.armL.elbow=o.armR.elbow=.35}
    if(airMix>.001||land>.001){                   // 점프: 무릎 모으기, 착지: 살짝 굽히기
      for(const k of ['L','R']){
        const g0=o[k]
        g0.hip=mix(g0.hip,.55,airMix)+.16*land
        g0.knee=mix(g0.knee,-1.15,airMix)-.36*land
        g0.ankle=mix(g0.ankle,.10,airMix)+.10*land
      }
      o.bob=mix(o.bob,0,airMix)-.045*sz*land
      o.armL.x=mix(o.armL.x,.35,airMix);o.armR.x=mix(o.armR.x,-.25,airMix)
      o.armL.elbow=mix(o.armL.elbow,.55,airMix);o.armR.elbow=mix(o.armR.elbow,.55,airMix)
    }
    if(s.seat)return {bob:0,shift:0,lean:0,roll:0,twist:0,head:{x:0,y:0,z:0},
      L:{hip:0,out:0,knee:0,ankle:0},R:{hip:0,out:0,knee:0,ankle:0},
      armL:{x:0,y:0,elbow:.5},armR:{x:0,y:0,elbow:.5}}
    return o
  }}
}}
})(typeof window==='undefined'?globalThis:window)
