'use strict'
;(()=>{
 const data=window.studyCards, prefs='md.learning.check.v1'
 const pin=()=>{try{return data.find(c=>c.url===localStorage.getItem(prefs))}catch{return null}}
 const cues=[
  [/机位|镜头|构图|遮挡|景别|视线|焦点|视野|剪辑|摄影|运镜|入画|出画/,'镜头'],
  [/手掌|手部|手指|拿起|接触|握|道具|抬脚|支撑|重心|滑步|受力|穿插|贴合/,'接触'],
  [/起势|姿势|pose|动势|剪影|负形|对称|肩胯|动作线/i,'姿势'],
  [/节奏|拍点|速度|间距|停留|重音|顿帧|过渡|曲线|弧线|跟随|重叠|延迟|惯性/,'节奏'],
  [/演技|表演|情绪|紧张|蓄力|蓄能|颤抖|犹豫|紧绷|松弛|反应|角色性格/,'表演'],
  [/预演|分镜|流程|粗排|细化|阻塞|关键帧|控制器|插值|blocking|polish/i,'流程']
 ]
 const domains=[
  [/FPP|第一人称/i,/第一人称|First.Pers(on|ective)|FPP/i,'第一人称'],
  [/TPP|第三人称/i,/第三人称|接触|机位|全身|镜头/,'第三人称'],
  [/蓄能|颤|抖|紧绷|振动|战栗/,/颤|振动|vibration|抖动/i,'张力与振动'],
  [/接触|握|道具|拿|手掌|抓|松手|抬起|推拉/,/接触|道具|抓|推拉|受力|重量/,'接触与受力'],
  [/脚|跑|走|支撑|落地|步态|重心/,/步态|步行|脚|重心|落地|跑步/,'重心与步态'],
  [/卡通|夸张|风格化/,/夸张|卡通|风格化|夸大|偏离参考/,'风格化'],
  [/写实|重量/,/力学|惯性|重心|负重|受力|体重|重量/,'身体力学'],
  [/特写|遮挡|构图|画面中心|视野/,/特写|焦点|遮挡|视觉重心|视线|画幅/,'画面可读性'],
  [/跟随|延迟|重叠|惯性/,/重叠|跟随|惯性|overlapping/i,'重叠与跟随'],
  [/蓄力|预备|起势|反向|反作用/,/预备|蓄力|反向|反作用/,'预备与反应']
 ]
 function choose(opts={},blind=false){
  const marked=blind?null:pin(),text=[opts.view,opts.style,opts.brief,opts.intent].filter(Boolean).join(' ')
  const stage=String(opts.stage||'unknown').toLowerCase(),early=!['polish','animation'].includes(stage)
  const catalog=data.flatMap((card,i)=>{
   const steps=card.stage.toLowerCase().split(/\s*\/\s*/)
   const broad=card.stage==='全阶段'
   if(!broad&&(early&&!steps.some(x=>x==='layout'||x==='blocking')||stage==='animation'&&steps.length===1&&steps[0]==='polish'))return []
   const body=card.title+' '+card.rule
   if(/第一人称|first.person/i.test(body)&&!/第一人称|FPP/i.test(text)&&card!==marked)return []
   if(/第三人称|TPP/.test(body)&&/第一人称|FPP/i.test(text)&&card!==marked)return []
   let score=0,why=[]
   if(card===marked){score+=300;why.push('手动指定')}
   for(const [re,test,label] of domains)if(re.test(text)&&test.test(body)){score+=14;why.push(label)}
   for(const [re,topic] of cues)if(re.test(text)&&card.topic===topic){score+=11;why.push('动作意图')}
   if(steps.includes(stage)){score+=7;why.push('制作阶段')}
   if(broad)score+=4
   if(/节拍|接触建立|负形|拍点|视线|切镜|动作线/.test(card.rule))score+=3
   if(stage==='layout'&&card.topic==='镜头'||early&&card.topic==='姿势')score+=6
   if(!early&&/重叠|间距|惯性|力的传递|传力/.test(card.rule))score+=4
   if(card.boundary)score+=1
   return [{...card,i,score,why:why[0]||'基础检查'}]
  }).sort((a,b)=>b.score-a.score||a.i-b.i)
  const out=[]
  function take(c){if(c&&!out.includes(c))out.push(c)}
  take(catalog.find(c=>c.url===marked?.url))
  for(const topic of ['姿势','节奏','镜头','接触','表演'])take(catalog.find(c=>c.topic===topic))
  if(!early)take(catalog.find(c=>/重叠|跟随/.test(c.title)))
  if(stage==='blocking')take(catalog.find(c=>/Blocking/.test(c.title)))
  for(const c of catalog)if(out.length<10&&out.filter(y=>y.topic===c.topic).length<3)take(c)
  return out.slice(0,10)
 }
 const rule=c=>c.rule+(c.boundary?' 注意'+c.boundary:'')
 function update(){
  const p=pin(),form=$('mdPinHint')?.closest('form')
  $('mdLearn').title=p?'审片重点 · '+p.title:'动画拉片与审片练习 · '+data.length+' 条'
  $('mdLearn').classList.toggle('connected',!!p)
  if(!form)return
  const f=form.elements
  let phase='unknown'
  try{phase=localLibrary.decide({stage:f.stage.value,brief:f.brief.value,start:+f.start.value,end:+f.end.value},m).scope}catch{}
  const items=choose({stage:phase,brief:f.brief.value,view:f.view.value,style:f.style.value})
  const marked=items.some(c=>c.url===p?.url)
  $('mdPinHint').textContent=(p?(marked?'拉片重点 · '+p.rule:'已指定的练习属于后续阶段，本轮暂缓。'):'按阶段、视角与意图匹配 '+items.length+' 条。')+(f.engine?.value==='browser'?' 本机模式供人工核查。':' 云端只发送检查要点。')
  if($('mdRuleList'))$('mdRuleList').innerHTML=list(items)
 }
 function list(items){
  return items.map(c=>'<details><summary>'+esc(c.topic)+' · '+esc(c.title)+'</summary><div>'+esc(c.rule)+'</div>'+(c.boundary?'<div class="mdCaveat">排除误判　'+esc(c.boundary)+'</div>':'')+'<a href="'+esc(c.url)+'" rel="noopener noreferrer" target="_blank">'+esc(c.author)+' · '+esc(c.sourceLevel)+'</a></details>').join('')
 }
 function bind(form){
  for(const ev of ['input','change'])form.addEventListener(ev,update)
  form.elements.brief.addEventListener('md-dictate',update)
  update()
 }
 $('mdLearn').onclick=()=>{stop();window.open('./learn.html','_blank','noopener,noreferrer')}
 addEventListener('storage',e=>{if(e.key===prefs||e.key===null){update();const c=el('dialog [name="permit"]');if(c)c.checked=false}})
 window.mdLearn={choose,update,pin,rule,bind,list}
 update()
 mdModels.setupMain()
})()
