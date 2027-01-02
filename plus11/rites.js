'use strict'
;(({wrap,init,D,record,grant})=>{
 const tau=2*Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
 const spirit=(r,txt)=>{const x=init(r);x.call=txt;x.until=r.clock+1.3}
 // v1.5 · 버튼/Space는 같은 입구를 쓴다. 기본 UI의 남은 4초와 네 점을 유지한다.
 const timing=[0,.5,1.25,2,3], types=['open','pulse','variation','gather','finish']
 const cue=['신명 한판!','덩!','기덕!','쿵!','더러러러!']
 const names={blade:'칼춤',coin:'엽전 난사',spirit:'귀화 연쇄',drum:'풍물굿'}
 const colors={blade:'#ee5725',coin:'#ffbd23',spirit:'#36dbc7',drum:'#288cd3'}
 const live=e=>!e.dead&&!e.charm&&e.born<=0&&e.hp>0
 const close=(e,p,range)=>(e.x-p.x)**2+(e.y-p.y)**2<=range*range
 const family=(tag,melee)=>tag===3?'drum':tag===2||tag===9?'spirit':melee?'blade':'coin'
 function armScore(r,a){
  const w=D.weapons[a.id],sc=D.scale[a.t]||1
  const kind=w.f===3?r.s.music:w.f===2||w.f===9?r.s.magic:w.f===4?r.s.tool:w.melee?r.s.melee:r.s.range
  const mul=Math.max(.45,(1+r.s.damage/100)*(1+(kind||0)/100))
  const hits=Math.min(3.5,Math.max(1,(w.mode==='burst'||w.mode==='bolt'||w.mode==='chain'||w.mode==='seek')?(w.n||1)*.65:1))
  const dpsFactor=Math.max(.8,Math.min(1.6,1/(w.cd||.8)))
  return {a,w,dmg:w.dmg*sc*mul,score:w.dmg*sc*mul*hits*dpsFactor,style:family(w.f,w.melee),fx:w.fx||'',name:w.name}
 }
 function strongestArm(r){
  if(!r.arms||!r.arms.length)return {a:null,w:null,dmg:28+4*r.wave,score:0,style:arrangement(r),fx:'push',name:r.id===10?'사자 포효':'신명',tier:0}
  let best=null
  for(const a of r.arms){
   const cur=armScore(r,a)
   if(!best||cur.score>best.score)best=cur
  }
  return {...best,tier:best.a.t||0}
 }
 function applyArmFx(g,r,ev,e,fx,origin){
  if(ev.echo16||!fx||!live(e))return
  if(fx==='stun'&&e.id<20)e.stun=Math.max(e.stun,1.1)
  else if(fx==='slow')e.slow=Math.max(e.slow||0,2.2)
  else if(fx==='curse')e.curse=Math.max(e.curse||0,3.2)
  else if(fx==='fire')e.burn=Math.max(e.burn||0,3.2)
  else if(fx==='leech'&&r.p.hp<r.s.hp)r.p.hp=Math.min(r.s.hp,r.p.hp+1)
  else if(fx==='tax'){
   // 신명 명중은 실물 한 닢만 만든다. 지급·획득 보정·수호는 collect → earn에서 한 번.
   ev.coins++;g.taxDrop(e)
  }
 }
 function arrangement(r){
  const score={blade:0,coin:0,spirit:0,drum:0}
  const pref=({0:'coin',1:'blade',2:'spirit',3:'coin',4:'coin',5:'drum',9:'spirit',10:'blade',11:'spirit',22:'blade',26:'drum',31:'drum'})[r.id]
  const order=[]
  for(const a of r.arms){
   const w=D.weapons[a.id],primary=family(w.f,w.melee),weight=1+.25*a.t
   order.push(primary);score[primary]+=weight
   for(const tag of w.tags.slice(1)){
    const alt=family(tag,tag===0||tag===1)
    if(alt!==primary)score[alt]+=.25*weight
   }
  }
  const high=Math.max(...Object.values(score))
  return pref&&score[pref]===high?pref:order.find(k=>score[k]===high)||'blade'
 }
 function setup(r){
  const x=init(r)
  if(x.feverBeatEvt===undefined)x.feverBeatEvt=null
  if(!Array.isArray(x.feverBeatLog))x.feverBeatLog=[]
  if(x.fever>0&&!names[x.feverStyle]){
   // v1.4.8 도중 저장은 이미 친 박을 되풀이하지 않는다.
   x.feverStyle=arrangement(r);x.feverStartKills=r.kills
   x.feverRoll=0;x.feverAim=r.p.dir<0?Math.PI:0
  }
  return x
 }
 wrap('refresh',function(base){
  const out=base()
  setup(this.r)
  return out
 })
 function label(g,r,text,size,color,h=90){
  // 피격 숫자가 가득해도 장단과 합산 숫자는 남긴다. 난수를 소비하지 않는다.
  if(g.float.length>=24)g.float.shift()
  g.float.push({x:r.p.x,y:r.p.y-h,text,size,color,pop:true,life:.52,dur:.52})
 }
 function sound(g,id){
  if(typeof window==='undefined'||!window.__talpanFeverOwnSfx)g.emit(id)
 }
 function nearest(r,o,range,cap,skip){
  let target=null,best=range*range
  for(const e of r.en){
   if(!live(e)||!close(e,r.p,cap)||skip.has(e.uid))continue
   const d=(o.x-e.x)**2+(o.y-e.y)**2
   if(d<best){best=d;target=e}
  }
  return target
 }
 function strike(g,ev,e,damage,origin,fx='',force=1){
  if(!live(e))return
  const hp=e.hp
  if(ev.echo16)D.v16.extra(g,e,damage,origin)
  else g.hurt(e,damage,origin,fx==='tax'?'':fx,force)
  const used=hp-Math.max(0,e.hp)
  if(used>0){ev.hits++;ev.damage+=used}
 }
 function ring(g,ev,radius,damage,fx,force=1,stun=0){
  const r=g.r
  ev.radius=radius
  for(const e of r.en)if(live(e)&&close(e,r.p,radius)){
   strike(g,ev,e,damage,r.p,fx,force)
   if(stun&&live(e)&&e.id<20)e.stun=Math.max(e.stun,stun)
   if(ev.armFx)applyArmFx(g,r,ev,e,ev.armFx,r.p)
  }
 }
 function fireAllArms(g,r,ev,power,factor=1){
  const p=r.p,arms=r.arms&&r.arms.length?r.arms:[]
  if(!arms.length){ring(g,ev,275,power*.85*factor,'push',1.6);g.effect('wave',p,275,colors[ev.style],.32);return}
  for(let i=0;i<arms.length;i++){
   const info=armScore(r,arms[i]),w=info.w,t=g.near(p,Math.max(260,w.range||340))
   const a=t?angle(p,t):(facing(r)+i*tau/arms.length)
   const dmg=Math.max(power*.45,info.dmg*1.35)*factor
   const col=colors[info.style]||'#ff941c'
   if(w.melee||w.mode==='ring'){
    const rad=Math.min(340,Math.max(190,(w.range||180)*1.35))
    ev.radius=Math.max(ev.radius,rad)
    for(const e of r.en)if(live(e)&&close(e,p,rad)){
     strike(g,ev,e,dmg,p,info.fx||'push',1.4)
     applyArmFx(g,r,ev,e,info.fx,p)
    }
    g.effect(w.mode==='ring'?'wave':'slash',p,rad,col,.28,a)
   }else if(w.mode==='chain'){
    let prev=p;const used=new Set()
    for(let k=0;k<4;k++){
     const e=nearest(r,prev,k?240:460,460,used)
     if(!e)break
     used.add(e.uid);strike(g,ev,e,dmg*.95,prev,info.fx||'fire',.5);applyArmFx(g,r,ev,e,info.fx,prev)
     g.effect('chain',prev,0,col,.26,0,e);prev=e;ev.links++
    }
   }else{
    const cnt=Math.min(5,Math.max(2,w.n||2))
    for(let j=0;j<cnt&&r.shots.length<190;j++){
     const ang=a+(j-(cnt-1)/2)*.24
     const mark=r.shots.length
     g.shot(p,ang,dmg*.88,30,info.fx==='tax'?'feverTax':info.fx||'fire',Math.max(420,w.range||420),w.mode==='cash'?'cash':'bolt',2)
     if(mark===r.shots.length)continue
     if(ev.echo16)Object.assign(r.shots[mark],{extra16:true,return11:true,fx:''})
     else if(r.plus16&&w.mode==='cash')Object.assign(r.shots[mark],{arm16:w.id,cast16:ev.cast})
     ev.shots++
    }
   }
  }
  ev.radius=Math.max(ev.radius,265)
 }
 // 엇박은 별도 신명 발동이 아니다. 게이지·원래 5개 이벤트·진화는 건드리지 않는다.
 D.offbeat16=(g,power)=>{
  const ev={echo16:true,radius:0,hits:0,damage:0,shots:0,links:0,style:g.r.plus11.feverStyle}
  fireAllArms(g,g.r,ev,power,.60)
 }
 function detonate(g,r,ev,power){
  // 타깃과 탄은 중심점 기준 360 안쪽만 선택한다. 지운 탄은 적탄 배열에서도 즉시 제거한다.
  const defense=r.plus16&&D.v16.has(r,'S103')
  if(defense)power*=.8
  const p=r.p,shots=r.bad.filter(b=>b.life>0&&close(b,p,360))
   .sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,defense?16:12)
  for(const b of shots)b.life=0
  if(shots.length)r.bad=r.bad.filter(b=>b.life>0)
  ev.removed=shots.length
  ev.cleared=shots.map(({x,y})=>({x,y}))
  ring(g,ev,360,power*1.25,'push',3.5)
  for(const b of shots.slice(0,12)){
   const used=new Set()
   let prev=b
   ev.spirits++
   for(let j=0;j<2;j++){
    const e=nearest(r,prev,j?220:700,380,used)
    if(!e)break
    used.add(e.uid);strike(g,ev,e,power*(j?.28:.55),prev,ev.armFx||'',.2)
    g.effect('chain',prev,0,'#ffdf48',.28,0,e)
    ev.links++;prev=e
   }
   g.effect('smash',b,42,'#ffb629',.29)
  }
  g.effect('lotus',p,360,'#ff4928',.46)
  g.effect('spin',p,195,'#ffb520',.33,r.clock)
  g.effect('wave',p,280,'#ffd84e',.37)
  g.freeze(.072,true,true);r.shake=Math.max(r.shake,.27)
  label(g,r,shots.length?`혼령 ×${shots.length}!`:`${ev.weaponName||names[ev.style]}!`,28,'#ffeb86',78)
  sound(g,'swipe')
 }
 const facing=r=>r.mx||r.my?Math.atan2(r.my,r.mx):(r.p.dir<0?Math.PI:0)
 function variation(g,r,ev,power){
  const p=r.p,col=colors[ev.style],target=g.near(p,640)
  const a=target?angle(p,target):facing(r)
  const fx=ev.armFx||'fire'
  if(ev.style==='blade'){
   ring(g,ev,352,power*1.45,fx,1.8)
   g.effect('spin',p,352,col,.40,a)
   g.effect('slash',p,268,'#ffb027',.30,a+Math.PI)
   g.freeze(.044,true)
  }else if(ev.style==='coin'){
   ev.radius=620
   for(let j=0;j<24&&r.shots.length<195;j++){
    g.shot(p,a+j*tau/24,power*1.05,31,fx==='tax'?'feverTax':fx,620,ev.weaponName==='엽전탄'?'cash':'bolt',3)
    ev.shots++
   }
   g.effect('wave',p,188,col,.32)
  }else if(ev.style==='spirit'){
   ev.radius=520
   const used=new Set()
   for(let k=0;k<3;k++){
    let prev=p
    for(let i=0;i<6;i++){
     const e=nearest(r,prev,i?250:520,520,used)
     if(!e)break
     used.add(e.uid);strike(g,ev,e,power*1.28,prev,fx,.5)
     applyArmFx(g,r,ev,e,ev.armFx,prev)
     g.effect('chain',prev,0,col,.34,0,e);g.effect('smash',e,32,col,.30)
     prev=e;ev.links++
    }
   }
   g.effect('lotus',p,152,col,.30)
  }else{
   ring(g,ev,480,power*1.15,'stun',.9,1.5)
   for(const radius of [190,335,480])g.effect('wave',p,radius,col,.20+radius*.0006)
  }
  r.shake=Math.max(.18,r.shake)
  sound(g,ev.style==='blade'?'swipe':ev.style==='coin'?'fire':ev.style==='drum'?'pop':'chime')
 }
 function gather(g,r,x,dt){
  const p=r.p,range=x.feverStyle==='drum'?482:420
  const ahead=r.plus16&&D.v16.has(r,'S102')?220:142
  const center={x:Math.max(152,Math.min(2448,p.x+ahead*Math.cos(x.feverAim))),
    y:Math.max(176,Math.min(1774,p.y+ahead*Math.sin(x.feverAim)))}
  const f=1-Math.exp(-dt*6)
  for(const e of r.en)if(live(e)&&e.id<20&&e.id!==10&&e.dash<=0&&e.tell<=0&&close(e,p,range)){
   const d=dist(e,center),move=Math.min(f,dt*720/Math.max(d,1))
   e.x+=(center.x-e.x)*move;e.y+=(center.y-e.y)*move
   e.kx*=.56;e.ky*=.56;e.stun=Math.max(e.stun,.12)
  }
  // 끌어당기는 동안 3회 짧게 울려 큰 박을 예고한다. 추가 체력 판정은 없다.
  const tick=x.feverRoll||0
  if(tick<3&&x.fever<=1.40-.13*tick+1e-8){
   x.feverRoll=tick+1
   g.effect('slash',center,159-tick*38,colors[x.feverStyle],.18,x.feverAim+tick*2.1)
   sound(g,'pop')
  }
 }
 function rain(r,n){
  for(let i=0;i<n;i++){
   const x=r.p.x+Math.sin(2.40*i+.6)*(90+i*10)
   const y=r.p.y-172-((i*57)%126)
   r.drops.push({x:Math.max(112,Math.min(2488,x)),y:Math.max(112,y),value:1,t:r.clock,rain15:.25+i*.04})
  }
 }
 function perform(g,r,x,beat){
  const p=r.p,best=strongestArm(r),drum=x.feverStyle==='drum'||best.style==='drum',col=colors[x.feverStyle]||colors[best.style]
  // v1.5.1: 보유 무기 중 가장 쎈 무기의 실제 피해와 특수효과(fx)를 신명 폭발에 직결한다.
  const pressure=1-.10*Math.max(0,r.risk-3)
  const basePower=(42+5*r.wave)*pressure*Math.max(.95,Math.min(1.5,1+r.s.damage*.003))
  const power=Math.max(basePower,best.dmg*1.85*pressure)
  const before=r.kills,ev={
   seq:(x.feverBeatEvt?.seq||0)+1,cast:x.feverCount,wave:r.wave,time:r.clock,elapsed:timing[beat],
   beat,type:types[beat],style:x.feverStyle,label:cue[beat],x:p.x,y:p.y,
   weaponName:best.name,armFx:best.fx,armTier:best.tier,
   radius:0,hits:0,damage:0,kills:0,castKills:0,removed:0,cleared:[],spirits:0,links:0,shots:0,coins:0,wards:0
  }
  if(beat===0&&r.id===11&&r.sacrifice>=12){
   ev.wards=Math.max(0,2-r.ward);r.ward+=ev.wards
  }
  if(beat===0)detonate(g,r,ev,power)
  if(beat===1){
   fireAllArms(g,r,ev,power,r.plus16&&D.v16.has(r,'S101')?.6:1)
   if(r.plus16)D.v16.surge(g,ev,power)
   g.effect('wave',p,ev.radius,col,.34)
   r.shake=Math.max(.14,r.shake);sound(g,'pop')
  }
  if(beat===2){variation(g,r,ev,power);if(r.plus16)D.v16.roar(g)}
  if(beat===3){
   const e=g.near(p,480)
   x.feverAim=e?angle(p,e):facing(r)
   x.feverRoll=0
   ring(g,ev,drum?500:445,power*.75,best.fx||'slow',.18)
   g.effect('spin',p,ev.radius,col,.36,x.feverAim)
   g.effect('lotus',p,142,'#ffc441',.32)
   g.freeze(.046,true);r.shake=Math.max(.20,r.shake);sound(g,'swipe')
  }
  if(beat===4){
   const radius=drum?510:455,damage=power*2.85
   const end=r.plus16?D.v16.finale(g,radius,damage):{radius,damage}
   ring(g,ev,end.radius,end.damage,best.fx||'push',3.6,drum?1.1:.35)
   for(const radius of [160,305,ev.radius])g.effect(radius===305?'spin':'lotus',p,radius,radius===305?col:'#ffb91b',.50,x.feverAim)
   const rainCount=Math.min(10,5+Math.floor((r.kills-x.feverStartKills)/3))-(r.plus16?D.v16.afterParty(g,ev):0)
   ev.coins+=rainCount
   rain(r,rainCount)
   g.freeze(.090,true,true);r.shake=Math.max(.34,r.shake);sound(g,'chime')
   if(ev.damage&&g.b.numbers)label(g,r,Math.round(ev.damage)+'!',52,'#ffdb39',145)
  }
  if(beat>0)label(g,r,beat===2?`${best.name} 폭주!`:beat===4?`${best.name} 대장단!`:cue[beat],beat===4?34:24,beat===3?'#88fff0':'#ffef9e',82)
  ev.kills=r.kills-before
  ev.castKills=r.kills-x.feverStartKills
  ev.damage=Math.round(ev.damage)
  x.feverBeatEvt=ev
  x.feverBeatLog.push(ev)
  if(x.feverBeatLog.length>5)x.feverBeatLog.shift()
 }
 function triggerSinmyeong(g){
  const r=g?.r,x=r?.plus11
  if(!x||r.mode!=='fight'||!(r.p.hp>0)||x.fever>0||!(x.sinmyeong>=100))return false
  setup(r)
  const best=strongestArm(r)
  x.fever=4;x.feverCount=(x.feverCount||0)+1;x.jangdan=0
  x.feverStartKills=r.kills;x.feverStyle=best.style||arrangement(r);x.feverRoll=0;x.feverAim=0
  x.feverBeatLog=[]
  perform(g,r,x,0)
  return true
 }
 if(typeof window!=='undefined'){
  window.__talpanTriggerSinmyeong=triggerSinmyeong
  window.__talpanSinmyeongStyle=r=>r?.arms?(r.plus11?.fever>0?r.plus11.feverStyle:arrangement(r)):null
 }
 function charge(r,x,n){
  if(r.mode!=='fight'||x.fever>0||x.sinmyeong===100)return
  x.sinmyeong=Math.min(100,x.sinmyeong+n)
 }
 function rhythm(g,r,x,dt){
  if(x.fever<=1e-8){
   x.sinmyeong=0;x.fever=0;x.jangdan=0
   return
  }
  if(x.jangdan===3)gather(g,r,x,dt)
  while(x.jangdan<4&&4-x.fever+1e-8>=timing[x.jangdan+1]){
   x.jangdan++;perform(g,r,x,x.jangdan)
  }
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
  if(!d||d.taken)return
  const r=this.r,x=init(r),b=r.bag,manual=r.mode==='fight'&&r.left>0&&!d.taken&&dist(r.p,d)<54
  const before=r.loot,out=base(d)
  if(d.chest){
   if(b[113]&&!x.box&&r.loot>before){x.box=true;r.loot++}
  }else if(manual){
   if(r.plus16)D.v16.pickup(r)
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
  if(!this.extra16&&b[106]&&number%8===0)this.spokes(6,12+r.wave*1.4,25)
  if(b[111]&&e.id>=20)this.earn(25)
  if(!this.extra16&&b[117]&&e.fire>0)for(const t of r.en)if(!t.dead&&dist(t,e)<140){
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
  const burning=dot&&!this.extra16&&!this.contact12&&origin===r.p&&e&&!e.dead&&e.tick===.5&&raw===e.burn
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
  if(r.plus16&&free&&r.inv>0&&p.hp>0)D.v16.counter(this)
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
  const turrets=b[119]?r.tools.filter(t=>t.wait<=dt*this.tempo()&&D.weapons[t.id].mode!=='trap'):null
  const out=base(dt)
  if(projectiles)for(const q of projectiles)if(q.life<=0&&r.shots.length<170){
   this.shot(q,q.a+Math.PI,q.dmg*.35,25,'',308,'bolt')
   r.shots[r.shots.length-1].return11=true
  }
  if(turrets)for(const t of turrets)if(t.wait>dt*this.tempo()&&(t.shots11=(t.shots11||0)+1)%3===0){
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
  if(r.mode!=='fight')return out
  if(wasActive)r.plus11.fever=Math.max(0,r.plus11.fever-dt)
  if(r.mode==='fight'&&r.clock>0)tick(this,dt,dist(r.p,{x,y}))
  if(!wasActive&&typeof window!=='undefined'&&window.__talpanAutoSinmyeong&&r.plus11.sinmyeong>=100&&r.plus11.fever<=0)triggerSinmyeong(this)
  if(wasActive||r.plus11.fever>0)rhythm(this,r,r.plus11,dt)
  return out
 })
})(typeof TalRoad==='undefined'?require('./road.js'):TalRoad)

