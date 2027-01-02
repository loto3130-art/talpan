'use strict'
;(A=>{
 const {wrap,D,G,catalog16:C}=A,W=D.weapons
 if(!C)throw Error('Tal16 catalog.js 누락')
 const copy=o=>JSON.parse(JSON.stringify(o))
 const recipe=id=>C.recipes.find(c=>c.id===id),card=id=>C.cards.find(c=>c.id===id)
 const has=(r,id)=>!!r.plus16?.skills.includes(id)
 const planned=new WeakMap(),starting=new WeakMap(),original=new WeakMap()
 const H=D.v16=A.core16={has,emit,copy}
 const point=o=>({x:o.x,y:o.y})
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const alive=e=>!e.dead&&e.hp>0&&e.born<=0&&!e.charm
 const region=r=>C.regions[Math.min(3,Math.floor((r.wave-1)/5))]
 function emit(r,type,source,at=r.p,amount=1,style='',details={}){
  const s=r.plus16
  s.events.push({seq:++s.seq,type,wave:r.wave,time:r.clock,x:at.x,y:at.y,style,amount,source,...details})
  if(s.events.length>48)s.events.shift()
 }
 function random(s,key){
  s[key]=(Math.imul(s[key],1664525)+1013904223)>>>0
  return s[key]/4294967296
 }
 function bind(g,s){
  if(!original.has(g))original.set(g,g.rand)
  g.rand=()=>random(s,'rng')
 }
 function unbind(g){
  if(original.has(g)){g.rand=original.get(g);original.delete(g)}
 }
 const out=(g,reason='')=>({ok:!reason,reason,revision:g?.r?.plus16?.revision??0})
 function record(b){
  return b.tour16||(b.tour16={version:1,serial:0,cleared:[],discovered:[],failures:{},paid:{}})
 }
 function legal(id,c,b){
  if(!c)return false
  if(id===6||id===10)return c.mask===id
  return c.mask===null&&c.arms.every(w=>(id!==1||W[w].melee)&&b.road11.weapons.includes(w))
 }
 function plan(g,o={}){
  if(!g||!g.b||typeof g.start!=='function')return out(null,'game')
  planned.delete(g)
  if(!o||!['tour','free'].includes(o.mode))return out(g,'mode')
  if(o.mode==='tour'?o.showId!=='N01':o.showId!=null)return out(g,'show')
  if(o.mode==='tour'&&!H.tour)return out(g,'unavailable')
  const {maskId:id,risk,seed}=o
  if(!Number.isInteger(id)||!D.masks[id]||!g.b.masks.includes(id))return out(g,'mask')
  if(!Number.isInteger(risk)||!D.risks[risk]||risk>A.maxRisk(A.ensure(g.b)))return out(g,'risk')
  if(!Number.isInteger(seed)||seed<0||seed>4294967295)return out(g,'seed')
  if(o.reserve!=null&&(!legal(id,recipe(o.reserve),g.b)||!recipe(o.reserve).arms.length))return out(g,'recipe')
  planned.set(g,{mode:o.mode,showId:o.showId??null,maskId:id,risk,seed,reserve:o.reserve??null})
  return out(g)
 }
 // 1.5.1 앱에서 새 UI가 빠져도 장터가 막히지 않도록 두 모드 모두 명시적으로 등록한다.
 wrap('start',function(base,id,risk){
  const o=planned.get(this)
  planned.delete(this)
  if(o&&(o.maskId!==id||o.risk!==risk))return false
  if(!o){
   return baseLegacy(this,base,id,risk)
  }
  if(!this.b.masks.includes(id)||risk>A.maxRisk(A.ensure(this.b)))return false
  const s={version:1,mode:o.mode,showId:o.showId,seed:o.seed,rng:o.seed,cardRng:(o.seed^0x5bc67de3)>>>0,
   stageRng:(o.seed^0xa76bed91)>>>0,regions:C.regions.slice(),skills:[],pending:null,rerollLeft:1,swapLeft:0,
   reserve:o.reserve,evolution:null,seq:0,events:[],completed:false,lanterns:0,bossResult:null}
  starting.set(this,s)
  try{return base(id,risk)}finally{starting.delete(this)}
 })
 function baseLegacy(g,base,id,risk){
  if(!g.b.masks.includes(id)||!D.risks[risk]||risk>A.maxRisk(A.ensure(g.b)))return false
  unbind(g);return base(id,risk)
 }
 wrap('resume',function(base,r){
  planned.delete(this)
  if(r.plus16?.version===1){
   const b=record(this.b)
   b.serial=Math.max(b.serial,r.plus16.runId)
   bind(this,r.plus16)
  }else unbind(this)
  return base(r)
 })
 wrap('begin',function(base){
  const r=this.r
  if(!r.plus16&&starting.has(this)){
   const s=r.plus16=starting.get(this)
   s.runId=++record(this.b).serial;s.revision=s.runId*100000
   bind(this,s)
  }
  const s=r.plus16
  if(s){
   s.revision++
   s.region=region(r)
   s.field={last:{x:1300,y:975},trail:[],walk:0,quick:0,ready:0,attacks:0,streak:0,
    line:null,lineAt:0,counterAt:0,magnetUntil:0,jobs:[],bursts:[],batch:0}
   s.night=s.showId==='N01'&&r.wave>=11&&r.wave<=15
   s.bossStage=s.night&&r.wave===15
   s.stage=null
  }
  return base()
 })
 H.begin=g=>{
  const r=g.r,s=r.plus16
  if(s.night)H.tour.begin(g)
  emit(r,'wave',s.showId||'free',r.p,r.wave,s.region)
 }
 H.end=(g,win)=>{
  const r=g.r,s=r.plus16
  if(s.completed)return
  const b=record(g.b),key=s.showId
  s.completed=true;s.revision++
  if(key&&(!b.paid[key]||b.paid[key]<s.runId)){
   b.paid[key]=s.runId
   if(win&&r.wave===20){
    if(!b.cleared.includes(key))b.cleared.push(key)
    b.failures[key]=0
   }else if(!win)b.failures[key]=(b.failures[key]||0)+1
  }
  emit(r,'result',key||'free',r.p,win?1:0,win?'win':'loss')
 }
 function materials(r,c,arms=r.arms){
  if(c.mask===10)return {ready:true,active:true,need:null}
  if(c.mask===6)return {ready:arms.some(a=>a.t>=1),active:arms.length>0,need:null}
  const missing=c.arms.find(id=>!arms.some(a=>a.id===id))
  const ready=missing==null&&arms.some(a=>c.arms.includes(a.id)&&a.t>=1)
  return {ready,active:missing==null,need:ready?null:missing??c.arms[0]}
 }
 function active(r){
  const id=r.plus16.evolution
  return id&&materials(r,recipe(id)).active?id:null
 }
 function options(g){
  const r=g.r,s=r.plus16
  return C.recipes.filter(c=>legal(r.id,c,g.b)).map(c=>{
   const m=materials(r,c)
   return {...c,...m,match:c.arms.filter(w=>r.arms.some(a=>a.id===w)).length,
    canEvolve:!s.pending&&!s.evolution&&r.mode==='shop'&&r.wave>=5&&r.wave<=19&&m.ready,
    canReserve:!s.pending&&!s.evolution&&r.mode==='shop'&&r.wave<19&&m.need!=null}
  }).sort((a,b)=>Number(b.ready)-Number(a.ready)||b.match-a.match)
 }
 function present(g){
  const r=g.r,s=r.plus16,c=recipe(s.reserve)
  if(!c||!legal(r.id,c,g.b))return
  const id=materials(r,c).need
  if(id==null){s.reserve=null;return}
  const open=r.offers.map((o,i)=>o.lock?-1:i).filter(i=>i>=0)
  if(!open.length)return
  let i=open.find(i=>r.offers[i].type==='w'&&r.offers[i].id===id)
  if(i===undefined){
   i=open[open.length-1]
   r.offers[i]={type:'w',id,t:0,lock:false}
   g.seen('w',id)
  }
  s.offer={slot:i,recipe:c.id,weaponId:id};s.reserve=null
  emit(r,'offered',c.id,r.p,1,'shop',{slot:i,weaponId:id})
 }
 function cardFor(r,id){
  if(id==='S51'&&r.id===10)return {...card(id),note:'220 이동 후 다음 몸통박치기에서 뒤쪽 적까지 관통합니다.'}
  return card(id)
 }
 function draw(g,exclude=[]){
  const r=g.r,s=r.plus16
  const pool=C.cards.filter(c=>c.wave===r.wave).map(c=>c.id)
  if(pool.length<3)return
  if(exclude.length&&pool.every(id=>exclude.includes(id)))return
  const ids=[]
  if(exclude.length)ids.push(pool.splice(pool.findIndex(id=>!exclude.includes(id)),1)[0])
  while(ids.length<3)ids.push(pool.splice(Math.floor(random(s,'cardRng')*pool.length),1)[0])
  return ids
 }
 wrap('roll',function(base,free=false){
  const r=this.r,s=r.plus16
  if(!s)return base(free)
  if(s.pending)return false
  const ok=base(free)
  if(ok){
   s.revision++
   // 예약 표시는 현재 진열 소유다. 잠근 상품에는 메타데이터를 쓰지 않는다.
   s.offer=null
   if(free&&s.presented!==r.wave){
    s.presented=r.wave
    present(this)
    const ids=draw(this)
    if(ids){
     s.pending=ids
     emit(r,'cards','skill',r.p,3,'shop')
    }
   }
  }
  return ok
 })
 for(const fn of ['buy','sell','merge','lock','next'])wrap(fn,function(base,i){
  const r=this.r,s=r.plus16
  if(!s)return base(i)
  if(s.pending)return false
  const old=fn==='lock'&&r.offers[i]?.lock,ok=base(i)
  if(ok||fn==='lock'&&old!==r.offers[i]?.lock)s.revision++
  return ok
 })
 wrap('canBuy',function(base,o){
  return this.r.plus16?.pending?'기예 선택 중':base(o)
 })
 function choose(g,a){
  const r=g?.r,s=r?.plus16
  if(!s||!a||r.mode!=='shop')return out(g,'phase')
  if(a.revision!==s.revision)return out(g,'stale')
  const {kind,id}=a
  if(s.pending){
   if(kind==='reroll'){
    if(!s.rerollLeft)return out(g,'spent')
    const ids=draw(g,s.pending)
    if(!ids)return out(g,'pool')
    s.pending=ids;s.rerollLeft--
   }else if(kind==='swap'){
    if(!s.swapLeft||r.wave!==15)return out(g,'spent')
    if(!s.pending.includes(id))return out(g,'card')
    const spare=C.cards.find(c=>c.wave===15&&!s.pending.includes(c.id))
    s.pending[s.pending.indexOf(id)]=spare.id;s.swapLeft--
   }else if(kind==='skill'){
    if(!s.pending.includes(id))return out(g,'card')
    s.skills.push(id);s.pending=null;s.swapLeft=0
   }else return out(g,'pending')
  }else if(kind==='cancel'&&s.reserve){
   s.reserve=null
  }else if(kind==='reserve'||kind==='evolve'){
   const c=options(g).find(c=>c.id===id)
   if(!c)return out(g,'recipe')
   if(kind==='reserve'){
    if(!c.canReserve||s.reserve===id)return out(g,'reserve')
    s.reserve=id
   }else{
    if(!c.canEvolve)return out(g,'materials')
    s.evolution=id;s.reserve=null
    const list=record(g.b).discovered
    if(!list.includes(id))list.push(id)
   }
  }else return out(g,'action')
  s.revision++
  emit(r,kind,id||'skill',r.p,1,'shop')
  return out(g)
 }
 function snapshot(g){
  const r=g?.r,s=r?.plus16,b=g?.b?.tour16
  const nextShows=C.shows.map(c=>({...c,cleared:!!b?.cleared.includes(c.id)}))
  if(!s)return copy({mode:r?'legacy':'menu',phase:r?.mode||'menu',region:r?region(r):'yard',wave:r?.wave||0,showId:null,
   revision:0,seq:0,cards:[],skills:[],evolution:null,reserve:null,boss:null,objectives:[],nextShows,recipes:C.recipes})
  const c=recipe(s.evolution),p=s.pending,boss=r.en?.find(e=>e.id===30&&!e.dead)
  const warn=c&&active(r)?r.arms.map((a,i)=>!materials(r,c,r.arms.filter((v,j)=>j!==i)).active?i:-1).filter(i=>i>=0):[]
  return copy({mode:s.mode,showId:s.showId,phase:p?'skill':r.mode,region:s.region,regions:s.regions,wave:r.wave,
   revision:s.revision,seq:s.seq,seed:s.seed,runId:s.runId,cards:(p||[]).map(id=>cardFor(r,id)),skills:s.skills.map(id=>cardFor(r,id)),
   rerollLeft:s.rerollLeft,canReroll:!!(s.rerollLeft&&p),swapLeft:s.swapLeft,
   evolution:c?{...c,active:!!active(r),warnSlots:warn}:null,recipes:options(g),
   reserve:s.reserve?{id:s.reserve,weaponId:materials(r,recipe(s.reserve)).need}:null,
   offeredSlot:r.mode==='shop'&&s.offer&&!r.offers[s.offer.slot]?.sold?s.offer.slot:-1,
   boss:boss?{id:30,name:D.enemies[30].name,hp:boss.hp,max:boss.max,uid:boss.uid,x:boss.x,y:boss.y,left:r.left}:null,
   objectives:s.showId?[{id:'N01',name:'등불 찾기',goal:20,current:r.mode==='win'?20:Math.max(0,r.wave-(r.mode==='fight'||r.mode==='loss'?1:0)),
    lanterns:s.lanterns,bossResult:s.bossResult,done:r.mode==='win'&&r.wave===20}]:[],nextShows})
 }
 const api=Object.freeze({plan,snapshot,choose,
  eventsAfter:(r,seq=0)=>copy((r?.plus16?.events||[]).filter(e=>e.seq>seq)),
  telegraphs:r=>{
   if(!r?.plus16||r.mode!=='fight')return []
   const list=H.tour?.tells(r)||[],l=r.plus16.field?.line
   if(l&&l.until>r.clock)list.push({shape:'line',source:'S52',x:l.x,y:l.y,angle:l.a+Math.PI/2,
    half:132,width:14,radius:0,safe:false,duration:1.8,left:l.until-r.clock})
   return copy(list)
  }})
 Object.assign(H,{point,distance,alive,random,extra})
 if(typeof window!=='undefined')window.Tal16=api
 if(typeof module!=='undefined')module.exports=api


 // 추가타는 일반 피해의 보스 상한과 처치 경로만 쓴다. 별도 치명·흡혈·발사·세금 판정 없음.
 function extra(g,e,v,origin){
  const prev=g.extra16
  g.extra16=true
  try{g.hurt(e,v,origin,'',0,true)}finally{g.extra16=prev}
 }
 function pulse(g,id,o,radius,damage,stun=0,accept=null){
  const r=g.r
  let hits=0
  for(const e of r.en)if(alive(e)&&distance(e,o)<=radius&&(!accept||accept(e))){
   extra(g,e,damage,o);hits++
   if(stun&&e.id<20&&!e.dead)e.stun=Math.max(e.stun,stun)
  }
  g.effect('wave',o,radius,'#56daca',.31)
  emit(r,'extra',id,o,hits,'pulse',{radius,damage})
 }
 function queue(r,id,delay,o,radius,damage,stun=0){
  const jobs=r.plus16.field.jobs
  if(jobs.length<16)jobs.push({id,at:r.clock+delay,...point(o),radius,damage,stun})
 }
 function power(g,c){
  let best=0
  for(const a of g.r.arms)if(!c.arms.length||c.arms.includes(a.id))best=Math.max(best,g.damage(W[a.id],a.t))
  return best
 }
 function proc(r,id,cast=0){
  const f=r.plus16.field
  if(r.clock+1e-8<f.ready||cast&&f.cast===cast)return false
  f.ready=r.clock+1
  if(cast)f.cast=cast
  emit(r,'evolution',id,r.p,1,cast?'fever':'weapon',{cast})
  return true
 }
 function axis(r,a){
  const x=Math.cos(a),y=Math.sin(a)
  return e=>({along:(e.x-r.p.x)*x+(e.y-r.p.y)*y,across:Math.abs((e.x-r.p.x)*y-(e.y-r.p.y)*x)})
 }
 function beam(g,id,a,dmg,skip){
  const r=g.r,dir=axis(r,a)
  pulse(g,id,r.p,365,dmg,0,e=>{
   const d=dir(e)
   return e!==skip&&d.along>0&&d.across<=e.r+26
  })
 }
 function music(g,id,b,cast){
  const r=g.r,f=r.plus16.field
  if(++f.attacks>=3&&proc(r,id,cast)){
   f.attacks=0;queue(r,id,.45,r.p,232,.55*b,.56)
  }
 }
 function lash(g,id,aim,b,cast){
  const r=g.r,f=r.plus16.field
  if(f.walk<160||!proc(r,id,cast))return
  f.walk=0
  const dir=axis(r,aim)
  pulse(g,id,r.p,218,.65*b,0,e=>dir(e).along<0)
  g.effect('slash',r.p,218,'#ff844a',.26,aim+Math.PI)
 }
 function choraeng(g,id,aim,cast){
  const r=g.r,f=r.plus16.field
  if(id==='C01'&&++f.attacks<4)return
  if(!proc(r,id,cast))return
  f.attacks=0
  const b=power(g,recipe(id))
  if(id==='C01')beam(g,id,aim,b*.8)
  else queue(r,id,.5,f.trail[0]||r.p,173,b*.55)
 }
 H.arm=(g,w,aim)=>{
  const r=g.r,id=active(r)
  if(!id)return
  if(id==='E04'&&w.tags.includes(3))music(g,id,power(g,recipe(id)),0)
  if(id==='E02'&&w.melee)lash(g,id,aim,power(g,recipe(id)),0)
  if(id==='E05'&&w.id===20&&r.plus16.field.waitPost)relay(g,r.plus16.field.waitPost,0)
  if(id==='C01'||id==='C02')choraeng(g,id,aim,0)
 }
 H.quick=r=>{
  const f=r.plus16.field
  if(f.quick<220)return false
  f.quick=0;emit(r,'extra','S51',r.p,1,'pierce')
  return true
 }
 H.mane=r=>r.plus16.evolution==='L01'&&r.p.move?48:0
 H.body=(g,e)=>{
  const r=g.r
  if(H.quick(r))beam(g,'S51',Math.atan2(e.y-r.p.y,e.x-r.p.x),19+3*r.wave,e)
 }
 function relay(g,o,cast){
  const r=g.r,f=r.plus16.field
  const post=r.tools.filter(t=>t.id===20&&t.life>0).sort((a,b)=>distance(a,o)-distance(b,o))[0]
  if(!post){f.waitPost=point(o);return}
  const targets=r.en.filter(e=>alive(e)&&distance(e,post)<=440)
   .sort((a,b)=>distance(a,post)-distance(b,post)).slice(0,2)
  if(!targets.length||!proc(r,'E05',cast))return
  f.waitPost=null
  const dmg=.4*power(g,recipe('E05'))
  g.effect('chain',o,0,'#ffdf80',.26,0,post)
  for(const e of targets){extra(g,e,dmg,post);g.effect('chain',post,0,'#ffdf80',.26,0,e)}
  emit(r,'extra','E05',post,targets.length,'relay',{targets:targets.map(point),from:point(o)})
 }
 function coins(g,e,cast){
  const r=g.r,f=r.plus16.field
  if(++f.attacks<4||r.shots.length>178||!proc(r,'E01',cast))return
  f.attacks=0
  const b=power(g,recipe('E01'))*.30,a=Math.atan2(r.p.y-e.y,r.p.x-e.x)
  const batch={id:++f.batch,hit:[],end:r.clock+1.5}
  f.bursts.push(batch)
  for(let k=-1;k<=1;k++){
   const o={x:e.x-Math.sin(a)*k*68-Math.cos(a)*44,y:e.y+Math.cos(a)*k*68-Math.sin(a)*44}
   g.shot(o,a,b,29,'',875,'cash',20)
   Object.assign(r.shots.at(-1),{extra16:true,batch16:batch.id,return11:true})
  }
  emit(r,'extra','E01',e,3,'return',{to:point(r.p)})
 }
 H.impact=(g,q,e)=>{
  const r=g.r,f=r.plus16.field
  if(q.extra16){
   const batch=f.bursts.find(v=>v.id===q.batch16)
   if(q.batch16&&!batch)return
   if(batch){
    if(batch.hit.includes(e.uid))return
    batch.hit.push(e.uid)
   }
   extra(g,e,q.dmg,q)
   return
  }
  g.hurt(e,q.dmg,r.p,q.fx,.68)
  if(q.cast16&&f.cast===q.cast16)return
  if(q.arm16!==29&&q.arm16!==45)return
  const id=active(r)
  if(id==='E01')coins(g,e,q.cast16)
  if(id==='E05'&&q.arm16===29)relay(g,e,q.cast16)
 }
 H.surge=(g,ev,power15)=>{
  const r=g.r,s=r.plus16,id=active(r),cast=ev.cast
  if(has(r,'S101'))s.field.jobs.push({id:'S101',at:r.clock+.35,power:power15,cast})
  if(!id)return
  const t=g.near(r.p,640),a=t?Math.atan2(t.y-r.p.y,t.x-r.p.x):Math.atan2(r.my,r.mx)
  if(id==='E02')lash(g,id,a,power(g,recipe(id)),cast)
  if(id==='E04')music(g,id,power(g,recipe(id)),cast)
  if(id==='C01'||id==='C02')choraeng(g,id,a,cast)
  // E01·E05는 명중한 탄의 q.cast16을 공유해 일제 공격 한 번에 한 번만 발동한다.
 }
 H.roar=g=>{
  const r=g.r
  if(r.plus16.evolution!=='L02')return
  let n=0
  for(const e of r.en)if(alive(e)&&e.id<20&&e.id!==10&&distance(e,r.p)<380){
   const a=Math.atan2(e.y-r.p.y,e.x-r.p.x)
   e.kx+=Math.cos(a)*940;e.ky+=Math.sin(a)*940;n++
  }
  g.effect('wave',r.p,380,'#ff843f',.3);emit(r,'extra','L02',r.p,n,'roar')
 }
 H.finale=(g,radius,damage)=>{
  const r=g.r,p=r.p,f=r.plus16.field
  if(has(r,'S151')){
   queue(r,'S151',.45,p,radius,damage*.55);damage*=.65
  }else if(has(r,'S152')){
   const a=f.trail.length?f.trail:[point(p)],seen=new Set()
   for(let i=0;i<3;i++){
    const o=a[Math.floor((a.length-1)*i/2)]
    pulse(g,'S152',o,132,.30*damage,0,e=>{
     if(seen.has(e.uid))return false
     seen.add(e.uid);return true
    })
   }
   damage*=.70
  }else if(has(r,'S153')&&r.en.filter(e=>alive(e)&&distance(e,p)<=radius).length===1)damage*=1.25
  else if(has(r,'S154')){damage*=.85;radius*=1.25}
  return {radius,damage}
 }
 H.afterParty=(g,ev)=>{
  const r=g.r
  if(!has(r,'S104'))return 0
  const a=r.bad.filter(b=>b.life>0).sort((a,b)=>distance(a,r.p)-distance(b,r.p)).slice(0,3)
  for(const b of a)b.life=0
  r.bad=r.bad.filter(b=>b.life>0)
  ev.removed=a.length;ev.cleared=a.map(point)
  emit(r,'extra','S104',r.p,a.length,'erase')
  return 2
 }
 H.counter=g=>{
  const r=g.r,f=r.plus16.field
  if(has(r,'S53')&&r.clock>=f.counterAt&&r.p.hp>0){
   f.counterAt=r.clock+3;pulse(g,'S53',r.p,160,19+3*r.wave)
  }
 }
 H.pickup=r=>{
  if(has(r,'S54')&&(r.plus16.picked=(r.plus16.picked||0)+1)%8===0){
   r.plus16.field.magnetUntil=r.clock+1
   emit(r,'extra','S54',r.p,1,'magnet')
  }
 }
 function rope(g,dt,dx,dy,d){
  const r=g.r,f=r.plus16.field,p=r.p
  if(d<.01)f.streak=0
  else{
   if(!f.streak||dx/d*f.dx+dy/d*f.dy<.93){f.dx=dx/d;f.dy=dy/d;f.streak=0}
   f.streak+=dt
   if(f.streak+1e-8>=1&&r.clock>=f.lineAt){
    f.line={x:p.x-f.dx*85,y:p.y-f.dy*85,a:Math.atan2(f.dy,f.dx),until:r.clock+1.8}
    f.lineAt=r.clock+3;f.streak=0
    emit(r,'extra','S52',f.line,1,'line',{angle:f.line.a,half:132,duration:1.8})
   }
  }
  const l=f.line
  if(!l||r.clock>=l.until)return
  const u=Math.cos(l.a),v=Math.sin(l.a)
  for(const e of r.en)if(alive(e)&&e.id<20){
   const x=e.x-l.x,y=e.y-l.y
   if(Math.abs(x*u+y*v)<e.r+14&&Math.abs(y*u-x*v)<e.r+132)e.slow=Math.max(e.slow,.95)
  }
 }
 H.step=(g,dt)=>{
  const r=g.r,s=r.plus16,f=s.field,p=r.p
  const dx=p.x-f.last.x,dy=p.y-f.last.y,d=Math.hypot(dx,dy)
  f.last.x=p.x;f.last.y=p.y
  if(d>0){
   if(has(r,'S51'))f.quick=Math.min(220,f.quick+d)
   if(s.evolution==='E02')f.walk=Math.min(160,f.walk+d)
   if(!f.trail.length||distance(f.trail.at(-1),p)>=36){
    f.trail.push(point(p));if(f.trail.length>8)f.trail.shift()
   }
  }
  if(has(r,'S52'))rope(g,dt,dx,dy,d)
  if(f.magnetUntil>r.clock){
   const dir=axis(r,r.mx||r.my?Math.atan2(r.my,r.mx):(p.dir<0?Math.PI:0))
   for(const o of r.drops)if(!o.chest&&!o.taken&&distance(o,p)<=490&&dir(o).along>0)o.magnet=true
  }
  if(f.bursts.length&&r.clock>=f.bursts[0].end)f.bursts.shift()
  for(let i=0;i<f.jobs.length;){
   const a=f.jobs[i]
   if(a.at>r.clock+1e-8){i++;continue}
   f.jobs.splice(i,1)
   if(a.id==='S101'){
    if(r.plus11.feverCount===a.cast){
     D.offbeat16(g,a.power)
     emit(r,'extra','S101',p,1,'offbeat',{cast:a.cast})
    }
   }else pulse(g,a.id,a,a.radius,a.damage,a.stun)
  }
  if(s.night)H.tour.step(g)
 }
})(typeof TalRoad==='undefined'?require('../plus11/road.js'):TalRoad)
