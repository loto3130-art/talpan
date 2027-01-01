'use strict'
// 탈판 1.1 — 기존 ID와 저장 키를 유지한다. 판정 계열 f와 세트 계열 tags를 구분한다.
const TalRoad=((D,G)=>{
 const {masks:M,weapons:W,goods:I,enemies:E,families:F}=D
 if(M.length!==30||W.length!==48||I.length!==100)throw Error('탈판 원본 데이터의 버전 또는 중복 설치를 확인하세요.')
 const extra={2:5,4:2,5:5,6:9,7:0,9:2,10:8,11:9,12:6,14:0,17:9,19:1,20:9,21:5,22:5,23:6,24:1,28:0,30:9,33:5,34:5,35:8,36:3,37:2,39:2,40:1,42:2,43:1,44:0,45:5,46:2,47:2}
 for(const w of W)w.tags=extra[w.id]==null?[w.f]:[w.f,extra[w.id]]
 const tagName=w=>w.tags.map(i=>F[i].name).join(' + ')
 function addMask(name,title,good,skill,bad,stats,start){
  M.push({id:M.length,name,title,good,skill,bad,stats,start,slots:6,hpRate:1})
 }
 addMask('우탕이탈','바나나 잔치','행운 +18 · 12마리마다 바나나','주워서 체력 5 회복 · 만피면 행운 +2 (최대 +30)','피해 −10% · 상점 가격 +5%',{luck:18,damage:-10,discount:-5},[26,12])
 addMask('정미년탈','2027 붉은 양','판 수당 +7 · 엽전 20냥 획득마다 수호 1회','수호가 깨지면 양뿔 충격파 · 최대 2회 보유','공격 속도 −10% · 이동 속도 −5%',{harvest:7,haste:-10,speed:-5},[29,16])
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
 const quest=s=>s.replay||s
 gate('m',30,14,10,0,'할미탈 10마당 돌파 · 서로 다른 탈 2종으로 완주',s=>quest(s).best[14]>=10&&diverse(quest(s))>=2)
 gate('m',31,30,20,1,'우탕이탈 위험도 1 이상 완주 · 서로 다른 탈 3종으로 완주',s=>won(quest(s),30,1)&&diverse(quest(s))>=3)
 gate('i',121,30,10);gate('i',114,31,10)
 gate('w',9,26,20,3);gate('w',40,29,20,3);gate('w',34,17,20,3);gate('w',46,11,20,3)
 gate('i',90,27,20,3);gate('i',97,21,20,3);gate('i',98,30,20,4);gate('i',99,31,20,4)
 const initial=W.filter(w=>!byKey['w'+w.id]).map(w=>w.id)
 const won=(s,id,d=0)=>Boolean(s.stamps[id]>>d)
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
  return b.road11
 }
 function reset(book,mode){
  const b=JSON.parse(JSON.stringify(book))
  if(mode==='secret'){
   b.masks=b.masks.filter(id=>id<30)
   ensure(b).replay={best:M.map(()=>0),stamps:M.map(()=>0)}
  }else if(mode==='all'){
   const fresh=G.meta();ensure(fresh)
   for(const key of ['best','masks','items','road11'])b[key]=fresh[key]
  }else throw Error('초기화 범위 오류')
  return b
 }
 function init(r){
  return r.plus11??={earned:[],stamp:false,newRisk:0,bananas:[],fruitLuck:0,fresh:0,coins:0,shields:0,
   extra:0,clones:[],zones:[],ticks:{},walk:0,beats:0,echoes:[],revive:false,phase:0,call:'',until:0,
   pulse:Math.max(1.6,2.7-(r.clock||0)),step:0,delay:0,box:false}
 }
 function credit(g,win=false){
  const {b,r}=g,s=ensure(b),x=init(r),i=r.id,d=r.risk
  const before=maxRisk(s)
  s.best[i]=Math.max(s.best[i],r.wave)
  if(s.replay)s.replay.best[i]=Math.max(s.replay.best[i],r.wave)
  s.steps[i][d]=Math.max(s.steps[i][d],r.wave)
  if(win){
   x.stamp=!(s.stamps[i]&(1<<d))
   s.stamps[i]|=1<<d
   if(s.replay)s.replay.stamps[i]|=1<<d
   if(maxRisk(s)>before)x.newRisk=maxRisk(s)
  }
  grant(g,win)
 }
 // 다른 길의 대기 보상은 이번 판의 목표가 정산된 후에만 지급한다.
 function grant(g,settle){
  const {b,r}=g,s=ensure(b),x=init(r),i=r.id
  for(const z of [...tasks.filter(z=>z.type==='m'&&z.id>=30),...tasks.filter(z=>z.src===i),...(settle?tasks:[])]){
   if(x.earned.length>=2)return
   if(have(b,z)||!ready(s,z))continue
   const list=z.type==='w'?s.weapons:z.type==='i'?b.items:b.masks
   list.push(z.id);x.earned.push(z.key)
   const name=z.obj.name
   if(!r.unlocked.includes(name))r.unlocked.push(name)
  }
 }
 const P=G.prototype
 function wrap(name,fn){
  const base=P[name]
  if(typeof base!=='function')throw Error('탈판 1.1 연결 실패 · '+name)
  P[name]=function(...args){return fn.call(this,base.bind(this),...args)}
 }
 wrap('start',function(base,id,d){
  if(d>maxRisk(ensure(this.b)))return false
  return base(id,d)
 })
 wrap('resume',function(base,r){
  const s=ensure(this.b)
  for(const a of [...r.arms,...r.offers.filter(o=>o.type==='w')])if(!s.weapons.includes(a.id))s.weapons.push(a.id)
  init(r);return base(r)
 })
 wrap('begin',function(base){
  const x=init(this.r)
  Object.assign(x,{bananas:[],clones:[],zones:[],ticks:{},walk:0,beats:0,echoes:[],step:0,phase:0,call:'',until:0,
   pulse:2.7,delay:0,box:false,bossSaid:false})
  this.r.loot=(this.r.loot||0)+x.extra;x.extra=0
  return base()
 })
 wrap('advance',function(base){if(this.r.mode==='fight'&&this.r.wave<20)credit(this);return base()})
 wrap('end',function(base,win){
  const s=ensure(this.b),r=this.r,x=init(r)
  if(!x.ended){s.attempts++;if(win)credit(this,true);else if(r.wave>1)grant(this,true);x.ended=true}
  return base(win)
 })
 wrap('roll',function(base,free=false){
  const r=this.r,x=init(r),ok=base(free)
  if(!ok)return ok
  if(!free&&r.bag[114]&&r.roll===1){if(r.wave<19)x.extra++;else this.earn(28)}
  return ok
 })
 wrap('canBuy',function(base,o){
  if(o&&!o.sold&&o.type==='w'&&!ensure(this.b).weapons.includes(o.id))return '미해금'
  return base(o)
 })
 E[26].ai='mist11';E[26].info='그림자 세 곳을 벗어나세요. 반피부터 발밑에 잔상이 한 번 더 생깁니다.'
 E[27].ai='maul11';E[27].info='십자 방망이의 틈으로 이동하세요. 반피부터 45도 돌아가며 두 번 내리칩니다.'
 return {D,G,wrap,ensure,init,credit,reset,tagName,tasks,byKey,ready,have,routes,diverse,stamps,maxRisk,riskText}
})(typeof TP==='undefined'?require('../data.js'):TP,typeof Talpan==='undefined'?require('../engine.js'):Talpan)
if(typeof module!=='undefined')module.exports=TalRoad
