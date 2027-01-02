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
  const count=x.step%3,early=r.risk<=3,delay=early?1.76:1.6
  const t=cycle(r)
  // 십자 예고부터 마지막 타격 직후까지 보조 탄막은 기다린다.
  t.echo=null
  if(count===1){
   const tilt=(x.step%2?0:Math.PI/4)
   for(const arm of [0,Math.PI/2]){
    zone(x,r.p,46+hard,delay-.04*hard,b.dmg*1.13,'bar',tilt+arm)
    if(rage)zone(x,r.p,39+hard,early?1.32:1.18,b.dmg*1.15,'bar',tilt+arm+Math.PI/4,delay+.08)
   }
   message(r,x,rage?'두 번 내리치기':'십자 밖으로!')
   x.pulse=(rage?4.15:3.15)-hard*.14
   t.lockUntil14=r.clock+delay+(rage?(early?1.40:1.26):0)+.28
  }else if(count===2){
   b.tell=early?1.12:1.02;b.aim=a;x.pulse=3.05-.12*hard
   t.lockUntil14=r.clock+b.tell+.56+.38
   message(r,x,'돌진! 옆으로 피하세요')
  }else{
   const n=10+(rage?3:0)+hard
   g.volley(b,n,TAU/n,a+.3,190+13*hard)
   t.lockUntil14=r.clock+.62
   x.pulse=2.64-.14*hard
  }
 }
 // v1.3 • 위험도 선택창이 읽는 기본 계수. R0, R3~5의 기본 값은 그대로 둔다.
 Object.assign(D.risks[1],{hp:1.28,speed:1.06})
 Object.assign(D.risks[2],{hp:1.52,speed:1.10})
 const tiers=[
  null,
  {start:1,mix:[],guards:[],wings:1},
  {start:3,mix:[3,6,5,9],guards:[9,13,17],wings:1},
  {start:4,mix:[3,6,8,9,13,16],guards:[5,9,13,17],wings:2},
  {start:3,mix:[6,3,8,7,10,13],guards:[5,7,9,11,12,13,15,17,19],wings:3},
  {start:3,mix:[3,6,5,8,10,7,16,13,19],guards:[5,7,9,11,12,13,15,16,17,19],wings:4}
 ]
 // 기준점은 1, 5, 6, 7, 8, 9, 10, 13, 16, 20마당이다. 구간 내부는 선형 보간한다.
 // 각 위험도의 여섯 행 • 정예 체력, 보충 일반 적 교체율(%), 탄속, 일반 적 체력, 적 피해, 사격 강도
 const keys=[1,5,6,7,8,9,10,13,16,20]
 const curves=[
  null,
  [
   [1,1,1,1,1,1,1.04,1.09,1.14,1.20],
   [0,0,0,0,0,0,0,0,0,0],
   [1,1,1,1,1,1,1.01,1.03,1.04,1.05],
   [1,1,1,1,1,1,1.02,1.09,1.14,1.13],
   [1,1,1,1,1,1,1.01,1.04,1.07,1.10],
   [0,0,0,0,0,0,0,.25,.55,.55]
  ],
  [
   [1,1.02,1.04,1.06,1.08,1.10,1.12,1.32,1.46,1.52],
   [0,0,0,0,0,0,0,8,11,11],
   [1,1,1.01,1.02,1.03,1.04,1.05,1.07,1.09,1.11],
   [1,1,1,1,1,1,1.04,1.18,1.28,1.28],
   [1,1,1,1,1,1,1.03,1.07,1.11,1.15],
   [0,0,.1,.2,.25,.3,.4,.85,1.2,1.2]
  ],
  [
   [1,1.08,1.12,1.16,1.20,1.24,1.28,1.51,1.69,1.76],
   [0,7,8,9,10,11,12,16,18,18],
   [1,1.02,1.04,1.06,1.07,1.08,1.09,1.12,1.15,1.18],
   [1,1,1,1,1,1.01,1.05,1.22,1.37,1.38],
   [1,1,1,1,1,1,1.04,1.10,1.15,1.20],
   [0,.4,.5,.65,.8,.9,1,1.50,1.85,1.85]
  ],
  [
   [1,1.15,1.22,1.29,1.36,1.43,1.50,1.65,1.85,2],
   [0,9,10,11,12,13,14,17,19,21],
   [1,1.04,1.06,1.08,1.10,1.12,1.14,1.17,1.2,1.23],
   [1,1,1,1,1,1.02,1.06,1.21,1.35,1.50],
   [1,1,1,1,1,1,1.04,1.12,1.18,1.25],
   [0,.65,.8,.95,1.1,1.25,1.45,1.85,2.1,2.45]
  ],
  [
   [1,1.2,1.35,1.50,1.65,1.8,1.9,2,2.15,2.30],
   [0,10,12,14,16,18,20,23,25,27],
   [1,1.05,1.08,1.11,1.14,1.17,1.20,1.22,1.25,1.28],
   [1,1,1,1,1,1.03,1.08,1.24,1.40,1.60],
   [1,.95,.95,.96,.97,.99,1.04,1.14,1.22,1.30],
   [0,.7,.85,1.05,1.25,1.5,1.75,2.15,2.5,3]
  ]
 ]
 function sample(v,w){
  const n=keys.findIndex(t=>w<=t)
  if(n<0)return v[v.length-1]
  if(n===0)return v[0]
  return v[n-1]+(v[n]-v[n-1])*(w-keys[n-1])/(keys[n]-keys[n-1])
 }
 const stages=tiers.map((plan,d)=>plan&&D.waves.map((_,i)=>{
  const [elite,swap,shot,hp,hit,fire]=curves[d].map(v=>sample(v,i+1))
  return {...plan,elite,swap,shot,hp,hit,fire}
 }))
 const tier=r=>stages[r.risk]?.[r.wave-1]
 function cycle(r){
  const x=init(r)
  if(x.tactics?.wave!==r.wave)x.tactics={wave:r.wave,serial:0,flank:false,repeat:false,echo:null}
  return x.tactics
 }
 // 교체할 비율을 누적한다. 6번째 → 4번째처럼 정수 간격을 한꺼번에 바꾸지 않는다.
 wrap('spawn',function(base,id,x,y,born){
  const r=this.r,k=tier(r)
  if(!k||r.wave<k.start)return base(id,x,y,born)
  const t=cycle(r)
  if(!r.plus16?.bossStage&&k.swap&&id<20&&x==null&&born==null){
   t.serial++
   const order=Math.floor(t.serial*k.swap/100)
   if(order>Math.floor((t.serial-1)*k.swap/100)){
    const size=Math.min(k.mix.length,r.wave<7?3:r.wave<10?5:k.mix.length)
    id=k.mix[(r.wave+order)%size]
   }
  }
  const e=base(id,x,y,born)
  const boss=id>=26,elite=id>=20
  const bossHp=id===26?1+.038*r.risk:1+.085*r.risk
  const hp=boss?bossHp:elite?k.elite:k.hp
  e.max=e.hp=Math.round(e.max*hp)
  e.dmg*=k.hit
  if(elite){
   e.cd=Math.max(.7,e.cd-.12*k.fire)
   e.v*=1+.033*k.fire
  }else if(r.wave>10){
   e.cd=Math.max(.55,e.cd*(1-.11*k.fire))
  }
  return e
 })
 // 12·15·18마당은 방패와 사수, 추격과 부채꼴, 회전 탄막과 돌격을 차례로 연습한다.
 const troupes={
  12:[21,6,10,3,7],
  15:[22,3,16,7,12],
  18:[25,16,7,13,17]
 }
 // 첫 파견은 명시한 마당에만, 두 번째 파견은 R4~5 후반에만 발생한다.
 // 구버전의 진행 중인 마당은 이미 등장한 적과 파견 기록을 그대로 유지한다.
 function flanks(g,r,k,t){
  if(!k.wings||r.clock<8||r.left<=2||r.en.length>103)return
  const troupe=troupes[r.wave]
  const first=!t.flank&&(troupe ? r.clock>=D.waves[r.wave-1].sec*.36 : k.guards.includes(r.wave))
  const second=!t.repeat&&r.risk>=4&&r.wave>=11&&r.wave<20&&r.clock>=D.waves[r.wave-1].sec*.64
  if(!first&&!second)return
  let live=0
  for(const e of r.en)if(e.id>=20&&!e.dead&&++live>=2)return
  if(first){
   t.flank=true
   const elite=troupe?troupe[0]:20+(r.wave+r.risk)%6
   g.spawn(elite,undefined,undefined,1.18)
   const guard=troupe?troupe.slice(1):r.wave<10?[5,3,6,8]:[8,16,7,13]
   const count=Math.min(troupe?4:k.wings,r.wave<8?1:r.wave<10?2:troupe?r.risk:k.wings)
   for(let i=0;i<count;i++)g.spawn(guard[i],undefined,undefined,1.24+i*.14)
  }else{
   t.repeat=true
   if(r.risk===5||r.wave>=15)g.spawn(r.wave%2?22:25,undefined,undefined,1.32)
   for(const id of [16,17,8,13])g.spawn(id,undefined,undefined,1.05)
  }
 }
 function lead(e,r,a,speed){
  const d=Math.hypot(e.x-r.p.x,e.y-r.p.y)
  if(d<150||!r.p.move)return a
  const f=Math.min(.76,d/speed)*Math.min(330,247*(1+r.s.speed/100))*.7
  return Math.atan2(r.p.y-e.y+r.my*f,r.p.x-e.x+r.mx*f)
 }
 // 추가 탄을 전 사격에 일괄 적용하지 않고 적별 차례와 사격 횟수에 따라 분산한다.
 wrap('volley',function(base,e,n,spread,a,speed=210){
  const r=this.r,k=tier(r)
  if(!k||r.wave<k.start||e.id>=26)return base(e,n,spread,a,speed)
  const elite=e.id>=20,h=k.fire
  // 겹친 적탄을 제한하고 중거리 밖에는 예측 사격으로 대응한다.
  const distance=r.risk>=4 ? Math.hypot(r.p.x-e.x,r.p.y-e.y) : 0
  if(r.risk>=4&&!elite&&(r.bad.length>=98||distance<85))return
  const far=r.wave>=12&&distance>270
  const phase=((e.uid*37+e.seq*61)%100)/100
  if(elite)e.cd=Math.max(1,e.cd*(1-.07*h))
  if(n<=6){
   const predict=elite?h>=1.45:h>=2&&e.seq%2===0
   if(predict||(far&&phase<.5))a=lead(e,r,a,speed*k.shot)
   const extra=elite?Math.min(2,Math.floor(h+phase)):Number(phase<Math.max(0,(h-1)*.45))
   return base(e,n+extra,n===1&&extra ? .32 : spread,a,speed*k.shot)
  }
  const total=n+Math.round(elite?1.75*h:Math.max(0,h-1))
  base(e,total,TAU/total,a,speed*k.shot)
 })
 // 피하기 위한 틈을 두고 부채꼴 조준탄과 원형탄을 시간차로 분리한다.
 function overdrive(g,r,b,t,angle,rage){
  const last=b.id===27,d=r.risk
  const speed=184+d*13+(last?13:0)
  if(last){
   const x=init(r)
   if(b.tell>0||b.dash>0||x.zones.length||r.clock<t.lockUntil14||x.pulse<=.52){
    t.echo=null
    return
   }
  }
  if(t.echo&&r.clock>=t.echo.time){
   const cue=t.echo;t.echo=null
   if(last)t.lockUntil14=r.clock+.45
   if(Math.hypot(r.p.x-b.x,r.p.y-b.y)>142&&r.bad.length<124&&b.dash<=0)g.volley(b,cue.n,.29,cue.a,speed)
  }
  if(last&&r.clock<t.lockUntil14)return
  if(!t.cross)t.cross=last?3.3:4.2
  if(r.clock<t.cross)return
  t.cross=r.clock+(last?5.05-.46*d-(d>=4 ? .35:0):6.8-.59*d)-(rage ? .35 : 0)
  if(r.bad.length>120||b.tell>0||b.dash>0||Math.hypot(r.p.x-b.x,r.p.y-b.y)<100)return
  const n=(last?8:5)+d+(rage?2:0)
  g.volley(b,n,TAU/n,angle+Math.PI/n,speed*.86)
  if(d>=(last?2:4)&&(!last||r.bad.length<112&&init(r).pulse>1.65)){
   t.echo={time:r.clock+1.12-.07*d,a:lead(b,r,angle,speed),n:d===5&&last?5:3}
  }
 }
 D.inZone11=inside
 wrap('foes',function(base,dt){
  const r=this.r
  const k=tier(r)
  if(!r.plus16?.bossStage&&k&&r.wave>=k.start&&r.left>0)flanks(this,r,k,cycle(r))
  if(r.wave!==10&&r.wave!==20)return base(dt)
  const x=init(r),b=r.en.find(t=>t.id>=26&&!t.dead)
  if(!b){x.zones=[];x.call='';return base(dt)}
  let rage=b.hp<b.max*.5,hard=Math.max(0,r.risk-2)
  if(r.risk>=1&&b.born<=0)overdrive(this,r,b,cycle(r),Math.atan2(r.p.y-b.y,r.p.x-b.x),rage)
  if(rage&&!x.phase){x.phase=1;message(r,x,b.id===26?'잔상이 뒤따릅니다':'방망이 격노!')}
  if((x.pulse-=dt)<=0&&b.born<=0&&b.dash<=0&&b.tell<=0){
   const a=Math.atan2(r.p.y-b.y,r.p.x-b.x)
   x.step++
   if(b.id===26)mist(this,r,b,x,a,rage,Math.min(2,hard))
   else maul(this,r,b,x,a,rage,hard)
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

