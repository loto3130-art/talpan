'use strict';
const Talpan = (D=>{
const {weapons:W,masks:M,enemies:E,goods:I,waves:V,risks:R,families:F,scale,upgrades:U}=D
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pct=v=>Math.max(.1,1+v/100)
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2,ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const field={w:2600,h:1950,left:104,right:2496,top:123,bottom:1827}
function wall(p,r=p.r){p.x=clamp(p.x,field.left+r,field.right-r);p.y=clamp(p.y,field.top+r,field.bottom-r);return p}
function add(s,b,n=1){for(let k in b)s[k]=(s[k]||0)+b[k]*n;return s}
function meta(){return {best:-1,kills:0,gold:0,wins:0,clears:[],masks:[0,1,2,3,4,5],items:Array.from({length:90},(_,i)=>i),seen:{w:[],i:[],e:[]},sound:true,bgm:true,numbers:true,shake:true}}
class Game{
 constructor(book=meta(),emit=()=>{},rand=Math.random){this.b=book;this.emit=emit;this.rand=rand;this.r=null;this.fx=[];this.float=[];this.cam={w:800,h:1150,x:1300,y:975}}
 pick(a){return a[Math.floor(this.rand()*a.length)]}
 seen(key,id){let a=this.b.seen[key];if(!a.includes(id))a.push(id)}
 count(key,n=1){this.b[key]=(this.b[key]||0)+n}
 high(key,n){this.b[key]=Math.max(this.b[key]||0,n)}
 check(){
  const b=this.b,r=this.r
  if(r){this.high('hp',r.s.hp);this.high('wallet',r.money);this.high('level',r.lv);this.high('slots',r.arms.length);this.high('music',r.set[3]);this.high('tools',r.set[4]);this.high('luck',r.s.luck)}
  for(let [arr,list] of [[M,b.masks],[I,b.items]])for(let a of arr){
    if(a.unlock&&!list.includes(a.id)&&(b[a.unlock[1]]||0)>=a.unlock[2]){
      list.push(a.id);if(r)r.unlocked.push(a.name);this.emit('unlock',a.name)
    }
  }
 }
 refresh(){
  const r=this.r,m=M[r.id],s=Object.fromEntries(Object.keys(D.labels).map(k=>[k,0]))
  Object.assign(s,{hp:Math.round(64*m.hpRate)-r.sacrifice,regen:.72,crit:5,power:80,magnet:145})
  add(s,m.stats);add(s,r.bonus);add(s,r.drink);add(s,r.train,r.id===6?2:1)
  for(let key in r.bag)add(s,I[key].stats,r.bag[key]*(r.id===6?2:1))
  r.set=F.map(f=>r.arms.filter(a=>W[a.id].tags.includes(f.id)).length)
  for(let f of F)if(r.set[f.id]>=2)add(s,f.sets[Math.min(6,r.set[f.id])-2])
  switch(r.id){
   case 0:s.regen*=.5;break
   case 5:s.crit=0;break
   case 7:s.damage-=3*r.arms.length;break
   case 11:s.armor+=Math.min(30,Math.floor(r.sacrifice/2));break
   case 12:s.xp+=r.set[8]*15;s.damage+=(r.lv-1)*3;break
   case 15:s.armor+=3*(m.slots-r.arms.length);break
   case 29:s.steal=0;break
  }
  s.hp=Math.max(1,Math.round(s.hp));s.regen=Math.max(0,s.regen);s.crit=clamp(s.crit,0,100);s.dodge=clamp(s.dodge,0,70);s.steal=clamp(s.steal,0,40);s.discount=Math.min(65,s.discount);s.magnet=Math.max(34,s.magnet)
  s.speed=clamp(s.speed,-60,100);s.haste=clamp(s.haste,-70,280);s.area=clamp(s.area,-50,130)
  r.s=s;r.p.hp=Math.min(s.hp,r.p.hp);this.check()
 }
 start(id,risk){
  if(!this.b.masks.includes(id)||!R[risk])return false
  const r=this.r={id,risk,wave:1,lv:1,xp:0,need:16,ups:0,money:0,kills:0,earned:0,merges:0,chests:0,loot:0,sacrifice:0,
   p:{x:1300,y:975,r:23,hp:9999,dir:1},arms:M[id].start.map(id=>({id,t:0})),bag:{},train:{},bonus:{},drink:{},unlocked:[],offers:[],serial:0}
  for(let a of r.arms)this.seen('w',a.id)
  this.refresh();this.begin();return true
 }
 resume(r){if(r.gold==null||!Number.isFinite(r.gold))delete r.gold;this.r=r;this.fx=[];this.float=[];this.cam.x=r.p.x;this.cam.y=r.p.y;this.refresh()}
 begin(){
  let r=this.r,p=r.p,cfg=V[r.wave-1]
  this.float=[];this.fx=[]
  Object.assign(r,{mode:'fight',clock:0,left:cfg.sec,next:0.7,en:[],shots:[],bad:[],drops:[],tools:[],drink:{},tipsy:'',hits:0,roundKills:0,roundGold:0,taxTime:0,over:false,slow:0,rest:0,jump:0,combo:0,turn:0,mx:0,my:0,inv:1.2,red:0,shake:0,hitstop:0,hitCool:0,ward:r.id===16?2:0,special:3,beats:0,excess:0,moon:false,spins:0})
  Object.assign(p,{x:1300,y:975,move:0,dir:1})
  Object.assign(this.cam,{x:p.x,y:p.y})
  if(r.id===8)[r.tipsy,r.drink]=this.pick([['비틀비틀',{speed:-16,haste:42}],['호탕한 웃음',{damage:40,armor:-12}],['술기운',{dodge:25,crit:-15}],['고주망태',{haste:-20,regen:3}]])
  this.refresh()
  if(r.id===11)r.ward=Math.min(2,Math.floor(r.sacrifice/12))
  if(r.id===22)r.special=.45
  if(r.id===25)r.special=0
  if(r.id===14)this.heal(Math.floor(r.money/20))
  r.arms.forEach((a,i)=>Object.assign(a,{wait:.3+.15*i,pulse:0,angle:0}))
  if(r.id===4)for(let side of [-1,1])r.tools.push({x:p.x+side*135,y:p.y-36,id:20,wait:.2,life:999,base:17+r.wave*2,reach:435,rad:0})
  if(cfg.chief!=null&&!cfg.showOnly)this.spawn(cfg.chief,p.x,p.y-318)
  if(r.plus16)D.v16.begin(this)
  const pack=r.plus16?.bossStage?D.v16.tour.budget(r,20):Math.min(7+r.wave,20)
  for(let i=0;i<pack;i++){
    let a=(i+.3)*TAU/pack,dist=265+this.rand()*200
    this.spawn(this.pick(cfg.pool),p.x+Math.cos(a)*dist,p.y+Math.sin(a)*dist,.42+this.rand()*.4)
  }
  this.emit('begin')
 }
 earn(v,base=false){
  let r=this.r
  if(base){r.change=(r.change||0)+v*pct(r.s.gain);v=Math.floor(r.change);r.change-=v}
  r.money+=v;r.earned+=v;r.roundGold+=v;this.count('gold',v);this.high('wallet',r.money)
 }
 experience(v){
  let r=this.r;r.xp+=v*pct(r.s.xp)
  while(r.xp>=r.need){r.xp-=r.need;r.lv++;r.need=Math.round(14+3.5*r.lv+Math.pow(r.lv,1.52));r.ups++;if(r.id===12)this.refresh();this.note(r.p,'Lv. '+r.lv,'#ffdf43',32);this.emit('level')}
 }
 chooseLevel(i){
  const r=this.r;if(r.mode!=='level'||!r.choices[i])return
  let {idx,t}=r.choices[i],a=U[idx],v=this.upgradeValue(idx,t),prev=r.s.hp
  add(r.train,{[a[1]]:v});r.ups--;this.refresh();r.p.hp+=r.s.hp-prev;this.advance()
 }
 upgradeValue(idx,t){let a=U[idx],v=a[2]*[1,1.5,2,2.75][t];return a[1]==='regen'?+v.toFixed(2):Math.round(v)}
 rarity(bias=0){
  let r=this.r,q=this.rand()-.00095*r.s.luck-.008*r.wave-bias
  return q<-.21?3:q<-.04?2:q<.21?1:0
 }
 advance(){
  let r=this.r
  if(r.ups){
   r.mode='level';r.choices=[]
   let ids=U.map((_,i)=>i).filter(i=>!(r.id===5&&U[i][1]==='crit'||r.id===29&&U[i][1]==='steal'))
   for(let n=0;n<4;n++){let idx=this.pick(ids);ids.splice(ids.indexOf(idx),1);r.choices.push({idx,t:this.rarity()})}
  }else if(r.loot){
   let pool=this.itemPool(),tier=this.rarity(.23)
   r.treasure=this.pick(pool.filter(a=>a.t>=tier))||this.pick(pool)
   if(r.treasure){r.mode='chest';this.seen('i',r.treasure.id)}else{this.earn(20*r.loot);r.loot=0;return this.advance()}
  }else{r.mode='shop';r.roll=0;this.roll(true)}
  this.emit('screen')
 }
 open(accept){
  let r=this.r;if(r.mode!=='chest')return
  let it=I[r.treasure.id]
  if(accept&&this.allowed(it))this.take(it);else this.earn(12+it.t*8)
  r.loot--;r.chests++;this.count('chests');this.check();this.advance()
 }
 allowed(it){let r=this.r;return this.b.items.includes(it.id)&&(r.bag[it.id]||0)<it.limit}
 itemPool(){return I.filter(a=>this.allowed(a))}
 take(it){
  let r=this.r,before=r.s.hp;r.bag[it.id]=(r.bag[it.id]||0)+1;this.seen('i',it.id)
  this.refresh();r.p.hp+=Math.max(0,r.s.hp-before)
 }
 price(o,coin=false){
  let r=this.r,base=(o.type==='w'?[16,32,60,104]:[13,24,42,68])[o.t]
  let v=Math.ceil((base+Math.floor(r.wave*1.7+r.wave*r.wave*.115))*pct(-r.s.discount))
  // 상위 위험도에서 무당탈의 최대 체력 지불 단위만 조정한다. 엽전 기준 가격과 판매가는 유지한다.
  return r.id===11&&!coin?Math.max(2,Math.ceil(v/(7+Math.max(0,r.risk-2)))):v
 }
 rollCost(){let r=this.r;return r.id===14&&!r.roll?0:(4+Math.floor(r.wave*.65)+r.roll*4)*(r.id===23?2:1)}
 roll(free=false){
  let r=this.r;if(r.mode!=='shop')return false
  if(!free){let v=this.rollCost();if(r.money<v||r.offers.every(a=>a.lock))return false;r.money-=v;r.roll++}
  let keep=[0,1,2,3].map(i=>r.offers[i]?.lock?r.offers[i]:null)
  for(let i=0;i<4;i++)if(!keep[i]){
   let pool=this.itemPool().filter(a=>!keep.some(o=>o?.type==='i'&&o.id===a.id))
   let isArm=r.id!==10&&(i===0||!pool.length||i===1&&r.wave<6||i!==3&&this.rand()<.48)
   let t=this.rarity(),w
   if(isArm){
    let match=r.arms.filter(a=>a.t<3),same=this.pick(match)
    if(same&&(r.id===6||i===0&&this.rand()<.49)){w=W[same.id];t=same.t}
    else{
     let group=W.filter(a=>(r.id!==1||a.melee)&&this.b.road11.weapons.includes(a.id))
     let preferred=group.filter(a=>a.tags.some(f=>r.set[f]>0))
     w=this.pick(preferred.length&&this.rand()<.36?preferred:group)
    }
   }else{
    w=this.pick(pool.filter(a=>a.t===t))||this.pick(pool)
    if(!w){keep[i]={sold:true};continue}t=w.t
   }
   let type=isArm?'w':'i';keep[i]={type,id:w.id,t,lock:false};this.seen(type,w.id)
  }
  r.offers=keep;return true
 }
 lock(i){let a=this.r.offers[i];if(this.r.mode==='shop'&&a&&!a.sold)a.lock=!a.lock}
 twin(a,skip=-1){return this.r.arms.findIndex((b,i)=>i!==skip&&b.id===a.id&&b.t===a.t&&a.t<3)}
 canBuy(o){
  let r=this.r;if(!o||o.sold||r.mode!=='shop')return '품절'
  if(o.type==='i'&&!this.allowed(I[o.id]))return '보유 한도'
  if(o.type==='w'&&(r.id===10||r.id===1&&!W[o.id].melee))return '착용 불가'
  if(o.type==='w'&&r.arms.length>=M[r.id].slots&&this.twin(o)<0)return '칸 부족'
  if(r.id===11?r.s.hp<=this.price(o):r.money<this.price(o))return r.id===11?'체력 부족':'엽전 부족'
  return ''
 }
 buy(i){
  let r=this.r,o=r.offers[i];if(this.canBuy(o))return false
  if(r.id===11)r.sacrifice+=this.price(o);else r.money-=this.price(o)
  if(o.type==='i')this.take(I[o.id])
  else if(r.arms.length<M[r.id].slots){r.arms.push({id:o.id,t:o.t});this.seen('w',o.id)}
  else this.promote(this.twin(o))
  r.offers[i]={sold:true};this.count('buys');this.refresh();return true
 }
 promote(i){let r=this.r;r.arms[i].t++;r.merges++;this.count('merges');if(r.id===23){this.earn(12);add(r.bonus,{damage:5})}}
 merge(i){let r=this.r,a=r.arms[i];if(!a||r.mode!=='shop')return false
  let j=this.twin(a,i);if(j<0)return false
  this.promote(i);r.arms.splice(j,1);this.refresh();return true
 }
 resale(i){let r=this.r;return Math.floor(this.price({...r.arms[i],type:'w'},true)*.47)}
 sell(i){
  let r=this.r;if(r.mode!=='shop'||!r.arms[i]||r.arms.length<2)return false
  this.earn(this.resale(i));r.arms.splice(i,1);this.refresh();return true
 }
 next(){let r=this.r;if(r.mode==='shop'&&r.wave<20){r.wave++;this.begin()}}
 finish(){
  const r=this.r,b=this.b
  if(r.mode!=='fight')return
  if(r.en.some(e=>!e.dead&&(e.id===26||e.id===27))){r.over=true;return}
  if(r.plus16?.night){
   if(r.plus16.bossStage&&r.left>0)return
   D.v16.tour.close(this)
  }
  if(r.id===9){let n=r.en.filter(e=>!e.dead).length;this.earn(n);this.experience(n*2)}
  // 마당 종료 시 바닥에 남은 엽전은 절반만 거둔다. 나머지 절반은 직접 주워야 한다. 보물 상자는 그대로 챙긴다.
  let left=0;for(let d of r.drops)if(!d.taken&&!d.chest)left+=d.value
  left=Math.round(left*.5)
  if(left>0){this.earn(left,true);this.experience(.38*left);this.emit('coin')}
  for(let d of r.drops)if(!d.taken&&d.chest)this.collect(d)
  r.drops=[];r.en=[];r.shots=[];r.bad=[];r.tools=[]
  if(r.id===0)this.earn(Math.min(35,Math.floor(r.money*.1)))
  if(r.id===19)r.money=Math.floor(r.money*.85)
  this.earn(8+Math.floor(r.wave*1.4)+r.s.harvest,true)
  this.heal(r.s.hp*.18);this.high('wave',r.wave);this.high('clear'+r.id,r.wave);this.count('rounds')
  if(!r.hits)this.count('clean')
  if(!b.clears.includes(r.id))b.clears.push(r.id)
  b.diverse=b.clears.length
  if(r.risk>0)this.high('hard',r.wave)
  if(r.risk>1)this.high('risk',r.wave)
  r.drink={};r.tipsy='';this.refresh()
  if(r.wave===20){this.high('best',r.risk);this.count('wins');this.end(true)}
  else this.advance()
 }
 end(win){this.r.mode=win?'win':'loss';this.check();if(this.r.plus16)D.v16.end(this,win);this.emit('end',win)}
 // 짧은 히트스톱. 연달아 터져 렉처럼 보이지 않게 쿨다운을 둔다.
 freeze(t,kill=false,fever=false){
  const r=this.r;if(!r||r.mode!=='fight'||(r.over&&!fever))return
  if(r.hitCool>0&&!(kill&&(r.hitstop||0)<t))return
  r.hitstop=Math.max(r.hitstop||0,t);r.hitCool=.18
 }

 // 마당 전투. 화면 효과는 진행 저장에서 분리한다.
 effect(type,p,size,color='#fff3a4',dur=.26,a=0,to=null){
  if(this.fx.length>=48)this.fx.shift()
  this.fx.push({type,x:p.x,y:p.y,size,color,life:dur,dur,a,tx:to?.x,ty:to?.y})
 }
 note(p,text,color='#fff9db',size=21,pop=false){
  if(this.float.length>=24)return
  let life=pop?.62:.58
  this.float.push({x:p.x+(this.rand()-.5)*21,y:p.y-p.r-9,text,color,size,life,dur:life,pop:pop?1:0})
 }
 near(pos,range=9999,skip=[]){
  let best=range*range,t=null
  for(let e of this.r.en)if(!e.dead&&!e.charm&&e.born<=0&&!skip.includes(e.uid)){
   let ds=d2(pos,e);if(ds<best){best=ds;t=e}
  }
  return t
 }
 spawn(id,x,y,born=.34){
  let r=this.r,p=r.p,e=E[id],lv=r.wave-1,risk=R[r.risk]
  if(x==null){
   for(let i=0;i<10;i++){
    let a=this.rand()*TAU,d=410+this.rand()*285
    x=p.x+Math.cos(a)*d;y=p.y+Math.sin(a)*d
    if(x>field.left+e.r&&x<field.right-e.r&&y>field.top+e.r&&y<field.bottom-e.r)break
   }
   if(d2(p,wall({x,y,r:e.r}))<290**2){x=p.x<1300?p.x+420:p.x-420;y=p.y+this.rand()*420-210}
  }
  let hp=Math.round(e.hp*risk.hp*(id>=26?(id===27?6.6:3.7):1+lv*(id>=20?.215:.15)+lv*lv*.011))
  const unit=wall({id,x,y,born,hp,max:hp,r:e.r,uid:++r.serial,v:e.speed*risk.speed*(1+lv*.013),dmg:Math.round(e.hit*risk.hit*(1+lv*.048)),
   phase:this.rand()*TAU,kx:0,ky:0,cd:.8+this.rand()*1.6,flash:0,stun:0,curse:0,slow:0,fire:0,tick:0,charm:0,tell:0,dash:0,body:0,seq:0})
  r.en.push(unit);this.seen('e',id);return unit
 }
 heal(n){
  let r=this.r,p=r.p;if(p.hp<=0)return
  let v=p.hp+n*pct(r.s.heal);p.hp=Math.min(v,r.s.hp)
  if(r.id===18){r.excess+=v-p.hp;if(r.excess>=6){r.excess-=6;this.spokes(6,14+r.wave*2,27,'curse')}}
 }
 taxDrop(e){
  this.r.drops.push({x:e.x,y:e.y,value:1,t:this.r.clock,magnet:true,feverTax:true})
 }
 collect(d){
  if(!d||d.taken)return
  let r=this.r;d.taken=true
  if(d.chest){r.loot++;this.emit('chime');return}
  this.earn(d.value,true);this.experience(.38*d.value)
  if(r.id===21&&(r.bundle=(r.bundle||0)+1)%15===0){add(r.bonus,{hp:1});this.refresh();this.heal(3)}
  this.emit('coin')
 }
 die(e){
  let r=this.r,s=r.s;if(e.dead)return
  e.dead=true;r.kills++;r.roundKills++;this.count('kills')
  // 처치 순간의 미세한 손맛. 정예·우두머리는 조금 더 묵직하게, 히트스톱도 함께.
  if(e.id>=20){this.freeze(.036,true);r.shake=Math.max(r.shake,e.id>=26?.3:.16)}
  else if(r.shake<.03)r.shake=.03
  if(e.id>=20){if(e.id<26)this.count('elites');if(e.id===26)this.count('boss1');if(e.id===27)this.count('boss2');this.check()}
  this.experience(e.id>=20?8:.62)
  let drops=e.id>=20||this.rand()<(r.id===9?.65:1)*Math.max(.32,1-.047*(r.wave-1))
  if(drops){
   let v=e.id>=20?12:1+ +(this.rand()<Math.min(.5,s.luck*.0016))
   r.drops.push({x:e.x,y:e.y,value:v,t:r.clock})
   if(e.id>=20||this.rand()<.004+Math.min(.01,s.luck*.00009))r.drops.push({x:e.x+18,y:e.y-13,chest:true,t:r.clock})
  }
  if(e.id===30&&r.plus16?.bossStage)D.v16.tour.defeat(this,e)
  if(E[e.id].ai==='split'&&r.en.length<118)for(let k of [-1,1])this.spawn(0,e.x+k*28,e.y,.35)
  if(r.id===19&&r.kills%10===0)this.earn(4)
  if(!this.extra16&&r.id===17&&r.kills%12===0){
   let top=r.en.filter(t=>!t.dead&&t.born<=0).sort((a,b)=>b.hp-a.hp)[0]
   if(top)this.splash(top,120,42+5*r.wave,'fire')
  }
  this.effect('poof',e,e.r*1.45,'#fff4d5',.32);this.emit('pop')
 }
 hurt(e,raw,source,fx='',strength=1,dot=false){
  if(!e||e.dead||e.born>0)return
  const r=this.r,s=r.s,p=r.p
  let crit=!dot&&r.id!==5&&(r.id===27&&r.combo>0||this.rand()*100<Math.min(100,s.crit+(r.plus11?.fever>0&&r.plus11.jangdan===3?35:0)))
  let val=raw*(crit?pct(s.power):1)*(e.curse>0?1.32:1)*(r.id===17?(e.id>=20?1.6:.85):1)
  // 우두머리 방어 태세. 연속 타격의 폭딜을 줄여 두 번째 패턴까지 이어지게 한다.
  if(e.id>=26){
   const soft=e.max/(e.id===27?24:15)
   if(e.burstStart==null||r.clock-e.burstStart>=1){e.burstStart=r.clock;e.spent=0}
   let budget=Math.max(0,soft-e.spent);e.spent+=val
   if(val>budget)val=budget+Math.min(soft*.022,(val-budget)*.08)
  }
  val=Math.max(1,Math.round(val));e.hp-=val;if(crit&&D.crit11)D.crit11(this,e);e.flash=.088
  if(!dot){
   let a=ang(source,e),v=154*strength*pct(s.knock)*(fx==='push'?2.3:1)*(e.id>=26||e.id===10||e.id===21?0:e.id>=20?.28:1)
   e.kx+=Math.cos(a)*v;e.ky+=Math.sin(a)*v
   this.effect('hit',e,crit?45:29,crit?'#ffb022':'#fff4ad',.19,a)
   if(s.steal>0||fx==='leech'&&r.id!==29||r.id===28&&!r.moon)this.heal(Math.min(val,16)*(s.steal+(fx==='leech'&&r.id!==29?3:0)+(r.id===28&&!r.moon?12:0))*.01)
   if((fx==='tax'||fx==='feverTax')&&this.rand()<.09&&r.taxTime<=r.clock){
    if(fx==='feverTax')this.taxDrop(e)
    else this.earn(1,true)
    r.taxTime=r.clock+.65
   }
   if(['fire','curse','slow','stun'].includes(fx)){
    let apply=t=>{t[fx]=fx==='fire'?2.1:fx==='stun'?t.id<20?.48:0:1.85;if(fx==='fire')t.burn=Math.max(t.burn||0,Math.round((3+val*.14)*pct(s.flame)))}
    apply(e)
    if(r.id===2){
     // 직접 맞힌 적의 효과는 그대로. 상위 위험도에서 확산 범위만 단계적으로 좁힌다.
     const pressure=Math.max(0,r.risk-2),radius=160-22*pressure
     for(const t of r.en)if(t!==e&&!t.dead&&(!pressure||t.born<=0)&&d2(t,e)<radius*radius)apply(t)
    }
   }
  }
  if(crit){this.freeze(.018);r.shake=Math.max(r.shake,.055)}
  if(this.b.numbers&&(!dot||val>6))this.note(e,val+(crit?'!':''),crit?'#ffdf3a':dot?'#ffac58':'#fffbea',crit?36:20,crit)
  if(e.hp<=0)this.die(e)
 }
 splash(o,radius,dmg,fx='',color='#ffb83c',shape='wave'){
  this.effect(shape,o,radius,color,.38)
  for(let e of this.r.en)if(!e.dead&&!e.charm&&d2(e,o)<(radius+e.r)**2)this.hurt(e,dmg,o,fx)
 }
 hit(dmg,e,bullet=false){
  let r=this.r,p=r.p,s=r.s
  if(r.inv>0||p.hp<=0)return
  if(r.ward){r.ward--;r.inv=.95;this.splash(p,175,15+r.wave,'stun','#7ed3de');return}
  if(this.rand()*100<s.dodge){
   this.note(p,'회피!','#87ffdf',27);r.inv=.44
   if(r.id===3)this.spokes(8,14+r.wave*2,25)
   if(r.id===27)r.combo=3
   return
  }
  // 산군은 이동 중 정예·보스의 몸에 부딪힐 때만 감면한다. 적탄과 장판은 그대로다.
  if(r.id===22&&p.move&&!bullet&&e?.id>=20)dmg*=.55
  let armor=s.armor+(r.id===24&&r.rest>.12?25:0)-(r.id===28&&r.moon?10:0)
  let v=Math.max(1,Math.round(dmg*(armor>=0?50/(50+armor):1-armor/55)*(r.id===25&&!bullet?1.3:1)))
  r.hits++;p.hp=Math.max(0,p.hp-v);r.inv=.72;r.red=.32;r.shake=.18
  this.note(p,'−'+v,'#ff7353',32);this.emit('hurt')
  if(r.id===10&&p.hp>0)this.splash(p,244,(39+r.wave*6)*pct(s.damage),'push','#27c9b9','lotus')
  if(s.thorns&&e&&!e.dead)this.hurt(e,s.thorns,p,'',1,true)
  if(!p.hp)this.end(false)
 }
 damage(w,t=0){
  let r=this.r,s=r.s,bonus=s.damage
  if(r.id===4&&w.f!==4)bonus-=35
  if(r.id===19)bonus+=Math.min(50,Math.floor(r.money/25)*5)
  if(r.id===28)bonus+=r.moon?70:-15
  return w.dmg*scale[t]*pct(bonus)*pct(w.melee?s.melee:w.f===4?0:s.range)*pct(w.f===2?s.magic:w.f===3?s.music:w.f===4?s.tool:0)
 }
 shot(pos,a,dmg,id,fx='',range=480,mode='bolt',extra=0,size=0){
  const r=this.r;if(r.shots.length>180)return
  let speed=mode==='toss'?505:mode==='vortex'?346:mode==='seek'?440:625
  r.shots.push({x:pos.x,y:pos.y,a,dmg,id,fx,mode,speed,life:range/speed*(mode==='toss'?2:1),age:0,span:range/speed,pass:r.s.pierce+extra,hit:[],size})
 }
 spokes(n,dmg,id,fx=''){let r=this.r;for(let i=0;i<n;i++)this.shot(r.p,TAU*i/n+r.clock,dmg*pct(r.s.damage),id,fx,450,'bolt',1)}
 attack(a,idx){
  let r=this.r,p=r.p,s=r.s,w=W[a.id],m=w.mode,tool=w.f===4
  let area=pct(s.area)*(w.f===3&&r.id===5?1.25:1)
  let reach=w.range*pct(s.reach)*(w.melee||m==='ring'?area:1)
  let target=this.near(p,reach+16)
  if(!target&&!tool){a.wait=.06;return}
  const quick=!!r.plus16&&D.v16.quick(r)
  let aim=target?ang(p,target):r.clock,base=this.damage(w,a.t)
  let boost=s.haste+(r.id===20&&r.combo>0?70:0)+(r.id===24&&tool&&r.rest>.12?70:0)+(r.id===29?Math.floor(10*p.hp/s.hp)*5:0)
  a.wait=w.cd*(1-a.t*.055)/pct(boost);a.pulse=.23;a.angle=aim
  let orb=r.clock*1.37+TAU*idx/r.arms.length,origin={x:p.x+Math.cos(orb)*62,y:p.y+Math.sin(orb)*62}
  if(w.melee){
   if(m==='swing'){
    this.splash(target,w.n*area*(quick?1.15:1),base,w.fx,'#ffbc39','smash')
   }else{
    if(quick&&m==='spin')reach*=1.15
    this.effect(m,p,reach,'#fff8b3',.24,aim)
    for(let e of r.en)if(!e.dead&&!e.charm&&d2(p,e)<(reach+e.r)**2){
     let diff=ang(p,e)-aim
     if(m==='spin'||m==='slash'&&Math.cos(diff)>(quick?Math.cos(Math.acos(-.08)+Math.PI/12):-.08)||m==='stab'&&Math.cos(diff)>0&&Math.abs(Math.sin(diff))*Math.sqrt(d2(p,e))<e.r+36*area+(quick?Math.sqrt(d2(p,e))*Math.tan(Math.PI/12):0))this.hurt(e,base,p,w.fx,1.45)
    }
   }
  }else if(m==='ring')this.splash(p,reach*(quick?1.15:1),base,w.fx,'#26b4ab')
  else if(m==='chain'){
   let t=target,q=origin,skip=[]
   for(let i=0;t&&i<w.n+a.t+Number(quick);i++){
    this.effect('chain',q,0,'#87fbf8',.18,0,t);this.hurt(t,base,q,w.fx);skip.push(t.uid);q=t;t=this.near(q,205*area,skip)
   }
  }else if(tool){
   let spot=m==='trap'&&target?{x:target.x,y:target.y}:origin
   r.tools.push(wall({...spot,id:w.id,base,reach,...(quick?{quick16:1}:{}),rad:w.n*area*(quick&&m==='trap'?1.15:1),life:(m==='trap'?9:5.8)*(r.id===24?1.85:1),wait:.12},20))
   if(r.tools.length>45)r.tools.splice(r.id===4?2:0,1)
  }else{
   let n=(w.n>=10?1:w.n)+s.shots+(m==='burst'?2*a.t:0)
   let dir=ang(origin,target)
   for(let k=0;k<n;k++){
    let z=m==='burst'?aim+TAU*k/n:dir+(k-(n-1)/2)*.147
    const n0=r.shots.length
    this.shot(origin,z,base,w.id,w.fx,reach+75,m,(['toss','vortex'].includes(m)?15:w.id===31||w.id===39?1:0)+Number(quick),w.n*area)
    if(r.plus16&&r.shots.length>n0&&m==='cash')r.shots[n0].arm16=w.id
   }
  }
  if(w.f===3&&r.id===26&&++r.beats%3===0)this.splash(p,232*area,28+r.wave*3,'stun','#e14529','lotus')
  if(r.plus16)D.v16.arm(this,w,aim)
  this.emit(w.melee?'swipe':'fire')
 }

 // 피버는 대기시간에만 적용한다. 기본 스탯·도감·미션과 별개다.
 tempo(){
  const x=this.r.plus11
  return x?.fever>0?(x.jangdan===3?1.85:1.28):1
 }
 shots(dt){
  let r=this.r,p=r.p
  // 기본 수호장승 두 기와 덫을 제외하고, 포탑이 밀집할 때만 재장전 시간을 늘린다.
  let load=1
  if(r.id===4&&r.risk>=3&&r.tools.length>6){
   let count=0
   for(const t of r.tools)if(t.life>0&&W[t.id].mode!=='trap')count++
   load+=Math.min(6,Math.max(0,count-6))*(r.risk-2)*.055
  }
  const firing=dt*this.tempo()
  for(let t of r.tools){
   t.life-=dt;t.wait-=firing/(t.life>100||W[t.id].mode==='trap'?1:load);if(t.wait>0)continue
   let w=W[t.id],trap=w.mode==='trap',target=this.near(t,trap?72:t.reach)
   if(!target)continue
   if(trap){this.splash(t,t.rad,t.base,w.fx,'#ffe088','smash');t.life=0}
   else{
    t.wait=(t.id===23?1.25:t.id===21?.55:.76)/(r.id===24&&r.rest>.12?1.7:1)
    this.shot(t,ang(t,target),t.base,t.id===20?10:t.id===23?32:27,w.fx,t.reach+65,t.id===23?'bomb':'bolt',t.quick16||0,74)
    if(t.quick16)t.quick16=0
   }
  }
  r.tools=r.tools.filter(t=>t.life>0)
  for(let q of r.shots){
   q.life-=dt;q.age+=dt
   if(q.batch16){
    if(d2(q,p)<(dt*q.speed+8)**2){q.life=0;continue}
    q.a=ang(q,p)
   }
   if(q.mode==='seek'){let target=this.near(q,355,q.hit);if(target)q.a=ang(q,target)}
   if(q.mode==='toss'&&q.age>q.span){if(!q.back){q.hit=[];q.back=true}q.a=ang(q,p);if(d2(q,p)<22**2)q.life=0}
   q.x+=Math.cos(q.a)*q.speed*dt;q.y+=Math.sin(q.a)*q.speed*dt
   for(let e of r.en){
    if(e.born>0||e.dead||e.charm||d2(q,e)>(e.r+(q.mode==='vortex'?q.size:11))**2||q.hit.includes(e.uid))continue
    q.hit.push(e.uid)
    if(q.mode==='bomb'){this.splash(q,q.size,q.dmg,q.fx,'#ff8328','smash');q.life=0;break}
    if(r.plus16&&(q.extra16||q.arm16!=null))D.v16.impact(this,q,e)
    else this.hurt(e,q.dmg,p,q.fx,.68)
    if(--q.pass<0){q.life=0;break}
   }
  }
  r.shots=r.shots.filter(q=>q.life>0)
  for(let b of r.bad){
   if(r.plus16?.night&&D.v16.tour.block(this,b))continue
   // 쿵 직후의 근거리 탄만 잠시 늦춘다. 원래 탄속과 장판 예고 시계는 유지한다.
   const slowBeat=r.plus11?.jangdan===3&&r.plus11.fever>1.52&&d2(b,p)<=440*440
   const stride=b.v*dt*(slowBeat?.45:1)
   b.life-=dt;b.x+=Math.cos(b.a)*stride;b.y+=Math.sin(b.a)*stride
   if(d2(p,b)<(p.r+b.rad)**2){
    b.life=0
    if(r.id===25&&r.special<=0){r.special=2;this.shot(p,b.a+Math.PI,b.dmg*4,32,'fire',620,'bolt',8);this.note(p,'반사!','#9cfcf5')}
    else{if(b.water&&r.inv<=0)r.slow=1.6;this.hit(b.dmg,null,true)}
   }
  }
  r.bad=r.bad.filter(b=>b.life>0&&b.x>89&&b.x<2511&&b.y>115&&b.y<1835)
 }
 volley(e,n,spread,angle,speed=210){
  let r=this.r
  for(let j=0;j<n&&r.bad.length<178;j++){
   let a=angle+(j-(n-1)*.5)*spread
   r.bad.push({x:e.x,y:e.y,a,v:speed,rad:e.id>=26?13:10,life:4.5,dmg:e.dmg*.82,water:e.id===8})
  }
 }
 foes(dt){
  const r=this.r,p=r.p
  for(let e of r.en){
   if(e.dead)continue
   e.born-=dt;if(e.born>0)continue
   for(let k of ['flash','stun','slow','curse','body','charm'])if(e[k]>0)e[k]=Math.max(0,e[k]-dt)
   if(e.fire>0){e.fire-=dt;e.tick-=dt;if(e.tick<=0){e.tick=.5;this.hurt(e,e.burn,p,'',1,true);if(e.dead)continue}}
   e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=Math.exp(-dt*10);e.ky*=Math.exp(-dt*10)
   if(e.stun>0){wall(e);continue}
   const ai=E[e.id].ai,boss=e.id>=26,enrage=boss&&e.hp<e.max*.5,dir=ang(e,p),dist=Math.sqrt(d2(e,p)),phase=r.clock+e.phase
   let a=dir,v=e.v*(e.slow>0?.52:1)*(enrage?1.32:1)
   if(e.charm>0){
    let t=this.near(e,800)
    if(t){a=ang(e,t);if(d2(e,t)<(e.r+t.r+15)**2&&e.body<=0){this.hurt(t,24+3*r.wave,e,'curse');e.body=.42}}
    else v=0
   }else if(e.tell>0){
    e.tell-=dt;v=0
    if(e.tell<=0){e.dash=boss?.56:.44;if(ai==='blast'){this.effect('smash',e,108,'#ed4420');if(dist<118)this.hit(e.dmg,e);e.dead=true;continue}}
   }else if(e.dash>0){
    a=e.aim;v=boss?560:e.id===16?680:485;e.dash-=dt
    if(e.dash<=0&&(boss||ai==='chief'))this.volley(e,10,TAU/10,a,185)
   }else{
    e.cd-=dt
    if(ai==='weave')a+=.68*Math.sin(phase*4)
    if(ai==='jump')v*=.3+2.6*Math.max(0,Math.sin(phase*5))
    if(ai==='fly')a+=dist>105?.76:0
    if(['fan','shot','fox','water','circle','queen','shell','raven'].includes(ai)&&dist<315){a+=Math.PI*.43;if(dist<195)a=dir+Math.PI*.74}
    if(ai==='blast'&&dist<90){e.tell=.46;e.aim=dir}
    if(e.cd<=0&&dist<570){
     e.seq++;e.cd=2.7+this.rand()*.85
     switch(ai){
      case 'chief':case 'dash':case 'general':
       e.tell=.62;e.aim=dir;if(ai==='general')this.spawn(2,e.x,e.y);break
      case 'shot':case 'water':this.volley(e,1,0,dir);break
      case 'fox':case 'fan':this.volley(e,ai==='fox'?2:3,.29,dir,235);break
      case 'circle':case 'shell':case 'raven':{
       let n=ai==='circle'?7:12;this.volley(e,n,TAU/n,phase,178)
       if(ai==='raven')this.volley(e,9,TAU/9,-phase,245)
       break}
      case 'queen':this.volley(e,6,.24,dir,235);e.cd=1.95;break
      case 'shadow':case 'king':{
       let king=ai==='king';e.cd=enrage?1.42:2.08
       if((king||enrage)&&e.seq%3===0){e.tell=.74;e.aim=dir}
       else if(e.seq%2===0){let n=enrage?17:12;this.volley(e,n,TAU/n,phase,king?235:183)}
       else this.volley(e,king?9:7,.22,dir,king?260:222)
       if(e.seq%4===1&&r.en.length<78)for(let k of [-1,1])this.spawn(king?1:0,e.x+83*k,e.y+25,.48)
       break}
     }
    }
   }
   e.x+=Math.cos(a)*v*dt;e.y+=Math.sin(a)*v*dt;wall(e)
   if(e.charm>0||e.tell>0)continue
   if(r.id===10&&dist<e.r+p.r+25+(r.plus16?D.v16.mane(r):0)&&e.body<=0){
    const rage=p.hp<=r.s.hp*.4;e.body=(rage ? .22 : .46)/this.tempo()
    this.hurt(e,(31+r.wave*7.4)*pct(r.s.damage)*pct(r.s.melee)*(rage?2:1),p,'push',.8)
    this.effect('hit',e,48,'#fe633c')
    if(r.plus16)D.v16.body(this,e)
   }
   if(!e.dead&&e.id!==30&&dist<e.r+p.r-4)this.hit(e.dmg,e)
   if(p.hp<=0)break
  }
  // 적 간격 유지 — 인접한 격자만 검사하여 다수의 적이 한 점에 포개지지 않게 한다.
  let grid=new Map()
  for(let e of r.en){
   if(e.dead||e.born>0||e.dash>0)continue
   let cell=Math.floor(e.y/112)*64+Math.floor(e.x/112)
   for(let k of [-65,-64,-63,-1,0,1,63,64,65]){
    let neighbors=grid.get(cell+k);if(!neighbors)continue
    for(let o of neighbors){
     let min=(o.r+e.r)*.94,x=e.x-o.x,y=e.y-o.y,dist=x*x+y*y
     if(dist>=min*min||!dist)continue
     let d=Math.sqrt(dist),f=(min-d)*.55/d,m=o.r/(e.r+o.r)
     e.x+=x*f*m;e.y+=y*f*m;o.x-=x*f*(1-m);o.y-=y*f*(1-m);wall(o)
    }
   }
   if(!grid.has(cell))grid.set(cell,[]);grid.get(cell).push(e);wall(e)
  }
  r.en=r.en.filter(e=>!e.dead)
 }
 step(dt,mx=0,my=0){
  const r=this.r;if(!r||r.mode!=='fight')return
  let p=r.p,s=r.s,c=this.cam,cfg=V[r.wave-1]
  if(r.hitCool>0)r.hitCool=Math.max(0,r.hitCool-dt)
  if(r.hitstop>0){
   // 히트스톱: 물리와 타이머만 잠깐 멈추고, 화면 흔들림·피격 플래시·팝업·타격 이펙트는 계속 흐르게 둔다.
   r.hitstop=Math.max(0,r.hitstop-dt)
   for(let k of ['red','shake'])r[k]=Math.max(0,r[k]-dt)
   for(let a of this.fx)a.life-=dt
   for(let a of this.float){a.life-=dt;a.y-=dt*57}
   this.fx=this.fx.filter(a=>a.life>0);this.float=this.float.filter(a=>a.life>0)
   return
  }
  r.clock+=dt;r.left=Math.max(0,cfg.sec-r.clock)
  for(let k of ['inv','red','shake','slow','combo','turn','special','next'])r[k]-=dt
  for(let a of this.fx)a.life-=dt;for(let a of this.float){a.life-=dt;a.y-=dt*57}
  this.fx=this.fx.filter(a=>a.life>0);this.float=this.float.filter(a=>a.life>0)
  let len=Math.hypot(mx,my);if(len>1){mx/=len;my/=len}
  if(len>.05){
   if(r.id===20&&r.turn<=0&&r.mx*mx+r.my*my<-.1){r.combo=1;r.turn=2;this.note(p,'재주넘기!','#ffdf50')}
   r.mx=mx;r.my=my;r.rest=0;p.move=1;if(Math.abs(mx)>.05)p.dir=mx>0?1:-1
  }else{r.rest+=dt;p.move=0}
  let speed=247*pct(s.speed)*(r.plus11?.fever>0?1.10:1)*(r.slow>0?.58:1)*(r.id===10&&p.hp<=s.hp*.4?1.38:1)
  p.x+=mx*speed*dt;p.y+=my*speed*dt;wall(p)
  for(let [k,max,size] of [['x',field.w,c.w],['y',field.h,c.h]]){
   let f=Math.min(max,size)/2
   c[k]=clamp(c[k]+(p[k]-c[k])*(1-Math.exp(-dt*9.8)),f,max-f)
  }
  this.heal((s.regen+(r.id===15&&r.rest>2?5:0))*dt)
  // 호랑이는 플레이어 좌표를 옮기지 않고 앞발로 먼저 덮친다. 근접전 진입 시 피해를 막는다.
  if(r.id===22&&p.move&&r.special<=0){
   const prey=this.near(p,245)
   if(prey){
    const aim=ang(p,prey),mid={x:(p.x+prey.x)/2,y:(p.y+prey.y)/2}
    r.special=2.4;r.inv=Math.max(r.inv,.85)
    this.effect('slash',mid,152,'#ef5219',.21,aim)
    this.splash(mid,203,(64+7*r.wave)*pct(s.melee)*pct(s.damage),'stun','#ffc024','lotus')
    this.emit('swipe')
   }
  }
  if(r.id===13&&r.special<=0){
   let t=this.near(p,520,r.en.filter(e=>e.id>=20).map(e=>e.uid))
   if(t){t.charm=3;r.special=4;this.effect('wave',t,85,'#ed5483')}
  }
  if(r.id===28&&!r.moon&&r.clock>=cfg.sec/2){r.moon=true;this.splash(p,390,64+5*r.wave,'slow','#43cbe0','lotus')}
  if(r.id===29&&r.special<=0){r.special=5;this.splash(p,295,45+5*r.wave,'fire','#ff822f','lotus')}
  if(r.id===10&&p.hp<=s.hp*.4&&r.special<=0){r.special=1.6;this.splash(p,189,33+r.wave*4,'fire','#ff4629','lotus')}
  if(r.next<=0&&r.left>0&&r.en.length<110){
   let count=1+Math.floor(this.rand()*Math.min(4,1+r.wave*.18))
   r.next=count/(cfg.rate*R[r.risk].rate*(1.06+Math.min(.55,r.wave*.036)+.32*r.clock/cfg.sec))
   if(r.plus16?.bossStage)count=D.v16.tour.budget(r,count)
   while(count-->0)this.spawn(this.pick(cfg.pool))
  }
  // 피버는 전투 시계에만 적용한다. 상점, 미션, 기본 공격 속도 수치에는 섞이지 않는다.
  if(r.plus16)D.v16.step(this,dt)
  const attackTime=dt*this.tempo()
  r.arms.forEach((a,i)=>{a.pulse-=dt;a.wait-=attackTime*(r.id===7&&i>=6?1.25:1);if(a.wait<=0)this.attack(a,i)})
  this.shots(dt);if(p.hp<=0)return
  this.foes(dt);if(p.hp<=0)return
  for(let d of r.drops){
   if(d.taken)continue
   // 피니시 엽전은 떨어진 뒤 자동 회수한다. 보상과 수집 효과는 원래 collect()를 한 번만 거친다.
   if(d.rain15>0){
    d.rain15-=dt;d.y+=dt*335
    if(d.rain15>0&&r.left>=1)continue
    d.magnet=true
   }
   let dist=Math.sqrt(d2(d,p))
   if(dist<s.magnet||d.magnet||r.left<1){d.magnet=true
    if(dist<Math.max(27,dt*830))this.collect(d)
    else{let v=(r.left<1?1700:720)*dt/dist;d.x+=(p.x-d.x)*v;d.y+=(p.y-d.y)*v}
   }
  }
  r.drops=r.drops.filter(d=>!d.taken)
  if(r.left<=0)this.finish()
 }
}
Game.meta=meta;Game.field=field;Game.wall=wall;Game.clamp=clamp;return Game
})(typeof TP==='undefined'?require('./data.js'):TP)
if(typeof module!=='undefined')module.exports=Talpan
