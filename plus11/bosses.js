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
 // 상위 위험도에만 적용한다. 기본 웨이브 표, 무기, 보상, 피격 무적 시간은 그대로 둔다.
 const tiers={
  3:{start:4,every:8,mix:[3,6,8,9],guards:[5,9,13,17],wings:2,elite:1.25,shot:1.06},
  4:{start:3,every:6,mix:[6,3,8,7,10,13],guards:[5,7,9,11,13,15,17,19],wings:3,elite:1.55,shot:1.13},
  5:{start:3,every:4,mix:[8,6,7,10,13,3,16,19],guards:[5,7,8,9,11,12,13,15,16,17,19],wings:4,elite:1.9,shot:1.22}
 }
 // 최고 위험도에서도 첫 정예전부터 최대 탄밀도를 강제하지 않는다.
 const preparing={...tiers[5],every:6,elite:1.55,shot:1.13}
 const tier=r=>r.risk===5&&r.wave<=6?preparing:tiers[r.risk]
 function cycle(r){
  const x=init(r)
  if(x.tactics?.wave!==r.wave)x.tactics={wave:r.wave,serial:0,flank:false,repeat:false,echo:null}
  return x.tactics
 }
 // 장터 한가운데에서 출발하는 초기 무리와 소환수는 교체하지 않는다.
 wrap('spawn',function(base,id,x,y,born){
  const r=this.r,k=tier(r)
  if(!k||r.wave<k.start)return base(id,x,y,born)
  const t=cycle(r)
  const every=k.every
  if(id<20&&x==null&&born==null&&++t.serial%every===0){
   const size=r.wave<6?3:r.wave<10?Math.min(k.mix.length,5):k.mix.length
   id=k.mix[(r.wave+t.serial/every)%size]
  }
  const e=base(id,x,y,born)
  if(id>=20){
   const boss=id>=26,h=k===preparing?2:r.risk-2
   e.max=e.hp=Math.round(e.max*(boss?1+.065*h:r.wave<6?1+(k.elite-1)*.5:k.elite))
   e.cd=Math.max(.68,e.cd-.14*h)
   e.v*=1+.035*h
  }
  return e
 })
 // 바깥쪽에서 전조를 보이고 정예와 호위 무리가 다른 방향에서 접근한다.
 function flanks(g,r,k,t){
  if(r.left<=1.5||r.en.length>103||r.en.filter(e=>e.id>=20&&!e.dead).length>=3)return
  if(!t.flank&&r.clock>=7.8&&k.guards.includes(r.wave)){
   t.flank=true
   const elite=[20,21,22,23,24,25][(r.wave+r.risk)%6]
   g.spawn(elite,undefined,undefined,.9)
   const guard=r.wave<8?[6,5,3,8]:[8,16,7,13]
   for(let i=0;i<(r.wave<7?2:k.wings);i++)g.spawn(guard[i],undefined,undefined,1+i*.15)
  }
  if(!t.repeat&&r.risk===5&&r.wave>=9&&r.clock>=D.waves[r.wave-1].sec*.64){
   t.repeat=true
   if(r.wave>=11&&r.wave<20&&r.en.filter(e=>!e.dead&&e.id>=20).length<2)g.spawn(r.wave%2?22:25,undefined,undefined,1.2)
   for(const id of [16,17,8,13])g.spawn(id,undefined,undefined,.95)
  }
 }
 function lead(e,r,a,speed){
  const d=Math.hypot(e.x-r.p.x,e.y-r.p.y)
  if(d<150||!r.p.move)return a
  const f=Math.min(.76,d/speed)*Math.min(330,247*(1+r.s.speed/100))*.7
  return Math.atan2(r.p.y-e.y+r.my*f,r.p.x-e.x+r.mx*f)
 }
 // 3은 정예의 벌어진 탄막, 4는 두 번째 방향과 이동 예측, 5는 더 빠르고 넓은 지연 사격을 더한다.
 wrap('volley',function(base,e,n,spread,a,speed=210){
  const r=this.r,k=tier(r)
  if(!k||r.wave<k.start||e.id>=26)return base(e,n,spread,a,speed)
  const elite=e.id>=20,h=k===preparing?2:r.risk-2
  if(elite)e.cd=Math.max(.8,e.cd*(1-.09*h))
  if(!elite&&r.wave<6)return base(e,n,spread,a,speed*Math.min(1.1,k.shot))
  if(n<=6){
   if(h>=2&&(elite||h===3&&e.seq%2===0))a=lead(e,r,a,speed*k.shot)
   const extra=elite?2:h===3||h===2&&e.seq%2===0?1:0
   return base(e,n+extra,n===1&&extra ? .32 : spread,a,speed*k.shot)
  }
  const total=n+(elite?2*h:h-1)
  base(e,total,TAU/total,a,speed*k.shot)
 })
 function overdrive(g,r,b,t,hard,angle,rage){
  if(hard<1)return
  const speed=202+hard*16
  if(hard>=2&&t.echo&&r.clock>=t.echo.time){
   const cue=t.echo;t.echo=null
   if(Math.hypot(r.p.x-b.x,r.p.y-b.y)>118&&r.bad.length<130)g.volley(b,cue.n,.27,cue.a,speed)
  }
  if(!t.cross||r.clock>=t.cross){
   t.cross=r.clock+(hard===1?4.9:hard===2?3.9:3.15)-(rage ? .4 : 0)
   if(r.clock<2.4){t.cross=3.65;return}
   if(r.bad.length>122||b.tell>0||b.dash>0)return
   const n=(b.id===26?7:9)+hard+(rage?2:0)
   g.volley(b,n,TAU/n,angle+Math.PI/n,speed*.86)
   if(hard>=2)t.echo={time:r.clock+(hard===3 ? .67 : .93),a:lead(b,r,angle,speed),n:hard===3?5:3}
  }
 }

 D.inZone11=inside
 wrap('foes',function(base,dt){
  const r=this.r
  const k=tier(r)
  if(k&&r.wave>=k.start&&r.left>0)flanks(this,r,k,cycle(r))
  if(r.wave!==10&&r.wave!==20)return base(dt)
  const x=init(r),b=r.en.find(t=>t.id>=26&&!t.dead)
  if(!b){x.zones=[];x.call='';return base(dt)}
  let rage=b.hp<b.max*.5,hard=Math.max(0,r.risk-2)
  if(hard&&b.born<=0)overdrive(this,r,b,cycle(r),hard,Math.atan2(r.p.y-b.y,r.p.x-b.x),rage)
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

