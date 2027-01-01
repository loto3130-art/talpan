'use strict'
;(({wrap,init,D})=>{
 const TAU=2*Math.PI
 const zone=(x,o,rad,time,dmg,kind,a=0,delay=0)=>x.zones.push({x:o.x,y:o.y,rad,time,left:time,dmg,kind,a,delay})
 function inside(p,z){
  const u=p.x-z.x,v=p.y-z.y
  if(z.kind==='ink')return u*u+v*v<z.rad*z.rad
  const c=Math.cos(z.a),s=Math.sin(z.a)
  return Math.abs(u*c+v*s)<355&&Math.abs(v*c-u*s)<z.rad
 }
 function message(r,x,text){x.call=text;x.until=r.clock+1.25}
 // 어둑시니는 그림자로 길을 끊고, 틈이 있는 두 갈래 부채를 쏜다.
 function mist(g,r,b,x,a,rage,hard){
  if(x.step%2===1){
   const axis=a+Math.PI*.5+x.step*.34
   for(const i of [-1,0,1]){
    const o={x:r.p.x+i*184*Math.cos(axis),y:r.p.y+i*184*Math.sin(axis)}
    zone(x,o,77+hard*2,1.47-.06*hard,b.dmg*1.04,'ink')
   }
   if(rage)x.delay=1.08
   message(r,x,'그림자를 벗어나세요')
  }else{
   for(const dir of [-1,1])g.volley(b,3+hard,.185,a+dir*.69,179+hard*12)
   if(rage||x.step%4===0)for(const dir of [-1,1])if(r.en.length<94)g.spawn(0,b.x+dir*131,b.y-25,.7)
   if(rage)g.volley(b,7+hard,TAU/(7+hard),a+.31,154)
  }
  x.pulse=(rage?2.36:2.88)-hard*.15
 }
 // 두억시니는 십자 휘두르기, 조준 돌진, 원형 탄막을 차례로 쓴다.
 function maul(g,r,b,x,a,rage,hard){
  const count=x.step%3
  if(count===1){
   const tilt=(x.step%2?0:Math.PI/4)
   for(const arm of [0,Math.PI/2]){
    zone(x,r.p,46+hard,1.54-.05*hard,b.dmg*1.13,'bar',tilt+arm)
    if(rage)zone(x,r.p,39+hard,1.12,b.dmg*1.15,'bar',tilt+arm+Math.PI/4,1.34)
   }
   message(r,x,rage?'두 번 내리치기':'십자 밖으로!')
   x.pulse=rage?3.32:2.82
  }else if(count===2){
   b.tell=.89;b.aim=a;x.pulse=2.9-.13*hard
  }else{
   const n=10+(rage?3:0)+hard
   g.volley(b,n,TAU/n,a+.3,190+13*hard)
   if(rage)g.volley(b,5,.31,a,247)
   x.pulse=2.32-.16*hard
  }
 }
 D.inZone11=inside
 wrap('foes',function(base,dt){
  const r=this.r
  if(r.wave!==10&&r.wave!==20)return base(dt)
  const x=init(r),b=r.en.find(t=>t.id>=26&&!t.dead)
  if(!b){x.zones=[];x.call='';return base(dt)}
  let rage=b.hp<b.max*.5,hard=Math.max(0,r.risk-2)
  if(rage&&!x.phase){x.phase=1;message(r,x,b.id===26?'잔상이 뒤따릅니다':'방망이 격노!')}
  if((x.pulse-=dt)<=0&&b.born<=0&&b.dash<=0&&b.tell<=0){
   const a=Math.atan2(r.p.y-b.y,r.p.x-b.x)
   x.step++;(b.id===26?mist:maul)(this,r,b,x,a,rage,hard)
  }
  if(x.delay>0&&(x.delay-=dt)<=0)zone(x,r.p,78,1.23,b.dmg,'ink')
  for(const z of x.zones){
   if(z.delay>0){z.delay-=dt;continue}
   if((z.left-=dt)>0)continue
   if(z.kind==='ink')this.effect('smash',z,z.rad,'#cc67a3',.27)
   else for(const i of [-2,-1,0,1,2])this.effect('smash',{x:z.x+Math.cos(z.a)*i*139,y:z.y+Math.sin(z.a)*i*139},53,'#ff843a',.23)
   if(inside(r.p,z))this.hit(z.dmg,null,true)
   if(r.p.hp<=0||r.mode!=='fight')return
  }
  x.zones=x.zones.filter(z=>z.left>0)
  return base(dt)
 })
})(typeof TalRoad==='undefined'?require('./road.js'):TalRoad)

