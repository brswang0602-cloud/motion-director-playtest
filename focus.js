'use strict'
// Keep each selection on the original, uncropped frame. A request is a local
// issue of its own. Its children are additions, never replacements for a review.
;(()=>{
 const trigger=$('focusReview'),bar=$('focusStatus'),screen=el('.screen')
 if(!trigger||!bar)return
 const css=document.createElement('style')
 css.textContent=`
 #focusReview[aria-pressed=true]{background:#4e3421;color:#ffc386;border-color:#9f653b}
 #focusStatus{background:#26221f;color:#f6c99d;font-size:12px;padding:5px 12px;display:flex;align-items:center;min-height:37px;gap:8px;border-top:1px solid #483427}
 #focusStatus span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #focusStatus progress{margin:0;width:15%;height:5px}
 #focusStatus button,.regionOps button,#regionForm .regionLink{height:26px;padding:0 8px;border-radius:5px;font-size:12px;color:#ffd0a6;background:#ffb36714}
 #focusStatus button:hover,.regionOps button:hover,#regionForm .regionLink:hover{background:#ffb36728}
 #focusStatus button svg{width:13px}
 .screen.selectingRegion #pens,.screen.selectingRegion .lens,.screen.selectingRegion #compare,.screen.selectingRegion #gateView,.screen.selectingRegion #focus{visibility:hidden}
 .screen.selectingRegion #stage{z-index:10}
 #regionCanvas{touch-action:none;cursor:crosshair}
 .regionOps{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:9px}
 .regionOps button{height:29px;border:1px solid #765132;background:#412f21}
 .regionOps button svg{width:14px}
 .regionOps small{padding:4px 7px;font-size:11px}
 .regionOps .ok{color:#8ee1bf;background:#204137}
 .regionOps .attention{color:#ffc980;background:#543520}
 dialog:has(#regionForm){width:min(526px,calc(100vw - 20px));max-height:94dvh;overflow-y:auto}
 #regionForm label{min-width:0}
 #regionForm .row{gap:8px}
 #regionForm .row input,#regionForm .row select{height:36px;padding:6px 9px}
 #regionForm label:last-child:has(select){flex:1.65}
 #regionForm p{margin:10px 0 0;font-size:12px;line-height:1.58}
 #regionForm .regionHelp{display:flex;align-items:center;justify-content:space-between;gap:5px;color:#c3c5ce;font-size:12px;margin:0 0 8px}
 #regionForm .regionHelp span{display:inline-flex;align-items:center;gap:6px}
 #regionForm .regionHelp svg{width:14px;color:#ffb974}
 #regionStrip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #regionStrip figure{position:relative;margin:0;border:1px solid #494a52;background:#121317;border-radius:7px;overflow:hidden}
 #regionStrip figure.current{border-color:#ffac70;box-shadow:inset 0 0 0 1px #ffac70}
 #regionStrip canvas{display:block;width:100%;height:clamp(82px,15vh,137px);object-fit:contain}
 #regionStrip figcaption{position:absolute;left:4px;bottom:4px;font:11px var(--mono);background:#0b0b0fd6;color:#f5f6fa;padding:3px 5px;border-radius:4px}
 #regionStrip figure.current figcaption{background:#50301eed;color:#ffc782}
 #regionForm #regionLength{font:11px var(--mono);color:#acaeb9;text-align:right;margin-top:5px}
 #regionForm #regionError{color:#ffb29c;font-weight:500}
 #regionForm .actions{margin-top:15px;gap:7px;flex-wrap:wrap}
 #regionForm .regionLast{border-left:2px solid #f59c60;padding:3px 0 3px 10px;color:#f1ccab}
 @media(max-width:525px){
   dialog:has(#regionForm){padding:15px}
   #regionForm .actions button{font-size:12px;padding:0 10px}
   #regionForm .row input,#regionForm .row select{font-size:12px;padding-inline:5px}
   #focusStatus{font-size:11px;padding-inline:7px;gap:5px}
   #focusStatus button{font-size:11px;padding:0 5px}
 }
 @media(max-width:360px){#regionForm .actions{gap:5px}#regionForm .actions button{padding:0 7px}}
 `
 document.head.append(css)
 const area=document.createElement('canvas')
 area.id='regionCanvas';area.hidden=true
 $('stage').append(area)
 trigger.setAttribute('aria-pressed','false')
 bar.setAttribute('role','status')
 let drawing=null,notice=null,watch=0
 const running=()=>issues.find(q=>q.region?.state==='working'&&!q.region.parent)
 const newId=()=>crypto.randomUUID()
 const isSource=q=>q?.region&&!q.region.parent
 function status(){
  const show=(text,buttons,progress)=>{
   bar.replaceChildren()
   const label=document.createElement('span');label.textContent=text;label.title=text;bar.append(label)
   if(progress!==undefined){
    const meter=document.createElement('progress');meter.max=100;meter.value=+progress||0;bar.append(meter)
   }
   const space=document.createElement('div');space.className='grow';bar.append(space)
   for(const [name,handler] of buttons){
    const b=document.createElement('button')
    b.textContent=name;b.onclick=handler;bar.append(b)
   }
   bar.hidden=false
  }
  if(drawing){
   show(F(frame)+'　拖框选中想复审的部位',[['取消框选',()=>endDraw(true)]])
  }else if(notice){
   const {text,q,progress}=notice,buttons=[]
   if(progress!=null&&mdModels.running())buttons.push(['停止送审',mdModels.cancel])
   if(q&&issues.includes(q))buttons.push([progress==null?'查看详情':'查看框选',()=>reveal(q)])
   if(progress==null)buttons.push(['关闭',()=>{notice=null;status()}])
   show(text,buttons,progress)
  }else bar.hidden=true
  layout()
 }
 function regionPoint(e){
  const [x,y]=canvasPoint(e),[l,t,r,b]=visibleRect()
  return [clamp(x,l,r),clamp(y,t,b)]
 }
 function bounds(a,b){
  return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])]
 }
 function box(ctx,rect,label=''){
  const W=ctx.canvas.width,H=ctx.canvas.height
  const [x,y,w,h]=rect.map((n,i)=>n*(i%2?H:W)),s=Math.max(W,H)/1280
  const corner=Math.min(w/3,h/3,20*s)
  ctx.save()
  ctx.shadowBlur=3*s;ctx.shadowColor='#120d07aa'
  ctx.lineWidth=2.3*s;ctx.strokeStyle='#ffb263';ctx.strokeRect(x,y,w,h)
  ctx.lineWidth=5*s;ctx.strokeStyle='#ffce8c';ctx.lineCap='square'
  for(const [cx,cy,u,v] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){
   ctx.beginPath();ctx.moveTo(cx+u*corner,cy);ctx.lineTo(cx,cy);ctx.lineTo(cx,cy+v*corner);ctx.stroke()
  }
  if(label){
   const [l,t,r,b]=visibleRect()
   ctx.font='600 '+(20*s)+'px "PingFang SC",sans-serif'
   const available=(r-l)*W-12*s,offset=Math.min(available,ctx.measureText(label).width+24*s)
   const left=clamp(x,l*W+6*s,r*W-offset-6*s)
   const top=y-t*H>42*s?y-40*s:y+h+42*s<b*H?y+h+7*s:y+6*s
   ctx.fillStyle='#241910ee';ctx.beginPath();ctx.roundRect(left,top,offset,33*s,6*s);ctx.fill()
   ctx.fillStyle='#ffd09c';ctx.textBaseline='middle';ctx.shadowBlur=0
   ctx.fillText(label,left+12*s,top+17*s,offset-24*s)
  }
  ctx.restore()
 }
 function updateSelection(rect){
  const ctx=area.getContext('2d')
  ctx.clearRect(0,0,m.width,m.height)
  if(!rect)return
  ctx.fillStyle='#07091073';ctx.fillRect(0,0,m.width,m.height)
  ctx.clearRect(rect[0]*m.width,rect[1]*m.height,rect[2]*m.width,rect[3]*m.height)
  box(ctx,rect)
 }
 function draw(ctx,q,f){
  // Never overlay an unrelated card's selection on another item's handoff.
  if(ctx.canvas===$('ink')&&!q?.region&&(!q||q.frame!==f)){
   q=issues.find(v=>isSource(v)&&v.frame===f&&v.status!=='ignored')
  }
  const a=q?.region
  if(a?.parent&&f===q.frame)for(const mark of a.marks||[])drawMark(ctx,mark)
  if(!a||!a.rect||f!==a.frame)return
  const text=a.intent.replace(/\s+/g,' ')
  box(ctx,a.rect,'复审　'+text.slice(0,16)+(text.length>16?'…':''))
 }
 function beginDraw(seed={}){
  if(!m||dialog.open||drag)return
  stop()
  const {frame:anchor=frame}=seed
  if(anchor!==frame)go(anchor)
  const previous=seed.previous||mode
  setMode('clean')
  drawing={...seed,previous,clip:m,frame}
  area.width=m.width;area.height=m.height;area.hidden=false
  screen.classList.add('selectingRegion')
  trigger.setAttribute('aria-pressed','true')
  updateSelection(seed.rect)
  status()
  if(innerWidth<=920)screen.scrollIntoView({block:'start'})
 }
 function endDraw(restore){
  const d=drawing
  drawing=null;area.hidden=true
  screen.classList.remove('selectingRegion')
  trigger.setAttribute('aria-pressed','false')
  if(restore&&d?.clip===m)setMode(d.previous==='retake'?'suggest':d.previous)
  status()
 }
 trigger.onclick=()=>drawing?endDraw(true):beginDraw()
 document.addEventListener('keydown',e=>{
  if(!drawing)return
  if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();endDraw(true)}
  else if(!['Alt','Control','Meta','Shift'].includes(e.key))endDraw(true)
 },true)
 document.addEventListener('pointerdown',e=>{
  if(drawing&&e.target!==area&&!trigger.contains(e.target)&&!bar.contains(e.target))endDraw(true)
 },true)
 area.onpointerdown=e=>{
  if(!drawing||!e.isPrimary||e.button!==0)return
  e.preventDefault();drawing.point=regionPoint(e);drawing.pointer=e.pointerId
  area.setPointerCapture(e.pointerId)
 }
 area.onpointermove=e=>{
  if(drawing?.point&&drawing.pointer===e.pointerId)updateSelection(bounds(drawing.point,regionPoint(e)))
 }
 area.onpointercancel=area.onlostpointercapture=e=>{
  if(drawing?.pointer===e.pointerId){drawing.point=null;updateSelection(drawing.rect)}
 }
 area.onpointerup=e=>{
  if(!drawing?.point||drawing.pointer!==e.pointerId)return
  const d=drawing,rect=bounds(d.point,regionPoint(e))
  d.point=null
  if(rect[2]*m.width<4||rect[3]*m.height<4||rect[2]*area.getBoundingClientRect().width<5||rect[3]*area.getBoundingClientRect().height<5){
   updateSelection(d.rect);msg('拖出一个稍大的矩形，框住需要复审的轮廓。');return
  }
  endDraw(true)
  editor({...d,rect})
 }
 function reveal(q){
  tab='all';choose(q,true);setMode('marked')
 }
 function editRegion(q){
  if(!q)return
  reveal(q)
  const {intent,frame,rect}=q.region
  editor({intent,frame,rect,start:q.start,end:q.end,q})
 }
 function card(node,q,expanded){
  if(!expanded||!q.region)return
  const a=q.region,root=a.parent?issues.find(i=>i.region?.id===a.parent):q
  const actions=document.createElement('div');actions.className='regionOps'
  const btn=(label,fn)=>{
   const b=document.createElement('button');b.textContent=label
   b.onclick=e=>{e.stopPropagation();fn()}
   actions.append(b)
  }
  if(a.verdict||a.state){
   const chip=document.createElement('small')
   chip.textContent=a.state==='working'?'复审中':a.state==='failed'?'复审未完成':a.verdict||'本地批注'
   chip.className=a.verdict==='符合'?'ok':'attention';actions.append(chip)
  }
  if(a.parent){
   if(root)btn('查看框选 '+F(root.frame),()=>reveal(root))
  }else{
   const editButton=node.querySelector('.edit')
   if(editButton)editButton.hidden=true
   const children=issues.filter(z=>z.region?.parent===a.id&&z.status!=='ignored')
   children.forEach((item,i)=>btn(children.length>1?'建议 '+(i+1):'看修改建议',()=>{tab='all';choose(item,true)}))
   if(a.state!=='working')btn('编辑框选 · 复审',()=>editRegion(q))
  }
  node.querySelector('.evidence').after(actions)
 }
 // The strip is cut from the raw images, never from the current comparison,
 // so the region always refers to the submitted source coordinates.
 function editor(seed){
  const {frame:f,rect,q}=seed,clip=m
  const bounded=lo<=f&&hi>=f&&(lo>0||hi<m.count-1)&&hi-lo<45
  const start=seed.start??(bounded?lo:Math.max(0,f-6))
  const end=seed.end??(bounded?hi:Math.min(m.count-1,f+6))
  const previous=q?.region
  const last=previous?.error?'<p class="regionLast">上次未完成 · '+esc(previous.error)+'</p>':previous?.summary?'<p class="regionLast">上次复审 · '+esc(previous.verdict)+'　'+esc(previous.summary)+'<br>上次记录会保留。这次操作将新建一条框选。</p>':''
  modal('框选复审　'+F(f),`<form id="regionForm">
   <div class="regionHelp"><span>${ico('scan-search')}原片局部 · 固定选框</span><button class="regionLink" type="button" id="regionRedraw">重新框选</button></div>
   <div id="regionStrip"></div>
   <div class="row">
    <label>开始帧<input name="start" type="number" min="0" max="${f}" required value="${start}"></label>
    <label>结束帧<input name="end" type="number" min="${f}" max="${m.count-1}" required value="${end}"></label>
    <label>复审服务<select name="engine" disabled><option>检测中…</option></select></label>
   </div>
   <div id="regionLength"></div>
   <label>漏审点与动作意图<textarea name="intent" maxlength="1400" rows="3" required autofocus placeholder="例如，掌心正在蓄能。请看手腕是否带动整掌微颤，指节能否保持张力。">${esc(seed.intent)}</textarea></label>
   ${last}
   <p id="regionCloud">在当前浏览器测量选框内的运动变化。意图用于判断审片阶段、匹配经验，主观表演仍需人工核对。复审结果单独保留。</p>
   <p id="regionError" role="alert" hidden></p>
   <div class="row actions">
    <button type="button" id="cancel">取消</button><div class="grow"></div>
    <button type="submit" class="box" id="regionSave">${previous?.state==='done'?'另存批注':'保存批注'}</button>
    <button type="submit" class="primary" id="regionSend" disabled>${ico('sparkles')}框内分析</button>
   </div>
  </form>`)
  const form=$('regionForm'),fields=form.elements,send=$('regionSend')
  productionUI.connect(form,fields.intent,seed)
  const memory=window.motionMemory?.connect(form,fields.intent,seed)
  const draft=()=>({q,frame:f,rect,stage:fields.stage.value,start:+fields.start.value,end:+fields.end.value,intent:fields.intent.value.trim()})
  const feedback=t=>{const el=$('regionError');el.hidden=!t;el.textContent=t||''}
  const preview=()=>{
   const row=$('regionStrip'),{start:a,end:b}=draft()
   const n=b-a+1
   $('regionLength').textContent=(a<=f&&b>=f&&n>0?n+' 帧':'需包含 '+F(f))+' · 最多 45 帧'
   $('regionLength').style.color=n>45?'#ffad7f':''
   if(!fields.start.validity.valid||!fields.end.validity.valid)return
   row.replaceChildren()
   const ids=[...new Set([Math.max(f-2,a),f,Math.min(f+2,b)])]
   row.style.gridTemplateColumns='repeat('+ids.length+',minmax(0,1fr))'
   const [x,y,w,h]=rect.map((v,i)=>v*(i%2?clip.height:clip.width))
   for(const fid of ids){
    const fig=document.createElement('figure')
    if(fid===f)fig.className='current'
    fig.innerHTML='<canvas></canvas><figcaption>'+F(fid)+(fid===f?' 定位帧':'')+'</figcaption>'
    row.append(fig)
    const c=fig.firstChild
    c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h))
    getImage(fid).then(img=>{
     if(c.isConnected)c.getContext('2d').drawImage(img,x,y,w,h,0,0,c.width,c.height)
    }).catch(()=>{if(fig.isConnected)fig.lastChild.textContent=F(fid)+' 未加载'})
   }
  }
  click('cancel',()=>dialog.close())
  click('regionRedraw',()=>{
   const d=draft()
   if(!fields.start.validity.valid)d.start=start
   if(!fields.end.validity.valid)d.end=end
   dialog.close();beginDraw(d)
  })
  fields.start.oninput=fields.end.oninput=preview
  form.oninput=()=>feedback('')
  preview()
  let routing=null
  api('history').then(cap=>{
   if(!form.isConnected)return
   const engines=[['browser','本机 · 框内运动分析'],...mdModels.options()]
   fields.engine.replaceChildren()
   if(!engines.length)throw Error('未连接 AI 服务。可以先保存批注，接入后从反馈卡再次复审。')
   for(const [key,name] of engines)fields.engine.add(new Option(name,key))
   const preference=mdModels.active()
   if(engines.some(x=>x[0]===preference))fields.engine.value=preference
   if(running())throw Error('这条片段还有一次复审进行中。可以先保存批注，完成后再送审。')
   send.disabled=false;fields.engine.disabled=false;routing=mdModels.ask(form,true)
  }).catch(e=>{
   if(!form.isConnected)return
   if(!fields.engine.value||fields.engine.value==='检测中…')fields.engine.replaceChildren(new Option('仅本机',''))
   $('regionCloud').textContent=e.message
  })
  form.onsubmit=async e=>{
   e.preventDefault()
   if(clip!==m||!form.isConnected)return
   if(memory&&!await memory.finish())return
   const d=draft(),submit=e.submitter===send
   if(!d.intent){feedback('请写下想传达的感觉或想复核的部位。');fields.intent.focus();return}
   if(d.end-d.start>=45){feedback('请将复审范围缩小到 45 帧以内。');return}
   if(submit&&(send.disabled||running())){feedback('请稍候再试，或先保存本地批注。');return}
   // A completed request is a snapshot. Preserve its conclusion and linked
   // cards when changing the question or starting another independent pass.
   let route={}
   if(submit&&routing)try{route=routing()}catch(e){feedback(e.message);return}
   const first=previous?.state==='local'||previous?.state==='failed'
   const item=first?q:{src:'框选',status:'pending',category:'pose',marks:[]}
   if(!issues.includes(item))issues.push(item)
   const engine=fields.engine.disabled?'':fields.engine.value
   const {frame,rect,start,end,intent,stage}=d
   const region={id:first?previous.id:newId(),frame,rect,intent,stage,engine,state:'local'}
   Object.assign(item,{frame,start,end,region,observation:'动作意图　'+intent,advice:'',check:'',
    title:'框选复审 · '+intent.replace(/\s+/g,' ').slice(0,25)+(intent.length>25?'…':'')})
   if(submit)item.status='pending'
   if(!submit&&item.status==='ignored')item.status='pending'
   issues.sort((a,b)=>a.frame-b.frame)
   if(!running())notice=null
   dialog.close();store();markers();reveal(item);status()
   if(submit)submitRegion(clip,item,{frame,rect,start,end,intent,stage,engine,...route,memory:memory?.params(),view:model?.request?.view||'',style:model?.request?.style||''})
   else msg('框选批注已保存 · 可在反馈卡编辑或发起复审')
  }
 }
 function showFailure(q,message){
  q.region.state='failed'
  q.region.error=message
  notice={q,text:message}
  store();cards();status()
  msg('复审未完成，框选与意图已保留。'+message,6000)
 }
 function finish(q,result){
  const a=q.region
  a.production=result.production
  a.memoryUsed=result.memoryUsed||[];window.motionMemory?.refresh()
  a.state='done';a.verdict=result.verdict||'证据不足';a.summary=(result.cloud?result.model+' · ':'')+(result.summary||'')+(result.reminders?.length?'\n经验参考　'+result.reminders.join(' / '):'')
  q.title=a.verdict+' · '+a.intent.replace(/\s+/g,' ').slice(0,23)+(a.intent.length>23?'…':'')
  q.observation='动作意图　'+a.intent+(a.production?'\n制作阶段　'+productionUI.label(a.production)+' · '+a.production.reason:'')+'\n复审结论　'+a.verdict+(a.summary?'。'+a.summary:'')
  const extra=[]
  for(const z of result.issues||[]){
   if(!Number.isInteger(z.frame)||z.frame<q.start||z.frame>q.end)continue
   const branch={...z,status:'pending',src:'区域复审',region:{...a,id:newId(),parent:a.id}}
   if(!branch.plan?.sketch&&!branch.plan?.offset&&!branch.plan?.source?.length)delete branch.plan
   if(!branch.plan&&branch.marks?.length){
    const arrow=branch.marks.find(x=>x.type==='arrow')
    if(arrow)branch.plan={source:[arrow.points[0]],target:[arrow.points[1]],label:'调整方向',kind:z.category,offset:0}
   }
   // Scope these marks to the finding, including after a full re-review.
   branch.region.marks=branch.marks||[];branch.marks=[]
   branch.observation='动作意图　'+a.intent+'\n'+(branch.observation||'')
   extra.push(branch)
  }
  issues.push(...extra)
  issues.sort((a,b)=>a.frame-b.frame)
  notice={q,text:F(q.frame)+' 复审 · '+a.verdict+(extra.length?' · 新增 '+extra.length+' 条修改建议':a.verdict==='符合'?' · 暂无明确修改项':' · 可调整区间或重新框选')}
  store();markers();cards();status()
  msg(notice.text)
 }
 async function submitRegion(clip,q,params){
  const token=++watch,a=q.region
  a.state='working'
  notice={q,text:F(q.frame)+' 正在提交框选复审',progress:0}
  store();cards();status()
  try{
   const job=await api('focus/'+clip.id,params)
   if(clip!==m||token!==watch)return
   if(!job.taskId)throw Error('服务未返回复审编号。')
   a.taskId=job.taskId;store()
   poll(clip,q,token)
  }catch(e){if(clip===m&&token===watch)showFailure(q,e.message)}
 }
 async function poll(clip,q,token){
  const task=q.region.taskId
  const current=()=>clip===m&&token===watch&&issues.includes(q)&&task===q.region.taskId
  let retry=0
  while(current()){
   let job
   try{job=await api('focus/'+clip.id+'?taskId='+encodeURIComponent(task))}
   catch(e){
    if(!current())return
    if(++retry>=4){showFailure(q,e.message);return}
    await delay(1800);continue
   }
   if(!current())return
   retry=0
   if(job.taskId!==task){showFailure(q,'复审任务已失效，请重新送审。');return}
   if(job.state==='done'&&job.result){finish(q,job.result);return}
   if(job.state!=='working'){showFailure(q,job.message||'服务已停止，请重新送审。');return}
   notice={q,progress:job.percent||0,text:F(q.frame)+' · '+(job.message||'正在复核框选动作')}
   status()
   await delay(1100)
  }
 }
 function load(){
  const token=++watch
  notice=null
  if(drawing)endDraw(false)
  const q=running()
  if(q){
   if(!q.region.taskId){q.region.state='failed';store()}
   else{
    notice={q,progress:0,text:F(q.frame)+' · 正在读取复审进度'}
    poll(m,q,token)
   }
  }
  status()
 }
 window.regionReview={load,draw,card}
})()
