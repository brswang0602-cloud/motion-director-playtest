'use strict'
;(()=>{
 const data=window.studyCards, prefs='md.learning.check.v1'
 const pin=()=>{try{return data.find(c=>c.url===localStorage.getItem(prefs))}catch{return null}}
 function choose(opts){
  const text=opts.view+' '+(opts.brief||'')+' '+(opts.intent||'')
  const early=!['polish','animation'].includes(opts.stage)
  const list=[pin(),data[24],data[28],data[22],data[19],data[23]]
  if(/FPP|第一人称/i.test(text))list.push(data[12])
  if(/步|走|跑|落地|脚/.test(text))list.push(data[25])
  if(/颤|抖|蓄|紧张/.test(text))list.push(data[17])
  if(/TPP|第三人称|手|接触|特写|道具|抓|握/i.test(text))list.push(data[4])
  if(/表演|情绪|演出|反应/.test(text))list.push(data[27])
  if(early)list.push(data[20],data[21])
  else list.push(data[26],data[10],data[30])
  return [...new Set(list.filter(Boolean))].filter(item=>!early||!['Polish','Animation / Polish'].includes(item.stage)).slice(0,12)
 }
 const update=()=>{
  const p=pin()
  $('mdLearn').title=p?'审片重点 · '+p.title:'动画拉片与审片练习'
  $('mdLearn').classList.toggle('connected',!!p)
  if($('mdPinHint'))$('mdPinHint').textContent=p?'拉片重点 · '+p.rule:'已按视角与阶段匹配拉片要点。云端审片采用这些规则，本机分析仅供人工参考。'
 }
 $('mdLearn').onclick=()=>{stop();window.open('./learn.html','_blank','noopener,noreferrer')}
 addEventListener('storage',e=>{if(e.key===prefs){update();if(dialog.open&&el('dialog [name="permit"]'))el('dialog [name="permit"]').checked=false}})
 update()
 window.mdLearn={choose,update,pin}
 mdModels.setupMain()
})()
