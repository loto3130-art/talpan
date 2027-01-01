'use strict';
// 초보용 1~3마당 비차단 한 줄 코치. 상태는 localStorage 'talpan_tut_v1' = 'done' | 'skip' 로만 저장한다.
const Tutorial=(()=>{
 const KEY='talpan_tut_v1';
 const $=id=>document.getElementById(id);
 const STEPS={
  'w1-move':{text:'움직여 봐요! (손가락 드래그 / WASD) · 공격은 자동!',area:true},
  'w1-tell':{text:'붉은 예고는 피하고, 떨어진 엽전을 주워요!'},
  'shop-buy':{text:'무기/물건을 하나 사 봐요!',target:'offer'},
  'shop-lock':{text:'잠금(자물쇠)하면 다음 장에도 남아요!',target:'lock'},
  'shop-merge':{text:'같은 무기 2개면 자동으로 합쳐져 강해져요!',target:'merge'},
  'shop-next':{text:'다음 마당으로 출발해 봐요!',target:'next'},
  'shop-sets':{text:'같은 계열 무기를 모으면 세트 보너스가 켜져요!',target:'sets'},
  'level':{text:'좋은 점과 단점을 보고 골라요!',target:'choices'}
 };
 let opts={},forced=false,runActive=false,curPhase='menu',curR=null,step=null,stepAge=0,holdNow=false,lastNow=0;
 let coach=null,textEl=null,skipBtn=null,hi=null;
 function stored(){try{return localStorage.getItem(KEY)}catch{return null}}
 function store(v){try{localStorage.setItem(KEY,v)}catch{}}
 function enabled(){return forced||!['done','skip'].includes(stored())}
 function makeDom(){
  if(coach)return;
  coach=document.createElement('div');coach.id='coach';coach.className='coach';coach.hidden=true;coach.setAttribute('role','status');coach.setAttribute('aria-live','polite');
  coach.innerHTML='<i class="coachSpark" aria-hidden="true">✦</i><span class="coachText"></span><button type="button" class="coachSkip" aria-label="초보 길잡이 건너뛰기">건너뛰기</button>';
  document.body.appendChild(coach);
  textEl=coach.querySelector('.coachText');skipBtn=coach.querySelector('.coachSkip');
  skipBtn.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();skip()});
  hi=document.createElement('div');hi.id='tutHi';hi.className='tutHi';hi.hidden=true;document.body.appendChild(hi);
 }
 function init(o){opts=o||{};forced=false;runActive=false;step=null;lastNow=performance.now();makeDom()}
 function selectChip(){
  if(enabled())return '<span class="tutChip on" aria-label="초보 길잡이 켜짐">✦ 초보 길잡이 ON</span>';
  return '<button type="button" class="tutChip" data-go="tutReplay" aria-label="초보 길잡이 다시 보기">길잡이 다시 보기</button>';
 }
 function replay(){forced=true}
 function updateClass(){if(document.body)document.body.classList.toggle('tut-on',!!(step&&runActive))}
 function hideCoach(){if(coach){coach.hidden=true;coach.classList.remove('mute')}}
 function hideHi(){if(hi){hi.hidden=true;hi.classList.remove('mute')}}
 function targetFor(def){
  switch(def.target){
   case 'offer':return document.querySelector('.offers .offer:not(.sold)');
   case 'lock':return document.querySelector('.offers .offer:not(.sold) .padlock');
   case 'merge':{const bs=document.querySelectorAll('.equip button.slot');for(const b of bs)if(b.querySelector('em'))return b;return null}
   case 'next':return document.querySelector('.shopActions [data-go="go"]');
   case 'sets':return document.querySelector('.equip [data-go="sets"]');
   case 'choices':return document.querySelector('.choices');
  }
  return null;
 }
 function syncHi(){
  if(!hi)return;
  const def=step?STEPS[step]:null;
  if(!def){hi.hidden=true;return}
  if(def.area){
   hi.hidden=false;hi.className='tutHi area'+(holdNow?' mute':'');
   hi.style.left=hi.style.top=hi.style.width=hi.style.height='';return;
  }
  const el=targetFor(def);
  if(!el){hi.hidden=true;return}
  const b=el.getBoundingClientRect();
  if(b.width<1||b.height<1){hi.hidden=true;return}
  hi.hidden=false;
  hi.className='tutHi'+(def.target==='lock'?' round':'')+(holdNow?' mute':'');
  hi.style.left=(b.left-4)+'px';hi.style.top=(b.top-4)+'px';hi.style.width=(b.width+8)+'px';hi.style.height=(b.height+8)+'px';
 }
 function setStep(id){
  if(id===step)return;
  step=id;stepAge=0;
  if(!id){hideCoach();hideHi();updateClass();return}
  const def=STEPS[id];
  if(!def){step=null;hideCoach();hideHi();updateClass();return}
  textEl.textContent=def.text;
  coach.hidden=false;coach.classList.remove('mute');
  updateClass();syncHi();
 }
 function beginRun(wave=1){
  runActive=enabled()&&wave<=2;step=null;stepAge=0;curPhase='menu';curR=null;holdNow=false;
  hideCoach();hideHi();updateClass();
 }
 function screen(phase,r){
  curPhase=phase;curR=r||null;
  if(phase==='win'){
   if(runActive)finish();else{hideCoach();hideHi();updateClass()}
   return;
  }
  if(phase==='menu'||phase==='loss'){hideCoach();hideHi();updateClass();return}
  if(!runActive||!r){hideCoach();hideHi();updateClass();return}
  if(r.wave>=3&&phase!=='fight'){finish();return}
  if(phase==='fight'){
   setStep(r.wave===1?(r.clock<3.6?'w1-move':'w1-tell'):null);
   return;
  }
  if(phase==='shop'){
   if(r.wave===1){setStep('shop-buy');return}
   if(r.wave===2){setStep('shop-sets');return}
  }
  if(phase==='level'&&r.wave<=2){setStep('level');return}
  setStep(null);
 }
 function event(name){
  if(!runActive||!step)return;
  if(name==='buy'&&step==='shop-buy')setStep('shop-lock');
  else if(name==='lock'&&step==='shop-lock')setStep('shop-merge');
  else if(name==='merge'&&step==='shop-merge')setStep('shop-next');
 }
 function frame(now){
  if(!coach)return;
  const dt=Math.min(.1,Math.max(0,(now-(lastNow||now))/1000));lastNow=now;
  if(!runActive)return;
  if(step&&curPhase==='fight'&&curR&&curR.mode==='fight'&&curR.wave===1){
   const want=curR.clock<3.6?'w1-move':'w1-tell';
   if(want!==step)setStep(want);
  }
  if(!step)return;
  const toastOn=!!($('toast')&&$('toast').classList.contains('show'));
  const modalOpen=!!($('overlay')&&!$('overlay').hidden);
  const hold=toastOn||modalOpen;
  if(hold!==holdNow||coach.classList.contains('mute')!==hold||hi.classList.contains('mute')!==hold){
   holdNow=hold;
   coach.classList.toggle('mute',hold);
   hi.classList.toggle('mute',hold);
  }
  if(hold)return;
  stepAge+=dt;
  if(step==='shop-buy'&&stepAge>=3){setStep('shop-lock');return}
  if(step==='shop-lock'&&stepAge>=3){setStep('shop-merge');return}
  if(step==='shop-merge'&&stepAge>=3.2){setStep('shop-next');return}
  syncHi();
 }
 function suppressPrompt(){return !!(runActive&&step&&curPhase==='fight'&&curR&&curR.wave===1)}
 function skip(){
  store('skip');forced=false;runActive=false;step=null;hideCoach();hideHi();updateClass();
  if(opts.toast)opts.toast('초보 길잡이를 껐어요');
 }
 function finish(){
  store('done');runActive=false;step=null;hideCoach();hideHi();updateClass();
  if(opts.toast)opts.toast('기본기 끝! 이제 나만의 조합으로 20마당에 도전해요!',2500);
 }
 return {init,selectChip,replay,beginRun,screen,event,frame,skip,suppressPrompt,enabled,
  state(){return {key:stored(),forced,runActive,step,stepAge:+stepAge.toFixed(2),phase:curPhase}}};
})();
