'use strict'
;(({wrap,init,D})=>{
 const tau=2*Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
 const spirit=(r,txt)=>{const x=init(r);x.call=txt;x.until=r.clock+1.3}
 // '처치'나 '피해' 등 기존 함수가 완료된 사건만 처리한다. 보상과 무적 판정을 재구현하지 않는다.
 wrap('collect',function(base,d){
  const r=this.r,x=init(r),b=r.bag,manual=r.mode==='fight'&&r.left>0&&!d.taken&&dist(r.p,d)<54
  const before=r.loot,out=base(d)
  if(d.chest){
   if(b[113]&&!x.box&&r.loot>before){x.box=true;r.loot++}
  }else if(manual){
   x.fresh++
   if(b[105]&&x.fresh%12===0)this.heal(4)
   if(b[112]&&x.fresh%20===0)for(let o of r.drops)if(!o.chest)o.magnet=true
  }
  return out
 })
 wrap('earn',function(base,...args){
  const r=this.r,old=r.earned,out=base(...args)
  if(r.id===31){
   const x=init(r);x.coins+=Math.max(0,r.earned-old)
   while(x.coins>=20){x.coins-=20;x.shields=Math.min(2,x.shields+1)}
  }
  return out
 })
 wrap('die',function(base,e){
  if(e.dead)return
  const r=this.r,x=init(r),b=r.bag,number=r.kills+1,round=r.roundKills+1
  const out=base(e)
  if(!e.dead)return out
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
  const r=this.r
  if(!dot&&e&&r.bag[102]&&e.id<20&&!e.dead&&e.born<=0){
   e.tally11=(e.tally11||0)+1
   if(e.tally11>=7){this.note(e,'명부!', '#ffe491',24);raw=Math.max(raw,e.hp*5+1)}
  }
  return base(e,raw,origin,fx,strength,dot)
 })
 // 기존 엔진이 이미 추첨한 치명타 여부를 넘겨받는다. 별도 난수 추첨 없음.
 D.crit11=function(g,e){
  const r=g.r,x=init(r)
  if(!r.bag[110]||r.clock<(x.ticks[110]||0))return
  let t=g.near(e,310,[e.uid]);if(!t)return
  x.ticks[110]=r.clock+1;g.effect('chain',e,0,'#fff',.2,0,t);g.hurt(t,25+2*r.wave,e,'',1,true)
 }
 wrap('hit',function(base,dmg,e,bullet=false){
  const r=this.r,p=r.p,b=r.bag,x=init(r)
  if(r.inv<=0&&p.hp>0&&r.id===31&&x.shields>0){
   x.shields--;r.inv=.82;this.note(p,'수호!','#fff29e',28)
   this.splash(p,192,20+r.wave*2.6,'push','#e33e20','lotus')
   return
  }
  const hits=r.hits,free=r.inv<=0&&!r.ward&&p.hp>0,out=base(dmg,e,bullet)
  if(r.hits>hits&&p.hp>0){
   if(b[120])this.spokes(8,9+r.wave*1.7,27)
   if(b[115]){
    let n=0
    for(const a of r.bad)if(a.life>0&&n++<6){
     a.life=0; a.x=-4000;a.y=-4000
     this.shot(p,a.a+Math.PI,a.dmg*3,32,'fire',540,'bolt',2)
    }
   }
  }else if(free&&r.inv>0&&r.hits===hits){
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
   x.revive=true;r.p.hp=Math.ceil(r.s.hp/2);r.inv=2.3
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
  const r=this.r,out=base(a,i)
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
  const turrets=b[119]?r.tools.filter(t=>t.wait<=dt&&D.weapons[t.id].mode!=='trap'):null
  const out=base(dt)
  if(projectiles)for(const q of projectiles)if(q.life<=0&&r.shots.length<170){
   this.shot(q,q.a+Math.PI,q.dmg*.35,25,'',308,'bolt')
   r.shots[r.shots.length-1].return11=true
  }
  if(turrets)for(const t of turrets)if(t.wait>dt&&(t.shots11=(t.shots11||0)+1)%3===0){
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
      x.fruitLuck+=2;r.bonus.luck=(r.bonus.luck||0)+2;g.refresh();g.note(p,'행운 +2','#ffe46d',23)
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
  const {x,y}=r.p
  if(r.bag[121]&&r.clock<6)for(const d of r.drops)if(!d.chest)d.magnet=true
  const out=base(dt,...args)
  if(r.mode==='fight'&&r.clock>0)tick(this,dt,dist(r.p,{x,y}))
  return out
 })
})(typeof TalRoad==='undefined'?require('./road.js'):TalRoad)

