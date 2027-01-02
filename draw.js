'use strict';
class Stage {
 constructor(canvas,game){
  this.el=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.g=game;this.tex={};this.glowTex=new Map()
  this.images=Promise.all(Object.entries({yard:1,original:3,masks:6,foes:6,arms:8,goods:10}).map(async ([name,cols])=>{
   let im=new Image();im.src='art/'+name+'.webp'+(name==='original'?'?v=1.0.5':'');await im.decode()
   this.tex[name]={im,cols,k:im.width/cols}
  }));this.extraYards={};this.lastZone='';this.zoneBanner=0
  for(const k of ['bamboo','night','snow']){
   const im=new Image();im.src='art/yard-'+k+'.webp?v=1.2.1'
   im.decode().then(()=>{this.extraYards[k]=im}).catch(()=>{})
  }
  this.resize()
 }
 resize(){
  const w=this.w=innerWidth,h=this.h=innerHeight,d=this.d=Math.min(devicePixelRatio||1,2)
  this.el.width=Math.round(w*d);this.el.height=Math.round(h*d)
  this.z=Math.max(w/2360,h/1760,Math.min(w/545,h/800,1.2))
  const cam=this.g.cam;cam.w=w/this.z;cam.h=h/this.z
  this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality='medium'
 }
 sprite(name,id,x,y,size,rot=0,flip=1,h=size){
  const c=this.ctx,t=this.tex[name];if(!t)return
  const k=t.k;c.save();c.translate(x,y);if(rot)c.rotate(rot);if(flip<0)c.scale(-1,1)
  c.drawImage(t.im,id%t.cols*k,Math.floor(id/t.cols)*k,k,k,-size/2,-h/2,size,h);c.restore()
 }
 face(id,x,y,s,a,f,h){this.sprite(id<6?'original':'masks',id<6?id:id-6,x,y,s,a,f,h)}
 disc(x,y,w,h,color,border,l=2){
  let c=this.ctx;c.beginPath();c.ellipse(x,y,w,h,0,0,6.284)
  if(color){c.fillStyle=color;c.fill()}if(border){c.lineWidth=l;c.strokeStyle=border;c.stroke()}
 }
 glow(x,y,rad,color){
  // 매 프레임 그라디언트를 새로 만들지 않고 색상별 256px 도장을 한 번만 그려 재사용한다.
  let t=this.glowTex.get(color)
  if(!t){
   const S=256;t=document.createElement('canvas');t.width=t.height=S
   const g=t.getContext('2d'),rg=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);rg.addColorStop(0,color);rg.addColorStop(1,color.slice(0,7)+'00')
   g.fillStyle=rg;g.fillRect(0,0,S,S);this.glowTex.set(color,t)
  }
  this.ctx.drawImage(t,x-rad,y-rad,rad*2,rad*2)
 }
 star(x,y,sz,a=0,col='#fffad5',n=4){
  const c=this.ctx;c.save();c.translate(x,y);c.rotate(a);c.beginPath()
  for(let i=0;i<2*n;i++){
   let z=i*Math.PI/n,r=i%2?sz*.26:sz*(i%4===0?1:.84)
   c.lineTo(Math.cos(z)*r,Math.sin(z)*r)
  }
  c.closePath();c.strokeStyle='#e78a29';c.lineWidth=1.6;c.stroke();c.fillStyle=col;c.fill();c.restore()
 }
 label(str,x,y,sz,fill='#fff9e4',stroke='#442411'){
  const c=this.ctx;c.font='900 '+Math.round(sz)+'px TalSans, sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.lineWidth=sz*.25;c.lineJoin='round';c.strokeStyle=stroke==='#47230d'?'#361708':stroke;c.strokeText(str,x,y);c.fillStyle=fill;c.fillText(str,x,y)
 }
 arc(x,y,r,from,len,w,color){
  let c=this.ctx;c.save();c.translate(x,y);c.rotate(from);c.beginPath()
  for(let i=0;i<=22;i++){let z=i*len/22;c.lineTo(r*Math.cos(z),r*Math.sin(z))}
  for(let i=22;i>=0;i--){let z=i*len/22,d=r-w*Math.sin(i/22*Math.PI*.84)*i/22;c.lineTo(d*Math.cos(z),d*Math.sin(z))}
  c.closePath();c.fillStyle=color;c.fill();c.restore()
 }
 effect(f){
  const c=this.ctx,t=1-f.life/f.dur,k=1-(1-t)**3,s=f.size,x=f.x,y=f.y,r=s*(.14+.86*k)
  c.save();c.globalAlpha=Math.min(1,(1-t)*2.1)
  switch(f.type){
   case 'hit':case 'smash':
    this.glow(x,y,r*1.36,'#ffcb3ba8');this.star(x,y,r,-.3+t*.7,f.color,8);this.star(x,y,r*.55,t,'#ffffe8',5)
    for(let i=0;i<5;i++)this.star(x+Math.cos(i*1.25)*r*1.25,y+Math.sin(i*1.25)*r*1.25,r*.14,t)
    break
   case 'poof':
    for(let i=0;i<5;i++){
     let a=i*1.256,b=r*.34*(1-t*.7);this.disc(x+Math.cos(a)*r*.73,y+Math.sin(a)*r*.48,b,b*.82,'#ffefc9','#c78d4d',1.4)
    }break
   case 'chain':
    c.beginPath();c.moveTo(x,y)
    for(let i=1;i<7;i++)c.lineTo(x+(f.tx-x)*i/7+Math.sin(i*4)*6,y+(f.ty-y)*i/7+Math.cos(i*3)*8)
    c.lineTo(f.tx,f.ty);c.strokeStyle='#168981';c.lineWidth=7;c.stroke();c.lineWidth=3;c.strokeStyle='#fffbd0';c.stroke();break
   case 'slash':case 'spin':case 'stab':{
    let l=f.type==='spin'?6.28:f.type==='stab'?.41:2.84,a=f.a-l*.9+l*.38*t
    const col=f.color||'#ed711a'
    this.arc(x,y,s*.99,a,l,28,col+'99');this.arc(x,y,s,a,l,18,'#fffef0');this.arc(x,y,s*.88,a-.16,l,8,col)
    if(f.type==='stab'){c.translate(x,y);c.rotate(f.a);c.beginPath();c.moveTo(0,-5);c.lineTo(s*1.08,0);c.lineTo(0,5);c.fillStyle='#fffbe2';c.fill()}
    break}
   default:
    this.disc(x,y,r,r,null,'#fff8bd',6);this.disc(x,y,r*.96,r*.96,null,f.color,4)
    for(let i=0;i<8;i++){
     let a=i*.785+t*.54;this.arc(x,y,r*1.04,a,.68,14,f.color);this.star(x+Math.cos(a)*r,y+Math.sin(a)*r,8,a)
     if(f.type==='lotus'){c.save();c.translate(x,y);c.rotate(a);this.disc(r*.78,0,r*.18,17,i%2?'#22b8a4b3':'#f24c2fa8','#fff4c1',4);c.restore()}
    }
  }
  c.restore()
 }
 enemy(e,r){
  const c=this.ctx,t=r.clock,a=t*(e.dash>0?24:9)+e.phase,s=e.r*(e.id>=26?2.57:2.55),x=e.x,y=e.y,elite=e.id>=20
  if(e.born>0){
   this.disc(x,y,e.r*.87,e.r*.65,'#dd482947','#b4472e',2);this.label('!',x,y,30,'#ffdc6b','#af291c');return
  }
  if(e.tell>0){
   c.save();c.translate(x,y);c.rotate(e.aim)
   if(e.id===11)this.disc(0,0,108,108,'#f242282d','#cf3824',3)
   else{
    c.beginPath();c.moveTo(0,-19);c.lineTo(201,-19);c.lineTo(201,-34);c.lineTo(253,0);c.lineTo(201,34);c.lineTo(201,19);c.lineTo(0,19);c.closePath()
    c.fillStyle='#ed402e55';c.fill();c.strokeStyle='#d03120';c.lineWidth=2.5;c.stroke()
   }
   c.restore();this.label('!',x,y-s*.6,36,'#ffef93','#b9271e')
  }
  this.disc(x,y+s*.38,s*.37,s*.108,'#7b411f52')
  if(e.id===30&&window.Tal16Render?.drawLanternBoss){
   window.Tal16Render.drawLanternBoss(c,e,t);return
  }
  if(elite)this.glow(x,y,s*.77,e.id>=26?'#ff4a2a90':'#ffbc33b0')
  if(e.curse>0)this.disc(x,y,s*.5,s*.5,null,'#a94ebf',2.4)
  let bounce=Math.abs(Math.sin(a))*(e.id===9?19:e.stun>0?0:5)
  let flip=[3,5,7,15,16,17].includes(e.id)?(r.p.x<x?1:-1):(r.p.x>x?1:-1)
  c.save()
  if(e.flash>.03)c.globalAlpha=.76
  this.sprite('foes',e.id,x,y-bounce,s*(1+Math.min(.06,e.flash)),e.dash>0?.24*flip:Math.sin(a)*.066,flip,s*(1+.026*Math.sin(a)))
  c.restore()
  if(e.fire>0)this.sprite('goods',51,x+e.r*.65,y+e.r*.5,e.r)
  if(e.stun||e.slow||e.charm)this.sprite('goods',e.charm?76:e.stun?95:97,x,y-s*.5,25,t)
  if(elite&&e.id<26||e.hp<e.max*.66&&e.id<20){
   let w=s*.61;c.fillStyle='#4b2818';c.fillRect(x-w/2-1,y+s*.51,w+2,6)
   c.fillStyle=elite?'#ffae11':'#ef4925';c.fillRect(x-w/2,y+s*.51+1,w*e.hp/e.max,4)
  }
 }
 resetClones(){this.clones=[];this.cloneHead=null;this.lastDraw=0}
 cloneAim(r,p){
  if(p.move&&Math.abs(r.mx||0)+Math.abs(r.my||0)>.1)return Math.atan2(r.my,r.mx)
  let best=null,bd=1e9
  for(let e of r.en){if(e.dead||e.born>0)continue;let dx=e.x-p.x,dy=e.y-p.y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=e}}
  if(best)return Math.atan2(best.y-p.y,best.x-p.x)
  return p.dir<0?Math.PI:0
 }
 actor(r,dt=1/60){
  const c=this.ctx,p=r.p,t=r.clock,n=r.arms.length,x=p.x,y=p.y
  let bob=Math.abs(Math.sin(t*10))*7*p.move
  // 본체 그림자 — 금빛·아이보리 피격 판정 링은 분신 아래 본체 바로 밑에 크게 그린다.
  this.disc(x,y+38,41,12,'#5c2f1466')
  this.glow(x,y,104,'#fffabec0')
  if(p.move)for(let i=0;i<3;i++){
   let f=(t*2.4+i*.33)%1,h=9*(1-f)
   this.disc(x-r.mx*(24+f*48)+Math.sin(i*4)*10,y+32-r.my*50*f,h,h*.72,'#fff6daaf')
  }
  if(r.ward>0||r.id===10&&p.hp<=r.s.hp*.4)this.disc(x,y,59,59,'#fff4b72a',r.ward?'#31beba':'#f4462a',4)
  if(!this.clones)this.clones=[]
  const step=Math.min(.05,Math.max(.0015,dt))
  let want=this.cloneAim(r,p)
  if(this.cloneHead==null)this.cloneHead=want
  else{let dff=((want-this.cloneHead+Math.PI*3)%(Math.PI*2))-Math.PI;this.cloneHead+=dff*(1-Math.exp(-step*7.5))}
  const head=this.cloneHead,back=head+Math.PI
  const spread=n<=2?.88:n===3?1.12:n>=5?2.05:Math.min(2.05,1.05+.22*n)
  const targets=[]
  for(let i=0;i<n;i++){
   let a=n===1?back+.9:back+(i/(n-1)-.5)*2*spread
   let rr=n===1?56:n<=3?64+n*3:78
   if(n>=4&&i%2===1)rr=62
   targets.push({x:x+Math.cos(a)*rr,y:y+Math.sin(a)*rr,a,rr})
  }
  if(this.clones.length!==n){
   const old=this.clones
   this.clones=targets.map((tg,i)=>old[i]&&!old[i].init?old[i]:{x:tg.x,y:tg.y,vx:0,vy:0,init:true})
  }
  for(let i=0;i<n;i++){
   const cl=this.clones[i],tg=targets[i]
   if(cl.init){cl.x=tg.x;cl.y=tg.y;cl.vx=0;cl.vy=0;cl.init=false}
   else{
    cl.vx+=(tg.x-cl.x)*120*step;cl.vy+=(tg.y-cl.y)*120*step
    const e=Math.exp(-16*step);cl.vx*=e;cl.vy*=e
    cl.x+=cl.vx*step;cl.y+=cl.vy*step
   }
  }
  // 분신별 반동·그림자 선계산
  for(let i=0;i<n;i++){
   const w=r.arms[i],cl=this.clones[i],melee=TP.weapons[w.id].melee
   const pr=Math.max(0,Math.min(1,(w.pulse||0)/.23)),ang=w.angle||0
   const kick=pr>0?Math.sin(pr*Math.PI/2)*(melee?14:10):0
   cl._vx=cl.x+Math.cos(ang)*kick;cl._vy=cl.y+Math.sin(ang)*kick;cl._pr=pr;cl._kick=kick;cl._ang=ang;cl._a=targets[i].a;cl._rr=targets[i].rr
   this.disc(cl._vx,cl._vy+30,25,7,'#4b2a1640')
  }
  // 분신 — 본체 탈 스프라이트 복제(56% 불투명도) + 옥빛 반투명 테두리
  for(let i=0;i<n;i++){
   const cl=this.clones[i],cx=cl._vx,cy=cl._vy,ph=Math.sin(t*7+i*1.7)*1.5
   c.save();c.globalAlpha=.5;this.disc(cx,cy-4,39,41,null,'#7de8d8',2);c.restore()
   c.save();c.globalAlpha=.56
   this.face(r.id,cx,cy-5+ph,74,Math.sin(t*7+i*1.3)*.06*p.move,p.dir,74+ph*.5)
   c.restore()
  }
  // 본체 발밑 피격 판정 링 — 분신 위에 또렷하게 그려 어디가 진짜 몸인지 단번에 보이게 한다.
  c.save();c.globalAlpha=.42+.22*Math.sin(t*5);this.disc(x,y+38,57,17,null,'#fffbe0',2.5);c.restore()
  this.disc(x,y+38,52,15,null,'#4d210dc4',7)
  this.disc(x,y+38,52,15,null,'#ffd05a',4.5)
  this.disc(x,y+38,47,13,null,'#fffbe2',2.5)
  // 본체 — 무적 시간에도 흐려지지 않는 100% 진한 불투명도
  c.save()
  this.face(r.id,x,y-6-bob,100,Math.sin(t*10)*p.move*.096,p.dir,100+Math.sin(t*4)*2);c.restore()
  // 각 분신이 한 자루씩 든 무기 — 발동 순간 조준 방향으로 툭 튀어나갔다 돌아온다.
  for(let i=0;i<n;i++){
   const w=r.arms[i],cl=this.clones[i],melee=TP.weapons[w.id].melee
   const pr=cl._pr,kick=cl._kick,ang=cl._ang,cx=cl._vx,cy=cl._vy
   const oa=cl._a||ang,hold=18+kick*.18,u=cx+Math.cos(oa)*hold,v=cy+Math.sin(oa)*hold
   if(pr>.02){
    c.save();c.globalAlpha=.24*pr
    this.sprite('arms',w.id,u-Math.cos(ang)*(kick*1.2+3),v-Math.sin(ang)*(kick*1.2+3),42,melee?ang+.78-pr*.94:ang*.3)
    c.restore()
   }
   this.glow(u,v,29+pr*12,['#fff8bfdd','#6affbce6','#63e5ffdf','#ffbe25ff'][w.t])
   if(w.t>0)this.disc(u,v,21,21,null,['','#159976','#4179c6','#d97916'][w.t],2)
   this.sprite('arms',w.id,u,v,43+pr*5,melee?(pr?ang+.78-pr*.94:Math.sin(t*4+i)*.12):Math.sin(t*3+i)*.1+pr*.24)
   if(pr>.05){
    const wd=TP.weapons[w.id],fam=wd.f,isPeach=wd.name&&wd.name.includes('복숭아')
    const sx=u+Math.cos(ang)*(melee?24:16),sy=v+Math.sin(ang)*(melee?24:16)
    c.save();c.globalAlpha=Math.min(.92,pr*1.15)
    if(isPeach){
     // 복숭아나무가지: 맑은 분홍 꽃잎 2장 + 은은한 홍매 호
     this.arc(u,v,30+pr*10,ang-.7,1.4,5,'rgba(244,132,162,0.75)')
     for(let k=0;k<2;k++){
      const pa=ang+(k===0?-.32:.36),pd=20+pr*(20+k*7)
      c.save();c.translate(u+Math.cos(pa)*pd,v+Math.sin(pa)*pd);c.rotate(pa+t*3+k)
      c.fillStyle=k===0?'#ffb7cc':'#f4729b';c.beginPath();c.ellipse(0,0,6.5,3.6,0,0,Math.PI*2);c.fill();c.restore()
     }
    }else if(fam===3){
     // 풍물: 단정한 금빛·비취 음파 링 1겹
     this.disc(sx,sy,10+pr*20,10+pr*20,null,'rgba(245,196,72,0.82)',2.6)
     this.disc(sx,sy,5+pr*10,5+pr*10,null,'rgba(45,190,165,0.6)',1.8)
    }else if(fam===2){
     // 신기: 보라·옥빛 부적 잔광 + 마름모 한 점
     this.arc(u,v,28+pr*8,ang-.55,1.1,4.5,'rgba(162,102,226,0.72)')
     this.star(sx,sy,7+pr*5,ang,'#d8b4fe',4)
    }else if(fam===4){
     // 도구: 황토·먹빛 절제된 십자 섬광
     this.star(sx,sy,6+pr*6,0,'#f5c45a',4)
     this.disc(sx,sy,3+pr*3,3+pr*3,'#fff3cc')
    }else if(!melee){
     // 일반 원거리: 얇고 날렵한 청록 바람 선
     c.strokeStyle='rgba(86,214,204,0.82)';c.lineWidth=2.6;c.lineCap='round'
     c.beginPath();c.moveTo(u+Math.cos(ang)*8,v+Math.sin(ang)*8);c.lineTo(sx+Math.cos(ang)*(10+pr*8),sy+Math.sin(ang)*(10+pr*8));c.stroke()
    }else{
     // 일반 근접(병장기): 날렵한 백은·주홍 초승달 호
     this.arc(u,v,30+pr*9,ang-.65,1.3,5,'rgba(255,244,204,0.85)')
     this.arc(u,v,27+pr*9,ang-.5,1.0,2.5,'rgba(232,104,54,0.65)')
    }
    c.restore()
   }
  }
 }
 draw(stick){
  let c=this.ctx,g=this.g,r=g.r,cam=g.cam,z=this.z,p=r.p,t=r.clock
  if(!this.tex.yard){
   c.setTransform(this.d,0,0,this.d,0,0)
   c.fillStyle='#f3e3c3';c.fillRect(0,0,this.w,this.h)
   c.font='800 16px TalSans, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#5c2f14'
   c.fillText('마당 여는 중…',this.w/2,this.h/2)
   return
  }
  let now=performance.now(),dt=this.lastDraw?Math.min(.05,Math.max(.0015,(now-this.lastDraw)/1000)):1/60
  this.lastDraw=now
  let shake=g.b.shake&&r.shake>0?r.shake*18:0
  let wt=now/1000
  const forced=window.__talpanMap
  const wv=r.wave||1
  const reg16=r.plus16?.region
  const zoneKey=(forced&&forced!=='auto')?forced:(reg16||(wv<=5?'yard':wv<=10?'bamboo':wv<=15?'night':'snow'))
  const zoneMeta={
   yard:{im:this.tex.yard.im,bg:'#eaba77',ring:'rgba(118,62,24,0.16)',dash:'rgba(255,239,190,0.22)',name:'장터 마당'},
   bamboo:{im:this.extraYards.bamboo||this.tex.yard.im,bg:'#dfa462',ring:'rgba(76,94,38,0.18)',dash:'rgba(255,228,162,0.26)',name:'노을 대나무숲'},
   night:{im:this.extraYards.night||this.tex.yard.im,bg:'#4a586d',ring:'rgba(255,204,112,0.18)',dash:'rgba(182,212,255,0.22)',name:'밤 도깨비 야시장'},
   snow:{im:this.extraYards.snow||this.tex.yard.im,bg:'#cad2d4',ring:'rgba(148,54,48,0.14)',dash:'rgba(255,255,255,0.42)',name:'설경 궁궐 뜰'}
  }[zoneKey]||this.tex.yard
  if(this.lastZone!==zoneKey){this.lastZone=zoneKey;this.zoneBanner=2.2}
  else if(this.zoneBanner>0)this.zoneBanner=Math.max(0,this.zoneBanner-dt)
  c.setTransform(this.d,0,0,this.d,0,0);c.fillStyle=zoneMeta.bg;c.fillRect(0,0,this.w,this.h)
  c.save();c.translate(this.w/2+shake*Math.sin(wt*94),this.h/2+shake*Math.sin(wt*74));c.scale(z,z);c.translate(-cam.x,-cam.y)
  c.drawImage(zoneMeta.im,0,0,2600,1950)
  // 마당 바닥 디테일: 중앙 원형 마당 터와 테마별 흩날리는 꽃잎·대나무잎·반딧불·눈송이
  c.save()
  c.strokeStyle=zoneMeta.ring;c.lineWidth=8;c.beginPath();c.ellipse(1300,975,460,340,0,0,Math.PI*2);c.stroke()
  c.strokeStyle=zoneMeta.dash;c.lineWidth=3;c.setLineDash([22,18]);c.beginPath();c.ellipse(1300,975,424,312,0,0,Math.PI*2);c.stroke();c.setLineDash([])
  c.restore()
  c.save()
  const pCount=zoneKey==='snow'?26:18
  for(let i=0;i<pCount;i++){
   let spx=zoneKey==='night'?(9+i%4*3):zoneKey==='snow'?(10+i%5*4):(14+i%5*5)
   let spy=zoneKey==='night'?(Math.sin(wt*1.2+i)*18):(zoneKey==='snow'?(26+i%4*8):(9+i%4*4))
   let px=(i*373+wt*spx)%2600
   let py=(i*257+wt*spy+Math.sin(wt*.8+i)*(zoneKey==='snow'?18:26)+19500)%1950
   if(Math.abs(px-cam.x)>cam.w/2+40||Math.abs(py-cam.y)>cam.h/2+40)continue
   c.save();c.translate(px,py);c.rotate(wt*(.7+i%3*.3)+i)
   if(zoneKey==='bamboo'){
    c.fillStyle=i%3===0?'rgba(104,152,68,0.68)':i%3===1?'rgba(232,162,76,0.66)':'rgba(255,228,158,0.58)'
    c.beginPath();c.ellipse(0,0,i%3===0?10:6,i%3===0?3:3.5,0,0,Math.PI*2);c.fill()
   }else if(zoneKey==='night'){
    const pulse=.45+.45*Math.sin(wt*3.1+i*1.7)
    c.fillStyle=i%3===0?`rgba(255,222,126,${pulse.toFixed(2)})`:i%3===1?`rgba(255,174,88,${(pulse*.85).toFixed(2)})`:`rgba(164,218,255,${(pulse*.72).toFixed(2)})`
    c.beginPath();c.arc(0,0,i%3===0?4.2:3,0,Math.PI*2);c.fill()
   }else if(zoneKey==='snow'){
    c.fillStyle=i%5===0?'rgba(218,62,56,0.72)':'rgba(255,255,255,0.82)'
    c.beginPath();c.ellipse(0,0,i%5===0?6.5:4.2,i%5===0?4.2:4.2,0,0,Math.PI*2);c.fill()
   }else{
    c.fillStyle=i%3===0?'rgba(255,212,202,0.72)':i%3===1?'rgba(255,244,186,0.62)':'rgba(232,148,86,0.48)'
    c.beginPath();c.ellipse(0,0,i%3===0?7:5,i%3===0?4:3,0,0,Math.PI*2);c.fill()
   }
   c.restore()
  }
  c.restore()
  let visible=o=>Math.abs(o.x-cam.x)<cam.w/2+135&&Math.abs(o.y-cam.y)<cam.h/2+130
  for(let d of r.drops)if(visible(d)){
   let b=t*4+d.x*.2
   this.disc(d.x,d.y+9,11,4,'#75422155')
   this.sprite('foes',d.chest?29:28,d.x,d.y+Math.sin(b)*2,d.chest?54:29,Math.sin(b)*.28)
   if(Math.sin(b)>.32)this.star(d.x+9,d.y-10,7*Math.sin(b),t)
  }
  for(let a of r.tools)if(visible(a)){
   this.disc(a.x,a.y+18,22,8,'#65341a55');this.sprite('arms',a.id,a.x,a.y,57)
  }
  for(let e of r.en)if(visible(e))this.enemy(e,r)
  for(let f of g.fx)if(visible(f))this.effect(f)
  for(let q of r.shots)if(visible(q)){
   let tail=q.fx==='fire'?'#ed6629':q.fx==='curse'?'#8a48ac':'#fca12d'
   c.save();c.translate(q.x,q.y);c.rotate(q.a);c.beginPath();c.moveTo(-46,0);c.lineTo(0,-7);c.lineTo(1,7);c.fillStyle=tail+'a6';c.fill()
   this.disc(-5,0,11,5,'#fff5a8',tail,2);c.restore()
   let id=q.id===31||q.id===30||q.id===34||q.id===33?32:q.id===35?38:q.id
   this.sprite('arms',id,q.x,q.y,q.mode==='vortex'?68:q.mode==='toss'?43:26,q.a+.8+([25,29].includes(id)||q.mode==='toss'?q.age*15:0))
  }
  this.actor(r,dt)
  // 피해 숫자를 적탄보다 아래에 그려 탄막 시인성을 최우선으로 확보한다.
  for(let n of g.float){
   let age=(n.dur||.58)-n.life,s=n.pop?n.size*(1+.42*Math.max(0,1-age/.09)):n.size
   c.globalAlpha=Math.min(1,n.life*5.2);this.label(n.text,n.x,n.y,s,n.color)
  }c.globalAlpha=1
  const badRing=zoneKey==='night'?'#fff7d6':zoneKey==='snow'?'#1f120b':'#3d140c'
  const badOuter=zoneKey==='night'?'#ffdf7e':zoneKey==='snow'?'#fff8ea':'#fff3c4'
  for(let b of r.bad)if(visible(b)){
   this.disc(b.x,b.y,b.rad+3.2,b.rad+3.2,badOuter,badRing,zoneKey==='snow'?3.2:2.6)
   this.disc(b.x,b.y,b.rad,b.rad,b.water?(zoneKey==='night'?'#3ba8ff':'#1669c9'):(zoneKey==='snow'?'#d9142b':'#f0244a'))
   this.disc(b.x-b.rad*.27,b.y-b.rad*.34,b.rad*.38,b.rad*.35,'#fff')
  }
  // 신명(장단) 한판 피버 활성 시 캐릭터 주변 금빛/주홍 오라 + v1.5 박자 충격파
  if(r.plus11&&r.mode==='fight'){
   if(this._sinRun!==r){
    this._sinRun=r;this._sinSeen=r.plus11.feverBeatEvt?.seq||0
    this._sinWaves=[];this._sinFlash=0;this._sinFlashCol='255,212,92';this._sinBanner=0;this._sinLabel='신명 한판!';this._sinSub='';this._sinCol='#b0281a'
   }
   const sfxOn=!!(g.b&&g.b.sfx!==false)
   const styleCol={drum:'#2bb585',spirit:'#a855f7',blade:'#e85535',coin:'#f0a500'}
   const styleNm={drum:'풍물굿',spirit:'귀화 연쇄',blade:'칼춤',coin:'엽전 난사'}
   const playBeat=(ev)=>{
    if(!sfxOn||!window.AudioContext&&!window.webkitAudioContext)return
    try{
     const ctx=this._sinCtx||(this._sinCtx=(g.audio&&g.audio.context&&g.audio.context())||new (window.AudioContext||window.webkitAudioContext)())
     if(ctx.state==='suspended')return
     const now=ctx.currentTime
     const drum=(at,f0,f1,dur,vol)=>{
      const o=ctx.createOscillator(),gn=ctx.createGain()
      o.type='triangle';o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+dur)
      gn.gain.setValueAtTime(0.0001,at);gn.gain.linearRampToValueAtTime(vol,at+0.008);gn.gain.exponentialRampToValueAtTime(0.0001,at+dur)
      o.connect(gn);gn.connect(ctx.destination);o.start(at);o.stop(at+dur+0.02)
     }
     const gong=(at,f0,dur,vol)=>{
      const o=ctx.createOscillator(),gn=ctx.createGain()
      o.type='sine';o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f0*0.97,at+dur)
      gn.gain.setValueAtTime(0.0001,at);gn.gain.linearRampToValueAtTime(vol,at+0.01);gn.gain.exponentialRampToValueAtTime(0.0001,at+dur)
      o.connect(gn);gn.connect(ctx.destination);o.start(at);o.stop(at+dur+0.02)
     }
     if(ev.beat===0){drum(now,128,44,0.28,0.34);gong(now+0.02,520,0.42,0.13);if(ev.removed>0)gong(now+0.08,780,0.24,0.09)}
     else if(ev.beat===1){drum(now,115,54,0.19,0.26)}
     else if(ev.beat===2){drum(now,210,96,0.09,0.22);drum(now+0.095,290,120,0.14,0.24);gong(now+0.08,660,0.2,0.08)}
     else if(ev.beat===3){drum(now,98,42,0.24,0.32);gong(now+0.01,392,0.28,0.1)}
     else if(ev.beat===4){drum(now,180,92,0.07,0.2);drum(now+0.07,210,98,0.07,0.22);drum(now+0.14,240,104,0.07,0.24);drum(now+0.21,140,38,0.42,0.42);gong(now+0.21,587,0.65,0.18);gong(now+0.23,880,0.42,0.11)}
    }catch{}
   }
   for(const ev of r.plus11.feverBeatLog||[]){
    if(ev.seq<=this._sinSeen)continue
    this._sinSeen=ev.seq
    const wn=ev.weaponName||''
    const col=wn.includes('복숭아')?'#ff6f91':(styleCol[ev.style]||'#ff941c')
    const dur=ev.beat===4?0.80:ev.beat===0?0.68:0.50
    this._sinWaves.push({x:ev.x,y:ev.y,r0:ev.beat===0?42:30,r1:Math.min(540,ev.radius||280),life:dur,max:dur,col,lw:ev.beat===4?15:ev.beat===0?12:7})
    if(ev.beat===0||ev.beat===4){
     this._sinWaves.push({x:ev.x,y:ev.y,r0:16,r1:Math.min(390,(ev.radius||280)*0.72),life:dur*0.78,max:dur*0.78,col:'#fff2a6',lw:ev.beat===4?9:6})
    }
    if(Array.isArray(ev.cleared)){
     for(const pt of ev.cleared.slice(0,12))this._sinWaves.push({x:pt.x,y:pt.y,r0:6,r1:52,life:0.36,max:0.36,col:'#fff3a8',lw:4.5})
    }
    this._sinFlash=ev.beat===4?0.42:ev.beat===0?0.34:ev.beat===2?0.22:0.16
    this._sinFlashCol=wn.includes('복숭아')?'255,118,152':ev.beat===4?'255,88,44':ev.beat===2?'255,214,102':'255,190,64'
    this._sinBanner=ev.beat===4?1.45:ev.beat===0?1.05:0.78
    this._sinLabel=ev.beat===0?(wn?`신명 · ${wn}!`:'신명 한판!'):ev.beat===1?'덩! 일제 폭주!':ev.beat===2?(wn?`기덕! ${wn} 폭주`:'기덕! '+(styleNm[ev.style]||'')):ev.beat===3?'쿵! 흡인·폭주':(wn?`더러러러! ${wn}`:'더러러러!')
    this._sinSub=ev.beat===0&&ev.removed>0?`적탄 ${ev.removed}발 소거!`:ev.beat===4?(ev.coins>0?`엽전 ${ev.coins}개 비!`:''):''
    this._sinCol=ev.beat===4?'#c8231a':ev.beat===2?col:'#a82a18'
    playBeat(ev)
   }
   this._sinWaves=(this._sinWaves||[]).filter(w=>{w.life-=dt;return w.life>0})
   for(const w of this._sinWaves){
    const pr=1-w.life/w.max,rad=w.r0+(w.r1-w.r0)*Math.sqrt(pr)
    c.save();c.globalAlpha=Math.max(0,(1-pr)*0.82);c.strokeStyle=w.col;c.lineWidth=Math.max(1.5,w.lw*(1-pr*0.7))
    c.beginPath();c.arc(w.x,w.y,rad,0,Math.PI*2);c.stroke();c.restore()
   }
   if(r.plus11.fever>0){
    const pf=.5+.5*Math.sin(t*14)
    c.save();c.strokeStyle=`rgba(255,204,72,${(.45+.35*pf).toFixed(2)})`;c.lineWidth=3+pf*2
    c.beginPath();c.arc(r.p.x,r.p.y,30+pf*9,0,Math.PI*2);c.stroke();c.restore()
   }
  }
  let boss=r.en.find(e=>e.id>=26)
  if(boss&&(Math.abs(boss.x-cam.x)>cam.w*.5||Math.abs(boss.y-cam.y)>cam.h*.5)){
   let dx=boss.x-cam.x,dy=boss.y-cam.y,f=Math.min((cam.w/2-42)/Math.abs(dx),(cam.h/2-146)/Math.abs(dy))
   let x=cam.x+dx*f,y=cam.y+dy*f
   this.disc(x,y,29,29,'#fff1d5','#c13422',4);if(boss.id===30)this.label('등',x,y,20,'#ff6a2b','#3d160b');else this.sprite('foes',boss.id,x,y,51)
  }
  if(window.Tal16Render?.drawWorld)window.Tal16Render.drawWorld(c,r,dt)
  c.restore()
  if(window.Tal16Render?.drawScreen)window.Tal16Render.drawScreen(c,this.w,this.h,dt)
  if(r.plus11&&r.plus11.fever>0&&r.mode==='fight'){
   const pulse=.14+.09*Math.sin(t*12)
   const fg=c.createRadialGradient(this.w/2,this.h/2,Math.min(this.w,this.h)*.28,this.w/2,this.h/2,Math.max(this.w,this.h)*.62)
   fg.addColorStop(0,'rgba(255,196,64,0)');fg.addColorStop(1,`rgba(255,148,28,${pulse.toFixed(2)})`)
   c.fillStyle=fg;c.fillRect(0,0,this.w,this.h)
  }
  if(r.red>0){let h=c.createRadialGradient(this.w/2,this.h/2,0,this.w/2,this.h/2,Math.max(this.w,this.h)*.59)
   h.addColorStop(0,'#f5461a00');h.addColorStop(1,'rgba(230,50,10,'+r.red+')');c.fillStyle=h;c.fillRect(0,0,this.w,this.h)}
  if(this.zoneBanner>0&&r.mode==='fight'){
   const a=Math.min(1,this.zoneBanner*1.8,(2.2-this.zoneBanner)*6+.2)
   if(a>0.02){
    c.save();c.globalAlpha=a;const bw=164,bh=30,bx=this.w/2-bw/2,by=66
    c.fillStyle='rgba(44,24,14,0.76)';c.beginPath();c.roundRect?c.roundRect(bx,by,bw,bh,15):c.rect(bx,by,bw,bh);c.fill()
    c.strokeStyle='#ffd47a';c.lineWidth=1.5;c.stroke()
    c.font='800 13px TalSans, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff6d8'
    c.fillText(zoneMeta.name,this.w/2,by+bh/2+1);c.restore()
   }
  }
  if(this._sinFlash>0&&r.mode==='fight'){
   this._sinFlash=Math.max(0,this._sinFlash-dt)
   c.save();c.fillStyle=`rgba(${this._sinFlashCol||'255,212,92'},${(this._sinFlash*0.72).toFixed(3)})`;c.fillRect(0,0,this.w,this.h);c.restore()
  }
  // 신명(장단) 게이지 바 + 4박자 점 + v1.5 박자 배너
  if(r.plus11&&r.mode==='fight'){
   const x=r.plus11
   if(this._sinBanner>0)this._sinBanner=Math.max(0,this._sinBanner-dt)
   const act=(x.fever||0)>0,rdy=!act&&(x.sinmyeong||0)>=100,frac=Math.max(0,Math.min(1,act?x.fever/4:(x.sinmyeong||0)/100))
   const beat=act?(x.jangdan||0):0
   const pulse=rdy?.65+.35*Math.sin(t*10):1
   c.save()
   const beltEl=document.querySelector('.bottom')
   const beltRect=beltEl&&beltEl.getBoundingClientRect?beltEl.getBoundingClientRect():null
   const safeTop=(beltRect&&beltRect.height>0&&beltRect.top<this.h)?beltRect.top:(this.h-(this.w<=760?116:104))
   const gw=136,gh=8,gx=this.w/2-gw/2-16,gy=Math.max(96,Math.round(safeTop-24))
   c.fillStyle='rgba(36,20,12,0.72)';c.beginPath();c.roundRect?c.roundRect(gx-2,gy-2,gw+4,gh+4,6):c.rect(gx-2,gy-2,gw+4,gh+4);c.fill()
   c.fillStyle=act?'#ff6e30':rdy?`rgba(255,222,74,${pulse.toFixed(2)})`:'#f5bf42';c.beginPath();c.roundRect?c.roundRect(gx,gy,gw*frac,gh,4):c.rect(gx,gy,gw*frac,gh);c.fill()
   c.strokeStyle=act||rdy?'rgba(255,232,140,0.95)':'rgba(255,228,158,0.45)';c.lineWidth=1;c.strokeRect(gx-1,gy-1,gw+2,gh+2)
   c.font='800 10px TalSans, sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle=act||rdy?'#ffe58f':'rgba(255,246,216,0.9)'
   c.fillText(act?'신명!':rdy?'준비!':'신명',gx-32,gy+gh/2+.5)
   for(let bi=1;bi<=4;bi++){
    const bx=gx+gw+12+bi*11,by=gy+gh/2,on=beat>=bi
    c.beginPath();c.arc(bx,by,bi===4?4.2:3.2,0,Math.PI*2)
    c.fillStyle=on?(bi===4?'#ff5a36':'#ffd452'):'rgba(255,240,200,0.22)';c.fill()
    if(on){c.strokeStyle='#fff6d8';c.lineWidth=1;c.stroke()}
   }
   c.restore()
   if(this._sinBanner>0){
    const sa=Math.min(1,this._sinBanner*2.6)
    const label=this._sinLabel||'신명 한판!',sub=this._sinSub||''
    c.save();c.globalAlpha=sa;const bw=Math.max(138,label.length*15+36),bh=sub?42:30,bx=this.w/2-bw/2,by=132
    c.fillStyle=this._sinCol||'rgba(176,40,26,0.92)';c.beginPath();c.roundRect?c.roundRect(bx,by,bw,bh,15):c.rect(bx,by,bw,bh);c.fill()
    c.strokeStyle='#ffe285';c.lineWidth=2;c.stroke()
    c.font='900 15px TalSans, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff9e2'
    c.fillText(label,this.w/2,by+(sub?15:bh/2+1))
    if(sub){c.font='800 10.5px TalSans, sans-serif';c.fillStyle='#ffe9a8';c.fillText(sub,this.w/2,by+31)}
    c.restore()
   }
  }
  if(stick){this.disc(stick.x,stick.y,49,49,'#6b42262f','#fff2c9d0',3);this.disc(stick.x+stick.dx*44,stick.y+stick.dy*44,21,21,'#fff6daca','#75452788',2)}
 }
}
