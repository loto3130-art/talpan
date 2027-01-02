'use strict'
// 탈판 1.4 · 기존 ID와 저장 키를 유지한다. 판정 계열 f와 세트 계열 tags를 구분한다.
const TalRoad=((D,G)=>{
 const {masks:M,weapons:W,goods:I,enemies:E,families:F}=D
 if(M.length!==30||W.length!==48||I.length!==100)throw Error('탈판 원본 데이터의 버전 또는 중복 설치를 확인하세요.')
 const extra={2:5,4:2,5:5,6:9,7:0,9:2,10:8,11:9,12:6,14:0,17:9,19:1,20:9,21:5,22:5,23:6,24:1,28:0,30:9,33:5,34:5,35:8,36:3,37:2,39:2,40:1,42:2,43:1,44:0,45:5,46:2,47:2}
 for(const w of W)w.tags=extra[w.id]==null?[w.f]:[w.f,extra[w.id]]
 const tagName=w=>w.tags.map(i=>F[i].name).join(' + ')
 function addMask(name,title,good,skill,bad,stats,start){
  M.push({id:M.length,name,title,good,skill,bad,stats,start,slots:6,hpRate:1})
 }
 addMask('우탕이탈','바나나 잔치','행운 +18 · 12마리마다 바나나','체력 5 회복 · 만피 시 행운 +2, +20부터 +1 (한도 +30)','피해 −10% · 상점 가격 +5%',{luck:18,damage:-10,discount:-5},[26,12])
 addMask('정미년탈','2027 붉은 양','판 수당 +7 · 엽전 32냥 획득마다 수호 1회','수호가 깨지면 양뿔 충격파 · 최대 2회 보유','공격 속도 −10% · 이동 속도 −5%',{harvest:7,haste:-10,speed:-5},[29,16])
 // 특수 물건은 하나씩만 소지한다. 수치는 기존 계산식에, 재주는 rites.js에 연결된다.
 const special=[
 ['도깨비 감투',2,{crit:3,hp:-3},'5초마다 분신이 추적 부적 3발 발사'],
 ['흥부의 박',2,{luck:6,damage:-3},'마당마다 35번째 처치 시 보물 상자'],
 ['저승사자 명부',2,{xp:5,speed:-3},'같은 일반 적에게 직접 7타를 맞히면 즉사'],
 ['금도끼 은도끼',2,{melee:6,gain:-4},'수동 합성 시 25% 확률로 재료 1개 보존'],
 ['꽹과리의 혼',3,{music:9,armor:-2},'풍물 3타마다 0.22초 뒤 추가 파동'],
 ['팥시루떡',1,{hp:5,speed:-2},'직접 주운 엽전 12꾸러미마다 체력 4 회복'],
 ['별무늬 돌',1,{knock:9,reach:-3},'8마리마다 관통 돌멩이 6발'],
 ['불고추',2,{flame:14,hp:-3},'체력 절반 이하에서 0.6초마다 불덩이 발사'],
 ['덫꾼의 짚신',2,{tool:6,armor:-1},'550 거리 이동마다 나무덫 설치'],
 ['매화 꽃신',2,{dodge:4,damage:-3},'회피 시 주변 적을 2초 동안 둔화'],
 ['연리지 쌍가락지',3,{crit:5,armor:-3},'치명타 시 옆 적에게 벼락 · 재사용 1초'],
 ['왕실 금괴',3,{harvest:6,speed:-4},'정예·우두머리 처치마다 25냥 추가'],
 ['복전 꾸러미',1,{magnet:20,luck:-3},'직접 20꾸러미 수집 시 주변 엽전 전부 흡수'],
 ['쌍복 궤짝',4,{luck:10,haste:-6},'마당마다 처음 획득한 상자의 보상이 두 배'],
 ['복꽃 열쇠',3,{discount:4,gain:-6},'첫 새로고침에 다음 마당 상자 예약 · 19마당은 28냥'],
 ['반사경',3,{armor:3,speed:-3},'피해를 받으면 날아오는 탄환 최대 6개 반사'],
 ['환생 연등',4,{hp:8,damage:-6},'한 판에 한 번 체력 절반으로 부활'],
 ['화귀의 부싯돌',1,{flame:12,range:-3},'불타는 적이 죽으면 주변에 불길 전파'],
 ['되돌이 표창',3,{range:8,haste:-5},'탄환이 사라진 자리에서 35% 위력의 표창이 되돌아옴'],
 ['쌍포 톱니',2,{tool:9,melee:-4},'설치 포탑의 세 번째 사격마다 2발 추가'],
 ['철가시',1,{thorns:5,heal:-3},'피해를 받으면 관통 가시 8발'],
 ['길잡이 쌍등',2,{xp:6,armor:-1},'각 마당 첫 6초 동안 마당 전체 엽전 흡수'],
 ['멈춘 모래시계',3,{area:6,haste:-4},'10초마다 일반 적 1초 정지'],
 ['황금 은행잎',2,{dodge:3,armor:-1},'회피하면 3냥 획득']
 ]
 special.forEach(([name,t,stats,trick])=>I.push({name,t:t-1,stats,trick,id:I.length,limit:1,unique:true}))
 const routes=[
  [0,14,19,9,11],[1,6,22,10,26],[2,12,18,28,29],
  [3,13,20,8,27],[4,24,23,25,17],[5,7,15,16,21]
 ]
 const groups={m:M,w:W,i:I},tasks=[],byKey={}
 function gate(type,id,src,wave,risk=0,description='',condition=null){
  const obj=groups[type][id],key=type+id
  const label=description||M[src].name+' · '+(risk?'위험도 '+risk+' 이상 · ':'')+wave+'마당 돌파'
  const job={type,id,key,src,wave,risk,label,obj,condition};tasks.push(job);byKey[key]=job
  // 기존 check()의 누적 통계 자동 해금을 우회한다. 완료된 판정만 정산한다.
  obj.unlock=[label,'plus11_'+key,1]
 }
 for(let i=0;i<6;i++){
  let [a,b,c,d,e]=routes[i]
  gate('m',b,a,6);gate('w',[43,7,42,27,22,38][i],a,20)
  gate('i',[112,106,117,109,119,104][i],i===0?11:b,10);gate('m',c,b,20)
  gate('i',[111,107,105,118,108,110][i],c,10,1);gate('m',d,c,20,1)
  gate('i',[113,120,116,123,115,122][i],d,10,2);gate('m',e,d,20,2)
  gate('i',[94,96,93,95,92,91][i],e,20,2)
 }
 gate('m',30,null,0,0,'상점 새로고침 누적 3회')
 gate('m',31,null,0,0,'누적 2,027냥 획득')
 gate('i',121,30,10);gate('i',114,31,10)
 gate('w',9,26,20,3);gate('w',40,29,20,3);gate('w',34,17,20,3);gate('w',46,11,20,3)
 gate('i',90,27,20,3);gate('i',97,21,20,3);gate('i',98,30,20,4);gate('i',99,31,20,4)
 // v1.2 • 보상의 키와 도감 순서는 보존한다. 누적형은 새로 발생한 사건만 합산한다.
 const goals=[
  ['m8','능력','주막의 행운','행운 50 달성',50,''],
  ['m27','능력','나비 걸음','회피율 50% 달성',50,'%'],
  ['m25','능력','돌보다 단단히','방어력 20 달성',20,''],
  ['m20','능력','구름 위 재주','이동 속도 +35% 달성',35,'%'],
  ['m10','능력','사자의 심장','최대 체력 120 달성',120,''],
  ['w27','능력','한 점을 노려','치명타 확률 35% 달성',35,'%'],
  ['i119','장비','장승 지킴이','도구 계열 무기 4개 동시 장착',4,'개'],
  ['m23','장비','대장간의 단골','한 판에 무기 5회 합성',5,'회'],
  ['i96','장비','한길의 고수','같은 계열 무기 6개 동시 장착',6,'개'],
  ['w22','장비','세 갈래 재주','서로 다른 계열 3개를 동시에 2단계 이상 달성',3,'계열'],
  ['w34','묘수','한 우물','같은 무기 한 종류만 6칸 이상 장착하고 10마당 돌파',10,'마당'],
  ['i104','장비','사물놀이','풍물 계열 무기 4개 동시 장착',4,'개'],
  ['i110','전투','번개 같은 손','치명타 누적 200회 적중',200,'회'],
  ['i117','전투','불씨를 살려라','연소 지속 피해로 누적 100마리 처치',100,'마리'],
  ['m17','전투','정예 사냥꾼','정예 누적 12마리 처치',12,'마리'],
  ['w9','묘수','극한 한 방','공격 속도 −20% 이하로 10마당 돌파',10,'마당'],
  ['i106','묘수','가시·반사 장인','한 마당에 가시·반사·연소 등으로 40마리 처치',40,'마리'],
  ['m22','전투','산군의 포효','한 판에 적 1,500마리 처치',1500,'마리'],
  ['w43','수집','장터 대목','한 마당에 150냥 획득',150,'냥'],
  ['i113','수집','궤짝 부자','한 판에 상자 4개 개봉',4,'개'],
  ['m19','묘수','부자 놀이','상점에서 500냥 이상 보유한 채 다음 마당 출발',500,'냥'],
  ['i112','수집','알뜰한 손길','한 판에 엽전 300꾸러미 직접 줍기',300,'꾸러미'],
  ['w42','묘수','무전장터','한 번도 상점을 새로고치지 않고 15마당 돌파',15,'마당'],
  ['i111','묘수','역발상 스탯','근접 또는 원거리 피해 보너스가 0 이하인 채 완주',20,'마당'],
  ['i116','묘수','유리대포','최대 체력 35 이하로 12마당 돌파',12,'마당'],
  ['m16','생존','옷깃도 스치지 않게','무피격으로 한 마당 돌파',1,'회'],
  ['i115','묘수','벼랑 끝 줄타기','시작부터 끝까지 체력 20% 이하로 한 마당 돌파',1,'회'],
  ['i109','생존','꽃잎처럼','공격 누적 60회 회피',60,'회'],
  ['i120','생존','아슬아슬','남은 체력 15 이하로 마당 돌파',1,'회'],
  ['m18','생존','약손','한 판 중 전투에서 체력 200 회복',200,''],
  ['m30','수집','새 장이 열리면','상점 새로고침 누적 3회',3,'회'],
  ['m31','수집','정미년의 복','누적 2,027냥 획득',2027,'냥']
 ]
 const secret=key=>key==='m30'||key==='m31'
 for(const [key,group,title,label,goal,unit] of goals){
  const z=byKey[key]
  const previous=secret(key)?null:{src:z.src,risk:z.risk,wave:z.wave}
  Object.assign(z,{mission:{group,title,goal,unit},previous,src:null,risk:0,wave:0,label,
   condition:s=>(s.missions12.progress[key]||0)>=goal||s.missions12.carried.includes(key)})
  z.obj.unlock[0]=label
 }
 function migrate(s,b){
  // 이미 충족했으나 두 칸 제한 탓에 아직 받지 못한 일반 보상도 살린다.
  const q=s.missions12={progress:{},queue:[],carried:[],pin:''}
  for(const z of tasks)if(z.previous&&!have(b,z)&&ready(s,z.previous)){
   q.carried.push(z.key);q.queue.push(z.key)
  }
  delete s.replay
 }
 function record(g,key,n=1,sum=false){
  const q=ensure(g.b).missions12,z=byKey[key],goal=z.mission.goal
  const old=q.progress[key]||0
  if(old>=goal||!(n>0)||have(g.b,z)||q.carried.includes(key))return
  const v=Math.floor(Math.min(goal,sum?old+n:n))
  if(v<=old)return
  q.progress[key]=v
  if(v===goal)q.queue.push(key)
 }
 function measure(g){
  const {s,set,arms,merges,chests,kills}=g.r
  record(g,'m8',s.luck);record(g,'m27',s.dodge);record(g,'m25',s.armor)
  record(g,'m20',s.speed);record(g,'m10',s.hp);record(g,'w27',s.crit)
  record(g,'i119',set[4]);record(g,'i104',set[3]);record(g,'m23',merges)
  record(g,'i96',Math.max(...set));record(g,'w22',set.filter(n=>n>=2).length)
  record(g,'i113',chests);record(g,'m22',kills)
 }
 // 마당 수는 조건을 만족한 채 돌파한 최고 마당이다. 목표 마당을 지나친 뒤의 빌드는 소급하지 않는다.
 function cleared(g){
  const r=g.r,x=init(r),w=r.wave
  if(!r.hits)record(g,'m16')
  if(x.exitHp>0&&x.exitHp<=15)record(g,'i120')
  if(x.low12===true&&x.exitHp>0&&x.exitHp*5<=x.exitMax12)record(g,'i115')
  if(w<=10&&x.haste12<=-20)record(g,'w9',w)
  if(w<=12&&x.exitMax12<=35)record(g,'i116',w)
  if(w<=15&&x.rerolls12===0)record(g,'w42',w)
  if(w<=10&&r.arms.length>=6&&r.arms.every(a=>a.id===r.arms[0].id))record(g,'w34',w)
  if(x.reverse12)record(g,'i111',w)
 }
 const initial=W.filter(w=>!byKey['w'+w.id]).map(w=>w.id)
 const diverse=(s,d=0)=>s.stamps.reduce((n,bits)=>n+Number(!!(bits>>d)),0)
 const stamps=s=>s.stamps.reduce((n,bits)=>n+bits.toString(2).split('1').length-1,0)
 const maxRisk=s=>Math.max(s.legacy,diverse(s,4)>=3?5:diverse(s,3)>=2?4:diverse(s,2)>=1?3:2)
 const riskText=['기본','기본','기본','위험도 2 이상으로 탈 1종 완주','위험도 3 이상으로 탈 2종 완주','위험도 4 이상으로 탈 3종 완주']
 const have=(b,z)=>(z.type==='w'?b.road11.weapons:z.type==='i'?b.items:b.masks).includes(z.id)
 const ready=(s,z)=>z.condition?z.condition(s):s.steps[z.src].slice(z.risk).some(n=>n>=z.wave)
 function ensure(b){
  if(!b.road11){
   const weapons=[...new Set([...initial,...(b.seen?.w||[])])]
   const legacy=b.best>=2?Math.min(5,b.best+1):2
   b.road11={v:1,stamps:M.map(()=>0),steps:M.map(()=>[0,0,0,0,0,0]),best:M.map(()=>0),weapons,legacy,attempts:0}
   for(const id of [100,101,102,103])if(!b.items.includes(id))b.items.push(id)
  }
  if(!b.road11.missions12)migrate(b.road11,b)
  return b.road11
 }
 function reset(book,mode){
  const b=JSON.parse(JSON.stringify(book))
  if(mode==='secret'){
   b.masks=b.masks.filter(id=>id<30)
   const q=ensure(b).missions12
   for(const key of ['m30','m31'])delete q.progress[key]
   q.queue=q.queue.filter(k=>!secret(k))
   if(secret(q.pin))q.pin=''
   // 기존 엽전, 완주 도장, 이어하기의 r.roll·r.earned는 히든 조건에 더하지 않는다.
  }else if(mode==='all'){
   const fresh=G.meta();ensure(fresh)
   for(const key of ['best','masks','items','road11'])b[key]=fresh[key]
  }else throw Error('초기화 범위 오류')
  return b
 }
 function init(r){
  const x=r.plus11??={earned:[],stamp:false,newRisk:0,bananas:[],fruitLuck:0,fresh:0,coins:0,shields:0,
   extra:0,clones:[],zones:[],ticks:{},walk:0,beats:0,echoes:[],revive:false,phase:0,call:'',until:0,
   pulse:Math.max(1.6,2.7-(r.clock||0)),step:0,delay:0,box:false}
  if(x.sinmyeong==null){
   x.sinmyeong=0;x.fever=0;x.jangdan=0;x.feverCount=0
  }
  return x
 }
 function credit(g,win=false){
  const {b,r}=g,s=ensure(b),x=init(r),i=r.id,d=r.risk
  const before=maxRisk(s)
  s.best[i]=Math.max(s.best[i],r.wave)
  cleared(g)
  s.steps[i][d]=Math.max(s.steps[i][d],r.wave)
  if(win){
   x.stamp=!(s.stamps[i]&(1<<d))
   s.stamps[i]|=1<<d
   if(maxRisk(s)>before)x.newRisk=maxRisk(s)
  }
  grant(g,win)
 }
 // 조건을 달성한 모든 보상은 개수 제한 없이 장터·마당 정산·판 종료에서 즉시 해금한다.
 function grant(g,settle=false){
  const {b,r}=g,s=ensure(b),x=init(r),q=s.missions12
  const offer=[byKey.m30,byKey.m31]
  if(byKey[q.pin])offer.push(byKey[q.pin])
  offer.push(...tasks.filter(z=>z.src===r.id),...q.queue.map(k=>byKey[k]),...tasks)
  for(const z of offer){
   if(!z||have(b,z)||!ready(s,z))continue
   const list=z.type==='w'?s.weapons:z.type==='i'?b.items:b.masks
   list.push(z.id);x.earned.push(z.key)
   if(secret(z.key)&&x.noted)x.noted=x.noted.filter(k=>k!==z.key)
   if(q.pin===z.key)q.pin=''
   q.queue=q.queue.filter(k=>k!==z.key)
   if(!r.unlocked.includes(z.obj.name))r.unlocked.push(z.obj.name)
  }
 }
 // 게임 객체를 저장 데이터에 넣지 않는다. 시작/재개 때 실제 판과 장부를 연결한다.
 const owners14=new WeakMap()
 const copy14=o=>JSON.parse(JSON.stringify(o))
 function pinStatus(run,previewOffer){
  const game=owners14.get(run)
  if(!game||game.r!==run)return null
  const book=game.b.road11,q=book?.missions12,key=q?.pin,z=byKey[key]
  if(!z?.mission||have(game.b,z))return null
  const m=z.mission,title=m.title,goal=m.goal
  const answer=(current,bound,status,note)=>({title,current,goal:bound,status,note})
  if(ready(book,z)){
   const bound=({w9:-20,i116:35,i111:0,w34:6,i115:20,m16:0,i120:15})[key]??goal
   return answer(bound,bound,'ok','달성 완료 · 보상 대기 중')
  }
  let r=run,prefix='',invalid='',progress=q.progress
  if(previewOffer!=null){
   const o=Number.isInteger(previewOffer)?run.offers?.[previewOffer]:previewOffer
   if(run.mode!=='shop')invalid='장터에서 미리 볼 수 있어요'
   else if(o?.type==='roll'){
    if(run.money<game.rollCost()||run.offers.every(a=>a.lock))invalid='지금은 새로고칠 수 없어요'
    else{
     prefix='새로고침 후 · '
     const sim=new G(copy14(game.b),()=>{},()=>.5)
     sim.r=copy14(run)
     sim.roll()
     r=sim.r;progress=sim.b.road11.missions12.progress
    }
   }else if(!o||!['w','i'].includes(o.type)||!Number.isInteger(o.id)||!groups[o.type][o.id]||
      !Number.isInteger(o.t)||o.t<0||o.t>3||o.sold)invalid='구매할 수 없는 상품이에요'
   else{
    // 장터 상태만 복사한다. 실제 구매 규칙으로 세트·희생·자동 합성·도깨비탈 환급까지 계산한다.
    const sim=new G(copy14(game.b),()=>{},()=>0)
    sim.r=copy14(run)
    sim.r.offers=[copy14(o)]
    invalid=sim.canBuy(sim.r.offers[0])
    if(!invalid&&sim.buy(0)){r=sim.r;progress=sim.b.road11.missions12.progress;prefix='구매 후 · '}
   }
  }
  const x=r.plus11,s=r.s,fighting=r.mode==='fight'
  const out=(value,bound,status,note)=>answer(value,bound,invalid?'warn':status,invalid||prefix+note)
  const met=(value,bound,pass,note,late=false)=>out(value,bound,late?'fail':pass?'ok':'warn',late?'목표 마당을 지났어요 · 다음 판 재도전':note)
  const missed=n=>r.wave>n||r.wave===n&&!fighting
  const pct=v=>Math.ceil(1000*Math.max(0,v)/s.hp)/10
  const stats={m8:'luck',m27:'dodge',m25:'armor',m20:'speed',m10:'hp',w27:'crit'}
  if(stats[key]){
   const value=s[stats[key]]
   return met(value,goal,value>=goal,z.label)
  }
  switch(key){
   case 'w9':return met(s.haste,-20,s.haste<=-20,'10마당 종료 시 공속 보너스 −20% 이하 · 피버 제외',missed(10))
   case 'i116':return met(s.hp,35,s.hp<=35,'12마당 종료 시 최대 체력 35 이하',missed(12))
   case 'i111':return met(Math.min(s.melee,s.range),0,Math.min(s.melee,s.range)<=0,
    '완주 시 근접 '+s.melee+'% 또는 원거리 '+s.range+'% 중 하나가 0% 이하',missed(20))
   case 'w34':{
    const counts=new Map()
    for(const a of r.arms)counts.set(a.id,(counts.get(a.id)||0)+1)
    const n=Math.max(0,...counts.values()),mixed=counts.size>1
    if(M[r.id].slots<6)return out(n,6,'fail','이 탈은 무기 6칸을 장착할 수 없어요')
    return met(n,6,n>=6&&!mixed,mixed?'다른 무기가 섞였어요 · 10마당까지 한 종류만':'10마당까지 같은 무기 6칸 이상 · 등급 무관',missed(10))
   }
   case 'w42':{
    const n=x.rerolls12
    const waves=Math.min(15,Math.max(0,r.wave-(fighting||r.mode==='loss'?1:0)))
    if(n!==0)return out(waves,15,'fail',n>0?'새로고침 '+n+'회 · 다음 판 재도전':'이전 저장의 새로고침 이력이 없어요')
    return met(waves,15,true,'새로고침 0회 유지 · 무료도 횟수에 포함',missed(15))
   }
   case 'i106':return met(x.indirect12||0,40,(x.indirect12||0)>=40,fighting?'이 마당 간접 처치 · 가시·반사·화상 등':'지난 마당 기록 · 다음 마당에 0부터 시작')
   case 'm19':return met(r.money,500,r.money>=500,'장터에서 다음 마당 출발 시 500냥 보유')
   case 'i115':{
    const rate=pct(r.p.hp)
    if(fighting&&x.low12===false){
     const heal=Math.max(.1,1+s.heal/100)*18,room=Math.floor(s.hp*(20-heal+.00000001))/100
     const hint=room>0?'정산 전 체력 '+room+' 이하로 마치면 다음 마당 도전 가능':'정산 회복이 20% 이상 · 회복량을 낮춰 보세요'
     return out(rate,20,'fail',hint)
    }
    if(!fighting&&rate>20)return out(rate,20,'warn','시작 체력 20% 이하 필요 · 기본 정산 회복 18%')
    return met(rate,20,rate<=20,'진입부터 종료까지 체력 20% 이하 · 재생과 흡혈 주의')
   }
   case 'm16':return out(r.hits,0,fighting&&r.hits?'fail':r.hits?'warn':'ok',r.hits?'다음 마당에 무피격 도전':'무피격 유지')
   case 'i120':return met(Math.ceil(r.p.hp),15,r.p.hp>0&&r.p.hp<=15,'정산 회복 전 체력 1~15로 생존')
  }
  const v={
   i119:r.set[4],i104:r.set[3],i96:Math.max(...r.set),w22:r.set.filter(n=>n>=2).length,
   m23:r.merges,m22:r.kills,i113:r.chests,w43:fighting?r.roundGold:(progress.w43||0),i112:x.fresh,m18:Math.floor(x.healed12||0)
  }
  const current=v[key]??(progress[key]||0)
  return met(current,goal,current>=goal,z.label)
 }
 if(typeof window!=='undefined')window.__talpanPinStatus=pinStatus

 const P=G.prototype
 function wrap(name,fn){
  const base=P[name]
  if(typeof base!=='function')throw Error('탈판 1.1 연결 실패 · '+name)
  P[name]=function(...args){return fn.call(this,base.bind(this),...args)}
 }
 wrap('refresh',function(base){
  owners14.set(this.r,this)
  const out=base(),r=this.r
  if(!this.settling12&&r.mode==='fight'&&r.p.hp*5>r.s.hp)init(r).low12=false
  measure(this);return out
 })
 wrap('finish',function(base){
  if(this.r.mode!=='fight')return base()
  const r=this.r
  Object.assign(init(r),{exitHp:r.p.hp,exitMax12:r.s.hp,haste12:r.s.haste,reverse12:r.s.melee<=0||r.s.range<=0})
  this.settling12=true
  try{return base()}finally{this.settling12=false}
 })
 wrap('heal',function(base,n){
  const r=this.r,hp=r.p.hp,out=base(n)
  if(!this.settling12&&r.mode==='fight'&&r.p.hp>hp){
   const x=init(r),old=x.healed12||0
   if(r.p.hp*5>r.s.hp)x.low12=false
   x.healed12=old+(r.p.hp-hp)
   if(Math.floor(x.healed12)>Math.floor(old))record(this,'m18',x.healed12)
  }
  return out
 })
 wrap('start',function(base,id,d){
  if(d>maxRisk(ensure(this.b)))return false
  return base(id,d)
 })
 wrap('resume',function(base,r){
  const s=ensure(this.b)
  for(const a of [...r.arms,...r.offers.filter(o=>o.type==='w')])if(!s.weapons.includes(a.id))s.weapons.push(a.id)
  // 구버전의 2마당 이후 세이브에는 이전 상점들의 새로고침 합계가 없다.
  const x=init(r)
  if(x.rerolls12==null)x.rerolls12=r.wave===1?(r.roll||0):-1
  return base(r)
 })
 wrap('begin',function(base){
  const x=init(this.r)
  x.guardUntil14=0
  if(this.r.mode==='shop')record(this,'m19',this.r.money)
  if(this.r.wave===1)x.rerolls12=0
  Object.assign(x,{indirect12:0,low12:true,bananas:[],clones:[],zones:[],ticks:{},walk:0,beats:0,echoes:[],step:0,phase:0,call:'',until:0,
   pulse:2.7,delay:0,box:false,bossSaid:false})
  this.r.loot=(this.r.loot||0)+x.extra;x.extra=0
  return base()
 })
 wrap('advance',function(base){
  const r=this.r
  if(r.mode==='fight'&&r.wave<20)credit(this)
  if(r.mode==='chest')record(this,'i113',r.chests)
  if(r.mode!=='fight')grant(this)
  return base()
 })
 wrap('end',function(base,win){
  const s=ensure(this.b),r=this.r,x=init(r)
  if(!x.ended){s.attempts++;if(win)credit(this,true);else grant(this,r.wave>1);x.ended=true}
  return base(win)
 })
 wrap('roll',function(base,free=false){
  const r=this.r,x=init(r),ok=base(free)
  if(!ok)return ok
  // 최초 진열은 roll(true). 무료 특성이라도 직접 누른 성공 건은 roll(false).
  if(!free){if(x.rerolls12>=0)x.rerolls12++;record(this,'m30',1,true);grant(this)}
  if(!free&&r.bag[114]&&r.roll===1){if(r.wave<19)x.extra++;else this.earn(28)}
  return ok
 })
 wrap('canBuy',function(base,o){
  if(o&&!o.sold&&o.type==='w'&&!ensure(this.b).weapons.includes(o.id))return '미해금'
  return base(o)
 })
 E[26].ai='mist11';E[26].info='그림자 세 곳을 벗어나세요. 반피부터 발밑에 잔상이 한 번 더 생깁니다.'
 E[27].ai='maul11';E[27].info='십자 방망이의 틈으로 이동하세요. 반피부터 45도 돌아가며 두 번 내리칩니다.'
 return {D,G,wrap,ensure,init,pinStatus,credit,record,grant,reset,tagName,tasks,byKey,ready,have,routes,diverse,stamps,maxRisk,riskText}
})(typeof TP==='undefined'?require('../data.js'):TP,typeof Talpan==='undefined'?require('../engine.js'):Talpan)
if(typeof module!=='undefined')module.exports=TalRoad
