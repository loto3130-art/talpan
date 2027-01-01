'use strict'
// 모듈에서만 선택·대사·해금 연출·도감 설정을 담당한다. 원본 오디오 잠금과 두 BGM 플레이어를 바꾸지 않는다.
function TalFestival11(api,art,onReset){
 const g=api.game,b=g.b,D=TalRoad.D
 const saved='talpan1.beforeReset11',bookKey='talpan1.book',runKey='talpan1.run'
 const files=new Set(TalVoiceFiles11),cache=new Map()
 let source,serial=0,timer,queued=false
 // 기본 배포는 빈 목록이다. 파일마다 요청해서 404를 만들지 않는다.
 if(/^https?:$/.test(location.protocol))fetch('audio/voice/files.txt',{cache:'no-cache'})
  .then(r=>r.ok?r.text():'').then(txt=>{
   for(const name of txt.split(/\s+/))if(/^mask-\d+(?:-[a-z0-9]+)?\.mp3$/.test(name))files.add(name)
  }).catch(()=>{})
 const allowed=()=>b.sound&&b.bgm&&!document.hidden&&api.context()?.state==='running'
 function duck(on){try{window.__talpanVoiceDuck?.(!!on)}catch{}}
 function stop(){
  serial++;try{if(source?.stop)source.stop();else source?.pause()}catch{}source=null;duck(false)
 }
 function hide(){clearTimeout(timer);document.getElementById('say11')?.remove()}
 function silence(){hide();stop()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
 window.addEventListener('pagehide',silence)
 async function voice(id,event){
  stop()
  if(!allowed())return
  const root='mask-'+id,variants=[root+'-'+event]
  if(event.startsWith('boss'))variants.push(root+'-boss')
  variants.push(root)
  const file=variants.map(s=>s+'.mp3').find(s=>files.has(s))
  if(!file)return
  const ctx=api.context(),token=serial,url='audio/voice/'+file
  try{
   if(location.protocol==='file:'){
    const a=source=new Audio(url);a.volume=.83
    a.onended=()=>{if(source===a){source=null;duck(false)}}
    a.onerror=()=>{if(source===a){source=null;duck(false)}}
    duck(true);await a.play();return
   }
   let clip=cache.get(file)
   if(!clip){
    const res=await fetch(url)
    if(!res.ok||token!==serial)return
    const buf=await res.arrayBuffer()
    clip=await new Promise((ok,no)=>ctx.decodeAudioData(buf,ok,no))
    if(cache.size>=8)cache.delete(cache.keys().next().value)
    cache.set(file,clip)
   }
   if(token!==serial||!allowed())return
   const channel=ctx.createGain(),a=source=ctx.createBufferSource()
   a.buffer=clip;channel.gain.value=.83;a.connect(channel);channel.connect(ctx.destination)
   a.onended=()=>{a.disconnect();channel.disconnect();if(source===a){source=null;duck(false)}}
   duck(true);a.start()
  }catch{duck(false)}
 }
 function say(id,event){
  const line=TalLines11[id]
  if(!line)return
  hide();voice(id,event)
  const tag=document.createElement('div')
  tag.id='say11';tag.setAttribute('role','status');tag.className=event==='select'?'choose11':'battle11'
  tag.innerHTML=art('m',id)+'<span><small>'+line.name+'</small><b>'+line[event]+'</b></span>'
  document.body.append(tag);timer=setTimeout(hide,event.startsWith('boss')?2150:2230)
 }
 function dialog(css){
  const el=document.createElement('dialog')
  el.className='pop11 '+css;document.body.append(el)
  el.addEventListener('close',()=>el.remove(),{once:true})
  return el
 }
 function reveal(id,event='unlock',done=()=>{}){
  silence()
  const special=id>=30,year=id===31,line=TalLines11[id]
  const el=dialog('reveal11'+(year?' red11':''))
  const glitter=Array.from({length:14},(_,i)=>'<i style="--n:'+i+'"></i>').join('')
  el.innerHTML='<div class="spark11" aria-hidden="true">'+glitter+'</div>'+
   '<span class="cap11">'+(event==='select'?'정미년 · 2027':special?'뿅!　숨은 탈 발견':'새로운 탈 해금')+'</span>'+
   (year?'<h2>새해 복 많이<br>받으세요!</h2>':'')+
   '<div class="hero11">'+art('m',id)+'</div><b>'+line.name+'</b>'+
   '<p>'+(year?'붉은 양과 함께 복이 가득한 한 해 되세요.':line[event])+'</p>'+
   '<button autofocus type="button" class="primary">'+(year?'복 받기':'반가워요!')+'</button>'
  el.querySelector('button').onclick=()=>el.close()
  el.addEventListener('close',()=>{stop();done()},{once:true})
  el.showModal();voice(id,event)
 }
 function notify(){
  const r=g.r,x=TalRoad.init(r)
  if(queued)return
  x.noted??=[]
  const list=x.earned.filter(key=>key.startsWith('m')&&!x.noted.includes(key))
  const ended=r.mode==='win'||r.mode==='loss'
  if(ended){
   const blurb=document.createElement('div');blurb.className='last11'
   blurb.textContent='“'+TalLines11[r.id][r.mode]+'”'
   document.querySelector('.result h2')?.insertAdjacentElement('afterend',blurb)
  }
  function next(){
   const key=list.shift()
   if(!key){queued=false;if(ended)voice(r.id,r.mode);return}
   queued=true
   reveal(+key.slice(1),'unlock',()=>{
    x.noted.push(key);api.save();next()
   })
  }
  if(list.length||ended){silence();next()}
 }
 function pick(id){
  if(!b.masks.includes(id))return
  if(id===31)reveal(id,'select')
  else say(id,'select')
 }
 // 한 번의 초기화 전 상태를 보관한다. 백업 저장이 실패하면 원본을 그대로 둔다.
 function loadBackup(){try{const p=JSON.parse(localStorage.getItem(saved));if(p?.book?.road11&&p.book.masks)return p}catch{}}
 function controls(){
  const box=document.querySelector('.pop.album');if(!box)return
  box.insertAdjacentHTML('beforeend','<details class="settings11"><summary>기록 관리 · 초기화</summary><div>'+
   '<button data-go="reset11 secret">① 히든 탈만 다시 잠그기</button><button data-go="reset11 all">② 전체 해금·도장 초기화</button>'+
   (loadBackup()?'<button data-go="reset11 restore">직전 백업으로 되돌리기</button>':'')+'</div></details>')
 }
 function reset(mode){
  if(!['secret','all','restore'].includes(mode))return
  const el=dialog('reset11'),run=api.state().temp
  const title={secret:'히든 탈만 다시 잠그기',all:'전체 해금·도장 초기화',restore:'직전 백업으로 되돌리기'}[mode]
  const explain=mode==='secret'?'히든 탈 두 종과 해금 조건만 되돌립니다. 도장과 다른 보상은 그대로 남습니다.'+
    (run?.id>=30?' 히든 탈로 진행 중인 판은 백업으로 옮깁니다.':''):
    mode==='all'?'기본 탈 6종과 처음 받는 물건·무기만 남깁니다. 도장, 상위 위험도, 해금 진척과 이어하기가 초기화됩니다. 누적 통계, 도감 발견 기록과 설정은 유지합니다.':
    '현재 해금, 도장과 이어하기를 직전 백업과 맞바꿉니다. 백업 이후의 판도 현 상태로 보관합니다.'
  function page(n){
   el.innerHTML='<span class="cap11">기록 관리　'+n+' / 2</span><h2>'+title+'</h2><p>'+explain+'</p>'+
    '<p>'+(n===1?'현재 탈 '+b.masks.length+'종 · 도장 '+TalRoad.stamps(b.road11)+'개':'마지막 확인입니다. 현재 기록을 이 기기에 백업하고 이전 백업을 교체합니다.')+'</p>'+
    '<div class="actions"><button class="wood" autofocus>취소</button><button class="primary">'+(n===1?'다음 확인':mode==='restore'?'복원하기':mode==='secret'?'다시 잠그기':'초기화하기')+'</button></div>'
   const [cancel,go]=el.querySelectorAll('button')
   cancel.onclick=()=>el.close()
   if(n===2){cancel.focus();go.disabled=true;setTimeout(()=>go.disabled=false,420)}
   go.onclick=()=>{if(n===1)return page(2);commit()}
  }
  function commit(){
   const now={book:b,run:run||null}
   let data
   try{
    data=mode==='restore'?loadBackup():{book:TalRoad.reset(b,mode),run:mode==='secret'&&run&&run.id<30?JSON.parse(JSON.stringify(run)):null}
    if(!data)throw Error()
    if(mode==='secret'&&data.run){
     const r=data.run
     if(r.plus11)r.plus11.earned=r.plus11.earned.filter(k=>!['m30','m31'].includes(k))
     r.unlocked=r.unlocked.filter(n=>!D.masks.slice(30).some(m=>m.name===n))
    }
    localStorage.setItem(saved,JSON.stringify(now))
    try{
     localStorage.setItem(bookKey,JSON.stringify(data.book))
     if(data.run)localStorage.setItem(runKey,JSON.stringify(data.run));else localStorage.removeItem(runKey)
    }catch(err){
     localStorage.setItem(bookKey,JSON.stringify(b));throw err
    }
   }catch{
    el.querySelector('p').textContent='기록을 바꾸지 못했습니다. 브라우저 저장 공간과 백업을 확인해 주세요.'
    return
   }
   silence();el.close()
   for(const k of Object.keys(b))delete b[k]
   Object.assign(b,data.book)
   onReset(data.run)
   const done=dialog('reset11')
   done.innerHTML='<span class="cap11">기록 관리</span><h2>'+(mode==='restore'?'기록을 복원했어요':mode==='secret'?'히든 탈을 다시 잠갔어요':'처음부터 다시 시작해요')+'</h2><p>도감의 기록 관리에서 직전 백업을 불러올 수 있어요.</p><button class="primary">확인</button>'
   done.querySelector('button').onclick=()=>done.close();done.showModal()
  }
  page(1);el.showModal()
 }
 return {say,pick,notify,reset,controls,silence}
}

