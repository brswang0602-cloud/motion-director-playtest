'use strict'
// This control changes the review scope, never the source clip or the saved findings.
const productionUI=(()=>{
 const labels={auto:'自动识别',layout:'Layout',blocking:'Blocking',animation:'Animation',polish:'Polish'}
 const source={manual:'手动指定',brief:'需求指定',filename:'文件名提示',motion:'帧间变化',vision:'画面初筛',uncertain:'依据不足'}
 const priorities={layout:'机位、调度、构图、关键 Pose 与大节奏',blocking:'关键 Pose、动势、剪影与节奏',animation:'传力、弧线、间距与重叠动作',polish:'接触与末端稳定性，微表演需人工复核',unknown:'先看关键 Pose、构图与节奏'}
 const choices=(value,auto=labels.auto)=>Object.entries({...labels,auto}).map(([k,title])=>'<option value="'+k+'"'+(k===value?' selected':'')+'>'+esc(title)+'</option>').join('')
 let picked='auto',automatic=null,state=null,legacy=false,showLater=false
 const key=()=> 'motiontest.md9.stage.'+m.id
 const status=p=>p.stage==='unknown'||p.confidence==='低'?'待确认':p.title
 const origin=p=>(source[p.source]||'待确认')+(['manual','brief'].includes(p.source)?'':' · '+p.confidence+'置信')
 const reviewed=()=>model?.production
 const label=p=>p.stage==='unknown'?'阶段待确认':p.title+(p.confidence==='低'?'（待确认）':'')
 function current(){
  if(picked==='auto')return automatic
  return {stage:picked,title:labels[picked],confidence:'高',source:'manual',scope:picked,
          coreOnly:['layout','blocking'].includes(picked),priority:priorities[picked],reason:'已指定 '+labels[picked]+'，本片的审片表单将沿用该阶段。'}
 }
 function deferred(q){
  if(!state?.coreOnly||legacy||q.status!=='pending'||q.region||q.src==='手动')return false
  // Old automatic measurements report frame holds. These are often intentional in blocking.
  return q.level==='animation'||q.level==='polish'||(q.src==='测量'&&!q.title.includes('显示间隔'))
 }
 const visible=q=>showLater||!deferred(q)
 function markVisible(mark,f){
  if(mark.manual||showLater||legacy||!state?.coreOnly)return true
  const owners=issues.filter(q=>q.frame===f&&q.marks?.some(b=>b===mark||JSON.stringify(b)===JSON.stringify(mark)))
  return !owners.length||owners.some(visible)
 }
 function caption(){
  if(!state)return ''
  if(legacy)return ''
  if(showLater)return '含后续阶段的历史意见 · '
  if(!reviewed()||state.stage!==reviewed().stage)return '筛选阶段 '+label(state)+' · '
  return '审片阶段 '+label(state)+' · '
 }
 function render(){
  if(!m||!state)return
  const later=issues.filter(deferred).length
  const btn=$('phaseInfo')
  $('phaseChoice').innerHTML=choices(picked,'自动 · '+status(automatic))
  $('phaseChoice').title=state.reason
  $('phasePriority').textContent=(legacy?'示范意见 · ':'')+(priorities[state.scope]||state.priority)
  $('phasePriority').title=state.priority
  $('phaseBadge').hidden=!later
  $('phaseBadge').textContent=showLater?'收起细化':'暂缓 '+later+' 条'
  $('phaseBadge').title=showLater?'收起后续阶段的历史意见':'临时查看后续阶段的历史意见'
  $('phaseBadge').setAttribute('aria-pressed',String(showLater))
  btn.textContent=picked==='auto'?'判断依据':'审片范围'
  btn.title=origin(state)+' · '+state.reason
  $('phaseBar').hidden=false
  // Old summaries may explicitly list details excluded by the new scope.
  const stale=!legacy&&state.coreOnly&&(!reviewed()?.coreOnly||reviewed()?.stage!==state.stage)
  $('summary').hidden=!!(stale&&model&&!showLater)
  for(const line of $$('#coupling .cameraSummary'))line.hidden=$('summary').hidden
 }
 function change(){
  endTake();stop();selected=-1;tab='all'
  if(active&&!visible(active)){active=null;setMode('clean')}
  render();markers();cards();update()
 }
 function load(){
  const last=reviewed()
  let pref
  try{pref=JSON.parse(localStorage.getItem(key())||'null')}catch{}
  const matches=pref&&pref.review===(model?.finished||0)
  const choice=matches?pref.value:model?.request?.stage
  picked=Object.hasOwn(labels,choice)?choice:'auto'
  automatic=(last&&last.source!=='manual'?last:m.stageHint)||{title:'待确认',stage:'unknown',scope:'unknown',priority:priorities.unknown,source:'uncertain',confidence:'低',coreOnly:true,reason:'暂无制作阶段证据。'}
  state=current()
  // Historical reviews were not requested with a phase. Keep them accessible until the user filters.
  legacy=!!model&&!last&&picked==='auto'
  showLater=false
  const catalog=[...(m.guide?.notes||[]),...(model?.issues||[]),...(m.notes||[]),...(m.issues||[])]
  for(const q of issues)if(!q.level&&q.src!=='手动'){
   const found=catalog.find(item=>item.frame===q.frame&&item.title===q.title)
   if(found?.level)q.level=found.level
  }
  $('phaseChoice').onchange=e=>{
   picked=e.target.value
   try{localStorage.setItem(key(),JSON.stringify({value:picked,review:model?.finished||0}))}catch{msg('本次选择仅在当前页面生效。')}
   legacy=!!model&&!last&&picked==='auto'
   state=current();showLater=false;change()
   msg('已切换审片重点 · '+(model?'仅筛选现有草稿，重新审片后生成新意见':'开始审片后将按此范围核对'))
  }
  $('phaseBadge').onclick=()=>{showLater=!showLater;change()}
  $('phaseInfo').onclick=()=>{
   const p=state
   const ran=last?'上次按 '+esc(label(last))+' 复核 F'+model.reviewStart+'–F'+model.reviewEnd+'。'+(model.deferred?'已排除不属于本阶段的细化项。':''):(model?'这是预先制作的示例。选择阶段后可以重新分析。':'尚未运行本机分析。')
   modal('制作阶段与审片重点',`<div class="phaseSheet">
    <b>${esc(label(p))}</b><span>${esc(origin(p))}</span><p>${esc(p.reason)}</p>
    ${Object.keys(labels).slice(1).map(k=>'<div class="phaseLine '+(k===p.scope?'phaseActive':'')+'"><strong>'+labels[k]+'</strong><span>'+priorities[k]+'</span></div>').join('')}
    <p>${esc(p.priority)}。${ran}</p>
    <p>手动选择优先。自动识别先读取明确需求，结合文件名与当前选段的帧间变化预判，审片时结合可识别的人体关节运动。无法确定时只审构图、关键姿势与节奏。</p>
    <p>切换阶段仅筛选本片已有的待审意见，不会自动开始分析。已采纳、手动与框选记录保留。切回自动可恢复历史视图。</p>
    <div class="row actions"><button class="primary" id="phaseDone">知道了</button></div></div>`)
   $('phaseDone').onclick=()=>dialog.close()
  }
  render()
 }
 function connect(form,field,seed){
  const clip=m
  const inherited=seed&&(seed.stage||seed.q?.region?.stage)
  const value=inherited||picked
  const area=document.createElement('div')
  area.className='phaseInput'
  area.innerHTML='<label>制作阶段<select name="stage">'+choices(value)+'</select></label><div aria-live="polite"><b></b><span></span><small></small></div>'
  field.closest('label').before(area)
  const f=form.elements
  let timer,seq=0
  const display=h=>{
   area.querySelector('b').textContent=label(h)+' · '+origin(h)
   area.querySelector('span').textContent=h.priority
   area.querySelector('small').textContent=['manual','brief'].includes(h.source)?'':h.reason
  }
  const check=()=>{
   const turn=++seq;clearTimeout(timer)
   const start=Number(f.start.value),end=Number(f.end.value)
   if(!f.start.value||!f.end.value||end<start||start<0||end>=clip.count)return
   const req={stage:f.stage.value,brief:field.value,start,end}
   timer=setTimeout(async()=>{
    try{
     const hint=await api('stage/'+clip.id,req)
     if(turn===seq&&form.isConnected&&m===clip)display(hint)
    }catch{if(turn===seq&&form.isConnected)area.querySelector('b').textContent='阶段预判暂不可用'}
   },100)
  }
  form.addEventListener('input',check)
  form.addEventListener('change',check)
  // Also follow streaming dictation, which supplies its own change callback.
  field.addEventListener('md-dictate',check)
  check()
 }
 return {load,render,connect,visible,markVisible,caption,label,forget:id=>localStorage.removeItem('motiontest.md9.stage.'+id)}
})()
