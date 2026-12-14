'use strict'
;(()=>{
 const version='P0.1',key='md.lab.runs.v1',gold='md.lab.truth.v1.',core=window.examCore
 const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
 const save=(k,data)=>{try{localStorage.setItem(k,JSON.stringify(data));return true}catch{return false}}
 const clipKey=()=>gold+m.id
 const times=t=>t!=null?new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''
 const pct=v=>v==null?'—':(100*v).toFixed(0)+'%'
 const title=q=>core.topics[q.topic]||'未分类'
 const span=q=>F(q.start)+(q.end!==q.start?'–'+F(q.end):'')
 const theme=x=>({contact:'contact',foot:'support',balance:'support',occlusion:'framing',camera:'framing',cut:'framing',timing:'rhythm',overlap:'overlap',silhouette:'pose',pose:'pose',acting:'acting'}[x.topic]||core.classify({...x,topic:undefined})||'unclassified')
 const nums=(n,start=0)=>Array.from({length:n},(_,i)=>i+start)
 const freeze=(n,k)=>nums(n).map(i=>i>k&&i<=k+2?k:i)
 const cue=(topic,start,end)=>({topic,start,end})
 // Reference labels and frame maps live on the scoring side only.
 const built=[
  ['study',nums(42),[cue('pose',25,26)]],
  ['demo',nums(32,2),[]],
  ['demo',nums(63),[cue('rhythm',37,39)]],
  ['demo',freeze(35,11),[cue('rhythm',11,13)]],
  ['study',nums(21),[]],
  ['study',freeze(42,9),[cue('rhythm',9,11),cue('pose',25,26)]]
 ]
 const viewOpts=[['TPP','第三人称'],['FPP','第一人称'],['特写','局部特写'],['自动','自动视角']]
 const styleOpts=['写实','偏卡通','风格化'].map(s=>[s,s])
 const stageOpts=[['animation','Animation'],['blocking','Blocking'],['layout','Layout'],['polish','Polish']]
 const options=(pairs,v)=>pairs.map(([k,x])=>'<option value="'+esc(k)+'" '+(k===v?'selected':'')+'>'+esc(x)+'</option>').join('')
 const src=(id,f)=>'./'+id+'/frames/'+String(f).padStart(5,'0')+'.jpg'
 const metas={}
 async function assemble(group){
  const cases=[]
  if(group==='active'){
   const truth=read(clipKey(),null)
   if(!truth||truth.count!==m.count||truth.id!==m.id)throw Error('请先锁定当前片的标准答案。')
   const {fps,width,height,count,times,diff,motion,vfr}=m
   cases.push({code:'当前片',meta:{fps,width,height,count,times,diff,motion,vfr},frame:f=>frameURL(f),truth:truth.items,style:truth.style||"写实",view:truth.view,stage:truth.stage})
  }else{
   for(const [idx,[id,map,truth]] of built.entries()){
    if(!metas[id])metas[id]=await fetch('./'+id+'/meta.json').then(r=>r.json())
    const {fps,width,height,diff}=metas[id]
    const meta={fps,width,height,count:map.length,times:map.map((_,i)=>i/fps),
      diff:map.map((v,i)=>!i||v===map[i-1]?0:diff.slice(map[i-1]+1,v+1).reduce((a,b)=>a+b,0))}
    cases.push({code:'样片 '+String.fromCharCode(65+idx),meta,frame:f=>src(id,map[f]),truth,view:'TPP',stage:'animation'})
   }
  }
  return cases
 }
 let activeTab='run',picked='suite',busy=false,control=null,turn=0,seq=0
 const tabs={run:'开始盲测',gold:'标准答案',history:'历史对比'}
 const modes=[['director','多轮复审'],['standard','重点复核'],['quick','快速抽查'],['exact','逐帧精审']]
 const top=()=>'<div class="labNav">'+Object.entries(tabs).map(([k,v])=>'<button type="button" data-labtab="'+k+'" aria-pressed="'+(k===activeTab)+'">'+v+'</button>').join('')+'<small>本机记录</small></div><div id="labBody"></div>'
 function open(tab='run'){
  if(!m||working||mdModels.running()||issues.some(q=>q.region?.state==='working')){msg('请等当前任务完成后再开始盲测。');return}
  activeTab=tab
  const token=++turn
  modal('盲测与评分','<section id="mdLab">'+top()+'</section>')
  dialog.scrollTop=0
  const close=()=>{if(busy){control?.abort();mdModels.cancel()}turn++;busy=false;dialog.close()}
  $('close').onclick=close
  dialog.oncancel=e=>{e.preventDefault();close()}
  for(const b of $$('#mdLab [data-labtab]'))b.onclick=()=>{if(!busy)open(b.dataset.labtab)}
  if(tab==='gold')return author()
  if(tab==='history')return historyView()
  setup(token)
 }
 const body=html=>{$('labBody').innerHTML=html}
 const empty='<p class="labMuted">尚未完成盲测。每次提交后都会重新分析画面，示范意见不参与评分。</p>'
 const frameThumb=(id,k)=>'<img alt="" src="'+src(id,k)+'">'
 function setup(token){
  const locked=read(clipKey(),null)
  const variants=[['suite','内置校验组 · 6 段'],['active','当前片 · '+(locked?'已锁定':'未标注')]]
  body('<div class="labGrid"><div class="labLeft"><h3>选择测试集</h3><div class="labPicker">'+variants.map(([k,s])=>'<button type="button" data-group="'+k+'">'+s+'</button>').join('')+'</div><div id="sampleBrief"></div>'+
   '<div class="labLine"><label>审片方式<select id="labModel">'+options([['browser','本机多轮 · 不上传'],...mdModels.options()],'browser')+'</select></label><label>定位容差<select id="labTol">'+options([0,1,2,3,5].map(v=>[v,v===0?'精确区间':'± '+v+' 帧']),2)+'</select></label></div>'+
   '<label id="labModeWrap" hidden>视觉模式<select id="labMode">'+options(modes,'director')+'</select></label><div id="labNotice"></div><div id="labPermit" hidden><label><input type="checkbox" id="labConsent"> 确认可外发所选画面，并按上述上限使用个人 API 额度</label></div>'+
   '<div id="labError" role="status"></div><button class="primary" id="labStart" disabled>运行盲测</button><button id="labConfigure">配置视觉模型</button></div>'+
   '<div class="labRight"><div class="labSub">判分方式</div><h2>哪些问题检出了，哪些漏了？</h2>'+
   '<ol><li><b>隔离答案</b><p>引擎只获取帧图、时序、视角、风格、阶段和通用规则。屏蔽片名、示例意见、个人意图、经验与置顶练习。</p></li>'+
   '<li><b>逐项核对</b><p>同一主题且定位落在标注区间或容差内，记一次命中。重复提醒和未匹配项计入多报。待核提醒与两轮一致的结果分开统计。</p></li>'+
   '<li><b>用正常段复查误报</b><p>无目标问题的片段也会送审。技术失败不计入成绩，未完整运行的报告单独标记。</p></li></ol>'+
   '<div class="labFoot">只按本次标注判分。未匹配项可能是新发现，专业性与可执行性请由审片人另行评价。<a href="https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall" target="_blank" rel="noopener noreferrer">指标说明</a></div></div></div>')
  let jobs=null,signature=''
  function invalidate(){if($('labConsent'))$('labConsent').checked=false}
  const stamp=()=>JSON.stringify([picked,$('labModel').value,$('labMode').value,$('labTol').value,picked==='active'?read(clipKey(),null)?.revision:version])
  async function refresh(){
   const s=++seq
   invalidate();signature='';jobs=null
   $('labStart').disabled=true;$('labError').textContent=''
   const active=picked==='active',cloud=$('labModel').value!=='browser'
   for(const b of $$('#mdLab [data-group]'))b.setAttribute('aria-pressed',String(b.dataset.group===picked))
   $('labModeWrap').hidden=!cloud;$('labPermit').hidden=!cloud
   $('labNotice').textContent=''
   $('sampleBrief').innerHTML=active?'<div class="labThumbs one"><img src="'+esc(frameURL(frame))+'" alt=""></div><p>'+m.count+' 帧 · '+(locked?'标准已锁定 · '+esc(locked.view)+' / '+esc(locked.stage):'建立标准后可重新测试，不覆盖审片台的批注。')+'</p><button class="labLink" id="labEdit">'+(locked?'查看已锁定答案':'去标注当前片')+'</button>':
    '<div class="labThumbs">'+frameThumb('study',5)+frameThumb('demo',14)+frameThumb('study',32)+'</div><p>6 个跑步片段，含正常对照、姿态异常和节奏异常。来自同一角色的两组素材，只用于回归校验。</p>'
   if(active)$('labEdit').onclick=()=>open('gold')
   if(active&&!locked){$('labPermit').hidden=true;return}
   try{
    const group=await assemble(picked)
    if(s!==seq||turn!==token||!$('labStart'))return
    const count=group.reduce((z,c)=>z+c.meta.count,0)
    if(cloud){
     const p=mdModels.profile($('labModel').value)
     if(!p)throw Error('请重新配置模型。')
     let calls=0,pics=0
     const plan=group.map(c=>{
      const v=visionReview.plan(c.meta,{start:0,end:c.meta.count-1},$('labMode').value)
      calls+=v.maxCalls||v.batches.length;pics+=v.maxFrames||v.frames
      return '<div>'+c.code+'　'+v.batches.flat().map(F).join(' ')+'</div>'
     }).join('')
     $('labNotice').innerHTML='<b>'+esc(p.name)+' · '+esc(p.host)+'</b><br>全组最多 '+calls+' 次请求，含重复最多 '+pics+' 张图。发送截图与审片规则。'+($('labMode').value==='director'?'可自动追加全片范围内的连续帧与局部放大。':'')+(p.vendor==='router'?'画面将经 OpenRouter 转发。':'')+'<details><summary>初筛帧号</summary>'+plan+'</details>'
    }else $('labNotice').textContent='共 '+count+' 帧，在浏览器中重新分析。可测运动和人体关键点，接触与镜头表意须视觉复核。'
    signature=stamp();jobs=group;$('labStart').disabled=false
   }catch(e){if(s===seq&&token===turn)$('labError').textContent=e.message}
  }
  for(const b of $$('#mdLab [data-group]'))b.onclick=()=>{picked=b.dataset.group;refresh()}
  for(const k of ['labModel','labMode','labTol'])$(k).onchange=refresh
  $('labConfigure').onclick=()=>mdModels.configure(()=>open('run'))
  $('labStart').onclick=()=>{
   if(!jobs||stamp()!==signature){refresh();return}
   const id=$('labModel').value,mode=id==='browser'?'local':$('labMode').value
   if(id!=='browser'&&!$('labConsent').checked){$('labError').textContent='请先确认接收方、素材权限与调用上限。';return}
   execute(jobs,{id,mode,tolerance:+$('labTol').value},token)
  }
  refresh()
 }
 async function execute(jobs,config,token){
  const {id,mode,tolerance}=config,cloud=id!=='browser',ctl=new AbortController()
  control=ctl;busy=true
  for(const b of $$('#mdLab [data-labtab]'))b.disabled=true
  const test={version,ts:Date.now(),group:picked,mode,tolerance,tag:cloud?mdModels.profile(id).name:'本机分析',signature:picked==='suite'?'suite-1':m.id+'-'+read(clipKey(),null).revision,items:[],expected:jobs.length}
  body('<div class="labWorking"><div class="labSub">独立盲测</div><h2 id="labAt"></h2><progress id="labBar" max="100" value="0"></progress><p id="labDetail"></p><p>全部片段完成后统一核对答案。</p><button id="labStop" class="box">停止测试</button></div>')
  $('labStop').onclick=()=>{ctl.abort();if(cloud)mdModels.cancel();$('labDetail').textContent='正在停止…'}
  try{
   for(const [i,c] of jobs.entries()){
    if(ctl.signal.aborted)throw Error('已停止。')
    const progress=(value,label)=>{
     if(token!==turn||ctl.signal.aborted)return
     $('labBar').value=(i*100+value)/jobs.length
     $('labDetail').textContent=label
    }
    $('labAt').textContent=c.code+'　'+(i+1)+' / '+jobs.length
    const input={start:0,end:c.meta.count-1,view:c.view,style:c.style||'写实',stage:c.stage,brief:''}
    const result=cloud?await mdModels.run({meta:c.meta,d:{blind:true,cloudIds:[id],depth:mode,sendMemory:false},input,getFrame:c.frame,progress,memories:[]}):await localRounds.run(c.meta,input,c.frame,progress,{signal:ctl.signal})
    if(ctl.signal.aborted)throw Error('已停止。')
    if(result.failed?.length||result.partialFailure)throw Error('该片未完整返回。'+(result.partialFailure||result.failed.join(' / ')))
    if(!cloud&&(c.view==='TPP'||c.view==='自动')&&result.poseScanned!==c.meta.count)throw Error('本机姿态模型未完整运行。请确认模型文件可用后重试。')
    const out=result.issues.filter(q=>!['layout','blocking'].includes(c.stage)||q.level==='structure'||(!q.level&&localLibrary.level(q)==='structure')).map(q=>({frame:q.frame,topic:theme(q),title:q.title,status:q.evidenceState||'reported',observation:q.observation,advice:q.advice,check:q.check}))
    test.items.push({code:c.code,out,total:c.meta.count,seen:result.framesSeen,view:c.view,style:input.style,stage:c.stage,truth:c.truth,held:result.issues.length-out.length,ranges:result.reviewRanges,requests:result.usage?.calls})
   }
  }catch(e){test.error=e.message||'本轮没有完整返回。'}
  finally{if(token===turn){busy=false;control=null}}
  if(token!==turn)return
  for(const b of $$('#mdLab [data-labtab]'))b.disabled=false
  if(!test.items.length){body('<div class="labWorking"><h2>本轮未计分</h2><p>'+esc(test.error)+'</p><button id="labBack">返回</button></div>');$('labBack').onclick=()=>open();return}
  test.partial=!!test.error
  test.items.forEach(c=>c.score=core.score(c.truth,c.out,{tolerance}))
  test.all=core.aggregate(test.items.map(c=>c.score))
  test.id=crypto.randomUUID()
  const hist=read(key,[])
  if(!save(key,[test,...hist].slice(0,20)))test.warning='本机存储空间不足，请直接导出本轮结果。'
  results(test,jobs)
 }


 function description(t){
  return (t.group==='suite'?'内置校验组':'自标片段')+' · '+esc(t.tag)+' · '+(modes.find(([k])=>k===t.mode)?.[1]||'本机多轮')+' · ±'+t.tolerance+' 帧'
 }
 const counter=s=>'命中 '+s.tp+'　漏报 '+s.fn+'　多报 '+s.fp
 const rate=[['professional','专业表述'],['actionable','可执行性'],['adoption','采纳意愿']]
 async function results(t,jobs){
  const token=turn
  if(!jobs&&(t.signature==='suite-1'||t.signature===m.id+'-'+read(clipKey(),null)?.revision)){
   try{jobs=await assemble(t.group)}catch{}
   if(token!==turn||!dialog.open)return
  }
  const a=t.all,records=read(key,[])
  const before=!t.partial&&records.find(x=>x.ts<t.ts&&!x.partial&&x.signature===t.signature&&x.tolerance===t.tolerance)
  const pending=t.items.flatMap(c=>c.out).filter(q=>q.status==='candidate').length
  const strict=t.mode==='director'?core.aggregate(t.items.map(c=>core.score(c.truth,c.out.filter(q=>q.status==='confirmed'),{tolerance:t.tolerance}))):null
  const diff=a.mae==null?'—':a.mae.toFixed(1)
  body('<div class="labHead"><div><div class="labSub">'+(t.partial?'部分结果 · 不参与历史比较':'盲测结果')+'　'+times(t.ts)+'</div><h3>'+description(t)+'</h3></div><button id="labAgain" class="box">再测一次</button><button id="labExport" class="box">导出 JSON</button></div>'+
    (t.error||t.warning?'<p class="labWarn">'+esc(t.error||t.warning)+'</p>':'')+
    '<div class="labStats">'+[['命中',a.tp+' / '+a.truthCount],['漏报',a.fn],['多报',a.fp],['平均帧差',diff]].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'+
    '<div class="labMeta">'+t.items.length+' / '+t.expected+' 段完成　'+(a.smallSample?'样本较少，只列计数':'召回率 '+pct(a.recall)+'　精确率 '+pct(a.precision)+'　F1 '+pct(a.f1))+(a.negativeCases?'　正常段误报 '+a.falsePositiveCases+' / '+a.negativeCases:'')+'</div>'+
    (strict?'<p>上方统计包括待核提醒 '+pending+' 条。只计两轮一致的意见时，'+counter(strict)+'。</p>':'')+
    (before?'<p class="labCompare">上次同一标准　'+esc(before.tag)+'　'+times(before.ts)+'　'+counter(before.all)+'</p>':'')+
    '<p class="labMuted">帧差按命中帧到标注区间的最短距离计算，区间内记 0。多报含重复项和未标注的新发现，需要人工复查。'+(t.group==='suite'?'同源短片仅作回归校验，不代表陌生项目的表现。':'自标片段只反映本条素材。')+'</p>'+
    '<div id="labCases"></div><div class="labLine labRatings">'+rate.map(([k,name])=>'<label>'+name+'<select data-rating="'+k+'">'+options([['','待评价'],['3','好'],['2','一般'],['1','差']],t.rating?.[k]||'')+'</select></label>').join('')+'</div><p class="labFoot" id="labSaved">人工评价只保存在当前浏览器，导出含报告文字与帧号，不含图像或密钥。</p>')
  const state={confirmed:'两轮一致',candidate:'待核',new:'复核新增',reported:'检出'}
  t.items.forEach((c,i)=>{
   const box=document.createElement('details'),job=jobs?.[i],s=c.score
   box.className='labCase';box.open=t.items.length===1||i===0
   const locate=(k,label)=>job?'<button type="button" class="labLink" data-show="'+k+'">'+label+'</button>':label
   const note=q=>'<div class="labAnswer">'+locate(q.frame,F(q.frame))+' · '+title(q)+' · '+(state[q.status]||'检出')+'　'+esc(q.title)+'<p>'+[q.observation,q.advice,q.check].filter(Boolean).map(esc).join('<br>')+'</p></div>'
   box.innerHTML='<summary>'+esc(c.code)+'　<span>'+counter(s)+'</span></summary><div class="labDetail">'+
    '<small>'+esc(c.view)+' · '+esc(c.style)+' · '+esc(c.stage)+' · 核对 '+(c.seen??'—')+' / '+c.total+' 帧'+(c.held?' · 暂缓 '+c.held+' 条细化意见':'')+(c.requests?' · '+c.requests+' 次请求':'')+'</small>'+(c.requests&&c.ranges?'<details><summary>核对覆盖帧</summary>'+c.ranges.map(r=>span({start:r[0],end:r[1]})).join('、')+'</details>':'')+
    (c.truth.length?c.truth.map((g,j)=>{
     const match=s.matches.find(v=>v.truthIndex===j)
     return '<div class="labHit"><b class="'+(match?'labOk':'labWarn')+'">'+(match?'命中':'漏报')+'</b>　'+locate(Math.floor((g.start+g.end)/2),span(g))+'　'+title(g)+(match?' · 偏差 '+match.error+' 帧'+note(c.out[match.issueIndex]):'')+'</div>'
    }).join(''):'<div class="labHit">正常对照 · '+(s.fp?'有额外提醒':'未误报')+'</div>')+
    s.extra.map(k=>'<div class="labHit"><b class="labWarn">多报</b>'+note(c.out[k])+'</div>').join('')+
    (job?'<div class="labPair"></div><div class="labLine labNavFrame"><button class="box" data-step="-1">上一帧</button><input type="range" min="0" max="'+(c.total-1)+'" aria-label="定位原片"><button class="box" data-step="1">下一帧</button></div>':'')+'</div>'
   $('labCases').append(box)
   if(!job)return
   const seek=box.querySelector('input[type=range]')
   const show=k=>{
    k=clamp(k,0,c.total-1);seek.value=k
    for(const b of box.querySelectorAll('[data-step]')){b.disabled=k+(+b.dataset.step)<0||k+(+b.dataset.step)>=c.total;b.onclick=()=>show(k+(+b.dataset.step))}
    const first=Math.max(0,Math.min(k-1,c.total-3))
    box.querySelector('.labPair').innerHTML=nums(Math.min(3,c.total),first).map(f=>'<button aria-pressed="'+(f===k)+'" data-f="'+f+'"><img loading="lazy" src="'+esc(job.frame(f))+'" alt="">'+F(f)+'</button>').join('')
    for(const b of box.querySelectorAll('[data-f]'))b.onclick=()=>show(+b.dataset.f)
   }
   seek.oninput=()=>show(+seek.value)
   for(const b of box.querySelectorAll('[data-show]'))b.onclick=()=>show(+b.dataset.show)
   const initial=c.truth[0]
   show(initial?Math.floor((initial.start+initial.end)/2):c.out[0]?.frame??Math.floor(c.total/2))
  })
  for(const b of $$('#mdLab [data-rating]'))b.onchange=()=>{
   t.rating={...t.rating,[b.dataset.rating]:b.value}
   const runs=read(key,[]),n=runs.findIndex(v=>v.id===t.id)
   if(n!==-1)runs[n]=t
   $('labSaved').textContent=n!==-1&&save(key,runs)?'评价已保存在本机。':'无法写入本机，请直接导出。'
  }
  $('labAgain').onclick=()=>{picked=t.group;open('run')}
  $('labExport').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(t,null,2)],{type:'application/json'}));saveAs(u,'盲测记录-'+t.ts+'.json');setTimeout(()=>URL.revokeObjectURL(u),20000)}
  dialog.scrollTop=0
 }
 function historyView(){
  const items=read(key,[])
  body('<h3>最近 20 次测试</h3><p class="labMuted">只对比相同片段、答案版本与定位容差下的完整结果。历史记录不保存帧图。</p>'+
   (items.length?items.map((t,i)=>'<button class="labRecord" data-id="'+i+'"><div>'+description(t)+'<small>'+times(t.ts)+(t.partial?' · 未完成':'')+(Object.values(t.rating||{}).some(Boolean)?' · 已评价':'')+'</small></div><span>'+counter(t.all)+'</span></button>').join(''):empty))
  for(const b of $$('#mdLab [data-id]'))b.onclick=()=>results(items[+b.dataset.id],null)
 }
 function author(){
  const old=read(clipKey(),null),max=m.count-1
  const items=old?old.items.map(q=>({...q})):[]
  let cur=frame,locked=!!old
  body('<div class="labGrid"><div class="labLeft"><h3>当前片　'+m.count+' 帧</h3><div id="labImage"><img alt="待标注原片"></div><input aria-label="预览帧" type="range" id="labSeek" min="0" max="'+max+'" value="'+cur+'"><div class="labLine"><button class="box" id="labPrev">上一帧</button><strong id="labNow"></strong><button class="box" id="labNext">下一帧</button></div>'+
   '<p class="labMuted">盲测只读取无批注的原片。拖动预览，再将当前帧设为区间起点或终点。</p></div>'+
   '<div class="labRight"><div class="labSub" id="labLockState"></div><label>风格<select id="labStyle">'+options(styleOpts,old?.style||'写实')+'</select></label><div class="labLine"><label>视角<select id="labView">'+options(viewOpts,old?.view||'TPP')+'</select></label><label>阶段<select id="labStage">'+options(stageOpts,old?.stage||'animation')+'</select></label></div>'+
   '<div id="labEditor"><label>问题主题<select id="labTopic">'+options(Object.entries(core.topics),'contact')+'</select></label><div class="labLine">'+['Start','End'].map((k,i)=>'<label><button type="button" class="labLink" id="labSet'+k+'">设为'+(i?'终点':'起点')+'</button><input aria-label="'+(i?'终点帧':'起点帧')+'" id="lab'+k+'" type="number" min="0" max="'+max+'" value="'+cur+'"></label>').join('')+'<button class="box" id="labAdd">添加</button></div></div>'+
   '<div id="labList"></div><label id="labClean"><input type="checkbox" id="labNegative"> 确认本片没有目标问题，作为正常对照</label><div id="labError" role="status"></div><button class="primary" id="labLock"></button><button class="labLink" id="labUnlock">编辑新版本</button><p class="labFoot">答案保存在此浏览器。重新锁定会生成新版本，历史评分保持原样。</p></div></div>')
  const draw=n=>{
   cur=clamp(n,0,max);$('labSeek').value=cur;el('#labImage img').src=frameURL(cur);$('labNow').textContent=F(cur)
   $('labPrev').disabled=!cur;$('labNext').disabled=cur===max
  }
  draw(cur)
  $('labPrev').onclick=()=>draw(cur-1);$('labNext').onclick=()=>draw(cur+1)
  $('labSeek').oninput=e=>draw(+e.target.value)
  for(const k of ['Start','End'])$('labSet'+k).onclick=()=>$('lab'+k).value=cur
  $('labNegative').checked=!!old&&!items.length
  const error=t=>$('labError').textContent=t
  function list(){
   error('');$('labStyle').disabled=$('labView').disabled=$('labStage').disabled=$('labNegative').disabled=locked
   $('labLockState').textContent=locked?'标准答案 · 已锁定':'标注目标区间'
   $('labEditor').hidden=locked;$('labUnlock').hidden=!locked;$('labClean').hidden=!!items.length
   $('labLock').textContent=locked?'用此版本盲测':'锁定并准备盲测'
   $('labList').innerHTML=items.map((q,i)=>'<div class="labLine"><button class="labLink" data-goto="'+i+'">'+span(q)+' · '+title(q)+'</button>'+(locked?'':'<button data-del="'+i+'">移除</button>')+'</div>').join('')
   for(const b of $$('#labList [data-goto]'))b.onclick=()=>draw(items[+b.dataset.goto].start)
   for(const b of $$('#labList [data-del]'))b.onclick=()=>{items.splice(+b.dataset.del,1);list()}
  }
  $('labUnlock').onclick=()=>{locked=false;list()}
  $('labAdd').onclick=()=>{
   const a=$('labStart').valueAsNumber,b=$('labEnd').valueAsNumber,k=$('labTopic').value
   if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||a>b||b>max)return error('请填写原片范围内连续的起止帧。')
   if(items.some(q=>q.topic===k&&a<=q.end&&b>=q.start))return error('这个主题已有重叠区间，请先检查。')
   items.push(cue(k,a,b));$('labNegative').checked=false;list()
  }
  $('labLock').onclick=()=>{
   if(!locked){
    if(!items.length&&!$('labNegative').checked)return error('请先添加一个目标，或确认这是正常对照。')
    if(!save(clipKey(),{revision:crypto.randomUUID(),id:m.id,count:m.count,style:$('labStyle').value,view:$('labView').value,stage:$('labStage').value,items}))return error('本机存储空间不足，无法保存。')
   }
   picked='active';open('run')
  }
  list()
 }
 $('mdTest').onclick=()=>open()
})()
