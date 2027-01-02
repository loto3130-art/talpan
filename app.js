'use strict';
(()=>{
const $=id=>document.getElementById(id),root=$('ui'),layer=$('overlay'),canvas=$('yard')
const {masks:M,weapons:W,goods:I,families:F,enemies:E,risks:R,tier,scale,desc,upgrades:U}=TP
const shapes={
 book:'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2v15',
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 4q8 8 0 16',
 mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
 help:'M9 8a3.3 3.3 0 1 1 5 3q-2 1.2-2 3 M12 17v.4 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 pause:'M8 5v14 M16 5v14',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',next:'M5 5l7 7-7 7 M13 5l7 7-7 7',
 cross:'M5 5l14 14M5 19 19 5',ok:'M4 12l5 5 11-11',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
 open:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0 M12 14v3',
 roll:'M4 11a8 8 0 0 1 14-5l2 3 M20 4v5h-5 M20 13a8 8 0 0 1-14 5l-2-3 M4 20v-5h5',
 stat:'M5 20v-8m7 8V4m7 16V8',plus:'M12 5v14M5 12h14',minus:'M5 12h14',
 home:'M2 11l10-8 10 8 M5 9v12h14V9 M10 21v-7h4v7',sword:'M3 21l6-6 M4 12l8 8 M8 14L18 3h4v4L11 17',
 heart:'M12 21C10 19 2 14 2 8 2 2 9 1 12 6 15 1 22 2 22 8c0 6-8 11-10 13Z',
 gear:'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.2.6.7 1.05 1.35 1.1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z',
 music:'M9 18V5l11-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 musicOff:'M9 18V5l11-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M3 3l18 18',
}
function ico(key){return '<svg class="ico '+key+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[key]+'"/></svg>'}
function art(name,id){
 if(name==='m'){name=id<6?'original':'masks';if(id>=6)id-=6}
 const [n,m]={original:[3,2],masks:[6,4],foes:[6,5],arms:[8,6],goods:[10,10]}[name]
 return '<i aria-hidden="true" class="art '+name+'" style="background-size:'+100*n+'% '+100*m+'%;background-position:'+((id%n)*100/(n-1))+'% '+(Math.floor(id/n)*100/(m-1))+'%"></i>'
}
const coin=art('foes',28),btn=(key,txt,cl='',label='',disabled=false)=>'<button type="button" class="'+cl+'" data-go="'+key+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+(disabled?' disabled':'')+'>'+txt+'</button>'
const round=(key,icon,label,cl='')=>btn(key,ico(icon),'round '+cl,label)
const title=(s,small='')=>'<div class="ribbon"><span>'+s+'</span>'+(small?'<small>'+small+'</small>':'')+'</div>'
const ornate='<i class="orn"></i><i class="orn tr"></i><i class="orn bl"></i><i class="orn br"></i>'
const pad=v=>String(v).padStart(2,'0')
const enumN=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('')
let audio,bus,bgmBus,noiseBuf,times={},coinStreak=0,lastCoinAt=-9,lastBossWave=0,voiceDuck=false,paused=false,active=false,selected=0,risk=0,tab=0,bookView='m',page=0,stick=null,keys={},previous=0,acc=0,lastSave=0,temp=null,toastTimer,storageError=false
const sound={
 tap:[540,320,.055,.08],buy:[770,1340,.115,.09],sell:[1160,1740,.12,.09],merge:[680,1520,.26,.12],lock:[360,210,.07,.09],reroll:[620,420,.14,.08],hurt:[146,39,.21,.17],coin:[1280,1880,.065,.04],pop:[275,65,.09,.05],swipe:[420,77,.13,.055],fire:[660,222,.058,.031],level:[464,1530,.24,.08],begin:[170,42,.22,.13],boss:[110,82,.75,.18],chime:[980,1390,.17,.09],unlock:[390,1120,.22,.08],end:[236,60,.46,.12],win:[523,1046,.5,.13],loss:[185,55,.6,.14]
}
const sfxCd={coin:.052,pop:.065,swipe:.072,fire:.078,hurt:.11,tap:.04}
function getNoise(){
 if(noiseBuf||!audio)return noiseBuf
 let len=Math.max(1,(audio.sampleRate*.55)|0),buf=audio.createBuffer(1,len,audio.sampleRate),d=buf.getChannelData(0)
 for(let i=0;i<len;i++)d[i]=Math.random()*2-1
 noiseBuf=buf;return buf
}
function tone(f1,f2,dur,vol,type='sine',delay=0,dest=bus){
 let t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(Math.max(24,f1),t)
 if(f2!==f1)o.frequency.exponentialRampToValueAtTime(Math.max(24,f2),t+dur)
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.008,dur*.15))
 g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.02)
}
function burst(f1,f2,dur,vol,q=1.2,delay=0,type='bandpass'){
 let buf=getNoise();if(!buf)return
 let t=audio.currentTime+delay,src=audio.createBufferSource(),fl=audio.createBiquadFilter(),g=audio.createGain()
 src.buffer=buf;fl.type=type;fl.Q.value=q
 fl.frequency.setValueAtTime(Math.max(60,f1),t)
 if(f2!==f1)fl.frequency.exponentialRampToValueAtTime(Math.max(60,f2),t+dur)
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.012,dur*.2))
 g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 src.connect(fl);fl.connect(g);g.connect(bus);src.start(t);src.stop(t+dur+.02)
}
function gongHit(base=110,dur=1.15,vol=.16,delay=0){
 tone(base,base*.97,dur,vol,'sine',delay)
 tone(base*1.51,base*1.48,dur*.82,vol*.48,'triangle',delay)
 tone(base*2.38,base*2.33,dur*.65,vol*.24,'sine',delay)
 tone(base*3.17,base*3.09,dur*.42,vol*.12,'sine',delay)
 burst(base*2.2,base*1.4,dur*.25,vol*.35,.9,delay)
}
function drumHit(f1=128,f2=46,dur=.24,vol=.26,delay=0){
 tone(f1,f2,dur,vol,'sine',delay)
 tone(f1*1.42,f2*1.2,dur*.52,vol*.38,'triangle',delay)
 burst(950,260,.045,vol*.28,1.3,delay)
}
function audioOn(){
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   bus=audio.createGain();bus.gain.value=.72;bus.connect(audio.destination)
   bgmBus=audio.createGain();bgmBus.gain.value=1;bgmBus.connect(audio.destination)
   if(typeof bgmBindNodes==='function')bgmBindNodes()
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{}
}
function play(id,arg){
 if(!game.b.sound||!audio||audio.state!=='running')return
 if(id==='end')id=arg?'win':'loss'
 if(!sound[id])return
 let now=audio.currentTime,cd=sfxCd[id]??.055
 if(now-(times[id]??-2)<cd)return;times[id]=now
 let jitter=1+(Math.random()-.5)*.08
 switch(id){
 case 'tap':
  tone(640*jitter,360,.042,.085,'triangle')
  burst(1650,900,.028,.055,2.2)
  break
 case 'lock':
  tone(420*jitter,240,.06,.095,'triangle')
  tone(210,130,.07,.07,'sine',.035)
  burst(900,450,.035,.045,1.8)
  break
 case 'reroll':
  for(let i=0;i<3;i++)burst(1100+i*240,680,.038,.06,2.1,i*.042)
  tone(523,.99*523,.06,.045,'triangle',.02)
  tone(659,659,.07,.04,'triangle',.09)
  break
 case 'coin':{
  coinStreak=(now-lastCoinAt<.9)?Math.min(7,coinStreak+1):0;lastCoinAt=now
  let pitch=Math.pow(1.05946,coinStreak)*(1+(Math.random()-.5)*.02)
  tone(1320*pitch,1760*pitch,.075,.048,'sine')
  tone(2640*pitch,3130*pitch,.055,.022,'triangle',.008)
  break
 }
 case 'buy':
  tone(1318,1568,.085,.055,'sine')
  tone(784,784,.16,.075,'triangle',.025)
  tone(1174,1174,.2,.075,'sine',.075)
  burst(3200,2000,.04,.025,2.8,.01)
  break
 case 'sell':
  for(let i=0;i<2;i++){tone(1480*(1+i*.22),1960*(1+i*.15),.08,.05,'sine',i*.045);tone(2960*(1+i*.18),2600,.05,.02,'triangle',i*.045+.006)}
  tone(880,660,.11,.045,'triangle',.09)
  break
 case 'merge':
  burst(2400,700,.07,.13,1.5)
  tone(920,1840,.14,.095,'triangle')
  tone(1174,1174,.28,.09,'sine',.06)
  tone(1568,1568,.32,.075,'sine',.1)
  tone(2349,2349,.36,.04,'sine',.13)
  break
 case 'swipe':
  burst(620*jitter,180,.135,.072,1.15)
  tone(260*jitter,92,.1,.042,'triangle')
  break
 case 'fire':
  tone(740*jitter,280,.052,.038,'triangle')
  burst(2200*jitter,900,.042,.028,1.7)
  break
 case 'pop':
  drumHit(210*jitter,64,.09,.095)
  burst(1100,420,.048,.045,1.2)
  break
 case 'hurt':
  drumHit(142,36,.24,.28)
  burst(360,110,.14,.14,.8)
  break
 case 'level':{
  let notes=[523.25,587.33,659.25,783.99,1046.5]
  notes.forEach((f,i)=>tone(f,f,.26,.085,'triangle',i*.055))
  tone(1046.5,1046.5,.42,.06,'sine',.28)
  break
 }
 case 'chime':
  tone(880,880,.3,.085,'sine')
  tone(1318.5,1318.5,.34,.065,'sine',.05)
  tone(1760,1760,.4,.045,'triangle',.1)
  break
 case 'unlock':{
  let notes=[523.25,659.25,783.99,1046.5,1318.5]
  notes.forEach((f,i)=>tone(f,f,.32,.08,'triangle',i*.06))
  gongHit(220,.75,.07,.16)
  break
 }
 case 'begin':
  drumHit(168,68,.11,.16,0)
  drumHit(152,58,.11,.18,.11)
  drumHit(124,42,.3,.28,.23)
  break
 case 'boss':
  drumHit(112,38,.36,.32,0)
  gongHit(108,1.45,.17,.08)
  break
 case 'win':{
  let notes=[523.25,659.25,783.99,1046.5,1174.66,1567.98]
  notes.forEach((f,i)=>tone(f,f,.45,.085,'triangle',i*.075))
  gongHit(196,1.3,.1,.26)
  break
 }
 case 'loss':
  drumHit(116,38,.42,.28,0)
  tone(220,165,.5,.09,'triangle',.14)
  gongHit(82,1.35,.12,.22)
  break
 }
}
function read(key){try{return JSON.parse(localStorage.getItem('talpan1.'+key))}catch{return null}}
function save(){
 let r=game.r
 if(r&&['win','loss'].includes(r.mode))temp=null
 else if(r)temp=r
 try{localStorage.setItem('talpan1.book',JSON.stringify(game.b))
 if(temp)localStorage.setItem('talpan1.run',JSON.stringify(temp));else localStorage.removeItem('talpan1.run')}
 catch{if(!storageError){storageError=true;toast('저장 공간을 사용할 수 없습니다')}}
}
function toast(txt,ms=2150){clearTimeout(toastTimer);$('toast').textContent=txt;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),ms)}
function signal(id,arg){
 if(id==='begin'||id==='screen'||id==='end'){save();screen()}
 if(id==='begin'){
  let w=game.r?.wave||0
  if((w===10||w===20)&&lastBossWave!==w){lastBossWave=w;play('boss');return}
  if(w<10)lastBossWave=0
 }
 if(id==='unlock')toast(arg+' 해금!')
 play(id,arg)
}
const game=new Talpan({...Talpan.meta(),...read('book')},signal),stage=new Stage(canvas,game)
temp=read('run');if(temp){selected=temp.id;tab=selected/6|0;risk=temp.risk}
// 배경음: 선택·상점은 bgm-market, 일반 전투는 bgm-battle, 10·20마당 보스전은 bgm-boss.
// 동일 출처 환경에서는 Web Audio GainNode로 연결해 iOS Safari에서도 볼륨 페이드·성우 덕킹이 먹힌다.
const bossEl=new Audio('audio/bgm-boss.mp3');bossEl.preload='none'
const bgm={el:{market:$('bgmMarket'),battle:$('bgmBattle'),boss:bossEl},gain:{},bound:false,vol:{market:.34,battle:.39,boss:.42},v:{market:0,battle:0,boss:0},mode:null,ready:false,hidden:false}
for(let k in bgm.el){let a=bgm.el[k];if(a){a.loop=true;a.preload='none';try{a.volume=0}catch{}}}
function bgmBindNodes(){
 if(bgm.bound||!audio||!bgmBus||!location.protocol.startsWith('http'))return
 try{
  for(let k in bgm.el){
   let a=bgm.el[k];if(!a)continue
   let src=audio.createMediaElementSource(a),g=audio.createGain()
   g.gain.value=bgm.v[k]||0
   src.connect(g);g.connect(bgmBus)
   bgm.gain[k]=g
   try{a.volume=1}catch{}
  }
  bgm.bound=true
 }catch{bgm.bound=false}
}
function bgmWant(){
 if(!game.b.bgm||!bgm.ready||bgm.hidden)return null
 if(active&&game.r?.mode==='fight'){
  let w=game.r.wave||0
  if(w===10||w===20||game.r.foes?.some(f=>f.boss))return 'boss'
  return 'battle'
 }
 return 'market'
}
function bgmSync(){
 let want=bgmWant()
 if(want!==bgm.mode)bgm.mode=want
 if(!want)return
 let a=bgm.el[want];if(!a)return
 if(a.paused){try{let p=a.play();if(p&&p.catch)p.catch(()=>{})}catch{}}
}
function bgmTick(dt){
 let duck=voiceDuck?.38:1
 for(let k in bgm.el){
  let a=bgm.el[k];if(!a)continue
  let t=k===bgm.mode?bgm.vol[k]*duck:0,v=bgm.v[k]
  let spd=t>v?3.2:4.5
  if(v!==t){
   v+=(t-v)*Math.min(1,dt*spd)
   if(Math.abs(v-t)<.004)v=t
   bgm.v[k]=v
   if(bgm.bound&&bgm.gain[k])bgm.gain[k].gain.value=v
   else try{a.volume=v}catch{}
  }
  if(k!==bgm.mode&&v<=0&&!a.paused)a.pause()
 }
}
function bgmPause(){for(let k in bgm.el){let a=bgm.el[k];if(a&&!a.paused)a.pause()}bgm.mode=null}
window.__talpanVoiceDuck=on=>{voiceDuck=!!on}
function bgmUnlock(){if(!bgm.ready)bgm.ready=true;audioOn();bgmSync()}
addEventListener('pointerdown',bgmUnlock,{capture:true,passive:true})
addEventListener('keydown',bgmUnlock,{capture:true})
// 대문 첫 화면: 새로고침·재시작마다 대문을 지나 첫 제스처로 오디오 잠금을 푼다.
const gateEl=$('gate'),gateBgmBtn=$('gateBgm')
let gateOpen=false,gateDone=!gateEl
function unlockAudio(){audioOn()}
function gateDrum(){
 if(!game.b.sound||!audio)return
 try{
  let now=audio.currentTime
  // 둔탁한 북 '둥'
  let o=audio.createOscillator(),g=audio.createGain()
  o.type='sine';o.frequency.setValueAtTime(118,now);o.frequency.exponentialRampToValueAtTime(44,now+.24)
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.6,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+.34)
  o.connect(g);g.connect(bus);o.start(now);o.stop(now+.37)
  let t=audio.createOscillator(),tg=audio.createGain()
  t.type='triangle';t.frequency.setValueAtTime(168,now);t.frequency.exponentialRampToValueAtTime(58,now+.15)
  tg.gain.setValueAtTime(.0001,now);tg.gain.exponentialRampToValueAtTime(.22,now+.006);tg.gain.exponentialRampToValueAtTime(.0001,now+.19)
  t.connect(tg);tg.connect(bus);t.start(now);t.stop(now+.2)
  // 나무 문짝이 열리는 짧은 노이즈
  let len=Math.max(1,(audio.sampleRate*.42)|0),buf=audio.createBuffer(1,len,audio.sampleRate),d=buf.getChannelData(0)
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2)
  let n=audio.createBufferSource();n.buffer=buf
  let f=audio.createBiquadFilter();f.type='bandpass';f.Q.value=1.05;f.frequency.setValueAtTime(190,now+.03);f.frequency.exponentialRampToValueAtTime(1250,now+.42)
  let ng=audio.createGain();ng.gain.setValueAtTime(.0001,now);ng.gain.exponentialRampToValueAtTime(.34,now+.06);ng.gain.exponentialRampToValueAtTime(.0001,now+.44)
  n.connect(f);f.connect(ng);ng.connect(bus);n.start(now);n.stop(now+.46)
 }catch{}
}
function gateBgmFace(){
 if(!gateBgmBtn)return
 gateBgmBtn.innerHTML=ico(game.b.bgm?'music':'musicOff')
 let label='배경음 켜기 또는 끄기 · '+(game.b.bgm?'켜짐':'꺼짐')
 gateBgmBtn.setAttribute('aria-label',label);gateBgmBtn.title=label
}
function gateEnter(){
 if(gateOpen||!gateEl)return;gateOpen=true
 // 첫 탭/클릭 콜스택 안에서 동기적으로: 오디오 잠금 해제 + 북·문 효과음 + 배경음 즉시 재생
 unlockAudio()
 gateDrum()
 if(game.b.bgm){
  bgm.ready=true;bgm.hidden=false
  bgmSync()
  let a=bgm.el.market
  if(a&&a.paused){try{let p=a.play();if(p&&p.catch)p.catch(()=>{})}catch{}}
 }
 // 시각 연출: 대문이 문짝 중심에서 살짝 줌인하며 좌우로 갈라져 페이드아웃
 gateEl.classList.add('opening');gateEl.setAttribute('aria-hidden','true')
 let reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch{}
 setTimeout(()=>{gateDone=true;gateEl.remove();root.removeAttribute('inert');document.documentElement.dataset.gate='done'},reduce?220:720)
}
function gateBgmToggle(ev){
 ev.stopPropagation()
 unlockAudio();bgm.ready=true
 game.b.bgm=!game.b.bgm;save();bgmSync();gateBgmFace()
}
if(gateEl){
 gateBgmFace()
 gateEl.addEventListener('click',ev=>{if(ev.target.closest&&ev.target.closest('#gateBgm'))return;gateEnter()})
 gateBgmBtn.addEventListener('click',gateBgmToggle)
}else root.removeAttribute('inert')
function start(){
 if(window.Tal16UI){const ck=window.Tal16UI.planStart(game,selected,risk);if(ck&&!ck.ok){toast(ck.reason==='locked'?'잠긴 항목이 있어요':'시작 조건을 확인해 주세요');return}}
 Tutorial.beginRun(1);active=true;paused=false;close();if(window.Tal16Render)window.Tal16Render.reset();game.start(selected,risk)
}
function sign(good,txt){return '<div class="trait '+(good?'pro':'con')+'">'+ico(good?'plus':'minus')+'<span>'+txt+'</span></div>'}
function traits(m){return sign(true,m.good)+sign(true,m.skill)+sign(false,m.bad)}
function select(){
 let b=game.b,m=M[selected],opened=b.masks.includes(selected)
 const cards=M.slice(tab*6,tab*6+6).map(a=>{
  let ok=b.masks.includes(a.id),on=selected===a.id
  return btn('mask '+a.id,ornate+'<div class="portrait">'+art('m',a.id)+'</div><b>'+a.name+'</b>'+(on||!ok?'<em>'+ico(ok?'ok':'lock')+'</em>':''),'mask '+(on?'chosen ':'')+(ok?'':'sealed'),a.name+(ok?'':' · '+a.unlock[0]))
 }).join('')
 root.innerHTML='<section class="selection"><div class="nav">'+btn('book',ico('book')+'도감','wood')+round('guide','help','놀이 방법')+round('settings','gear','설정')+round('bgm',b.bgm?'music':'musicOff','배경음 켜기 또는 끄기 · '+(b.bgm?'켜짐':'꺼짐'))+round('sound',b.sound?'sound':'mute','효과음 켜기 또는 끄기 · '+(b.sound?'켜짐':'꺼짐'))+'</div>'+
 '<div class="menu"><div class="brand"><img alt="탈판" src="art/logo.webp"><div class="latin">TALPAN</div></div>'+
 title('탈 고르기',''+b.masks.length+' / 30')+
 '<div class="carousel">'+round('prev','left','이전 탈')+'<div class="deck" id="deck">'+cards+'</div>'+round('next','right','다음 탈')+'</div>'+
 '<div class="pages">'+round('prev','left','이전 탈','phone')+enumN(5,i=>btn('page '+i,'<i></i>',i===tab?'on':'',(i+1)+'쪽'))+round('next','right','다음 탈','phone')+'</div>'+
 '<div class="scroll bio"><div class="role"><span>'+m.title+'</span><h2>'+m.name+'</h2><div class="starters">'+(m.start.map(id=>'<span title="'+W[id].name+'">'+art('arms',id)+'</span>').join('')||'맨몸 전투')+'</div></div>'+
 '<div class="traits">'+traits(m)+(opened?'':'<div class="condition">'+ico('lock')+m.unlock[0]+'</div>')+'</div></div>'+
 '<div class="ready"><div class="danger">'+round('riskDown','left','위험도 낮추기')+btn('riskInfo','<small>위험도</small><b>'+risk+' · '+R[risk].name+'</b>','risk')+round('riskUp','right','위험도 높이기')+'</div>'+
 btn('start',opened?'한판 시작 '+ico('next'):ico('lock')+' 미해금','primary big','',!opened)+'</div>'+
 (temp?btn('resumeSave',ico('roll')+' '+M[temp.id].name+' · '+temp.wave+'마당 이어하기','resume wood'):'')+'</div>'+Tutorial.selectChip()+'<small class="ver">TALPAN &nbsp; v1.6.0-p1</small></section>'
}
function progressHTML(m){if(!m.unlock)return '기본 탈';let [t,k,n]=m.unlock;return t+' ('+Math.min(n,game.b[k]||0)+'/'+n+')'}
function belt(shop=false){
 let r=game.r,max=M[r.id].slots
 if(!max)return '<span class="lion">사자놀음 · 맨몸 전투</span>'
 return '<div class="belt '+(max>6?'eight':'')+'">'+enumN(max,i=>{
  let a=r.arms[i];if(!a)return '<span class="slot idle">'+ico('plus')+'</span>'
  let rm=rangeMeta(W[a.id])
  let inner='<i class="rangeDot '+rm.cls+'" aria-hidden="true">'+rm.short+'</i>'+art('arms',a.id)+'<small>'+tier[a.t]+'</small>'+(shop&&game.twin(a,i)>=0?'<em>합성</em>':'')
  let cls='slot tier'+a.t
  let lbl=W[a.id].name+' '+tier[a.t]+' · '+rm.label
  return shop?btn('arm '+i,inner,cls,lbl):'<span class="'+cls+'" title="'+lbl+'">'+inner+'</span>'
 })+'</div>'
}
function hud(){
 let r=game.r
 root.innerHTML='<div class="hud"><div class="vital"><div class="miniFace">'+art('m',r.id)+'</div><div class="bars"><div class="bar red"><i id="hp"></i><b id="hpt"></b></div><div class="bar jade"><i id="xp"></i></div><span id="level"></span></div></div>'+
 '<div class="time"><span>'+r.wave+' 마당 <small>/ 20</small></span><b id="sec"></b></div>'+
 '<div class="bank"><div class="fund">'+coin+'<b id="cash"></b></div>'+round('pause','pause','잠시 멈춤')+'</div>'+
 '<div id="boss" hidden><b></b><div class="bar red"><i></i></div></div><div id="prompt"></div><button id="sinBtn14" type="button" hidden data-go="sinmyeong">신명!<small>탭/Space</small></button>'+
 '<div class="bottom">'+belt()+'</div><div class="score">'+ico('sword')+'<span id="kills"></span></div><div class="radar"><span id="radarDots"></span><i id="pin"></i></div></div>'
 updateHUD()
}
function updateHUD(){
 let r=game.r,hp=Math.ceil(r.p.hp),s=r.s
 if(!$('hp'))return
 const set=(id,txt)=>{let el=$(id);if(el.textContent!==String(txt))el.textContent=txt}
 set('hpt',hp+' / '+s.hp);set('level','Lv. '+r.lv+(r.ups?'  ◆ '+r.ups:''));set('sec',r.over?'격퇴!':pad(Math.floor(Math.ceil(r.left)/60))+':'+pad(Math.ceil(r.left)%60));set('cash',r.money);set('kills',r.kills)
 $('hp').style.width=100*r.p.hp/s.hp+'%';$('xp').style.width=100*r.xp/r.need+'%'
 $('pin').style.left=r.p.x/26+'%';$('pin').style.top=r.p.y/19.5+'%'
 const rd=$('radarDots')
 if(rd&&(!updateHUD.rdAt||r.clock-updateHUD.rdAt>.11||r.clock<updateHUD.rdAt)){
  updateHUD.rdAt=r.clock
  let html='',cnt=0
  for(let d of r.drops){if(d.chest&&cnt<28){html+='<b class="rd chest" style="left:'+(d.x/26)+'%;top:'+(d.y/19.5)+'%"></b>';cnt++}}
  for(let e of r.en){if(e.dead||e.born>0)continue;if(e.id>=20||cnt<28){let cls=e.id>=26?'boss':e.id>=20?'elite':'foe';html+='<b class="rd '+cls+'" style="left:'+(e.x/26)+'%;top:'+(e.y/19.5)+'%"></b>';cnt++}}
  rd.innerHTML=html
 }
 let boss=r.en.find(e=>e.id>=20&&!e.dead)
 $('boss').hidden=!boss;if(boss){$('boss').firstChild.textContent=(boss.id>=26?'우두머리':'정예')+'  ·  '+E[boss.id].name;$('boss').querySelector('i').style.width=100*boss.hp/boss.max+'%'}
 const tipsyText=r.tipsy?'술주정 · '+r.tipsy+(r.drink?' ('+desc(r.drink)+')':''):''
 const tutOn=document.body.classList.contains('tut-on')
 set('prompt',Tutorial.suppressPrompt()?'':r.clock<5&&tipsyText?tipsyText:(!tutOn&&r.wave===1&&r.clock<3.6)?(matchMedia('(pointer:coarse)').matches?'화면을 끌어 이동':'WASD · 방향키로 이동')+'   /   자동 공격':r.over?'우두머리를 쓰러뜨리세요':'')
 const sb=$('sinBtn14');if(sb){const sx=r.plus11;sb.hidden=!(active&&r.mode==='fight'&&sx&&sx.sinmyeong>=100&&(sx.fever||0)<=0)}
}
function cash(x){return '<span class="cash">'+coin+x+'</span>'}
function tierName(t){return '<span class="grade tier'+t+'">'+tier[t]+'</span>'}
function windowBox(body,cls='',back='close'){
 layer.hidden=false
 layer.innerHTML='<section class="paper pop '+cls+'">'+(back?round(back,'cross','닫기','x'):'')+body+'</section>'
}
function close(){layer.hidden=true;layer.innerHTML=''}
function screen(){
 let r=game.r,phase=active?r?.mode:'menu'
 root.className=phase;document.body.dataset.mode=phase;root.scrollTop=0;close();resetInput()
 if(phase==='fight'){hud();stage.resetClones();stage.draw(null)}
 else if(phase==='shop'){if(!window.Tal16UI?.skillScreen(game,root))shop()}
 else if(phase==='level'||phase==='chest')reward()
 else if(phase==='win'||phase==='loss')ending()
 else select()
 bgmSync();Tutorial.screen(phase,active?game.r:null)
}

