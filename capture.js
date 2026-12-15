'use strict'
;(()=>{
 const removed=new Map()
 let draft=null,voice=null,manual=false,boxes=[],refuseFrame=false,alt=null,finishing=false,placement=false
 const penTools=$('quickMemory'),micSVG=penTools.innerHTML
 const composer=document.createElement('section')
 composer.id='dcCapture';composer.hidden=true
 composer.innerHTML='<div class="dcLine"><b id="capAt"></b><span id="capCount"></span><span class="grow"></span><button id="capTune" aria-label="调整摘要和分类" title="调整摘要和分类">'+ico('sliders-horizontal')+'</button><button id="capHide" title="收起，保留本帧反馈" aria-label="收起编辑">'+ico('chevron-up')+'</button></div>'+
  '<textarea id="capRaw" maxlength="2000" rows="3" aria-label="反馈原话" placeholder="写下这帧的问题，或点话筒口述…"></textarea>'+
  '<div id="capLive" role="status" hidden></div><div id="capTarget" hidden></div>'+
  '<div class="dcCaption">'+ico('type')+'<input maxlength="22" id="capNote" aria-label="画面短批注" placeholder="自动提炼画面短句" autocomplete="off"><button id="capPin" aria-label="指定短句位置" title="点此后在画面上放置短句">'+ico('map-pin')+'</button></div>'+
  '<div id="capMore" hidden><label>反馈标题<input maxlength="52" id="capTitle"></label><label>修改建议<textarea id="capAdvice" maxlength="350" rows="3"></textarea></label><div class="dcLine"><select id="capCat" aria-label="反馈分类"><option value="pose">姿态</option><option value="rhythm">节奏</option><option value="space">空间</option></select><button id="capAuto">重新提炼</button></div></div>'+
  '<div class="dcLine dcBottom"><button id="capSpeak" aria-label="开始或暂停普通话听写" title="普通话听写可能由浏览器在线处理">'+micSVG+'听写</button><button id="capBook" aria-label="保存到经验库" title="另存到经验库">'+ico('bookmark')+'</button><div class="grow"></div><button id="capDone" class="primary" title="完成本条反馈　⌘ / Ctrl + Enter">完成</button></div>'
 el('aside').insertBefore(composer,$('scroll'))
 const raw=$('capRaw'),note=$('capNote'),title=$('capTitle'),advice=$('capAdvice'),status=$('capLive'),category=$('capCat')
 const at=(f=frame)=>(annotations[f]||[])
 const marks=q=>at(q.frame).filter(a=>a.captureId===q.uid)
 const visible=a=>!a.captureId||issues.some(q=>q.uid===a.captureId&&q.status!=='ignored')
 const hideStatus=()=>{status.hidden=true}
 const show=t=>{status.textContent=t;status.hidden=false}
 const indicate=()=>{
  const live=!!voice?.active()
  penTools.classList.toggle('recording',live)
  penTools.dataset.hint=live?'结束听写　M':'语音反馈　M'
  penTools.setAttribute('aria-pressed',String(live))
  $('capSpeak').classList.toggle('recording',live)
  if(live)status.hidden=false
 }
 new MutationObserver(indicate).observe($('capSpeak'),{attributes:true,attributeFilter:['data-state']})
 function statusCount(){
  if(!draft)return
  const num=marks(draft).length
  $('capCount').textContent=num?num+' 笔':'本帧反馈'
  $('capAt').textContent=F(draft.frame)
 }
 const exists=q=>!!(q.raw?.trim()||q.note||q.handEdited?.advice&&q.advice||q.handEdited?.title&&q.title||marks(q).length)
 const render=()=>{store();markers();cards();ink()}
 function target(){
  const t=$('capTarget')
  const f=alt
  t.hidden=!draft||refuseFrame||!Number.isInteger(f)||f===draft.frame
  if(t.hidden)return
  const pinned=!!marks(draft).length||!!draft.anchor||manual
  t.innerHTML='<span>'+(pinned?'原话提及 ':'完成时定位到 ')+F(f)+'</span><button>'+(pinned?'移至 '+F(f):'留在 '+F(draft.frame))+'</button>'
  t.lastElementChild.onclick=()=>{
   if(pinned)moveTo(draft,f)
   refuseFrame=true;t.hidden=true
  }
 }
 function moveTo(q,f){
  if(!Number.isInteger(f)||f<0||f>=m.count||q.frame===f)return
  const prev=q.frame,inked=marks(q)
  annotations[prev]=at(prev).filter(a=>a.captureId!==q.uid)
  if(inked.length)(annotations[f]??=[]).push(...inked)
  delete stack[f];delete stack[prev]
  q.frame=q.start=q.end=f
  issues.sort((a,b)=>a.frame-b.frame)
  frame=f;selected=-1;update();statusCount();render()
 }
 function sync(){
  if(!draft)return
  const q=draft,lock=q.handEdited??={}
  q.raw=raw.value
  const brief=window.mdCondense(q.raw,{frame:q.frame,count:m.count})
  if(!lock.note)note.value=brief.note||''
  if(!lock.title)title.value=brief.title||note.value||''
  if(!lock.advice)advice.value=brief.advice||note.value||''
  if(!lock.category)category.value=brief.category||'pose'
  q.note=note.value.trim()
  q.approvedFields=true
  q.title=title.value.trim()||q.note||'手绘批注'
  q.advice=advice.value.trim()
  q.category=category.value
  if(alt!==brief.suggestedFrame)refuseFrame=false
  alt=brief.suggestedFrame
  if(exists(q)){
   if(!issues.includes(q)){removed.delete(q.uid);issues.push(q);issues.sort((a,b)=>a.frame-b.frame)}
   tab='all';active=q
  }else if(issues.includes(q)){
   issues=issues.filter(x=>x!==q)
   if(active===q)active=null
  }
  statusCount();target();render()
 }
 function reconcile(){
  const old=issues.length
  for(const a of at())if(a.captureId&&removed.has(a.captureId)){
   const prior=removed.get(a.captureId)
   if(prior.key===m.id&&!issues.includes(prior.q)){
    issues.push(prior.q);issues.sort((a,b)=>a.frame-b.frame)
    removed.delete(a.captureId)
   }
  }
  issues=issues.filter(q=>{
   if(!q.capture||exists(q))return true
   removed.set(q.uid,{key:m.id,q})
   if(removed.size>80)removed.delete(removed.keys().next().value)
   return false
  })
  if(active&&!issues.includes(active))active=null
  if(draft){statusCount();target();cards()}
  else if(old!==issues.length)cards()
 }
 function finish(apply=false){
  if(!draft)return
  const q=draft
  voice?.dispose();voice=null;indicate()
  if(apply&&!manual&&!refuseFrame&&!q.anchor&&!marks(q).length&&issues.includes(q)&&Number.isInteger(alt))moveTo(q,alt)
  draft=null;placement=false;finishing=false;alt=null
  composer.hidden=true;document.body.classList.remove('dcWriting')
  if(pen==='text')setTool('select')
  if(composer.contains(document.activeElement))document.activeElement.blur()
  if(active===q&&issues.includes(q)&&innerWidth>920)el('.card.active')?.scrollIntoView({block:'nearest'})
  if(m)store()
 }
 function begin(existing=null){
  if(!m||dialog.open||$('mdPrefs').open)return false
  stop()
  if(draft&&draft.frame===frame&&(!existing||existing===draft))return true
  finish()
  if(!['marked','onion'].includes(mode))setMode('marked')
  manual=!!existing;refuseFrame=false;alt=null
  draft=existing||{uid:crypto.randomUUID(),src:'手动',status:'pending',capture:true,category:'pose',title:'手绘批注',note:'',advice:'',raw:'',observation:'',check:'',marks:[],handEdited:{},frame,start:frame,end:frame,captionColor:colors[color]}
  const q=draft
  raw.value=q.raw||'';note.value=q.note||'';title.value=q.title==='手绘批注'?'':q.title;advice.value=q.advice||'';category.value=q.category
  raw.setSelectionRange(raw.value.length,raw.value.length)
  $('capTarget').hidden=$('capMore').hidden=true
  $('capTune').setAttribute('aria-pressed','false')
  $('capPin').setAttribute('aria-pressed','false')
  composer.hidden=false;document.body.classList.add('dcWriting')
  statusCount()
  status.textContent='浏览器听写可能使用在线服务。';hideStatus()
  voice=MDDictation.bind({button:$('capSpeak'),field:raw,status,onChange:()=>{if(draft===q){q.inputMode='voice';sync()}}})
  if(existing){active=q;cards();ink()}
  if(innerWidth<=760)composer.scrollIntoView({block:'nearest'})
  return true
 }
 function editCapture(q){
  if(!m||q.frame<0)return
  if(draft!==q)finish()
  if(q.frame!==frame)go(q.frame)
  if(q.status==='ignored'){q.status='pending';tab='all';store();markers()}
  if(begin(q))raw.focus({preventScroll:true})
 }
 function remember(q){
  const f=q?.frame??frame,v=q?.raw||q?.advice||q?.note||''
  finish()
  window.motionMemory.editor({q,raw:v,frame:f,span:[f,f]})
 }
 function drawn(a){
  if(!a||!begin())return
  a.captureId=draft.uid
  if(marks(draft).length===1)draft.captionColor=colors[a.color]
  sync()
 }
 function textTool(){
  if(!begin())return
  placement=true;$('capPin').setAttribute('aria-pressed','true')
  raw.focus({preventScroll:true})
  show('可直接写字，或点击画面指定旁注位置。')
 }
 function place(p){
  if(!begin())return
  draft.anchor=p;placement=false;$('capPin').setAttribute('aria-pressed','false')
  setTool('select');hideStatus();raw.focus({preventScroll:true});store();ink()
 }
 function startDrag(p){
  if(!['marked','onion'].includes(mode)||showingRaw)return false
  const hit=boxes.find(x=>x.box[0]<=p[0]&&p[0]<=x.box[2]&&x.box[1]<=p[1]&&p[1]<=x.box[3])
  if(!hit)return false
  const q=issues.find(v=>v.uid===hit.uid&&v.frame===frame)
  if(!q)return false
  const [x,y,X,Y]=hit.box
  drag={kind:'caption',p,q,x:(x+X)/2,y:(y+Y)/2}
  return true
 }
 const move=p=>{drag.q.anchor=[clamp(drag.x+p[0]-drag.p[0],0,1),clamp(drag.y+p[1]-drag.p[1],0,1)];ink()}
 function rect(b){
  const r=b.getBoundingClientRect(),g=$('ink').getBoundingClientRect()
  return [(r.left-g.left)/g.width,(r.top-g.top)/g.height,(r.right-g.left)/g.width,(r.bottom-g.top)/g.height].map(n=>clamp(n,0,1))
 }
 function paint(ctx,f,which,report=false,img){
  if(!report)boxes=[]
  const qs=which?[which]:issues.filter(q=>q.frame===f&&q.capture&&q.status!=='ignored'&&q.note)
  if(!qs.length)return
  const selected=qs.sort((a,b)=>Number(b===active)-Number(a===active))
  const shown=at(f).filter(a=>which?a.captureId===which.uid:visible(a)&&productionUI.markVisible(a,f))
  const notes=selected.map(q=>{
   const own=marks(q)
   let bounds=null
   if(own.length){
    let l=1,t=1,r=0,b=0
    for(const a of own)for(const [x,y] of a.points){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
    bounds=[l,t,r,b]
   }
   return {uid:q.uid,text:q.note,color:q.captionColor,anchor:q.anchor,bounds}
  })
  const avoid=[]
  if(!report&&$('ink').offsetWidth){
   const [l,t,r,b]=rect(el('.screen')),[x,y,X,Y]=visibleRect()
   avoid.push([0,0,Math.max(l,x),1],[0,0,1,Math.max(t,y)],[Math.min(X,r),0,1,1],[0,Math.min(Y,b),1,1],rect($('hud')),rect($('dcPlayTools')))
  }
  const result=mdLabelPlace(ctx,{w:ctx.canvas.width,h:ctx.canvas.height,notes,marks:shown,avoid,photo:img||$('image'),displayWidth:report?null:$('ink').getBoundingClientRect().width})
  if(!report)boxes=result
 }
 $('add').onclick=()=>{finish();if(begin()){setTool('select');raw.focus({preventScroll:true})}}
 penTools.onclick=()=>{if(begin()){$('capSpeak').click();indicate()}}
 $('capSpeak').addEventListener('click',()=>{status.hidden=false;queueMicrotask(indicate)})
 $('capPin').onclick=()=>{if(placement){placement=false;setTool('select');$('capPin').setAttribute('aria-pressed','false');hideStatus()}else setTool('text')}
 $('capHide').onclick=()=>finish()
 $('capTune').onclick=()=>{const a=$('capMore');a.hidden=!a.hidden;$('capTune').setAttribute('aria-pressed',String(!a.hidden))}
 $('capBook').onclick=()=>remember(draft)
 $('capAuto').onclick=()=>{if(draft){draft.handEdited={};sync()}}
 raw.oninput=()=>{hideStatus();sync()}
 for(const [element,k] of [[note,'note'],[title,'title'],[advice,'advice'],[category,'category']])element.oninput=()=>{if(!draft)return;(draft.handEdited??={})[k]=true;sync()}
 $('capDone').onclick=async()=>{
  if(finishing||!draft)return
  finishing=true;const cur=draft
  if(voice?.active())await voice.stop()
  if(!draft||draft!==cur)return
  if(!exists(cur)){finishing=false;show('请先在画面上标记，或写下反馈。');return}
  finish(true);setTool('select');store();cards();markers();update()
 }
 composer.addEventListener('keydown',e=>{
  if(e.isComposing)return
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();$('capDone').click()}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish()}
 })
 document.addEventListener('keydown',e=>{
  if(draft&&e.key==='Escape'&&!dialog.open&&!$('mdPrefs').open&&!e.defaultPrevented){e.preventDefault();finish()}
 },true)
 window.addEventListener('pagehide',()=>finish())
 let pairCanvas
 function pair(ctx,q,img,w,h){
  if(!q?.capture||q.status==='ignored')return
  pairCanvas??=document.createElement('canvas')
  if(pairCanvas.width!==m.width||pairCanvas.height!==m.height){
   pairCanvas.width=m.width;pairCanvas.height=m.height
  }
  const layer=pairCanvas.getContext('2d')
  layer.clearRect(0,0,m.width,m.height)
  for(const a of marks(q))drawMark(layer,a)
  paint(layer,q.frame,q,true,img)
  ctx.drawImage(pairCanvas,0,0,w,h)
 }
 window.mdCapture={pair,isOpen:()=>!!draft,drawn,edit:editCapture,finish,reconcile,visible,paint,startDrag,move,remember,textTool,place}
 if(m){ink();markers()}
})()
