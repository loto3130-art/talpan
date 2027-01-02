'use strict'
// 1차 빌드에는 대공연·결말·시련 진입점이 없다. 저장이나 보상에 접근하지 않는다.
;(A=>{
 A.core16.endgame=Object.freeze({enabled:false})
 if(typeof module!=='undefined')module.exports=A.core16.endgame
})(typeof TalRoad==='undefined'?require('../plus11/road.js'):TalRoad)
