// 탈판 v1.6.0-p1 — 전조(등불·안전통로·금줄)·등불도깨비(30)·진화/기예 연출 렌더러
;(function(){
 'use strict'
 let cursor=0,lastRunId=null,fx=[],banners=[]

 function syncRun(r){
  const rid=r?.plus16?.runId||null
  if(rid!==lastRunId){
   lastRunId=rid
   cursor=r?.plus16?.seq||0
   fx=[];banners=[]
  }
 }

 function pushFx(item){
  if(fx.length>=48)fx.shift()
  fx.push(item)
 }

 function consumeEvents(r){
  const T=window.Tal16
  if(!T||!r||!r.plus16)return
  syncRun(r)
  const evs=T.eventsAfter(r,cursor)
  for(const ev of evs){
   if(ev.seq>cursor)cursor=ev.seq
   if(ev.type==='evolution'){
    pushFx({k:'ring',x:ev.x||r.p.x,y:ev.y||r.p.y,r0:18,r1:170,life:.45,max:.45,col:'#ffbe2e',lw:5})
    banners.push({txt:({E01:'돈벼락!',E05:'장승전!',E02:'산군베기!',E04:'사물놀이!',C01:'일격!',C02:'잔상!',L01:'갈기!',L02:'포효!'})[ev.source]||'진화!',col:'#ffcf54',life:1.1,max:1.1})
   }else if(ev.type==='extra'){
    const rad=ev.radius||150
    if(ev.style==='relay'&&ev.from&&Array.isArray(ev.targets)){
     for(const tg of ev.targets)pushFx({k:'line',x1:ev.from.x,y1:ev.from.y,x2:tg.x,y2:tg.y,life:.28,max:.28,col:'#ffd24d',lw:5})
    }else if(ev.style==='pulse'||ev.style==='roar'){
     pushFx({k:'ring',x:ev.x,y:ev.y,r0:20,r1:rad,life:.38,max:.38,col:ev.style==='roar'?'#ff6e3a':'#3ad8b8',lw:4.5})
    }else if(ev.style==='return'||ev.style==='pierce'){
     pushFx({k:'ring',x:ev.x,y:ev.y,r0:10,r1:78,life:.26,max:.26,col:'#ffdf6b',lw:3})
    }
   }else if(ev.type==='boss'){
    const txt=ev.style==='enter'?'등불도깨비 등장!':ev.style==='defeated'?'등불도깨비 처치!':'등불도깨비 퇴각!'
    banners.push({txt,col:ev.style==='defeated'?'#64f2c9':'#ff7e52',life:1.8,max:1.8})
    pushFx({k:'ring',x:ev.x||r.p.x,y:ev.y||r.p.y,r0:26,r1:260,life:.55,max:.55,col:'#ff7a45',lw:6})
   }else if(ev.type==='lane'){
    pushFx({k:'ring',x:ev.x,y:ev.y,r0:22,r1:190,life:.42,max:.42,col:'#39e2c4',lw:4})
   }
  }
 }

 function drawLanternBoss(c,e,t){
  const x=e.x,y=e.y,s=e.r*2.4,bob=Math.sin(t*4.5)*6
  c.save();c.translate(x,y+bob)
  // 붉은 그림자 & 오라
  c.fillStyle='rgba(255,122,48,0.22)';c.beginPath();c.arc(0,0,e.r*1.55,0,Math.PI*2);c.fill()
  c.fillStyle='rgba(40,18,12,0.34)';c.beginPath();c.ellipse(0,e.r*.95,e.r*1.05,e.r*.32,0,0,Math.PI*2);c.fill()
  // 회전하는 세 개의 도깨비 등불
  for(let i=0;i<3;i++){
   const ang=t*2.1+i*(Math.PI*2/3),lx=Math.cos(ang)*e.r*1.18,ly=Math.sin(ang)*e.r*0.72
   c.fillStyle='#ff8a2b';c.beginPath();c.arc(lx,ly,10,0,Math.PI*2);c.fill()
   c.fillStyle='#fff3a8';c.beginPath();c.arc(lx,ly,5.5,0,Math.PI*2);c.fill()
   c.strokeStyle='#5c2010';c.lineWidth=2;c.stroke()
  }
  // 등불 몸통 (민화 주홍/황금)
  const grad=c.createRadialGradient(-8,-10,6,0,0,e.r*1.05)
  grad.addColorStop(0,'#ffe07a');grad.addColorStop(.52,'#f26a26');grad.addColorStop(1,'#8c1f14')
  c.fillStyle=grad;c.beginPath();c.ellipse(0,0,e.r*.98,e.r*1.08,0,0,Math.PI*2);c.fill()
  c.strokeStyle='#3d160b';c.lineWidth=4;c.stroke()
  // 등불 갈비살
  c.strokeStyle='rgba(66,22,10,0.45)';c.lineWidth=2
  c.beginPath();c.ellipse(0,0,e.r*.46,e.r*1.06,0,0,Math.PI*2);c.stroke()
  // 뿔
  c.fillStyle='#ffd47a';c.strokeStyle='#3d160b';c.lineWidth=2.5
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(side*16,-e.r*.82);c.lineTo(side*28,-e.r*1.36);c.lineTo(side*6,-e.r*.96);c.closePath();c.fill();c.stroke()
  }
  // 눈 & 웃는 입
  c.fillStyle='#fffbe0'
  c.beginPath();c.ellipse(-15,-6,9,11,-.15,0,Math.PI*2);c.fill()
  c.beginPath();c.ellipse(15,-6,9,11,.15,0,Math.PI*2);c.fill()
  c.fillStyle='#2a0e08'
  c.beginPath();c.arc(-14,-5,4.2,0,Math.PI*2);c.fill()
  c.beginPath();c.arc(14,-5,4.2,0,Math.PI*2);c.fill()
  c.strokeStyle='#2a0e08';c.lineWidth=3.5;c.beginPath();c.arc(0,8,16,.15,Math.PI-.15);c.stroke()
  // 갓/꼭지
  c.fillStyle='#3d1e12';c.fillRect(-18,-e.r*1.08,36,9)
  c.restore()
  if(e.stun>0){
   c.save();c.strokeStyle='#ffe266';c.lineWidth=3;c.setLineDash([7,6])
   c.beginPath();c.arc(x,y,e.r*1.3,t*4,t*4+Math.PI*2);c.stroke();c.restore()
  }
  if(e.curse>0){
   c.save();c.strokeStyle='#b65ad9';c.lineWidth=3
   c.beginPath();c.arc(x,y,e.r*1.42,0,Math.PI*2);c.stroke();c.restore()
  }
 }

 function drawWorld(c,r,dt){
  const T=window.Tal16
  if(!T||!r||r.mode!=='fight')return
  consumeEvents(r)
  const t=r.clock||0
  const tells=T.telegraphs(r)||[]
  for(const m of tells){
   if(m.shape==='lane'){
    c.save();c.translate(m.x,m.y);c.rotate(m.angle||0)
    const hw=m.half||284,hh=m.width||74
    c.fillStyle='rgba(36,204,176,0.22)';c.fillRect(-hw,-hh,hw*2,hh*2)
    c.strokeStyle='rgba(116,255,228,0.88)';c.lineWidth=3.5;c.setLineDash([16,10])
    c.strokeRect(-hw,-hh,hw*2,hh*2);c.setLineDash([])
    c.restore()
   }else if(m.shape==='line'){
    c.save();c.translate(m.x,m.y);c.rotate(m.angle||0)
    c.strokeStyle='rgba(255,212,72,0.85)';c.lineWidth=6
    c.beginPath();c.moveTo(-132,0);c.lineTo(132,0);c.stroke()
    c.strokeStyle='rgba(196,42,24,0.88)';c.lineWidth=2;c.setLineDash([10,8])
    c.beginPath();c.moveTo(-132,0);c.lineTo(132,0);c.stroke();c.setLineDash([])
    c.restore()
   }else if(m.shape==='lamp'){
    const pr=m.duration>0?Math.max(0,Math.min(1,1-(m.left||0)/m.duration)):0
    const rad=m.radius||53
    c.save();c.translate(m.x,m.y)
    // 외곽 예고 원
    c.fillStyle=m.real?'rgba(255,204,64,0.22)':'rgba(182,110,255,0.16)'
    c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.fill()
    c.strokeStyle=m.real?'#ffe366':'rgba(218,176,255,0.72)';c.lineWidth=m.real?4:2.5
    c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.stroke()
    // 카운트다운 아크
    if(m.count>0){
     c.strokeStyle='#ff6b35';c.lineWidth=4.5
     c.beginPath();c.arc(0,0,rad+7,-Math.PI/2,-Math.PI/2+pr*Math.PI*2);c.stroke()
     // 발사 방향 화살표
     const ang=m.angle||0
     c.save();c.rotate(ang)
     c.strokeStyle='rgba(255,140,66,0.75)';c.lineWidth=3
     c.beginPath();c.moveTo(rad-4,0);c.lineTo(rad+34,0);c.stroke()
     c.fillStyle='#ff8c42';c.beginPath();c.moveTo(rad+44,0);c.lineTo(rad+30,-8);c.lineTo(rad+30,8);c.closePath();c.fill()
     c.restore()
    }
    // 등불 본체 + 진짜 등불만 위로 솟는 황금 불꽃!
    c.fillStyle=m.real?'#ffbe2e':'#9e5bd9';c.beginPath();c.arc(0,0,16,0,Math.PI*2);c.fill()
    c.strokeStyle='#3d180b';c.lineWidth=2.5;c.stroke()
    if(m.real){
     for(let j=0;j<3;j++){
      const fy=-24-(((t*46+j*17)%34)),fx=Math.sin(t*7+j*2)*10
      const fa=1-(-fy-24)/34
      c.fillStyle=`rgba(255,232,102,${Math.max(.15,fa).toFixed(2)})`
      c.beginPath();c.moveTo(fx,fy-10);c.lineTo(fx-6,fy+4);c.lineTo(fx+6,fy+4);c.closePath();c.fill()
     }
    }else{
     c.fillStyle='rgba(255,255,255,0.6)';c.beginPath();c.arc(-4,-4,3.5,0,Math.PI*2);c.fill()
    }
    c.restore()
   }
  }
  // fx 링 & 연쇄선
  fx=fx.filter(f=>{f.life-=dt;return f.life>0})
  for(const f of fx){
   const pr=1-f.life/f.max
   c.save();c.globalAlpha=Math.max(0,(1-pr)*.9)
   if(f.k==='ring'){
    c.strokeStyle=f.col;c.lineWidth=Math.max(1.5,f.lw*(1-pr*.65))
    c.beginPath();c.arc(f.x,f.y,f.r0+(f.r1-f.r0)*Math.sqrt(pr),0,Math.PI*2);c.stroke()
   }else if(f.k==='line'){
    c.strokeStyle=f.col;c.lineWidth=Math.max(1.5,f.lw*(1-pr*.5))
    c.beginPath();c.moveTo(f.x1,f.y1);c.lineTo(f.x2,f.y2);c.stroke()
   }
   c.restore()
  }
 }

 function drawScreen(c,w,h,dt){
  if(!banners.length)return
  banners=banners.filter(b=>{b.life-=dt;return b.life>0})
  const b=banners[banners.length-1];if(!b)return
  const a=Math.min(1,b.life*2.4,(b.max-b.life)*8+.25)
  c.save();c.globalAlpha=a
  c.font='900 18px TalSans,sans-serif';c.textAlign='center';c.textBaseline='middle'
  const tw=c.measureText(b.txt).width+34,bx=w/2-tw/2,by=w<=760?118:136
  c.fillStyle='rgba(48,20,10,0.88)';c.beginPath();c.roundRect?c.roundRect(bx,by,tw,34,17):c.rect(bx,by,tw,34);c.fill()
  c.strokeStyle=b.col;c.lineWidth=2.5;c.stroke()
  c.fillStyle='#fff9e2';c.fillText(b.txt,w/2,by+17.5)
  c.restore()
 }

 window.Tal16Render={drawWorld,drawScreen,drawLanternBoss,reset(){cursor=0;lastRunId=null;fx=[];banners=[]}}
})()