function weaponStats(w,t){
 return '피해 '+Math.round(game.damage(w,t))+' · '+(w.cd*(1-t*.055)/Math.max(.3,1+game.r.s.haste/100)).toFixed(2)+'초'
}
function formatItem(it){
 return desc(it.stats,game.r?.id===6?2:1)
}
function rangeMeta(w){
 if(w.f===4)return {cls:'tool',short:'도',label:'도구',stats:'도구 피해만 (근접·원거리 0%)'}
 if(w.melee){
  if(w.f===2)return {cls:'melee',short:'근',label:'근접+신기',stats:'근접 + 신기 피해'}
  if(w.f===3)return {cls:'melee',short:'근',label:'근접+풍물',stats:'근접 + 풍물 피해'}
  return {cls:'melee',short:'근',label:'근접',stats:'근접 피해'}
 }
 if(w.f===2)return {cls:'magic',short:'신',label:'원거리+신기',stats:'원거리 + 신기 피해'}
 if(w.f===3)return {cls:'magic',short:'풍',label:'원거리+풍물',stats:'원거리 + 풍물 피해'}
 return {cls:'ranged',short:'원',label:'원거리',stats:'원거리 피해'}
}
function rangeTag(w){const m=rangeMeta(w);return '<span class="rangeTag '+m.cls+'">'+m.label+'</span>'}
function pinHtml(preview){
 try{
  const fn=window.__talpanPinStatus
  if(typeof fn!=='function'||!game.r)return null
  return fn(game.r,preview||null)||null
 }catch{return null}
}
function offer(o,i){
 if(o.sold)return '<article class="offer sold"><div>판매 완료</div></article>'
 let arm=o.type==='w',v=arm?W[o.id]:I[o.id],r=game.r,hp=r.id===11,reason=game.canBuy(o)
 let full=arm&&r.arms.length>=M[r.id].slots&&game.twin(o)>=0
 let rm=arm?rangeMeta(v):null
 let kindBadge=arm?'<span class="offerKind '+rm.cls+'">'+rm.label+'</span>':''
 let text=arm?F[v.f].name+' · '+v.info:v.unique?'고유 · 1개 한정':'보유 '+(r.bag[o.id]||0)+' / '+v.limit
 let pin=pinHtml(o)
 let pinWarn=(pin&&pin.status==='warn')?'<span class="pinWarn" title="'+(pin.note||'')+'">⚠ 미션 주의</span>':(pin&&pin.status==='fail')?'<span class="pinWarn fail" title="'+(pin.note||'')+'">⚠ 조건 초과</span>':''
 let price=hp?'<span class="cash">'+ico('heart')+game.price(o)+'</span>':cash(game.price(o))
 return '<article class="paper offer tier'+o.t+(o.lock?' locked':'')+(arm?' isArm':'')+'">'+tierName(o.t)+kindBadge+round('lock '+i,o.lock?'lock':'open',o.lock?'잠금 해제':'다음 장터까지 잠금','padlock')+
 btn('details '+i,art(arm?'arms':'goods',v.id)+'<h3>'+v.name+'</h3><span class="tag">'+text+'</span><div class="stats">'+(arm?weaponStats(v,o.t):formatItem(v))+'</div>'+pinWarn,'merch',v.name+' 자세히')+
 btn('buy '+i,price+'<span>'+(reason|| (full?'합성 구매':'구매'))+'</span>','purchase '+(reason?'cant':''),v.name+' '+(reason||'구매'))+'</article>'
}
function shop(){
 let r=game.r,m=M[r.id],free=game.rollCost()===0
 let sets=r.set.map((n,i)=>n>=2?'<span>'+F[i].name+' ×'+n+'</span>':'').join('')
 let pin=pinHtml(null)
 let pinBar=pin?'<div class="pinBanner '+pin.status+'"><b>도전 · '+pin.title+'</b><span>'+pin.current+' / '+pin.goal+(pin.note?' · '+pin.note:'')+'</span></div>':''
 root.innerHTML='<section class="stall"><div class="shopbar">'+round('leave','home','저장 후 탈 선택')+title('장터 상점')+'<div class="shopBtns">'+btn('dualSets','계열찾기','wood')+btn('build',ico('stat')+'능력치','wood')+'</div></div>'+
 '<div class="ledger"><div><b>'+r.wave+' 마당 완수</b><small>처치 '+r.roundKills+'  ·  수입 '+r.roundGold+'냥</small></div><div class="wallet"><span>'+ico('heart')+Math.ceil(r.p.hp)+' / '+r.s.hp+'</span>'+cash(r.money)+'</div></div>'+
 pinBar+
 (window.Tal16UI?window.Tal16UI.shopBar(game):'')+
 (r.id===11?'<small class="hpNotice">무당탈은 구매 시 최대 체력을 바칩니다</small>':'')+
 '<div class="offers">'+r.offers.map(offer).join('')+'</div><div class="trade">'+btn('reroll',ico('roll')+'새로고침 '+(free?'무료':cash(game.rollCost())),'wood reroll')+'</div>'+
 '<div class="scroll equip"><div class="equipHead"><b>'+m.name+' <small>Lv. '+r.lv+'</small></b><span>무기 '+r.arms.length+' / '+m.slots+'</span></div>'+belt(true)+
 '<div class="equipFoot">'+btn('sets',sets||'계열 효과 보기','setTags')+btn('build','보관함 '+Object.values(r.bag).reduce((a,b)=>a+b,0)+' '+ico('right'),'inventory')+'</div></div>'+
 '<div class="shopActions"><span>장착 무기를 눌러 합성·판매</span>'+btn('go', (r.wave+1)+' 마당 출발 '+ico('next'),'primary big')+'</div></section>'
}
function reward(){
 let r=game.r,lv=r.mode==='level',ch=I[r.treasure?.id]
 root.innerHTML='<section class="rewardBox">'+title(lv?'레벨 상승':'보물 상자')+'<div class="subtitle">'+r.wave+' 마당 완수 · '+(lv?'성장 카드 1개 선택 ('+r.ups+'회 남음)':'물건을 받거나 엽전으로 교환하세요')+'</div>'+
 (lv?'<div class="choices">'+r.choices.map(({idx,t},i)=>{
  let [name,k,,pic]=U[idx],v=game.upgradeValue(idx,t)*(r.id===6?2:1)
  return btn('level '+i,tierName(t)+art('goods',pic)+'<h3>'+name+'</h3><strong>'+desc({[k]:v})+'</strong><small>현재 '+ +r.s[k].toFixed(2)+(TP.numeric.includes(k)?'':'%')+'</small>','paper choice tier'+t)
 }).join('')+'</div>':'<div class="paper treasure tier'+ch.t+'">'+art('foes',29)+'<h2>'+tierName(ch.t)+' '+ch.name+'</h2>'+art('goods',ch.id)+'<p>'+formatItem(ch)+'</p><div class="actions">'+btn('trade','교환 '+cash(12+ch.t*8),'wood')+btn('accept','받기','primary')+'</div></div>')+
 btn('build',ico('stat')+'내 능력치','wood')+'</section>'
}
function ending(){
 let r=game.r,win=r.mode==='win'
 root.innerHTML='<section class="result paper">'+title(win?'대단원':'판 종료')+art('m',r.id)+'<h2>'+(win?'스무 마당을 평정했습니다!':r.wave+'마당에서 쓰러졌습니다')+'</h2>'+
 '<p>'+M[r.id].name+' · 위험도 '+r.risk+' · Lv. '+r.lv+'</p><div class="summary"><span>처치<b>'+r.kills+'</b></span><span>획득 엽전<b>'+r.earned+'</b></span><span>합성<b>'+r.merges+'</b></span></div>'+
 (r.unlocked.length?'<p>새로 해금한 보상<br>'+r.unlocked.join(' · ')+'</p>':'')+(window.Tal16UI?window.Tal16UI.resultBar(game):'')+'<div class="actions">'+btn('home','탈 고르기','wood')+btn('retry','다시 한판','primary')+'</div></section>'
}
function infoCard(o,index=-1,back='close'){
 let isW=o.type==='w',w=isW?W[o.id]:I[o.id],r=game.r,f=F[w.f],equipped=index>=0,max=isW&&o.t===3
 let actions=''
 if(equipped){
  const last=r.arms.length===1
  if(max){
   // Ⅳ등급은 더 합성할 수 없는 최고 등급이다. 합성 버튼 대신 등급 배지를 두고 판매를 primary로 강조한다.
   actions='<div class="actions">'+btn('sell '+index,'판매 '+cash(game.resale(index)),'primary sellMax','',last)+'<span class="maxBadge">'+ico('ok')+'최고 등급 (Ⅳ)</span></div>'+
    (last?'<p class="lastArm">'+ico('lock')+' 마지막 무기는 판매할 수 없습니다</p>':'<small class="maxNote">최고 등급(Ⅳ) 무기입니다. 두 개 이상 장착 중이면 바로 판매할 수 있어요.</small>')
  }else{
   actions='<div class="actions">'+btn('sell '+index,'판매 '+cash(game.resale(index)),'wood','',last)+btn('merge '+index,'합성 '+tier[o.t+1],'primary','',game.twin(o,index)<0)+'</div><small>동일 무기·등급 두 개로 합성합니다. 마지막 무기는 판매할 수 없습니다.</small>'
  }
 }
 windowBox('<div class="detail tier'+o.t+'">'+art(isW?'arms':'goods',o.id)+'<h2>'+tierName(o.t)+' '+w.name+'</h2>'+
 (isW?'<p>'+rangeTag(w)+' '+f.name+' · '+w.info+'</p><b>'+weaponStats(w,o.t)+' · 사거리 '+w.range+'</b><p class="statNote">적용 피해: '+rangeMeta(w).stats+'</p><p>같은 계열 2개부터 '+desc(f.bonus)+'</p>':'<p>'+formatItem(w)+'</p><p>'+(w.unique?'고유 물건':'최대 '+w.limit+'개')+' · 현재 '+(r.bag[o.id]||0)+'개</p>')+
 actions+'</div>','',back)
}
function stats(){
 let r=game.r,m=M[r.id]
 windowBox('<h2>'+m.name+' · Lv. '+r.lv+'</h2><p>'+r.wave+' 마당 / 위험도 '+r.risk+' · '+cash(r.money)+'</p><div class="traits">'+traits(m)+'</div>'+
 '<div class="tabs">'+btn('build','능력치','on')+btn('bag','보관함')+btn('sets','계열 효과')+'</div>'+
 '<div class="statGrid">'+Object.keys(TP.labels).map(k=>'<div>'+TP.labels[k]+'<b>'+ +r.s[k].toFixed(2)+(TP.numeric.includes(k)?'':'%')+'</b></div>').join('')+'</div><small>전투 중 상황에 따라 잠시 바뀌는 효과는 제외한 수치입니다.</small>','long',paused?'pauseBack':'close')
}
function dualSets(sel='dual'){
 const r=game.r
 const counts=r?r.set:F.map(()=>0)
 const ownedIds=new Set(r?r.arms.map(a=>a.id):[])
 const road=window.TalRoad
 const s11=road?road.ensure(game.b):null
 const chips=[{k:'dual',l:'이중계열'},{k:'all',l:'전체'}].concat(F.map(f=>({k:'f'+f.id,l:f.name+(counts[f.id]?' ×'+counts[f.id]:'')})))
 const fObj=sel.startsWith('f')?F[+sel.slice(1)]:null
 const list=W.filter(w=>{
  const ts=w.tags&&w.tags.length?w.tags:[w.f]
  if(sel==='dual')return ts.length>1
  if(sel==='all')return true
  return ts.includes(fObj.id)
 }).sort((a,b)=>{
  const ad=(a.tags&&a.tags.length>1)?1:0,bd=(b.tags&&b.tags.length>1)?1:0
  if(ad!==bd)return bd-ad
  const ao=ownedIds.has(a.id)?1:0,bo=ownedIds.has(b.id)?1:0
  if(ao!==bo)return bo-ao
  const au=s11&&!s11.weapons.includes(a.id)?1:0,bu=s11&&!s11.weapons.includes(b.id)?1:0
  return au-bu||a.id-b.id
 })
 const bonusHtml=fObj?'<div class="dsBonus"><b>'+fObj.name+' 효과 · 현재 '+counts[fObj.id]+'개</b><p>'+fObj.sets.map((st,idx)=>'<span class="'+(Math.min(6,counts[fObj.id])===idx+2?'on':'')+'">'+(idx+2)+'개 '+desc(st)+'</span>').join(' · ')+'</p></div>':'<p class="dsSub">이중계열 무기는 두 계열에 각각 1개로 들어가요. 위에서 계열을 눌러 조합할 무기를 찾아보세요.</p>'
 const rows=list.map(w=>{
  const ts=w.tags&&w.tags.length?w.tags:[w.f]
  const unlocked=!s11||s11.weapons.includes(w.id)
  const owned=ownedIds.has(w.id)
  const tagChips=ts.map(fid=>'<em class="dsTag'+(fObj&&fObj.id===fid?' hi':'')+'">'+F[fid].name+'</em>').join('')
  const job=road&&road.byKey['w'+w.id]
  const pinned=s11&&s11.missions12&&s11.missions12.pin===('w'+w.id)
  const stateHtml=owned?'<span class="dsOwn">보유 중</span>':unlocked?'<span class="dsOpen">상점 등장</span>':'<span class="dsLock">'+(job?job.label:'잠김')+'</span>'
  const pinHtml=(!unlocked&&job)?btn('dsPin w'+w.id+' '+sel,pinned?'목표 해제':'목표로 삼기','dsPin'+(pinned?' on':'')):''
  return '<div class="dsRow'+(owned?' own':'')+(!unlocked?' lock':'')+'">'+art('arms',w.id)+
   '<div class="dsInfo"><div class="dsHead"><b>'+w.name+'</b>'+rangeTag(w)+stateHtml+'</div>'+
   '<div class="dsTags">'+tagChips+'<small>'+w.info+'</small></div>'+
   (pinHtml?'<div class="dsFoot">'+pinHtml+'</div>':'')+'</div></div>'
 }).join('')
 windowBox('<h2>계열 · 이중계열 찾기</h2><div class="dsChips">'+
  chips.map(c=>btn('dsTab '+c.k,c.l,sel===c.k?'on':'')).join('')+
  '</div>'+bonusHtml+'<div class="dsList">'+rows+'</div>','long dualModal','close')
}
function inventory(sets){
 let r=game.r
 let list=sets?F.map(f=>'<div class="rule"><b>'+f.name+' · '+r.set[f.id]+'개</b><p>'+f.sets.map((s,i)=>'<span class="'+(Math.min(6,r.set[f.id])===i+2?'marked':'')+'">'+(i+2)+'개　'+desc(s)+'</span>').join('<br>')+'</p></div>').join(''):
 Object.keys(r.bag).map(k=>'<div class="entry">'+art('goods',+k)+'<div><b>'+I[k].name+' × '+r.bag[k]+'</b><p>'+desc(I[k].stats,r.bag[k]*(r.id===6?2:1))+'</p></div></div>').join('')||'<p>아직 물건이 없습니다.</p>'
 windowBox('<h2>'+(sets?'계열 효과':'내 보관함')+'</h2><div class="tabs">'+btn('build','능력치')+btn('bag','보관함',sets?'':'on')+btn('sets','계열 효과',sets?'on':'')+btn('dualSets','계열찾기')+'</div>'+list,'long',paused?'pauseBack':'close')
}
function book(){
 const b=game.b,cat={m:'탈',w:'무기',i:'물건',e:'요괴'},arr={m:M,w:W,i:I,e:E}[bookView],k=bookView
 const n=Math.ceil(arr.length/12)
 let body=arr.slice(page*12,page*12+12).map(a=>{
  let open=k==='m'?b.masks.includes(a.id):k==='i'?b.items.includes(a.id):true
  let found=k==='m'?open:b.seen[k].includes(a.id)
  return btn('record '+a.id,art(({m:'m',e:'foes',i:'goods',w:'arms'})[k],a.id)+'<b>'+a.name+'</b>'+(!open?ico('lock'):found?'<em></em>':''),'rec '+(!open?'sealed':''))}).join('')
 windowBox('<h2>탈판 도감</h2><p>최고 위험도 '+(b.best>=0?b.best:'미달성')+' · 누적 처치 '+b.kills+' · 승리 '+b.wins+'</p><div class="tabs">'+Object.keys(cat).map(v=>btn('cat '+v,cat[v]+' '+({m:b.masks.length,i:b.items.length}[v]??b.seen[v].length),k===v?'on':'')).join('')+'</div><div class="catalog">'+body+'</div><div class="actions">'+round('bookPrev','left','앞 쪽')+'<b>'+(page+1)+' / '+n+'</b>'+round('bookNext','right','다음 쪽')+'</div><small>옥색 점은 발견한 항목입니다. 그림을 눌러 정보를 확인하세요.</small>','album')
}
function record(i){
 let k=bookView,a={m:M,w:W,i:I,e:E}[k][i]
 let text={
 m:()=>'<p>'+a.title+' · 무기 '+a.slots+'칸</p><div class="traits">'+traits(a)+'</div><p>시작 무기　'+(a.start.map(j=>W[j].name).join(' · ')||'없음')+'</p><b>'+progressHTML(a)+'</b>',
 i:()=>'<p>'+tierName(a.t)+' '+(a.unique?'고유 물건':'보유 한도 '+a.limit+'개')+'</p><p>'+desc(a.stats)+'</p><b>'+(a.unlock?progressHTML(a):'기본 물건')+'</b>',
 w:()=>'<p>'+rangeTag(a)+' '+F[a.f].name+' · '+a.info+'</p><p class="statNote">적용 피해: '+rangeMeta(a).stats+'</p><p>기본 피해 '+a.dmg+' · 주기 '+a.cd+'초 · 거리 '+a.range+'</p>'+scale.map((s,j)=>tierName(j)+' '+Math.round(s*a.dmg)).join('　')+'<p>같은 계열 2개부터 '+desc(F[a.f].bonus)+'</p>',
 e:()=>'<p>'+(i>=26?'우두머리':i>=20?'정예':'일반 요괴')+'</p><p>'+a.info+'</p><b>첫 등장 '+TP.waves.find(w=>w.pool.includes(i)||w.chief===i).n+'마당</b>'
 }[k]()
 windowBox('<div class="detail">'+art(({m:'m',e:'foes',i:'goods',w:'arms'})[k],i)+'<h2>'+a.name+'</h2>'+text+'</div>','','book')
}
function settings(){
 windowBox('<h2>설정</h2><p>탈판 · v1.6.0-p1</p><div class="pauseList">'+
  ['bgm','sound','numbers','shake'].map((k,i)=>btn(k,['배경음','효과음','피해 숫자','화면 흔들림'][i]+'　'+(game.b[k]?'켜짐':'꺼짐'),'plain')).join('')+
  btn('tutReplay','초보 길잡이 다시 켜기','plain')+
  btn('reload','최신 버전 새로받기 (v1.6.0-p1)','plain')+
  btn('close','닫기','primary')+'</div>','paused','close')
}
function pause(){
 paused=true;resetInput();save()
 windowBox('<h2>잠시 쉬어가기</h2><p>'+game.r.wave+'마당 · '+M[game.r.id].name+'</p><div class="pauseList">'+btn('continue','계속하기','primary')+btn('build',ico('stat')+'능력치와 보관함','wood')+
  ['bgm','sound','numbers','shake'].map((k,i)=>btn(k,['배경음','효과음','피해 숫자','화면 흔들림'][i]+'　'+(game.b[k]?'켜짐':'꺼짐'),'plain')).join('')+btn('reload','최신 버전 새로받기 (v1.6.0-p1)','plain')+btn('leave','저장 후 탈 선택','wood')+'</div>','paused','continue')
}
function guide(){
 windowBox('<h2>놀이 방법</h2><div class="rules">'+[
 ['마당을 누비세요','화면 아무 곳이나 끌어 이동합니다. PC에서는 WASD 또는 방향키를 쓰세요. 무기는 자동으로 가장 가까운 적을 노립니다.'],
 ['스무 마당을 버티세요','엽전을 주우면 돈과 경험치를 얻습니다. 마당이 끝나면 바닥에 남은 엽전은 절반만 자동으로 거두고, 최대 체력의 18%를 회복합니다. 10·20마당은 시간이 끝난 뒤에도 우두머리를 쓰러뜨려야 합니다.'],
 ['나만의 조합을 만드세요','레벨이 오르면 마당이 끝난 뒤 카드 네 장 중 하나를 고릅니다. 같은 계열 무기 2~6개를 장착하면 보너스가 늘어납니다.'],
 ['장터를 활용하세요','자물쇠를 걸면 새로고침과 다음 장터에서도 상품이 남습니다. 같은 무기와 등급 두 개는 장착 칸을 눌러 합성하세요. 빈 칸이 없으면 구매할 때 자동 합성됩니다.'],
 ['이어하기','잠시 멈추려면 우측 위 버튼이나 Esc를 누르세요. 진행과 해금 기록은 현재 브라우저에 저장됩니다.'],
 ['배경음','선택·상점 화면과 전투 마당에 다른 국악풍 배경음이 흐릅니다. 선택 화면 위쪽 음표 버튼이나 잠시 멈춤 메뉴에서 끄고 켤 수 있습니다.']
 ].map(([h,p])=>'<h3>'+h+'</h3><p>'+p+'</p>').join('')+'</div><div class="guideTut"><b>처음이신가요?</b><p>1~3마당을 함께하며 이동·상점·계열 보너스를 몸으로 익혀요.</p>'+btn('tutReplay',ico('help')+'초보 길잡이 다시 보기','primary')+'</div>','long')
}

