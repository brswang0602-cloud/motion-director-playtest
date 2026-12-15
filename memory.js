'use strict'
;(()=>{
 const personal='motiontest.md7.profile',key='motiontest.md7.client'
 const saved=JSON.parse(localStorage.getItem(personal)||'{}')
 const client=localStorage.getItem(key)||Array.from(crypto.getRandomValues(new Uint8Array(20)),v=>v.toString(16).padStart(2,'0')).join('')
 localStorage.setItem(key,client)
 let project=saved.project||'默认项目',name=saved.name||'审片人 '+client.slice(0,4),cap={},state=null,mic=null,epoch=0
 const call=(op,data={})=>api('memory/'+op,{...data,project,name,client})
 const capabilities=api('history').then(r=>cap=r).catch(()=>({}))
 const V={FPP:'第一人称',TPP:'第三人称','特写':'局部特写','':'不限视角'}
 const K={advice:'动作建议',bug:'工具报错',request:'功能需求'}
 const S={'':'不限风格','写实':'写实','偏卡通':'偏卡通','风格化':'风格化'}
 const options=(labels,val='')=>Object.entries(labels).map(([k,v])=>`<option value="${esc(k)}" ${k===val?'selected':''}>${esc(v)}</option>`).join('')
 const micIcon=$('quickMemory').querySelector('svg').outerHTML
 const fail=e=>{const a=$('memError');if(!a||!dialog.open)return warn(e);a.hidden=false;a.textContent=e.message||String(e)}
 const errorSlot='<div role="alert" id="memError" hidden></div>'
 const order=()=>({view:V[model?.request?.view]?model.request.view:'',style:S[model?.request?.style]?model.request.style:''})
 const identity=()=>`<button class="mm-person" id="memWho" type="button" title="切换项目或修改署名">${esc(project)}　·　${esc(name)} ${ico('chevron-down')}</button>`
 const memoFields=kind=>`<div class="mm-review">
    <label>${kind==='advice'?'画面短批注':'反馈摘要'}<textarea id="memNote" maxlength="110" rows="2" placeholder="输入后会实时整理，可直接改写"></textarea></label>
    <label>${kind==='advice'?'下次审片参考':'处理建议'}<textarea id="memRule" maxlength="300" rows="2" placeholder="${kind==='advice'?'什么情况下，应重点检查什么？':'保留复现条件、预期和实际表现'}"></textarea></label>
  </div>`
 const moreFields=(v,s)=>`<label>标题<input id="memTitle" maxlength="48" placeholder="用一句话概括"></label>
    <label>例外与适用限制<input id="memCaution" maxlength="180" placeholder="可选，例如短暂掠过可保留"></label>
    <div class="row"><label>视角<select id="memView">${options(V,v)}</select></label><label>风格<select id="memStyle">${options(S,s)}</select></label></div>
    <label>关键词<input id="memTags" maxlength="110" placeholder="用空格分隔，最多 6 个"></label>`
 const fields={title:'memTitle',note:'memNote',rule:'memRule',caution:'memCaution',tags:'memTags'}
 function put(d,locked=new Set()){
  for(const [key,id] of Object.entries(fields))if(!locked.has(key))$(id).value=key==='tags'?(d.tags||[]).join(' '):d[key]||''
 }
 function values(){
  const obj={}
  for(const [k,id] of Object.entries(fields))obj[k]=$(id).value.trim()
  obj.tags=obj.tags.split(/[，、,\s]+/).filter(Boolean).slice(0,6)
  return {...obj,view:$('memView').value,style:$('memStyle').value}
 }
 function hideError(){if($('memError'))$('memError').hidden=true}
 function closeMic(){mic?.dispose();mic=null}
 dialog.addEventListener('close',()=>{closeMic();epoch++})
 function attach(button,field,status,change){
  closeMic()
  const local=cap.localVoice===true
  const voice=MDDictation.bind({button,field,status,onChange:change,local})
  mic=voice
  return voice
 }
 const voiceInfo=()=>cap.localVoice?'普通话 · 本机转写，不保存录音':'浏览器听写可能使用在线服务'
 async function refresh(){
  const pr=project,data=await call('list')
  if(pr!==project)return
  state=data
  $('memCount').textContent=data.items.filter(q=>q.state==='active'&&q.kind==='advice'&&!q.paused&&q.vote!==-1).length
  $('memCount').hidden=false
  return data
 }
 // The field guide is read-only. Illustrative judgments never enter a clip or a memory.
 let topics=[]
 const handbook=api('craft').then(d=>{topics=d.items}).catch(()=>{})
 function hints(keys=[]){
  const area=$('craftHints')
  if(!area)return
  const relevant=keys.map(id=>topics.find(x=>x.key===id)).filter(Boolean)
  area.hidden=!relevant.length
  area.innerHTML=relevant.length?'<summary>术语参考　'+relevant.map(x=>esc(x.title)).join(' · ')+'</summary>'+
   relevant.map(x=>'<p><b>'+esc(x.title)+'</b>　'+esc(x.principle)+'</p>').join(''):''
 }
 async function guide(start){
  const token=++epoch
  closeMic();stop()
  await handbook
  if(token!==epoch)return
  if(!topics.length)return warn('审片手册暂时无法读取，请刷新网页。')
  const groups=[...new Set(topics.map(x=>x.group))]
  const groupHTML=groups.map(g=>'<section><h4>'+esc(g)+'</h4>'+topics.filter(x=>x.group===g).map(x=>
   '<button type="button" data-topic="'+esc(x.key)+'">'+esc(x.title)+'</button>').join('')+'</section>').join('')
  const picker=groups.map(g=>'<optgroup label="'+esc(g)+'">'+topics.filter(x=>x.group===g).map(x=>
   '<option value="'+esc(x.key)+'">'+esc(x.title)+'</option>').join('')+'</optgroup>').join('')
  modal('动作审片手册',`<div id="craftBook">
    <nav aria-label="审片主题">${groupHTML}</nav>
    <select id="craftPick" aria-label="选择审片主题">${picker}</select>
    <section id="craftDetail" aria-live="polite"></section>
   </div><div class="craftFoot"><button id="craftBack" class="box">返回经验库</button><span class="grow"></span><button class="primary" id="craftNew">在 ${F(frame)} 记反馈</button></div>`)
  function chooseTopic(key){
   const t=topics.find(x=>x.key===key)||topics[0]
   $('craftPick').value=t.key
   for(const b of $$('#craftBook nav button'))b.setAttribute('aria-pressed',String(b.dataset.topic===t.key))
   $('craftDetail').innerHTML=`
    <div class="craftIntro"><span>${esc(t.en)}</span><h2>${esc(t.title)}</h2><p>${esc(t.principle)}</p></div>
    <div class="craftCase"><h4>案例分析</h4><p>${esc(t.observation)}</p>
     <div class="craftExample"><h4>画面批注示例</h4><strong>${esc(t.note)}</strong></div>
     <h4>验收要点</h4><p>${esc(t.check)}</p></div>
    <div class="craftSources"><h4>原理参考</h4>${t.sources.map(([name,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' ↗</a>').join('')}</div>`
  }
  $('craftPick').onchange=e=>chooseTopic(e.target.value)
  for(const b of $$('#craftBook nav button'))b.onclick=()=>chooseTopic(b.dataset.topic)
  $('craftBack').onclick=()=>library(true)
  $('craftNew').onclick=()=>editor()
  chooseTopic(start)
  dialog.scrollTop=0
 }
 function prefs(back){
  closeMic()
  modal('项目与署名',`<form id="memPrefs"><label>署名<input id="memName" maxlength="20" required value="${esc(name)}"></label><label>项目名称<input id="memProject" required maxlength="32" value="${esc(project)}"></label><p>经验和署名仅保存在当前浏览器。换设备可用「交流经验」导入经验包。更改署名会保留旧记录。清理网站数据前请先导出。</p>${errorSlot}<div class="row actions"><button type="button" id="mmBack">返回</button><button class="primary">保存</button></div></form>`)
  $('mmBack').onclick=()=>back()
  $('memPrefs').onsubmit=async e=>{
   e.preventDefault()
   const n=$('memName').value.trim(),p=$('memProject').value.trim().replace(/\s+/g,' ')
   if(!n||!p)return fail('请填写署名和项目名称。')
   name=n;project=p;state=null
   localStorage.setItem(personal,JSON.stringify({name,project}))
   await refresh().catch(fail)
   back()
  }
 }
 function stampNote(text,q=currentGuide(),at=frame){
  const note=text.trim().replace(/[。！]+$/,'')
  if(!note)return
  if(q&&hasRough(q)&&note.length<=30){
   let split=note.length
   if(note.length>15)split=15
   for(let i=0;i<note.length;i++)if(/[，、,。]/.test(note[i])&&i<=15&&note.length-i-1<=15&&i>=3){split=i;break}
   q.poseNote={title:note.slice(0,split),reason:note.slice(split).replace(/^[，、,。]/,''),place:q.poseNote?.place}
   store();choose(q);go(at);setMode('suggest')
   return
  }
  const a={frame:at,start:at,end:at,category:'pose',status:'pending',src:'手动',title:note.slice(0,48),observation:'',advice:note,check:'',marks:[]}
  const [l,t,r,b]=visibleRect()
  const lines=note.match(/.{1,24}/gu)||[]
  lines.forEach((line,i)=>a.marks.push({manual:true,type:'text',text:line,color:'green',points:[[l+.08*(r-l),t+(i*.087+.28)*(b-t)]]}))
  issues.push(a);issues.sort((a,b)=>a.frame-b.frame);(annotations[at]??=[]).push(...clone(a.marks))
  tab='all';store();markers();choose(a,true)
 }
 function editor(opts={}){
  if(!m)return
  closeMic();stop()
  const token=++epoch,clip=m,q=opts.q||currentGuide(),at=opts.frame??frame
  const span=opts.span||((q?.start<=at&&q.end>=at)?[q.start,q.end]:lo<=at&&hi>=at&&(lo||hi<m.count-1)?[lo,hi]:[at,at])
  const start=span[0],end=span[1],sourceTitle=q?.title||'',kind=opts.kind||'advice',initial=opts.raw||''
  const {view,style}=order(),localTitle=kind==='advice'?'个人经验':'个人记录'
  const valid=()=>dialog.open&&epoch===token&&!!$('memRaw')
  modal('记反馈',`<div id="captureNote">
   <div class="mm-source"><img src="${frameURL(at)}" alt="定位帧"><div><b>${F(at)}</b><span>${start===end?'单帧':F(start)+' – '+F(end)}${opts.rect?' · 已框选':''}</span><div>${esc(sourceTitle||clip.name||'当前片段')}</div></div>${identity()}</div>
   <div id="memKinds" class="mm-tabs">${Object.entries(K).map(([k,v])=>`<button type="button" data-k="${k}" aria-pressed="${kind===k}">${v}</button>`).join('')}</div>
   <div class="mm-speak"><button id="memMic" type="button">${micIcon} 开始听写</button><span id="memSpeech">${voiceInfo()}</span><span class="grow"></span><small id="rawSize"></small></div>
   <textarea id="memRaw" rows="3" aria-label="反馈原话" maxlength="2000" placeholder="${kind==='advice'?'例如，转身时肩胯同起同停，胯先转，肩部晚两帧跟进。':kind==='bug'?'做了什么，预期是什么，实际发生了什么？':'想改进哪个操作？希望怎样使用？'}">${esc(initial)}</textarea>
   <div class="mm-assist"><b id="memAuto">实时整理</b><span>可直接修改</span><div class="grow"></div><button id="memRedo">重新整理</button>${cap.codex||cap.api?`<button id="memAI" title="只发送文字，使用所选模型额度">${ico('sparkles')} AI 精修</button>`:''}</div>
   <div id="memPolish" hidden></div>
   ${kind==='advice'?'<details id="craftHints" hidden></details>':''}
   ${memoFields(kind)}
   <details id="memDetails"><summary>标题、适用条件与关键词</summary>${moreFields(view,style)}</details>
   <div class="mm-bottom"><select id="memScope" aria-label="保存范围"><option value="private">${localTitle}</option><option value="team">${kind==='advice'?'本机待审核':'本机项目记录'}</option></select>
   ${kind==='advice'?`<label class="mm-sync"><input type="checkbox" id="memStamp">同步到当前批注</label>`:''}<div class="grow"></div>
   <button id="memSave" class="primary" title="⌘ / Ctrl + Enter">${kind==='advice'?'存入经验库':'保存记录'}</button></div>
   <div id="memNotice"></div>${errorSlot}
   </div>`)
  const raw=$('memRaw'),save=$('memSave'),scope=$('memScope')
  scope.value=opts.scope||'private'
  const notice=()=>{$('memNotice').textContent=scope.value==='team'?(kind==='advice'?'仅存到本机项目，审核启用后才会用于匹配。':'本机项目记录。工具反馈不参与动作审片。'):(kind==='advice'?'保存在当前浏览器。下次可按动作意图检索。':'仅记在本机。向制作人反馈时，请将导出的记录发给对方。')}
  scope.onchange=notice;notice()
  let timer,seq=0,polished='',spoken=!!opts.spoken,processing=false
  const changed=new Set(opts.draft?.locks||[])
  if(opts.draft){
   put(opts.draft.values)
   $('memView').value=opts.draft.values.view
   $('memStyle').value=opts.draft.values.style
   if($('memStamp'))$('memStamp').checked=opts.draft.stamp
  }
  for(const [k,id] of Object.entries(fields))$(id).oninput=()=>{changed.add(k);$('memAuto').textContent='已手动修改'}
  const data=()=>({raw:raw.value.trim(),kind,clip:clip.id,frame:at,start,end,rect:opts.rect||q?.region?.rect,sourceTitle,view:$('memView').value,style:$('memStyle').value})
  const check=()=>{save.disabled=processing||!raw.value.trim();$('rawSize').textContent=raw.value.length+' / 2000'}
  async function arrange(engine=''){
   clearTimeout(timer)
   const i=++seq,input=data()
   if(!input.raw){put({},changed);hints();polished='';$('memAuto').textContent='实时整理';$('memDetails').querySelector('summary').textContent='标题、适用条件与关键词';return}
   $('memAuto').textContent=engine?'AI 精修中…':'整理中…'
   try{
    const d=await call(engine?'polish':'analyze',{...input,engine})
    if(!valid()||i!==seq)return
    put(d,changed);polished=input.raw;hints(d.topics)
    $('memAuto').textContent=engine?'AI 整理稿':changed.size?'已保留手动修改':'本地整理稿'
    $('memDetails').querySelector('summary').textContent='标题、适用条件与关键词　'+(d.tags||[]).slice(0,3).join(' · ')
   }catch(e){if(valid()&&i===seq){$('memAuto').textContent='请核对文字';fail(e)}throw e}
  }
  function update(){
   if(!valid())return
   hideError();check();++seq;clearTimeout(timer)
   timer=setTimeout(()=>{if(valid())arrange().catch(()=>{})},195)
  }
  $('memView').onchange=update
  $('memStyle').onchange=update
  raw.oninput=update
  const voice=attach($('memMic'),raw,$('memSpeech'),()=>{spoken=true;update()})
  $('memRedo').onclick=()=>{changed.clear();arrange().catch(()=>{})}
  const retain=()=>({...opts,raw:raw.value,kind,scope:scope.value,listen:false,spoken})
  $('memWho').onclick=async()=>{
   if(!await voice.stop()||!valid())return
   const d={...retain(),draft:{values:values(),locks:[...changed],stamp:$('memStamp')?.checked}}
   prefs(()=>editor(d))
  }
  for(const b of $$('#memKinds button'))b.onclick=()=>{if(b.dataset.k!==kind)editor({...retain(),draft:null,kind:b.dataset.k})}
  if($('memAI'))$('memAI').onclick=()=>{
   const area=$('memPolish')
   area.hidden=!area.hidden
   area.innerHTML=`<span>只把原话、类别、视角和风格发给 OpenAI，使用账号额度。</span><select aria-label="精修服务" id="polishEngine">${cap.codex?'<option value="codex">Codex</option>':''}${cap.api?'<option value="api">API</option>':''}</select><button id="memRun">确认精修</button>`
   $('memRun').onclick=async()=>{
    if(!await voice.stop()||!valid())return
    if(!raw.value.trim())return fail('请先录入一条反馈。')
    processing=true;check();hideError();area.hidden=true
    try{await arrange($('polishEngine').value)}catch{}finally{processing=false;if(valid())check()}
   }
  }
  save.onclick=async()=>{
   if(processing)return
   processing=true;check();hideError()
   try{
    if(!await voice.stop()||!valid())return
    if(polished!==raw.value.trim())await arrange()
    if(!valid()||m!==clip)return
    const d={...data(),...values(),scope:scope.value,inputMode:spoken?'voice':'text'}
    if(!d.raw||!d.note||!d.rule||!d.title){$('memDetails').open=true;return fail('请填好标题、短批注和整理内容。')}
    const write=$('memStamp')?.checked
    const result=await call('add',d)
    refresh().catch(warn)
    if(!valid())return
    dialog.close()
    if(write&&m===clip)stampNote(d.note,q,at)
    msg(result.duplicate?'已保留同一帧的原记录，无需重复保存':kind!=='advice'?'已记录，可在经验库跟踪进度':d.scope==='team'?'已存入本机待审核列表':'已存入本机经验库')
   }catch(e){if(valid())fail(e)}finally{processing=false;if(valid())check()}
  }
  $('captureNote').onkeydown=e=>{
   if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();save.click()}
  }
  check();raw.focus()
  if(initial)update()
  if(opts.listen&&(window.SpeechRecognition||window.webkitSpeechRecognition))$('memMic').click()
 }

 const pretty=q=>q.scope==='sample'?'样片复盘':q.state==='archived'?(q.kind==='advice'?'已停用':'已处理'):q.state==='pending'?'待审核':q.scope==='private'?'个人':'本机项目'
 const tagHTML=q=>[...new Set([V[q.view],q.style,...q.tags])].filter(t=>t&&t!=='不限视角').slice(0,6).map(t=>`<span>${esc(t)}</span>`).join('')
 const date=t=>t?new Date(t*1000).toLocaleDateString('zh-CN'):''
 const btn=(op,text,extra='')=>`<button type="button" data-act="${op}" ${extra}>${text}</button>`
 let query='',filter='all',view='all',trial=false,matched=[],more=32
 const isAdvice=q=>q.kind==='advice'
 const usable=q=>isAdvice(q)&&q.state==='active'&&!q.paused&&q.vote!==-1
 const known=()=>[...new Set([...(model?.memoryUsed||[]),...issues.flatMap(q=>q?.region?.memoryUsed||[])])]
 function row(q){
  const active=q.state==='active',locked=q.state==='archived',advice=isAdvice(q)
  const v=(op,label,n,choice)=>btn(op,label+' '+n,`aria-pressed="${q.vote===choice}"`)
  const source=q.clip===m.id?'回到 '+F(q.frame):'打开原片 '+F(q.frame)
  return `<article class="memCard" data-item="${esc(q.id)}">
    <div class="memMeta"><b class="mt-${q.state}">${pretty(q)}</b><span>${K[q.kind]}</span><span>${q.scope==='sample'?'':esc(q.author)}</span><span>${date(q.created)}</span><div class="grow"></div>${q.imported?'<span>经验包导入</span>':btn('locate',source)}</div>
    <h3>${esc(q.title)}</h3>
    <div class="memRule">${esc(q.rule)}</div>
    ${q.caution?`<div class="memLimit">${esc(q.caution)}</div>`:''}
    <div class="memTags">${tagHTML(q)}</div>
    ${q.reason?`<div class="memWhy">${esc(q.reason)}</div>`:''}
    ${q.paused?'<div class="memAlert">负面评价较多，自动引用已暂停。</div>':q.vote===-1?'<div class="memAlert">已停止向你推荐，取消「不适用」可恢复。</div>':''}
    <details><summary>${q.raw?'原话与整理稿':'查看批注'}　·　${q.imported?'无原片':F(q.start)+' – '+F(q.end)}${advice?'　·　送审参考 '+q.uses+' 次':''}</summary>
      ${q.raw?`<p>${q.inputMode==='voice'?'听写':'原话'}　${esc(q.raw)}</p>`:''}
      <p>${advice?'短批注':'摘要'}　${esc(q.note)}</p>
      ${q.sourceTitle?`<p>来源　${esc(q.sourceTitle)}</p>`:''}
      ${q.approvedBy?`<p>审核人　${esc(q.approvedBy)}</p>`:''}
      <p>版本 ${q.version}${q.updated?'　更新于 '+date(q.updated):''}</p>
    </details>
    <div class="memOps">${active&&advice?v('up','有用',q.positive,1)+v('down','不适用',q.negative,-1):''}
    ${q.own&&active&&q.scope==='private'?btn('share','转入待审核'):''}
    ${q.state==='pending'&&state.lead?btn('publish','审核启用','class="good"'):''}
    ${q.manage&&!locked?btn('edit','修改'):''}
    ${q.manage?btn(locked?'restore':'archive',locked?'恢复':advice?'停用':'标为已处理'):''}
    ${q.own&&locked?btn('delete','删除','class="bad"'):''}
    <div class="grow"></div>${advice&&active?btn('stamp','写到当前帧','class="warm"'):''}</div></article>`
 }
 function showList(){
  if(!$('memRows')||!state)return
  const q=query.trim().toLowerCase(),used=known()
  const all=(trial?matched:state.items).filter(a=>{
   if(trial)return true
   if(filter==='all'&&a.state==='archived'||filter==='pending'&&a.state!=='pending'||filter==='mine'&&!a.own||filter==='archived'&&a.state!=='archived'||filter==='used'&&!used.includes(a.id))return false
   if(view!=='all'&&view!==a.kind)return false
   return !q||[a.title,a.rule,a.note,a.raw,a.caution,a.author,a.imported?'':F(a.frame),...a.tags].join(' ').toLowerCase().includes(q)
  })
  $('memRows').innerHTML=(trial?'<p class="memWhy">按当前片视角和输入的意图试匹配。</p>':'')+
   (all.length?all.slice(0,more).map(row).join('')+(all.length>more?btn('more','查看更多'):''):`<div class="mm-empty"><strong>${trial?'没有适用的经验':'这里还没有记录'}</strong>${trial?'本次会按当前画面独立判断。':'点「记反馈」记录动作建议、报错或需求。'}</div>`)
  $('memTotal').textContent=all.length+' 条'
  for(const b of $$('#memFilter button'))b.setAttribute('aria-pressed',String(!trial&&filter===b.dataset.f))
  $('memTrial').textContent=trial?'返回列表':'试匹配'
  $('memTrial').classList.toggle('on',trial)
 }
 function editCard(q){
  modal('修改整理稿',`<form id="editMem">${q.raw?`<div class="mm-quote">${esc(q.raw)}</div>`:''}${memoFields(q.kind)}${moreFields(q.view,q.style)}${errorSlot}
   <p>修改会清空此条评价。已启用的项目经验修改后须重新审核。</p>
   <div class="row actions"><button type="button" id="mmBack">返回</button><button class="primary">保存修改</button></div></form>`)
  put(q);$('mmBack').onclick=()=>library(true)
  $('editMem').onsubmit=async e=>{e.preventDefault()
   try{await call('edit',{...values(),id:q.id,version:q.version});await library(true)}catch(e){fail(e)}}
 }
 function confirmInPlace(text,cb){
  const box=$('memConfirm')
  box.hidden=false;box.innerHTML=`<span>${esc(text)}</span>${btn('no','取消')}${btn('yes','确认','class="warm"')}`
  box.querySelector('[data-act=no]').onclick=()=>box.hidden=true
  box.querySelector('[data-act=yes]').onclick=()=>{box.hidden=true;Promise.resolve(cb()).catch(fail)}
 }
 async function library(keep=false){
  if(!m)return
  closeMic();stop()
  const turn=++epoch
  if(!keep){filter=view='all';query='';trial=false;more=32}
  try{
   const loaded=await refresh()
   if(!loaded||turn!==epoch)return
   const items=state.items
   const count=items.filter(usable).length,pending=items.filter(q=>q.state==='pending').length
   const desc=state.lead?'本机审核模式':state.manager?'审核人 · '+esc(state.manager):'尚未指定审核人'
   modal('长期记忆库',`<div id="memLibrary">
    <div class="mm-head">${identity()}<div class="grow"></div><button id="memCraft">审片手册</button><button id="memExchange">交流经验</button><button id="memExport" title="导出当前项目中可见的文字与来源，不含音频、帧图和身份密钥">${ico('download')}导出</button><button class="primary" id="memNew">${ico('plus')}记反馈</button></div>
    <div class="mm-stats"><span><b>${count}</b> 可用经验</span><span><b>${pending}</b> 待审核</span><span>${desc}</span>${state.manager?'':'<button id="memLead">设我为审核人</button>'}</div>
    <div class="mm-search"><input id="memSearch" type="search" aria-label="检索经验" value="${esc(query)}" placeholder="搜索原话或输入新动作意图，例如张掌蓄能"><button id="memTrial">试匹配</button><select id="memKind" aria-label="反馈类型">${options({all:'全部类型',...K},view)}</select></div>
    <div class="mm-tabs" id="memFilter">${Object.entries({all:'全部',mine:'我的',pending:'待审核',used:'本片引用',archived:'已归档'}).map(([k,v])=>`<button data-f="${k}">${v}</button>`).join('')}<div class="grow"></div><span id="memTotal"></span></div>
    <div id="memConfirm" hidden></div>${errorSlot}<div id="memRows"></div>
    <div class="mm-foot">仅保存在当前浏览器，清除网站数据会丢失记录。跨设备请用「交流经验」导入或导出。</div></div>`)
   $('memWho').onclick=()=>prefs(()=>library())
   $('memNew').onclick=()=>editor()
   $('memCraft').onclick=()=>guide()
   if($('memLead'))$('memLead').onclick=()=>confirmInPlace('将当前浏览器设为本项目审核人，可启用导入的经验。',async()=>{await call('claim');await library(true)})
   $('memExchange').onclick=()=>exchange()
   $('memExport').onclick=()=>confirmInPlace('保存本项目可见的记录，含你自己的原话与已归档内容。',()=>{
    const blob=new Blob([JSON.stringify({version:1,project,items:state.items},null,2)],{type:'application/json'})
    const link=URL.createObjectURL(blob);saveAs(link,'动作经验库-'+project+'.json');setTimeout(()=>URL.revokeObjectURL(link),5000)
   })
   async function match(){
    const i=query.trim()
    if(!i){$('memSearch').focus();return fail('请输入想复核的表演意图。')}
    const result=await call('match',{query:i,...order()})
    if(turn!==epoch||i!==query.trim())return
    matched=result.items;trial=true;showList()
   }
   $('memTrial').onclick=()=>{hideError();if(trial){trial=false;query=$('memSearch').value='';showList()}else match().catch(fail)}
   $('memSearch').oninput=e=>{hideError();trial=false;query=e.target.value;more=32;showList()}
   $('memSearch').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)match().catch(fail)}
   $('memKind').onchange=e=>{view=e.target.value;trial=false;showList()}
   for(const b of $$('#memFilter button'))b.onclick=()=>{filter=b.dataset.f;trial=false;showList()}
   $('memRows').onclick=async e=>{
    const b=e.target.closest('[data-act]')
    if(!b)return
    const op=b.dataset.act
    if(op==='more'){more+=32;showList();return}
    const q=state.items.find(t=>t.id===b.closest('article').dataset.item)
    if(!q)return
    hideError()
    if(op==='edit')return editCard(q)
    if(op==='locate'){
     try{
      if(m.id!==q.clip)await api('exists/'+q.clip)
      dialog.close()
      if(m.id!==q.clip)await load(q.clip)
      const item=issues.find(z=>productionUI.visible(z)&&z.frame===q.frame&&z.status!=='ignored')
      if(item)choose(item,true)
      else{endTake();active=null;setMode('clean');go(q.frame)}
      if(!item||item.start!==q.start||item.end!==q.end){lo=q.start;hi=q.end;go(q.frame)}
     }catch(e){fail('原片已移除，文字经验仍可查看。')}
     return
    }
    if(op==='stamp')return confirmInPlace('把短批注写到当前 '+F(frame)+' 的画面上？有姿势草图时会替换该段旁注。',()=>{dialog.close();stampNote(q.note)})
    const doIt=async()=>{
     const viewTop=$('memRows').scrollTop
     const vote=op==='up'?1:op==='down'?-1:0
     await call(vote?'vote':op,{id:q.id,version:q.version,choice:q.vote===vote?0:vote})
     if(!dialog.open||epoch!==turn)return
     if(vote){
      await refresh()
      if(trial)await match()
      else showList()
     }else await library(true)
     if($('memRows'))$('memRows').scrollTop=viewTop
    }
    const checks={delete:'永久删除此记录和评价？',share:'移到本机项目的待审核列表？审核前暂不参与匹配。',publish:'确认适用于本项目？启用后可参与本机审片匹配。'}
    if(checks[op])return confirmInPlace(checks[op],doIt)
    doIt().catch(fail)
   }
   if(trial)await match()
   else showList()
  }catch(e){fail(e)}
 }

 function exchange(){
  const rows=state.items.filter(q=>usable(q)&&q.scope!=='sample')
  modal('跨设备交流经验',`<div id="memExchangeUI"><p>仅包含标题、批注、经验、适用条件和标签。请核对内容后再自行分享文件。原话、署名、帧图、投票和审核状态不会打包。</p>
    <div id="memPackRows">${rows.map((q,i)=>`<label><input type="checkbox" value="${i}" ${q.scope==='team'?'checked':''}><span>${pretty(q)}　${esc(q.title)}</span></label>`).join('')||'<p>当前没有可打包的个人或项目经验。</p>'}</div>
    <button type="button" class="box" id="packSave" ${rows.length?'':'disabled'}>保存选中的经验包</button>
    <p>收到他人的经验包后可导入「${esc(project)}」。所有新条目均进入待审核，重复规则会跳过。每次最多 200 条。</p>
    <input id="packFile" type="file" accept=".json,application/json" hidden>
    <div id="memConfirm" hidden></div>${errorSlot}
    <div class="row actions"><button id="mmBack">返回</button><button class="primary" id="packOpen">打开经验包</button></div></div>`)
  $('mmBack').onclick=()=>library(true)
  $('packSave').onclick=()=>{
   const items=$$('#memPackRows input:checked').map(el=>{
    const {kind,title,note,rule,caution,view,style,tags}=rows[+el.value]
    return {kind,title,note,rule,caution,view,style,tags}
   })
   if(!items.length||items.length>200)return fail('请选择 1 至 200 条。')
   hideError()
   const link=URL.createObjectURL(new Blob([JSON.stringify({format:'motion-advice-v1',items},null,2)],{type:'application/json'}))
   saveAs(link,'动作经验包.json');setTimeout(()=>URL.revokeObjectURL(link),5000)
  }
  $('packOpen').onclick=()=>$('packFile').click()
  $('packFile').onchange=async e=>{
   const f=e.target.files[0]
   if(!f)return
   try{
    if(f.size>700000)throw Error()
    const pack=JSON.parse(await f.text())
    if(pack.format!=='motion-advice-v1'||!pack.items?.length||pack.items.length>200||!Array.isArray(pack.items))throw Error()
    if(!e.target.isConnected)return
    hideError()
    confirmInPlace('将 '+pack.items.length+' 条文字经验提交到「'+project+'」待审核？',async()=>{
     const result=await call('exchange',{items:pack.items})
     filter='pending';view='all';trial=false;query=''
     await library(true);msg('待审核 '+result.added+' 条，跳过重复 '+result.skipped+' 条')
    })
   }catch{fail('请选择本工具导出的动作经验包，文件不超过 700 KB。')}
   e.target.value=''
  }
 }

 function connect(form,field,seed=null){
  const el=document.createElement('div');el.className='memConnect'
  el.innerHTML=`<div class="mm-speak"><button type="button" id="briefMic">${micIcon} 听写</button><span id="briefStatus">${voiceInfo()}</span>${seed?'<button type="button" id="regionRemember">转存经验</button>':''}</div>
   <label><input type="checkbox" id="useMem" checked>参考「${esc(project)}」经验库</label>
   <div id="memMatches"></div><div class="mm-foot">按意图和阶段检索本机经验，匹配项供复核时参考。</div>`
  field.closest('label').after(el)
  const check=$('useMem'),result=$('memMatches')
  let timer,n=0
  function search(){
   clearTimeout(timer);const seq=++n
   if(!check.checked){result.textContent='本次独立审片。';return}
   const query=field.value.trim()
   if(!query){result.textContent='填写动作意图后，可预览相关经验。';return}
   timer=setTimeout(async()=>{
    try{
     const data=await call('match',{query,clip:m.id,stage:form.elements.stage.value,start:+form.elements.start.value,end:+form.elements.end.value,view:form.elements.view?.value||order().view,style:form.elements.style?.value||order().style})
     if(seq!==n||!el.isConnected)return
     result.innerHTML=data.items.length?data.items.map(x=>`<details><summary>${esc(x.title)}　·　${esc(x.reason)}</summary><div>${esc(x.rule)} ${esc(x.caution)}</div></details>`).join(''):'暂时没有相关经验。'
    }catch{if(seq===n)result.textContent='本机经验库暂时不可用，可关闭参考后继续。'}
   },210)
  }
  const voice=attach($('briefMic'),field,$('briefStatus'),()=>{search();field.dispatchEvent(new Event('md-dictate'))})
  if(seed)$('regionRemember').onclick=async()=>{
   if(!await voice.stop()||!el.isConnected)return
   editor({raw:field.value,q:seed.q,rect:seed.rect,frame:seed.frame,span:[+form.elements.start.value,+form.elements.end.value]})
  }
  form.addEventListener('input',search);search()
  return {params:()=>({enabled:check.checked,project,client:check.checked?client:undefined}),finish:async()=>await voice.stop()&&form.isConnected&&dialog.open}
 }
 let once=false
 function loaded(){
  refresh().catch(()=>{})
  const panel=new URLSearchParams(location.search).get('memory')
  if(once||!panel||!m)return
  once=true
  capabilities.then(()=>requestAnimationFrame(()=>{
   if(!dialog.open&&panel==='craft')guide(new URLSearchParams(location.search).get('topic'))
   if(!dialog.open&&panel==='library')library()
   if(!dialog.open&&panel==='new')editor()
  }))
 }
 window.motionMemory={editor,loaded,connect,refresh:()=>refresh().catch(warn)}
 $('quickMemory').onclick=()=>editor()
 $('library').onclick=()=>library()
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.repeat||dialog.open||!m||e.target.matches('input:not([type=range]),textarea,select'))return
  if(e.key.toLowerCase()==='m'){e.preventDefault();if(!$('mdPrefs').open)$('quickMemory').click()}
 })
 capabilities.then(()=>{if(m)loaded()})
})()

