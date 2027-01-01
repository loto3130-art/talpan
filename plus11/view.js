'use strict'
// 선택·도감·보상 화면과 무대 인스턴스에만 붙는다. 원본 대문, 소리, 무기 렌더러는 그대로 호출한다.
function TalUI11(api){
 const {game:g,stage,art:oldArt,state}=api
 const {D,ensure,init,have,ready,byKey,tasks,routes,diverse,stamps,maxRisk,riskText,tagName}=TalRoad
 const {masks:M,goods:I,weapons:W,families:F,enemies:E}=D
 const q=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>Array.from(p.querySelectorAll(s))
 const b=g.b,kind={m:'탈',i:'물건',w:'무기'},family={m:'m',i:'goods',w:'arms'}
 let s=ensure(b)
 // 이전 판에서 이미 고른 위험도는 이어하기와 재도전에 그대로 쓴다.
 if(state().temp&&!state().temp.plus11)s.legacy=Math.max(s.legacy,Math.min(5,state().temp.risk||0))
 const visible=id=>id<30||b.masks.includes(id)
 const shown=()=>M.filter(m=>visible(m.id))
 const openJob=z=>(z.mission||visible(z.src))&&(z.type!=='m'||visible(z.id))
 const sheetCount=()=>Math.ceil(shown().length/6)
 const art=(name,id)=>{
  if(name==='m'&&id>=30)return '<i aria-hidden="true" class="art new11" style="background-position:'+(id-30)*100+'% 0%"></i>'
  if(name==='goods'&&id>=100)return '<i aria-hidden="true" class="art gift11" style="background-position:'+(id%5)*25+'% '+Math.floor((id-100)/5)*25+'%"></i>'
  return oldArt(name,id)
 }
 const festival=TalFestival11(api,art,run=>{s=ensure(b);track=0;api.changed(run)})
 const img={}
 for(const k of ['specials','seals','charms']){
  const im=img[k]=new Image();im.src='plus11/'+k+'.webp'
 }
 const sprite=(key,id,x,y,size,angle=0,mirror=1,h=size)=>{
  const im=img[key],c=stage.ctx,n={specials:2,seals:4,charms:5}[key],w=im.naturalWidth/n
  if(!w)return
  c.save();c.translate(x,y);c.rotate(angle);c.scale(mirror<0?-1:1,1)
  c.drawImage(im,id%n*w,Math.floor(id/n)*w,w,w,-size/2,-h/2,size,h);c.restore()
 }
 const face=stage.face.bind(stage),actor=stage.actor.bind(stage)
 stage.face=function(id,x,y,size,rot,dir,h){
  if(id===30||id===31)return sprite('specials',id-30,x,y,size,rot,dir,h)
  return face(...arguments)
 }
 function warning(z,t){
  if(z.delay>0)return
  const c=stage.ctx,k=1-z.left/z.time,R=z.rad
  c.save();c.translate(z.x,z.y);c.rotate(z.a)
  if(z.kind==='bar'){
   c.fillStyle='#e531243e';c.fillRect(-355,-R,710,R*2)
   c.fillStyle='#e836245b';c.fillRect(-355,-R*k,710,2*R*k)
   for(let j=-3;j<=3;j++)if(j)sprite('seals',6,j*103,0,60,t*.38)
   c.lineWidth=7;c.strokeStyle='#b71f10';c.strokeRect(-355,-R,710,2*R)
   c.lineWidth=2;c.strokeStyle='#fff0b3';c.strokeRect(-355,-R,710,2*R)
  }else{
   c.globalAlpha=.52;sprite('seals',6,0,0,R*2.24,-.46*t)
   c.globalAlpha=.59;stage.sprite('foes',26,0,0,1.4*R)
   c.globalAlpha=1;stage.disc(0,0,R,R,'#7917632f','#8d134b',7)
   stage.disc(0,0,R,R,null,'#ffedaf',3)
   c.lineWidth=6;c.strokeStyle='#f94622';c.beginPath();c.arc(0,0,R,-Math.PI/2,Math.PI*(2*k-.5));c.stroke()
  }
  c.restore()
 }
 function bossHud(r,x){
  let hud=q('.hud')
  if(!hud)return
  let intro=q('.intro11',hud),tip=q('.tip11',hud)
  if(r.clock<2.18&&!intro){
   const id=r.wave===10?26:27
   if(!x.bossSaid){x.bossSaid=true;festival.say(r.id,'boss'+r.wave)}
   hud.insertAdjacentHTML('beforeend','<div class="intro11">'+art('foes',id)+'<span><small>'+r.wave+'마당 · '+(id===26?'그림자의 주인':'도깨비 왕')+'</small><b>'+E[id].name+'</b></span></div>')
  }else if(r.clock>=2.18&&intro)intro.remove()
  if(!tip){tip=document.createElement('div');tip.className='tip11';hud.append(tip)}
  const text=r.clock<x.until?x.call:''
  if(tip.textContent!==text)tip.textContent=text
 }
 stage.actor=function(r){
  const x=init(r),c=stage.ctx,t=r.clock,p=r.p
  if(r.wave===10||r.wave===20){bossHud(r,x);for(const z of x.zones)warning(z,t)}
  if(r.id===30)for(const f of x.bananas)sprite('charms',24,f.x,f.y+Math.cos(t*5)*4,45,.16)
  for(const a of x.clones){
   const u=t-a.t
   c.save();c.globalAlpha=Math.max(.1,.78-u*.72)
   stage.face(r.id,a.x,a.y-u*29,84,.08*Math.sin(t*15),p.dir)
   sprite('charms',0,a.x-7,a.y-u*29-32,43,-.2);sprite('seals',1,a.x,a.y+27-u*29,59);c.restore()
  }
  if(r.id===31&&x.shields){c.save();c.globalAlpha=.64;sprite('seals',5,p.x,p.y,139,t*.75);c.restore()}
  const out=actor(...arguments)
  if(x.zones.some(z=>z.delay<=0&&D.inZone11(p,z)))stage.label('!',p.x,p.y-76,39,'#fff2aa','#c52a1b')
  if(r.id===31||r.id===30){
   let d=q('.count11')
   if(!d&&q('.hud')){d=document.createElement('span');d.className='count11';q('.hud').append(d)}
   const info=r.id===30?'바나나 행운 +'+x.fruitLuck:'수호 '+x.shields+' / 2 · '+x.coins+'냥'
   if(d&&d.textContent!==info)d.textContent=info
  }
  return out
 }
 const btn=(cmd,txt,css='')=>'<button type="button" class="'+css+'" data-go="'+cmd+'">'+txt+'</button>'
 const mark=n=>'<span class="mark11">'+n+'</span>'
 const pretty=z=>kind[z.type]+' · '+z.obj.name
 const progress=z=>{
  if(have(b,z))return '해금 완료'
  if(ready(s,z))return '판 종료 시 빈 보상 칸에 지급'
  if(z.mission)return score12(z)
  return Math.min(z.wave,Math.max(...s.steps[z.src].slice(z.risk)))+' / '+z.wave+'마당'
 }
 function select(){
  api.select()
  let deck=q('#deck'),nav=q('.selection .nav'),pages=q('.selection .pages'),count=q('.selection .ribbon small')
  if(!deck||!pages)return
  const {selected,tab,risk}=state()
  if(nav&&!q('.journey11',nav))nav.insertAdjacentHTML('afterbegin',btn('road11','해금·도장','wood journey11'))
  if(count)count.textContent=b.masks.length+' / '+shown().length
  if(sheetCount()===6&&!q('[data-go="page 5"]',pages)){
   const node=q('[data-go="next"]',pages)
   const h='<button data-go="page 5" aria-label="특별 탈" class="'+(tab===5?'on':'')+'"><i></i></button>'
   if(node)node.insertAdjacentHTML('beforebegin',h);else pages.insertAdjacentHTML('beforeend',h)
  }
  if(tab===5){
   deck.classList.add('festival11')
   for(const w of all('.mask',deck)){
    const id=Number(w.dataset.go.split(' ')[1])
    if(!visible(id)){w.remove();continue}
    w.insertAdjacentHTML('afterbegin','<small class="celebrate11">'+(id===30?'특별 탈':'2027 정미년')+'</small>')
   }
  }
  for(const w of all('.mask',deck)){
   const id=+w.dataset.go.split(' ')[1],bits=s.stamps[id]
   if(bits)w.insertAdjacentHTML('beforeend',mark(bits.toString(2).split('1').length-1+' / 6'))
  }
  const req=byKey['m'+selected],line=q('.condition')
  if(req&&!have(b,req)&&line)line.title=progress(req)
  const start=q('[data-go="start"]')
  if(start&&risk>maxRisk(s)){start.disabled=true;start.textContent='위험도 잠김'}
  if(q('.ver'))q('.ver').textContent='TALPAN   v1.4.2'
  refreshQuestHud()
 }
 function movePage(i){
  const n=sheetCount(),index=(i+n)%n
  api.flip(index,shown()[index*6].id)
 }
 // 도전 미션 · 보상 ID가 같은 카드는 기존 해금도 그대로 인정한다.
 const filters12=['전체','빌드 퍼즐','능력','장비','전투','수집']
 let group12=0
 const counted12=n=>n.toLocaleString('ko-KR')
 function score12(z){
  const {goal,unit}=z.mission,n=s.missions12.progress[z.key]||0
  if(n<goal&&(have(b,z)||s.missions12.carried.includes(z.key)))return '이전 기록'
  return counted12(n)+' / '+counted12(goal)+unit
 }
 function board12(jobs,rb){
  const q=s.missions12,list=jobs.filter(z=>z.mission)
  const unlocked=list.filter(z=>have(b,z)).length,pending=list.filter(z=>!have(b,z)&&ready(s,z)).length
  const category=z=>({묘수:'빌드 퍼즐',생존:'전투'}[z.mission.group]||z.mission.group)
  const order=z=>q.pin===z.key?-1:have(b,z)?3:ready(s,z)?0:z.mission.group==='묘수'?1:2
  const filtered=list.filter(z=>!group12||category(z)===filters12[group12]).sort((a,b)=>order(a)-order(b))
  const hints={
   w9:'10마당이 끝날 때의 공격 속도 보너스를 확인해요.',
   i116:'남은 체력이 아닌 최대 체력을 확인해요.',
   w42:'첫 진열은 제외해요. 무료로 직접 새로고친 횟수는 포함해요.',
   w34:'등급은 달라도 돼요. 모든 칸의 무기 이름을 맞춰 보세요.',
   i111:'두 수치 중 하나만 0 이하여도 돼요.',
   i106:'가시, 철가시, 반사경, 해태의 반사탄, 사자의 피격 파동, 연소로 마지막 일격을 가하세요.',
   m19:'구매를 마친 뒤 다음 마당을 누르는 순간의 잔액이에요.',
   i115:'진입 체력부터 확인해요. 재생과 흡혈도 주의하세요. 마당 종료 보너스 회복은 제외해요.'
  }
  function tile(z){
   const m=z.mission,open=have(b,z),done=open||ready(s,z),focus=q.pin===z.key
   const pct=done?100:Math.floor((q.progress[z.key]||0)*100/m.goal)
   const status=open?'해금 완료':done?'달성 · 대기':focus?'우선 목표':'진행 중'
   return '<article class="quest12 '+(open?'done12':done?'waiting12':'')+(focus?' focus12':'')+'" data-quest="'+z.key+'">'+
    '<div class="name12"><span>'+category(z)+'</span><h3>'+m.title+'</h3><strong>'+status+'</strong></div>'+
    '<p>'+z.label+'</p><div class="track12"><div aria-hidden="true"><i style="width:'+pct+'%"></i></div><b>'+score12(z)+'</b></div>'+
    '<div class="prize12">'+art(family[z.type],z.id)+'<b>'+pretty(z)+'</b>'+
    (open?'':rb('pin12-'+z.key,focus?'지정 해제':'우선 지정',focus?'chosen12':''))+'</div>'+
    (focus&&hints[z.key]?'<p class="hint12">'+hints[z.key]+'</p>':'')+'</article>'
  }
  return '<div class="missions12"><div class="sum12"><b>해금 '+unlocked+' / '+list.length+'</b><span>달성 대기 '+pending+'개</span></div>'+
   '<div class="groups12">'+filters12.map((f,i)=>rb('filter12-'+i,f,group12===i?'on':'')).join('')+'</div>'+
   '<p class="rule12">누적은 여러 판에 걸쳐, 나머지는 최고 기록으로 표시해요.<br>판당 보상은 두 개예요. 우선 지정한 미션부터 빈칸에 받아요.</p>'+
   filtered.map(tile).join('')+'</div>'
 }
 let track=0,journeyTab='paths'
 function journey(tab=journeyTab){
  festival.silence()
  journeyTab=tab
  let box=q('#tpRoad11')
  if(!box){
   box=document.createElement('dialog');box.id='tpRoad11'
   document.body.append(box)
   box.addEventListener('close',()=>box.remove())
   box.addEventListener('click',e=>{
    const control=e.target.closest('[data-road]')
    if(!control){if(e.target===box)box.close();return}
    const key=control.dataset.road
    if(key==='close')return box.close()
    if(key.startsWith('filter12-')){
     group12=Number(key.slice(9));return journey('missions')
    }
    if(key.startsWith('pin12-')){
     const id=key.slice(6),z=byKey[id],m=s.missions12
     if(z&&openJob(z)&&!have(b,z)){
      m.pin=m.pin===id?'':id
      api.save();journey(journeyTab);refreshQuestHud()
      q('[data-quest="'+id+'"] button',box)?.focus({preventScroll:true})
     }
     return
    }
    if(key.startsWith('path')){track=+key.slice(4);journey('paths')}
    else if(key.startsWith('mask')){
     const i=+key.slice(4);box.close();movePage(Math.floor(i/6));go('mask '+i)
    }else journey(key)
   })
  }
  const rb=(k,txt,cls='')=>'<button type="button" data-road="'+k+'" class="'+cls+'">'+txt+'</button>'
  const masks=shown(),jobs=tasks.filter(openJob),bits=masks.map(m=>s.stamps[m.id])
  const head='<header>'+rb('close','×','exit11')+'<h2>탈판 두루마리</h2><p>보상 '+jobs.filter(z=>have(b,z)).length+' / '+jobs.length+'　·　도장 '+stamps({stamps:bits})+' / '+masks.length*6+'</p><div class="tab11">'+
   [['paths','해금 길'],['missions','도전 미션'],['stamp','완주 도장'],['sets','이중 계열']].map(([k,l])=>rb(k,l,k===tab?'on':'')).join('')+'</div></header>'
  const card=z=>{
   const open=have(b,z),focus=s.missions12.pin===z.key
   return '<div class="task11 '+(open?'done':'')+(focus?' focus12':'')+'" data-quest="'+z.key+'">'+art(family[z.type],z.id)+'<div><b>'+pretty(z)+'</b><p>'+z.label+'</p><small>'+(z.obj.trick|| (z.type==='w'?tagName(z.obj):z.type==='m'?z.obj.title:D.desc(z.obj.stats)))+'</small><div class="taskFoot14"><strong>'+progress(z)+'</strong>'+(open?'':rb('pin12-'+z.key,focus?'목표 해제':'목표로 삼기','pinBtn14'+(focus?' chosen12':'')))+'</div></div></div>'
  }
  let body=''
  if(tab==='missions')body=board12(jobs,rb)
  else if(tab==='paths'){
   const path=routes[track]||[30,31].filter(visible)
   body='<div class="lanes11">'+['양반','백정','처용','각시','방상시','말뚝이','특별'].slice(0,sheetCount()+1).map((n,i)=>rb('path'+i,n,track===i?'on':'')).join('')+'</div>'+
    '<div class="travel11">'+path.map(i=>rb('mask'+i,art('m',i)+'<small>'+M[i].name.replace('탈','')+'</small>',b.masks.includes(i)?'':'off')).join('')+'</div>'+
    '<p>한 판에 최대 두 가지 보상을 얻습니다. 조건을 더 채우면 다음 판에 이어서 받습니다.</p>'+
    jobs.filter(z=>!z.mission&&path.includes(z.src)).sort((a,c)=>Number(have(b,a))-Number(have(b,c))).map(card).join('')
  }else if(tab==='stamp'){
   body='<div class="unlocks11">'+[3,4,5].map(n=>'<p><b>위험도 '+n+'</b>　'+riskText[n]+'　'+(maxRisk(s)>=n?'열림':Math.min(n-2,diverse(s,n-1))+' / '+(n-2))+'</p>').join('')+'</div>'+
    '<b>위험도 0~2 완주　'+bits.reduce((n,k)=>n+(k&7).toString(2).split('1').length-1,0)+' / '+bits.length*3+'</b>'+
    '<p>도장은 완주한 위험도에만 찍힙니다. 탈을 누르면 선택 화면으로 돌아갑니다.</p><div class="stamp11"><strong>위험도</strong>'+
    [0,1,2,3,4,5].map(i=>'<strong>'+i+'</strong>').join('')+masks.map(m=>rb('mask'+m.id,art('m',m.id)+m.name)+[0,1,2,3,4,5].map(i=>'<i class="'+(s.stamps[m.id]&(1<<i)?'sealed11':'')+'">'+(s.stamps[m.id]&(1<<i)?'완':'·')+'</i>').join('')).join('')+'</div>'
  }else{
   body='<p>한 무기는 두 계열의 개수에 각각 1개로 들어갑니다. 같은 계열을 2~6개 모으면 단계가 오릅니다.</p>'+
    W.filter(w=>w.tags.length>1).map(w=>'<div class="task11">'+art('arms',w.id)+'<div><b>'+w.name+'</b><p>'+tagName(w)+'</p><strong>'+(s.weapons.includes(w.id)?'사용 가능':byKey['w'+w.id].label)+'</strong></div></div>').join('')
  }
  box.innerHTML='<section>'+head+'<div class="body11">'+body+'</div></section>'
  if(!box.open)box.showModal()
  box.scrollTop=0
 }
 function go(cmd){
  const [k,j]=cmd.split(' '),risk=state().risk,cap=maxRisk(s)
  if(k==='mask'&&!visible(+j))return
  if(k==='reset11')return festival.reset(j)
  if(['book','next','prev','page','road11','sound','bgm','home','leave','pause','guide','riskInfo','start','new','retry','resumeSave','mask'].includes(k))festival.silence()
  if(k==='road11'){track=Math.max(0,routes.findIndex(l=>l.includes(state().selected)));if(state().selected>=30)track=6;return journey('paths')}
  if(k==='riskUp'||k==='riskDown'){
   const i=k==='riskUp'?(risk+1)%(cap+1):(risk+cap)%(cap+1)
   return api.go('difficulty '+i)
  }
  if((k==='difficulty'&&+j>cap)||(['new','retry','start'].includes(k)&&risk>cap))return journey('stamp')
  const was=g.r,out=api.go(cmd)
  if(k==='mask')festival.pick(+j)
  if(['start','new','retry'].includes(k)&&g.r!==was&&g.r?.mode==='fight')festival.say(g.r.id,'start')
  if(k==='riskInfo'){
   for(let node of all('[data-go^="difficulty "]')){
    const d=+node.dataset.go.split(' ')[1]
    if(d>cap){node.disabled=true;node.textContent=d+' · '+riskText[d]}
   }
  }
  return out
 }
 function book(){
  api.book()
  festival.controls()
  const k=state().bookView
  if(k==='m')for(const node of all('.rec'))if(!visible(+node.dataset.go.split(' ')[1]))node.remove()
  if(k!=='w')return
  for(let node of all('.rec')){
   const id=+node.dataset.go.split(' ')[1]
   if(!s.weapons.includes(id)){node.classList.add('unseen11');node.querySelector('b').textContent+=' · 잠김'}
  }
 }
 const trick=it=>it?.trick?'<span class="skill11">'+it.trick+'</span>':''
 function record(id){
  if(state().bookView==='m'&&!visible(id))return
  api.record(id)
  const k=state().bookView,panel=q('.detail')
  if(!panel)return
  if(k==='w')panel.insertAdjacentHTML('beforeend','<div class="skill11">'+tagName(W[id])+'<br>'+(s.weapons.includes(id)?'사용 가능':byKey['w'+id].label)+'</div>')
  if(k==='i')panel.insertAdjacentHTML('beforeend',trick(I[id]))
  const req=byKey[k+id]
  if(req&&k!=='w'&&q(':scope > b',panel))q(':scope > b',panel).textContent=openJob(req)?req.label+' · '+progress(req):have(b,req)?'해금 완료':'아직 밝혀지지 않은 보상'
 }
 function formatItem(it){return api.formatItem(it)+trick(it)}
 function shop(){
  api.shop()
  festival.notify()
  for(const node of all('.offer .merch')){
   let o=g.r.offers[+node.dataset.go.split(' ')[1]]
   if(!o||o.sold)continue
   if(o.type==='w'&&W[o.id].tags.length===2)q('.tag',node).textContent=tagName(W[o.id])
   if(o.type==='i'&&I[o.id].trick){
    q('.tag',node).textContent='고유 · 재주'
    q('.stats',node).textContent=I[o.id].trick
   }
  }
 }
 function infoCard(o,...args){
  api.infoCard(o,...args)
  if(o.type==='w'&&W[o.id].tags.length===2){
   const w=W[o.id]
   q('.detail h2')?.insertAdjacentHTML('afterend','<div class="skill11">'+w.tags.map(f=>F[f].name+' ×'+g.r.set[f]).join(' ＋ ')+'<br>'+F[w.tags[1]].name+' 2개부터 '+D.desc(F[w.tags[1]].bonus)+'</div>')
  }
 }
 function inventory(sets){
  api.inventory(sets)
  if(!sets)all('.entry').forEach((node,i)=>{node.lastElementChild.insertAdjacentHTML('beforeend',trick(I[Object.keys(g.r.bag)[i]]))})
 }
 function reward(){
  api.reward()
  festival.notify()
  const x=init(g.r)
  if(x.earned.length)q('.rewardBox .subtitle')?.insertAdjacentHTML('afterend','<div class="award11">새로 해금　'+x.earned.map(key=>byKey[key].obj.name).join(' · ')+'</div>')
 }
 function ending(){
  api.ending()
  festival.notify()
  const r=g.r,x=init(r)
  if(r.mode==='win')q('.result h2')?.insertAdjacentHTML('afterend','<div class="award11">'+M[r.id].name+' · 위험도 '+r.risk+(x.stamp?' 새 도장!':' 재완주')+(x.newRisk?'　위험도 '+x.newRisk+' 개방':'')+'</div>')
  const lane=routes.find(row=>row.includes(r.id))||[30,31]
  const todo=tasks.filter(z=>openJob(z)&&!have(b,z)&&b.masks.includes(z.src)&&z.risk<=maxRisk(s))
  const next=todo.find(z=>z.src===r.id)||todo.find(z=>lane.includes(z.src))||todo[0]
  if(next)q('.result .actions')?.insertAdjacentHTML('beforebegin','<small class="next11">다음 목표　'+next.label+' → '+next.obj.name+'</small>')
 }
 let questFold=false
 function pinInfo(run){
  const key=s.missions12&&s.missions12.pin
  if(!key||!byKey[key])return null
  const z=byKey[key]
  if(have(b,z))return {title:pretty(z),current:'완료',goal:'해금됨',pct:100,status:'done',note:'해금 완료'}
  if(ready(s,z))return {title:pretty(z),current:'달성',goal:'대기',pct:100,status:'done',note:'판 종료 시 지급'}
  if(z.mission){
   const cur=s.missions12.progress[z.key]||0,goal=z.mission.goal||1
   const pct=Math.max(0,Math.min(100,Math.floor(cur*100/goal)))
   return {title:pretty(z),current:counted12(cur),goal:counted12(goal)+z.mission.unit,pct,status:cur>=goal?'done':'ok',note:z.mission.title}
  }
  const bestPrev=Math.max(...(s.steps[z.src]||[0]).slice(z.risk))
  const curLive=(run&&run.id===z.src&&run.risk>=z.risk)?run.wave:0
  const cur=Math.min(z.wave,Math.max(bestPrev,curLive))
  const pct=Math.max(0,Math.min(100,Math.floor(cur*100/z.wave)))
  return {title:pretty(z),current:cur,goal:z.wave+'마당',pct,status:cur>=z.wave?'done':'ok',note:z.label}
 }
 if(typeof window.__talpanPinStatus!=='function'){
  window.__talpanPinStatus=(run)=>pinInfo(run)
 }
 function refreshQuestHud(){
  const mode=document.body.dataset.mode
  let el=q('#questHud14')
  const info=pinInfo(g.r)
  if(!info||mode!=='fight'){
   if(el)el.remove()
   return
  }
  if(!el){
   el=document.createElement('button')
   el.type='button';el.id='questHud14'
   el.addEventListener('click',()=>{questFold=!questFold;refreshQuestHud()})
   document.body.append(el)
  }
  el.className='questHud14 '+(info.status||'ok')+(questFold?' fold':'')
  el.setAttribute('aria-label','해금 목표 '+(questFold?'펼치기':'접기'))
  if(questFold){
   el.innerHTML='<i>🎯</i><b>'+info.current+'/'+info.goal+'</b>'
  }else{
   el.innerHTML='<div class="qhTop"><i>🎯</i><b>'+info.title+'</b><span>'+info.current+' / '+info.goal+'</span></div>'+
    '<div class="qhBar"><em style="width:'+(info.pct??0)+'%"></em></div>'+
    (info.note?'<small>'+info.note+'</small>':'')
  }
 }
 setInterval(refreshQuestHud,500)
 return {art,select,movePage,formatItem,go,book,record,infoCard,shop,inventory,reward,ending}
}
