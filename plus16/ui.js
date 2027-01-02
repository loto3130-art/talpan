// 탈판 v1.6.0-p1 — Tal16 UI 연결 레이어 (시작 모드·진화 예약·기예 3택1·결과 추천)
;(function(){
 'use strict'
 const pref={mode:'tour',showId:'N01',reserve:''}
 let lastSel=-1

 function T(){return window.Tal16||null}
 function randSeed(){
  try{return crypto.getRandomValues(new Uint32Array(1))[0]}catch{return (Math.random()*4294967295)>>>0}
 }
 function snap(g){
  const t=T();if(!t||!g)return null
  try{return t.snapshot(g)}catch{return null}
 }

 function recipesFor(g,maskId){
  const t=T();if(!t)return []
  const s=snap(g)
  const list=(s&&Array.isArray(s.recipes))?s.recipes:[]
  return list.filter(x=>x.mask===null||x.mask===undefined||x.mask===maskId)
 }

 function startBar(g,maskId){
  const t=T();if(!t)return ''
  if(lastSel!==maskId){
   lastSel=maskId
   const rs=recipesFor(g,maskId)
   if(pref.reserve&&!rs.some(x=>x.id===pref.reserve))pref.reserve=''
  }
  const rs=recipesFor(g,maskId).slice(0,4)
  const resChips=rs.map(x=>
   `<button type="button" class="t16-chip ${pref.reserve===x.id?'on':''}" data-t16="res ${x.id}" title="${x.note||''}">${x.name}</button>`
  ).join('')
  return `<div class="t16-start">
   <div class="t16-row">
    <span class="t16-label">모드</span>
    <button type="button" class="t16-chip jade ${pref.mode==='tour'?'on':''}" data-t16="mode tour">야시장 01 · 등불 찾기<small>추천</small></button>
    <button type="button" class="t16-chip jade ${pref.mode==='free'?'on':''}" data-t16="mode free">자유 놀이</button>
   </div>
   ${rs.length?`<div class="t16-row">
    <span class="t16-label">진화 목표</span>
    <button type="button" class="t16-chip ${pref.reserve===''?'on':''}" data-t16="res ">없음</button>
    ${resChips}
   </div>`:''}
   <p class="t16-hint">${pref.mode==='tour'?'11~14마당 등불 연습 → 15마당 등불도깨비(46초 시간제) · 5/10/15마당 기예 3택1':'기존 4지역 순서 + 무기 진화 & 5/10/15마당 기예 3택1'}</p>
  </div>`
 }

 function planStart(g,maskId,risk){
  const t=T();if(!t)return {ok:true}
  const req={mode:pref.mode,maskId,risk,seed:randSeed()}
  if(pref.mode==='tour')req.showId=pref.showId||'N01'
  if(pref.reserve)req.reserve=pref.reserve
  const r=t.plan(g,req)
  if(!r.ok&&pref.reserve){
   delete req.reserve
   return t.plan(g,req)
  }
  return r
 }

 function skillScreen(g,root){
  const s=snap(g)
  if(!s||s.phase!=='skill')return false
  const rev=s.revision
  const stageTxt=s.wave===5?'1차 기예 · 공략 방식':s.wave===10?'2차 기예 · 신명 변주':s.wave===15?'3차 기예 · 최종 마무리':'기예 선택'
  const cards=(s.cards||[]).map(c=>`
   <button type="button" class="t16-card" data-t16-skill="${c.id}" data-rev="${rev}">
    <span class="t16-stage">${s.wave}마당 기예</span>
    <h3>${c.name}</h3>
    <p>${c.note||''}</p>
    <div class="t16-pick"><span>이 기예 선택</span><span>${s.swapLeft>0?'(보스 처치 교체 가능)':'→'}</span></div>
   </button>`).join('')
  const swapBtn=(s.swapLeft>0&&s.cards?.length)?s.cards.map(c=>
   `<button type="button" class="t16-mini swap" data-t16-swap="${c.id}" data-rev="${rev}">‘${c.name}’ 교체</button>`
  ).join(''):''
  root.innerHTML=`<section class="t16-skillbox">
   <div class="ribbon">✨ ${stageTxt}</div>
   <p class="t16-skillsub">이번 판 전투 방식을 바꿀 기예 1장을 골라 주세요</p>
   <div class="t16-cards">${cards}</div>
   <div class="t16-skillbar">
    <button type="button" class="t16-mini" data-t16-reroll="${rev}" ${s.canReroll?'':'disabled'}>전체 무료 교체 (${s.rerollLeft||0}회 남음)</button>
    ${swapBtn}
   </div>
  </section>`
  return true
 }

 function shopBar(g){
  const s=snap(g)
  if(!s||(s.mode!=='tour'&&s.mode!=='free'))return ''
  const rev=s.revision
  if(s.evolution){
   const ev=s.evolution
   const warn=(ev.active===false)?' · 재료 판매로 일시 정지':' · 발동 중'
   return `<div class="t16-shopbar">
    <div class="t16-shophead"><span>⚔️ 진화 · ${ev.name}</span><span class="t16-badge ${ev.active===false?'warn':''}">${ev.active===false?'중지됨':'활성'}${warn}</span></div>
    <p class="t16-hint">${ev.note||''}${(s.objectives?.goal)?` · 등불 ${s.objectives.current}/${s.objectives.goal}`:''}</p>
   </div>`
  }
  const rs=(s.recipes||[]).slice(0,2)
  if(!rs.length)return ''
  const cards=rs.map(x=>{
   const isRes=s.reserve&&s.reserve.id===x.id
   const cls=x.canEvolve?'ready':isRes?'res':''
   const btnHtml=x.canEvolve
    ?`<button type="button" class="go" data-t16-act="evolve" data-id="${x.id}" data-rev="${rev}">진화 확정!</button>`
    :isRes
     ?`<button type="button" class="ok" data-t16-act="cancel" data-id="" data-rev="${rev}">예약 취소</button>`
     :`<button type="button" data-t16-act="reserve" data-id="${x.id}" data-rev="${rev}" ${x.canReserve?'':'disabled'}>재료 예약</button>`
   return `<div class="t16-evo ${cls}">
    <b><span>${x.name}</span><small>${x.canEvolve?'진화 가능!':isRes?'예약됨':x.match+'/'+(x.need||2)}</small></b>
    <p>${x.note||''}</p>
    <div class="t16-act">${btnHtml}</div>
   </div>`
  }).join('')
  const showTxt=s.showId==='N01'?`야시장 01 · 등불 찾기`:'자유 놀이'
  return `<div class="t16-shopbar">
   <div class="t16-shophead"><span>⚔️ 무기 진화 (5~19마당)</span><span class="t16-badge">${showTxt}</span></div>
   <div class="t16-evos">${cards}</div>
  </div>`
 }

 function resultBar(g){
  const s=snap(g)
  if(!s)return ''
  const rs=(s.recipes||[]).filter(x=>!s.evolution||x.id!==s.evolution.id)
  const alt=rs[0]
  return `<div class="t16-next">
   <b>다음 판 추천</b>
   <div class="t16-next-btns">
    ${alt?`<button type="button" class="primary16" data-t16-next="res ${alt.id}">같은 탈 · ‘${alt.name}’ 예약 도전</button>`:`<button type="button" class="primary16" data-t16-next="mode tour">야시장 01 재도전</button>`}
    <button type="button" data-t16-next="mode ${s.mode==='tour'?'free':'tour'}">${s.mode==='tour'?'자유 놀이로 한 판':'야시장 01 · 등불 찾기 도전'}</button>
   </div>
  </div>`
 }

 function handleClick(ev,g,cb){
  const btn=ev.target.closest('[data-t16],[data-t16-skill],[data-t16-reroll],[data-t16-swap],[data-t16-act],[data-t16-next]')
  if(!btn)return false
  const t=T();if(!t)return false
  if(btn.dataset.t16){
   const sp=btn.dataset.t16.indexOf(' ')
   const k=btn.dataset.t16.slice(0,sp),v=btn.dataset.t16.slice(sp+1)
   if(k==='mode')pref.mode=v
   else if(k==='res')pref.reserve=v
   cb.select&&cb.select()
   return true
  }
  if(btn.dataset.t16Next){
   const sp=btn.dataset.t16Next.indexOf(' ')
   const k=btn.dataset.t16Next.slice(0,sp),v=btn.dataset.t16Next.slice(sp+1)
   if(k==='mode')pref.mode=v
   else if(k==='res')pref.reserve=v
   cb.retry&&cb.retry()
   return true
  }
  if(btn.dataset.t16Skill){
   const res=t.choose(g,{kind:'skill',id:btn.dataset.t16Skill,revision:+btn.dataset.rev})
   if(res.ok){cb.save&&cb.save();cb.play&&cb.play('unlock')}
   else cb.toast&&cb.toast('화면을 새로 고쳤어요')
   cb.screen&&cb.screen()
   return true
  }
  if(btn.dataset.t16Reroll!==undefined){
   const res=t.choose(g,{kind:'reroll',revision:+btn.dataset.t16Reroll})
   if(res.ok){cb.save&&cb.save();cb.play&&cb.play('reroll')}
   cb.screen&&cb.screen()
   return true
  }
  if(btn.dataset.t16Swap){
   const res=t.choose(g,{kind:'swap',id:btn.dataset.t16Swap,revision:+btn.dataset.rev})
   if(res.ok){cb.save&&cb.save();cb.play&&cb.play('reroll')}
   cb.screen&&cb.screen()
   return true
  }
  if(btn.dataset.t16Act){
   const kind=btn.dataset.t16Act,id=btn.dataset.id||undefined
   const res=t.choose(g,{kind,id,revision:+btn.dataset.rev})
   if(res.ok){
    cb.save&&cb.save()
    cb.play&&cb.play(kind==='evolve'?'merge':'lock')
    cb.toast&&cb.toast(kind==='evolve'?'무기 진화 완성!':kind==='reserve'?'다음 상점에 재료 예약!':'예약 취소')
   }else{
    cb.toast&&cb.toast(res.reason==='materials'?'재료를 먼저 모아 주세요':'잠시 후 다시 시도해 주세요')
   }
   cb.screen&&cb.screen()
   return true
  }
  return false
 }

 window.Tal16UI={startBar,planStart,skillScreen,shopBar,resultBar,handleClick,snap,pref}
})()
