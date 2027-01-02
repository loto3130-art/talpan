'use strict'
;(({wrap,init,D,record,grant})=>{
 const tau=2*Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
 const spirit=(r,txt)=>{const x=init(r);x.call=txt;x.until=r.clock+1.3}
 // v1.4.8 신명 한판. 처치·회피 사건만 충전하며 100 도달 시 수동 발동 대기 상태가 된다.
 function triggerSinmyeong(g){
  const r=g?.r,x=r?.plus11
  if(!r||!x||r.mode!=='fight'||x.fever>0||x.sinmyeong<100)return false
  x.fever=4;x.feverCount=(x.feverCount||0)+1;x.jangdan=0
  // 발동 즉시 주변 적탄 최대 4발 제거 + 충격파로 능동 손맛 보장
  let left=4
  for(const b of r.bad)if(b.life>0&&dist(b,r.p)<=210){
   b.life=0;b.x=-4000;b.y=-4000
   if(!--left)break
  }
  if(g.splash)g.splash(r.p,210,14+r.wave*2,'push','#ffd452','lotus')
  if(g.note)g.note(r.p,'신명 한판!','#ffe58f',26)
  if(g.freeze)g.freeze(.022,true)
  r.shake=Math.max(.12,r.shake||0)
  return true
 }
 if(typeof window!=='undefined')window.__talpanTriggerSinmyeong=triggerSinmyeong
 function charge(r,x,n){
  if(r.mode!=='fight'||x.fever>0||x.sinmyeong===100)return
  x.sinmyeong=Math.min(100,x.sinmyeong+n)
 }
 function rhythm(g,r,x){
  if(x.fever<=1e-8){
   x.sinmyeong=0;x.fever=0;x.jangdan=0
   return
  }
  if(r.mode!=='fight')return
  const beat=1+Math.floor(4-x.fever+1e-8)
  if(beat<=x.jangdan)return
  x.jangdan=beat
  if(beat<4){
   g.effect('wave',r.p,56+beat*10,'#ffd058',.18)
   if(beat===1)r.shake=Math.max(.075,r.shake)
   return
  }
  // 넷째 박에 근처 적을 밀어내고, 가까운 적탄을 최대 네 발 지운다.
  let left=4
  for(const b of r.bad)if(b.life>0&&dist(b,r.p)<=195){
   b.life=0;b.x=-4000;b.y=-4000
   if(!--left)break
  }
  g.splash(r.p,218,16+r.wave*2,'push','#f6b53b','lotus')
  g.freeze(.024,true)
  r.shake=Math.max(.13,r.shake)
 }

 // v1.3 • 양반과 각시의 초반 보정은 실제 무기 피해에 적용한다. 미션의 기준 스탯은 유지한다.
 const fade=(wave,last)=>Math.max(0,Math.min(1,(last+4-wave)/4))
 const opening=r=>r.risk<3?0:(r.risk-2)/3*fade(r.wave,7)
 const breeze=r=>Math.max(0,(r.risk-3)/2)
 wrap('damage',function(base,w,t){
  const r=this.r,amount=base(w,t)
  if(r.id===0)return amount*(1+.13*opening(r))
  if(r.id===3)return amount*(1+.10*breeze(r)*fade(r.wave,10))
  return amount
 })
 // 공격에서 나온 흡혈만 제한한다. 초당 회복, 아이템, 정산 회복은 원래 규칙이다.
 wrap('heal',function(base,n){
  const r=this.r
  // 의원탈은 만피 상태의 흡혈도 독침으로 변환하므로 R3부터 같은 회복 한도를 적용한다.
  if(!this.drain13||!(n>0)||r.p.hp>=r.s.hp&&!(r.id===18&&r.risk>=3))return base(n)
  if(r.risk===0||(r.risk===1&&r.id!==1))return base(n)
  const x=init(r),s=r.s
  // 전투 시간으로만 차는 회복량. 백정은 순간 흡혈 여유를 주고 지속 회복률을 낮춘다.
  const steal=s.steal+(r.id===28&&!r.moon?12:0)
  const rate=(1.6+s.hp*.048+.27*steal)*(r.id===1 ? .95 : 1)
  const burst=rate*(r.id===1 ? 1.12 : .78)
  let pool=x.drain13
  if(!pool||pool.wave!==r.wave)pool=x.drain13={wave:r.wave,at:r.clock,left:burst}
  pool.left=Math.min(burst,pool.left+rate*Math.max(0,r.clock-pool.at))
  pool.at=r.clock
  const allowed=Math.min(n,pool.left)
  pool.left-=allowed
  if(allowed>0)return base(allowed)
 })
 wrap('collect',function(base,d){
  const r=this.r,x=init(r),b=r.bag,manual=r.mode==='fight'&&r.left>0&&!d.taken&&dist(r.p,d)<54
  const before=r.loot,out=base(d)
  if(d.chest){
   if(b[113]&&!x.box&&r.loot>before){x.box=true;r.loot++}
  }else if(manual){
   x.fresh++;record(this,'i112',x.fresh)
   if(b[105]&&x.fresh%12===0)this.heal(4)
   if(b[112]&&x.fresh%20===0)for(let o of r.drops)if(!o.chest)o.magnet=true
  }
  return out
 })
 wrap('earn',function(base,...args){
  const r=this.r,old=r.earned,out=base(...args)
  const delta=r.earned-old
  if(delta>0){
   record(this,'m31',delta,true)
   if(r.mode==='fight')record(this,'w43',r.roundGold)
   if(r.mode==='shop')grant(this)
  }
  if(r.id===31){
   const x=init(r);x.coins+=Math.max(0,delta)
   while(x.coins>=32){x.coins-=32;x.shields=Math.min(2,x.shields+1)}
  }
  return out
 })
 wrap('die',function(base,e){
  if(e.dead)return
  const r=this.r,x=init(r),b=r.bag,number=r.kills+1,round=r.roundKills+1
  const out=base(e)
  if(!e.dead)return out
  charge(r,x,e.id>=26?15:e.id>=20?8:1)
  record(this,'m22',r.kills)
  if(e.id>=20&&e.id<26)record(this,'m17',1,true)
  if(r.id===30&&number%12===0){
   x.bananas.push({x:e.x,y:e.y,t:r.clock})
   if(x.bananas.length>24)x.bananas.shift()
  }
  if(b[101]&&round===35)r.drops.push({x:e.x,y:e.y,chest:true,t:r.clock})
  if(b[106]&&number%8===0)this.spokes(6,12+r.wave*1.4,25)
  if(b[111]&&e.id>=20)this.earn(25)
  if(b[117]&&e.fire>0)for(const t of r.en)if(!t.dead&&dist(t,e)<140){
   t.fire=2;t.burn=Math.max(t.burn||0,e.burn||4)
  }
  return out
 })
 wrap('hurt',function(base,e,raw,origin,fx='',strength=1,dot=false){
  const r=this.r,impact=raw
  if(!dot&&e&&r.bag[102]&&e.id<20&&!e.dead&&e.born<=0){
   e.tally11=(e.tally11||0)+1
   if(e.tally11>=7){this.note(e,'명부!', '#ffe491',24);raw=Math.max(raw,e.hp*5+1)}
  }
  // foes()가 연소 틱을 실행할 때만 계수한다. 접촉 가시와 연리지 벼락은 제외.
  const burning=dot&&!this.contact12&&origin===r.p&&e&&!e.dead&&e.tick===.5&&raw===e.burn
  // 반사탄의 충돌 목록에는 hurt 직전에 대상 UID가 추가된다. 관통해도 한 번씩만 센다.
  const live=e&&!e.dead&&e.born<=0
  let indirect=burning||this.contact12&&origin===r.p&&(dot||r.id===10&&fx==='push')
  if(live&&strength===.68&&(r.id===25||r.bag[115]||r.bag[120])){
   const shot=r.shots.find(a=>a.counter12&&a.hit.length>a.paid12&&a.hit[a.hit.length-1]===e.uid&&a.dmg===impact&&a.fx===fx)
   if(shot){shot.paid12=shot.hit.length;indirect=true}
  }
  const prev=this.drain13
  this.drain13=live&&!dot
  let out
  try{out=base(e,raw,origin,fx,strength,dot)}finally{this.drain13=prev}
  if(live&&!dot&&this.cleaver14&&r.risk>=3){
   // 백정탈의 실제 근접 명중 뒤에만 짧은 방어 시간을 준다.
   init(r).guardUntil14=r.clock+.72
  }
  if(live&&e.dead&&indirect){
   const x=init(r)
   x.indirect12=(x.indirect12||0)+1
   record(this,'i106',x.indirect12)
   if(burning)record(this,'i117',1,true)
  }
  return out
 })
 // 기존 엔진이 이미 추첨한 치명타 여부를 넘겨받는다. 별도 난수 추첨 없음.
 D.crit11=function(g,e){
  record(g,'i110',1,true)
  const r=g.r,x=init(r)
  if(!r.bag[110]||r.clock<(x.ticks[110]||0))return
  let t=g.near(e,310,[e.uid]);if(!t)return
  x.ticks[110]=r.clock+1;g.effect('chain',e,0,'#fff',.2,0,t);g.hurt(t,25+2*r.wave,e,'',1,true)
 }
 // 투사체의 기존 모양·피해·속성은 유지한다. 반사경, 해태탈, 철가시로 나온 탄에만 출처 표시.
 wrap('shot',function(base,pos,a,dmg,id,fx,range,mode,extra,size){
  const r=this.r,n=r.shots.length,out=base(pos,a,dmg,id,fx,range,mode,extra,size)
  const reflected=id===32&&fx==='fire'&&mode==='bolt'&&
   (r.id===25&&range===620&&extra===8||r.bag[115]&&range===540&&extra===2)
  if(r.shots.length>n&&(reflected||this.spikes12))Object.assign(r.shots[n],{counter12:true,paid12:0})
  return out
 })
 wrap('hit',function(base,dmg,e,bullet=false){
  const r=this.r,p=r.p,b=r.bag,x=init(r)
  if(r.inv<=0&&p.hp>0&&r.id===31&&x.shields>0){
   x.shields--;r.inv=.82;this.note(p,'수호!','#fff29e',28)
   this.splash(p,192,20+r.wave*2.6,'push','#e33e20','lotus')
   return
  }
  if(r.id===3){
   // R3에서 초반 탄 피해 6% 완화. R4·5는 각각 10%와 15%에 연속 피격 보호를 더한다.
   if(bullet)dmg*=1-(r.risk===3 ? .18 : .15)*opening(r)
   dmg*=1-.18*breeze(r)
   if(p.hp<=r.s.hp*.5)dmg*=1-.15*breeze(r)
  }
  const guard=r.id===1&&r.risk>=3&&r.clock<x.guardUntil14
  if(guard)dmg*=1-.06*(r.risk-2)
  const hits=r.hits,free=r.inv<=0&&!r.ward&&p.hp>0
  let out
  this.contact12=true
  try{out=base(dmg,e,bullet)}finally{this.contact12=false}
  if(r.hits>hits&&p.hp>0){
   if(guard)r.inv+=.04*(r.risk-2)
   if(r.id===3)r.inv+=.16*breeze(r)
   if(b[120]){
    this.spikes12=true
    try{this.spokes(8,9+r.wave*1.7,27)}finally{this.spikes12=false}
   }
   if(b[115]){
    let n=0
    for(const a of r.bad)if(a.life>0&&n++<6){
     a.life=0; a.x=-4000;a.y=-4000
     this.shot(p,a.a+Math.PI,a.dmg*3,32,'fire',540,'bolt',2)
    }
   }
  }else if(free&&r.inv>0&&r.hits===hits){
   if(r.id===3)r.inv+=.20*breeze(r)
   charge(r,x,5)
   record(this,'i109',1,true)
   if(b[109]){
    this.effect('lotus',p,195,'#ff7882',.34)
    for(const t of r.en)if(dist(t,p)<195)t.slow=2
   }
   if(b[123])this.earn(3)
  }
  return out
 })
 wrap('end',function(base,win){
  const r=this.r,x=init(r)
  if(!win&&r.p.hp<=0&&r.bag[116]&&!x.revive){
   x.low12=false;x.revive=true;r.p.hp=Math.ceil(r.s.hp/2);r.inv=2.3
   this.effect('lotus',r.p,260,'#ffa09c',.6);this.note(r.p,'환생!','#91fff1',34);return
  }
  return base(win)
 })
 wrap('merge',function(base,i){
  const r=this.r,a=r.arms[i],keep=r.bag[103]&&a?{id:a.id,t:a.t}:null
  const ok=base(i)
  if(ok&&keep&&this.rand()<.25&&r.arms.length<D.masks[r.id].slots){
   r.arms.push(keep);this.refresh()
  }
  return ok
 })
 wrap('attack',function(base,a,i){
  const r=this.r
  let out
  if(r.id===1&&D.weapons[a.id].melee){
   this.cleaver14=true
   try{out=base(a,i)}finally{this.cleaver14=false}
  }else out=base(a,i)
  if(r.bag[104]&&D.weapons[a.id].tags.includes(3)&&a.wait>.061&&a.pulse>0){
   let x=init(r)
   if(++x.beats%3===0)x.echoes.push({t:r.clock+.22,dmg:this.damage(D.weapons[a.id],a.t)})
  }
  return out
 })
 wrap('shots',function(base,dt){
  const r=this.r,b=r.bag,x=init(r)
  for(const e of x.echoes)if(e.t<=r.clock)this.splash(r.p,210,e.dmg,'push','#43cab3')
  x.echoes=x.echoes.filter(e=>e.t>r.clock)
  const projectiles=b[118]?r.shots.filter(q=>!q.return11):null
  const turrets=b[119]?r.tools.filter(t=>t.wait<=dt*(x.fever>0?1.28:1)&&D.weapons[t.id].mode!=='trap'):null
  const out=base(dt)
  if(projectiles)for(const q of projectiles)if(q.life<=0&&r.shots.length<170){
   this.shot(q,q.a+Math.PI,q.dmg*.35,25,'',308,'bolt')
   r.shots[r.shots.length-1].return11=true
  }
  if(turrets)for(const t of turrets)if(t.wait>dt*(x.fever>0?1.28:1)&&(t.shots11=(t.shots11||0)+1)%3===0){
   const target=this.near(t,t.reach)
   if(target)for(const a of [-.22,.22])this.shot(t,angle(t,target)+a,t.base,27,D.weapons[t.id].fx,t.reach+60)
  }
  return out
 })
 function tick(g,dt,travel){
  const r=g.r,x=init(r),p=r.p,b=r.bag
  function ready(id,period){
   if(!b[id]||r.clock<(x.ticks[id]??period))return false
   x.ticks[id]=r.clock+period;return true
  }
  if(r.id===30){
   for(const fruit of x.bananas){
    const d=dist(fruit,p)
    if(d<34){
     if(p.hp>=r.s.hp&&x.fruitLuck<30){
      const gain=Math.min(30-x.fruitLuck,x.fruitLuck<20?2:1)
      x.fruitLuck+=gain;r.bonus.luck=(r.bonus.luck||0)+gain;g.refresh();g.note(p,'행운 +'+gain,'#ffe46d',23)
     }else if(p.hp<r.s.hp){g.heal(5);g.note(p,'바나나!','#a7ff97',23)}
     fruit.gone=true
    }else if(d<r.s.magnet){fruit.x+=(p.x-fruit.x)*Math.min(1,dt*515/d);fruit.y+=(p.y-fruit.y)*Math.min(1,dt*515/d)}
   }
   x.bananas=x.bananas.filter(f=>!f.gone&&r.clock-f.t<12)
  }
  if(ready(100,5)){
   const t=g.near(p,690),o={x:p.x-79*p.dir,y:p.y-57,t:r.clock}
   x.clones.push(o)
   for(let i=-1;i<=1;i++)g.shot(o,(t?angle(o,t):r.clock)+i*.41,14+2*r.wave,10,'curse',710,'seek',1)
  }
  x.clones=x.clones.filter(a=>r.clock-a.t<.87)
  if(p.hp<=r.s.hp*.5&&ready(107,.6)){
   const t=g.near(p,445)
   if(t)g.shot(p,angle(p,t),10+1.6*r.wave,32,'fire',510,'seek')
  }
  if(b[108]&&(x.walk+=travel)>=550){
   x.walk-=550
   if(r.tools.length<44)r.tools.push({id:24,x:p.x,y:p.y,base:31+3*r.wave,reach:160,rad:125,life:7,wait:.14})
  }
  if(ready(122,10)){
   for(const t of r.en)if(t.id<20)t.stun=1
   g.note(p,'멈춰라!','#98ffff',24)
  }
 }
 wrap('step',function(base,dt,...args){
  const r=this.r
  if(!r||r.mode!=='fight'||r.hitstop>0)return base(dt,...args)
  const {x,y}=r.p,wasActive=r.plus11.fever>0
  if(r.bag[121]&&r.clock<6)for(const d of r.drops)if(!d.chest)d.magnet=true
  const out=base(dt,...args)
  // 히트스톱 중에는 물리, 신명, 장단이 함께 멈춘다.
  if(wasActive)r.plus11.fever=Math.max(0,r.plus11.fever-dt)
  if(r.mode==='fight'&&r.clock>0)tick(this,dt,dist(r.p,{x,y}))
  if(typeof window!=='undefined'&&window.__talpanAutoSinmyeong&&r.plus11.sinmyeong>=100&&r.plus11.fever<=0)triggerSinmyeong(this)
  if(wasActive||r.plus11.fever>0)rhythm(this,r,r.plus11)
  return out
 })
})(typeof TalRoad==='undefined'?require('./road.js'):TalRoad)

