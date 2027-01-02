'use strict'
;(A=>{
 const H=A.core16,{distance,random,point,emit}=H
 const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
 function boss(r){return r.en.find(e=>e.id===30&&!e.dead)}
 function begin(g){
  const r=g.r,s=r.plus16
  s.stage={round:0,lamps:[],lane:null,next:0,asked:0,given:0}
  if(s.bossStage){
   const b=g.spawn(30,r.p.x,r.p.y-290,.6)
   emit(r,'boss','N01',b,30,'enter',{uid:b.uid,seconds:46})
  }
  light(g)
 }
 // 일반 소환 요청 총량의 3/5. 마당 최초 20자리도 12자리로 줄인다. 분열·처치 파생은 별도.
 function budget(r,n){
  const t=r.plus16.stage
  t.asked+=n
  const total=Math.floor(t.asked*3/5),count=total-t.given
  t.given=total
  return count
 }
 function light(g){
  const r=g.r,p=r.p,s=r.plus16,t=s.stage,b=boss(r)
  const n=s.bossStage?3:Math.min(3,r.wave-10)
  const delay=s.bossStage?(t.round===0?3:b?.hp<b?.max*.5?1.55:2.05):4.5
  if(r.left<delay+(n-1)*.45){t.next=99;return}
  const tilt=random(s,'stageRng')*2*Math.PI,real=Math.floor(random(s,'stageRng')*n)
  // 벽 가까이에서도 세 원이 겹치지 않도록 중심을 안쪽으로 옮긴다.
  const cx=clamp(p.x,365,2235),cy=clamp(p.y,384,1566)
  t.round++;t.lamps=[]
  for(let i=0;i<n;i++){
   const a=tilt+i*Math.PI*2/n,x=cx+182*Math.cos(a),y=cy+182*Math.sin(a)
   const duration=delay+i*.45
   t.lamps.push({id:t.round*10+i,index:i,real:i===real,x,y,radius:53,angle:Math.atan2(p.y-y,p.x-x),
    duration,at:r.clock+duration,count:s.bossStage?(r.risk>=4?5:3):0,spread:.22,
    speed:194+7*r.risk,rad:13})
  }
  t.next=r.clock+delay+(n-1)*.45+(s.bossStage?2.8:1.4)
  emit(r,'lamps','N01',p,n,'tell',{round:t.round})
 }
 function open(g,o){
  const r=g.r,p=r.p,s=r.plus16,t=s.stage,b=boss(r)
  const dx=b?b.x-o.x:r.mx||p.dir,dy=b?b.y-o.y:r.my
  const a=Math.atan2(dy,dx)
  t.lane={x:o.x,y:o.y,angle:a,half:284,width:74,until:r.clock+2.3,duration:2.3}
  t.lamps=[];s.lanterns++
  if(b){b.stun=Math.max(b.stun,1.3);b.curse=Math.max(b.curse,2.3)}
  g.effect('lotus',o,104,'#ffdb58',.32)
  emit(r,'lane','N01',o,s.lanterns,'open',{duration:2.3,angle:a})
 }
 function block(g,q){
  const r=g.r,l=r.plus16.stage?.lane
  if(!l||l.until<=r.clock||q.life<=0)return false
  const dx=q.x-l.x,dy=q.y-l.y,u=Math.cos(l.angle),v=Math.sin(l.angle)
  if(Math.abs(dx*u+dy*v)>l.half||Math.abs(dy*u-dx*v)>l.width)return false
  q.life=0;return true
 }
 function step(g){
  const r=g.r,s=r.plus16,t=s.stage,b=boss(r)
  if(!t||r.left<=0||s.bossStage&&!b)return
  if(t.lane&&t.lane.until<=r.clock)t.lane=null
  if(!t.lamps.length&&r.clock>=t.next)light(g)
  const o=t.lamps.find(o=>o.real&&distance(r.p,o)<=o.radius)
  if(o){open(g,o);return}
  while(t.lamps.length&&t.lamps[0].at<=r.clock+1e-8){
   const l=t.lamps.shift()
   if(!b)continue
   const start=r.bad.length
   g.volley({id:30,...point(l),dmg:b.dmg},l.count,l.spread,l.angle,l.speed)
   for(let i=start;i<r.bad.length;i++)r.bad[i].lamp16=l.id
   emit(r,'volley','N01',l,r.bad.length-start,'fan',{angle:l.angle,lampId:l.id})
  }
 }
 function tells(r){
  const s=r.plus16,t=s.stage
  if(!s.night||!t)return []
  const out=t.lamps.map(l=>({
   shape:'lamp',source:'N01',id:l.id,index:l.index,...point(l),radius:l.radius,real:l.real,
   left:Math.max(0,l.at-r.clock),duration:l.duration,angle:l.angle,count:l.count,
   spread:l.spread,speed:l.speed,rad:l.rad,safe:false
  }))
  const l=t.lane
  if(l&&l.until>r.clock)out.push({shape:'lane',source:'N01',...point(l),angle:l.angle,half:l.half,width:l.width,
   radius:0,left:l.until-r.clock,duration:l.duration,safe:true})
  return out
 }
 function defeat(g,e){
  const r=g.r,s=r.plus16
  if(s.bossResult)return
  s.bossResult='defeated';s.swapLeft=1
  s.stage.lamps=[];s.stage.lane=null
  r.bad=r.bad.filter(q=>q.lamp16==null)
  emit(r,'boss','N01',e,30,'defeated')
 }
 function close(g){
  const r=g.r,s=r.plus16,b=boss(r)
  if(s.bossStage&&b){
   // 퇴각은 사망이 아니다. 처치·상자·노장 생존 적 정산에서 제외한다.
   r.en=r.en.filter(e=>e!==b)
   s.bossResult='retreated'
   emit(r,'boss','N01',b,30,'retreated')
  }
  s.stage.lamps=[];s.stage.lane=null
 }
 H.tour={begin,budget,block,step,tells,close,defeat}
 if(typeof module!=='undefined')module.exports=H.tour
})(typeof TalRoad==='undefined'?require('../plus11/road.js'):TalRoad)