function resetInput(){stick=null;keys={};acc=0}
function home(){
 save();paused=false;active=false;game.r=null;selected=temp?.id??selected;tab=Math.floor(selected/6);screen()
}
function movePage(i){tab=(i+5)%5;selected=tab*6;select()}
function go(cmd){
 let [key,x,y]=cmd.split(' '),i=+x,r=game.r
 audioOn();play('tap')
 switch(key){
 case 'page':movePage(i);break
 case 'prev':movePage(tab-1);break
 case 'next':movePage(tab+1);break
 case 'mask':selected=i;select();break
 case 'riskUp':case 'riskDown':risk=(risk+(key==='riskUp'?1:5))%6;select();break
 case 'riskInfo':windowBox('<h2>위험도 선택</h2><p>적 체력 · 공격력 · 수 · 속도 증가율</p>'+R.map((d,i)=>btn('difficulty '+i,i+' · '+d.name+'　'+[d.hp,d.hit,d.rate,d.speed].map(v=>Math.round((v-1)*100)+'%').join(' / '),'option '+(risk===i?'on':''))).join(''));break
 case 'difficulty':risk=i;close();select();break
 case 'bgm':game.b.bgm=!game.b.bgm;save();bgmSync();if(paused)pause();else if(!layer.hidden&&layer.querySelector('h2')?.textContent==='설정')settings();else select();break
 case 'sound':case 'shake':case 'numbers':game.b[key]=!game.b[key];save();if(paused)pause();else if(!layer.hidden&&layer.querySelector('h2')?.textContent==='설정')settings();else select();break
 case 'settings':settings();break
 case 'dualSets':dualSets('dual');break
 case 'dsTab':dualSets(x);break
 case 'dsPin':{const road=window.TalRoad;if(road){const s11=road.ensure(game.b);const id=x,cur=s11.missions12.pin;s11.missions12.pin=cur===id?'':id;save();dualSets(y||'dual')}}break
 case 'close':close();break
 case 'guide':guide();break
 case 'tutReplay':Tutorial.replay();if(!layer.hidden)close();select();toast('다음 판부터 초보 길잡이가 켜져요');break
 case 'book':book();break
 case 'record':record(i);break
 case 'cat':bookView=x;page=0;book();break
 case 'bookNext':case 'bookPrev':{let n=Math.ceil(({m:M,w:W,i:I,e:E})[bookView].length/12);page=(page+(key==='bookNext'?1:n-1))%n;book();break}
 case 'close':close();break
 case 'start':if(temp)windowBox('<h2>새 판을 벌일까요?</h2><p>현재 저장된 '+M[temp.id].name+' '+temp.wave+'마당 기록은 새 판으로 바뀝니다.</p><div class="actions">'+btn('close','취소','wood')+btn('new','새 판 시작','primary')+'</div>');else start();break
 case 'new':case 'retry':start();break
 case 'resumeSave':if(temp){Tutorial.beginRun(temp.wave);active=true;paused=false;game.resume(temp);screen()}break
 case 'sinmyeong':if(window.__talpanTriggerSinmyeong&&window.__talpanTriggerSinmyeong(game))hud();break
 case 'pause':case 'pauseBack':pause();break
 case 'continue':paused=false;close();previous=performance.now();break
 case 'leave':case 'home':home();break
 case 'reload':save();location.replace(location.pathname+'?v='+Date.now());break
 case 'build':stats();break
 case 'bag':inventory(false);break
 case 'sets':inventory(true);break
 case 'level':game.chooseLevel(i);break
 case 'accept':case 'trade':game.open(key==='accept');break
 case 'details':infoCard(r.offers[i]);break
 case 'arm':infoCard({...r.arms[i],type:'w'},i);break
 case 'buy':if(game.buy(i)){play('buy');shop();save();Tutorial.event('buy')}else toast(game.canBuy(r.offers[i]));break
 case 'sell':if(game.sell(i)){close();shop();save();play('sell')}break
 case 'merge':if(game.merge(i)){close();shop();save();play('merge');Tutorial.event('merge')}break
 case 'lock':game.lock(i);play('lock');shop();save();Tutorial.event('lock');break
 case 'reroll':if(game.roll()){play('reroll');shop();save()}else toast(r.offers.every(o=>o.lock)?'잠금을 먼저 풀어 주세요':'엽전이 부족합니다');break
 case 'go':game.next();break
 }
}
document.addEventListener('click',ev=>{
 if(window.Tal16UI&&window.Tal16UI.handleClick(ev,game,{select:()=>select(),screen:()=>screen(),save,play,toast,retry:()=>start()}))return
 let b=ev.target.closest('button[data-go]');if(b&&!b.disabled)go(b.dataset.go)
 else if(ev.target===layer)go(layer.querySelector('.x')?.dataset.go||'close')
})
function fighting(){return active&&game.r?.mode==='fight'}
addEventListener('keydown',ev=>{
 if(!gateDone){
  let t=ev.target,onBtn=t&&t.closest&&t.closest('button')
  if((ev.key==='Enter'||ev.key===' '||ev.code==='Space')&&!ev.repeat&&!onBtn){ev.preventDefault();gateEnter()}
  return
 }
 if(ev.key==='Escape'&&!ev.repeat){if(!layer.hidden)go(layer.querySelector('.x')?.dataset.go||'close');else if(fighting())pause();return}
 if((ev.key===' '||ev.code==='Space')&&!ev.repeat&&fighting()&&!paused){if(window.__talpanTriggerSinmyeong&&window.__talpanTriggerSinmyeong(game)){ev.preventDefault();hud();return}}
 if(fighting()&&!paused){if(ev.code.startsWith('Arrow'))ev.preventDefault();keys[ev.code]=true}
})
addEventListener('keyup',ev=>delete keys[ev.code])
function drag(e){if(stick&&stick.id===e.pointerId){let x=e.clientX-stick.x,y=e.clientY-stick.y,n=Math.max(48,Math.hypot(x,y));stick.dx=x/n;stick.dy=y/n}}
canvas.addEventListener('pointerdown',e=>{
 if(!fighting()||paused||stick)return
 canvas.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};audioOn()
})
canvas.addEventListener('pointermove',drag)
for(let k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>{if(stick?.id===e.pointerId)stick=null})
function idle(){if(fighting()&&!paused)pause();else save();resetInput()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){bgm.hidden=true;bgmPause();idle()}else{bgm.hidden=false;bgmSync()}})
addEventListener('pagehide',()=>{bgm.hidden=true;bgmPause();idle()})
addEventListener('pageshow',()=>{bgm.hidden=false;bgmSync()})
addEventListener('blur',()=>{if(fighting())idle()})
addEventListener('resize',()=>{stage.resize();if(fighting())stage.draw(null)})
function loop(t){
 let delta=Math.min(.12,Math.max(0,(t-previous)/1000));previous=t
 bgmTick(delta);Tutorial.frame(t)
 if(fighting()&&!paused){
  acc+=delta
  const k=(a,b)=>keys[a]||keys[b]?1:0
  let mx=stick?.dx??(k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')),my=stick?.dy??(k('KeyS','ArrowDown')-k('KeyW','ArrowUp'))
  while(acc>=1/60&&fighting()){acc-=1/60;game.step(1/60,mx,my)}
  if(fighting()){stage.draw(stick);updateHUD();if(t-lastSave>2400){lastSave=t;save()}}
 }
 requestAnimationFrame(loop)
}
 // TALPAN 1.1 · 기본 화면과 전투 효과는 원래 함수를 호출한다.
 ;({art,select,movePage,formatItem,go,book,record,infoCard,shop,inventory,reward,ending}=TalUI11({
   game,stage,art,select,movePage,formatItem,go,book,record,infoCard,shop,inventory,reward,ending,
   state:()=>({selected,risk,tab,bookView,page,temp}),
   context:()=>gateDone&&bgm.ready&&!bgm.hidden?audio:null,
   flip:(i,id)=>{tab=i;selected=id;select()},
   changed:r=>{game.r=null;temp=r;selected=r?.id??0;tab=selected/6|0;risk=r?.risk??0;page=0;bookView="m";close();select()},
   save
 }))
 // v1.6.0-p1: TalUI11 래퍼 뒤에도 시작 모드/진화 예약 바가 항상 표시되도록 보장
 const _sel11=select
 select=function(){
  _sel11()
  if(window.Tal16UI){
   const rdy=root.querySelector('.ready')
   if(rdy&&!root.querySelector('.t16-start'))rdy.insertAdjacentHTML('beforebegin',window.Tal16UI.startBar(game,selected))
  }
 }
Tutorial.init({toast});screen()
stage.images.then(()=>{document.documentElement.dataset.ready='yes';requestAnimationFrame(loop)})
})()
