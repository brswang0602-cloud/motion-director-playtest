'use strict'
// Local by default. Only an explicit, per-review choice can dispatch frames.
const publicStudio=(()=>{
 const samples=['study','demo'],cache=new Map(),jobs=new Map(),focus=new Map(),results=new Map(),cameras=new Map()
 const key=id=>'motion-test.v1.reviews.'+id
 const identifier=id=>samples.includes(id)||/^[0-9a-f]{32}$/.test(id)
 const url=(f,id)=>samples.includes(id)?'./'+id+'/frames/'+String(f).padStart(5,'0')+'.jpg':publicVideo.frame(id,f)
 const uuid=()=>crypto.randomUUID().replaceAll('-','')
 let current,loading=false
 const sample=async id=>{
  if(!cache.has(id)){
   const res=await fetch('./'+id+'/meta.json')
   if(!res.ok)throw Error('示例加载失败，请刷新或直接导入视频。')
   cache.set(id,await res.json())
  }
  return structuredClone(cache.get(id))
 }
 const stage=(meta,opts)=>localLibrary('stage',opts,meta)
 const status=(table,id,task={})=>{
  const record={...task,state:'working',percent:0,message:'正在准备逐帧画面'}
  table.set(id,record)
  record.progress=(p,message)=>Object.assign(record,{percent:Math.max(0,Math.min(100,Math.round(p))),message})
  return record
 }
 const busy=()=>[...jobs.values(),...focus.values()].some(j=>j.state==='working')
 const remember=(id,result)=>{
  results.set(id,result)
  try{localStorage.setItem(key(id),JSON.stringify(result))}catch{msg('审片已完成，浏览器存储空间不足，请及时导出。')}
 }
 async function camera(meta,progress){
  if(!cameras.has(meta.id)){
   const task=publicCamera(meta,f=>url(f,meta.id),progress)
   cameras.set(meta.id,task)
   try{await task}catch(e){cameras.delete(meta.id);throw e}
  }
  return cameras.get(meta.id)
 }
 async function review(meta,d,job,region){
  const {id}=meta
  const brief=d.intent||d.brief||'',opts={...d,brief,view:d.view||'自动',style:d.style||'写实'}
  let phase=await stage(meta,opts)
  const a=+d.start,b=+d.end
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b>=meta.count||a>b)throw Error('请检查审片起止帧。')
  const input={...opts,start:a,end:b,stage:phase.scope||'unknown',resolveStage:scan=>localLibrary.decide({...opts,scan},meta).scope}
  const cloud=d.engine&&d.engine!=='browser'
  let refs=[]
  if(cloud&&d.sendMemory&&d.memory?.enabled&&d.memory.client){
   try{
    const hit=await localLibrary('memory/match',{...d.memory,query:brief,view:opts.view,style:opts.style,stage:phase.scope==='unknown'?'blocking':phase.scope,start:a,end:b},meta)
    refs=(hit.items||[]).slice(0,3)
   }catch{}
  }
  const result=cloud?await mdModels.run({meta,d,input,getFrame:f=>url(f,id),progress:job.progress,memories:refs.map(r=>[r.rule,r.caution].filter(Boolean).join(' / '))}):region?await publicAnalyze(meta,input,f=>url(f,id),(p,s)=>job.progress(p*.87,s)):await localRounds.run(meta,input,f=>url(f,id),(p,s)=>job.progress(p*.87,s))
  if(!cloud&&!region)result.ruleURLs=window.mdLearn.choose(input).map(o=>o.url)
  if(refs.length){
   result.memoryUsed=refs.map(r=>r.id)
   try{await localLibrary('memory/used',{...d.memory,ids:result.memoryUsed},meta)}catch{}
  }
  if(result.production)phase=await stage(meta,{...opts,scan:result.production})
  const all=result.issues||[]
  const keep=all.filter(q=>!phase.coreOnly||q.level==='structure'||(!q.level&&localLibrary.level(q)==='structure'))
  const held=all.length-keep.length
  for(const item of keep){
   if(!item.plan?.keysByFrame)continue
   const points=Object.values(item.plan.keysByFrame).flatMap(d=>(d.strokes||[]).flatMap(z=>z.points||[]))
   if(!points.length)continue
   const bounds=[0,1].map(k=>{
    const v=points.map(p=>p[k])
    return [Math.min(...v),Math.max(...v)]
   })
   const len=Math.min(1,Math.max(.17,...bounds.map(([s,e])=>(e-s)*1.4)))
   const [x,y]=bounds.map(([s,e])=>Math.max(0,Math.min(1-len,(s+e-len)/2)))
   item.plan.crop=[x,y,x+len,y+len]
  }
  const review={...result,issues:cloud&&!region?all:keep,production:phase,deferred:held,reviewStart:a,reviewEnd:b,
   reviewRanges:result.reviewRanges||[[a,b]],request:{view:opts.view,style:opts.style,brief,engine:cloud?'cloud':'browser',stage:d.stage,start:a,end:b},finished:Date.now()/1000}
  if(held&&keep.length===0){
   review.summary='本轮只审关键姿态与节奏。仅检测到细化候选，已暂缓，请结合画面核对。'
   review.verdict='证据不足'
  }
  if(!cloud&&d.memory?.enabled&&d.memory.client){
   try{
    const hints=await localLibrary('memory/match',{...d.memory,query:[brief,...keep.map(q=>q.title)].join(' '),view:opts.view,style:opts.style,stage:phase.scope==='unknown'?'blocking':phase.scope,start:a,end:b},meta)
    const matches=(hints.items||[]).slice(0,3)
    if(matches.length){
     review.memoryUsed=matches.map(hit=>hit.id)
     review.reminders=matches.map(hit=>[hit.rule,hit.caution].filter(Boolean).join(' '))
     await localLibrary('memory/used',{...d.memory,ids:review.memoryUsed},meta)
    }
   }catch{}
  }
  if(!cloud&&!region&&opts.view==='FPP'){
   try{review.cameraSummary=cameraNote(await camera(meta,(p,s)=>job.progress(87+p*.12,s)),a,b)}catch{review.cameraSummary='此画面无法可靠分离背景位移。'}
  }
  if(!region)remember(id,review)
  Object.assign(job,{state:'done',message:'复核完成',percent:100,result:review})
 }
 async function api(route,d){
  const [op,id]=route.split('?')[0].split('/')
  if(['memory','craft'].includes(op))return localLibrary(route,d||{},current)
  if(op==='history')return {history:await publicVideo.history().catch(()=>[]),localVoice:false,local:true}
  if(op==='import'){
   if(busy()||loading)throw Error('请先等待当前分析完成。')
   loading=true
   try{
    const info=await publicVideo.importFile(d,(pct,text)=>{
     $('localProgress').value=pct;$('localText').textContent=text
    })
    jobs.set(info.id,{state:'done'});current=info
    return {id:info.id}
   }finally{loading=false}
  }
  if(!identifier(id))throw Error('无效的片段编号。')
  if(op==='exists'){
   if(!samples.includes(id)&&!(await publicVideo.history()).some(entry=>entry.id===id))throw Error('片段已移除')
   return {id}
  }
  if(op==='status')return jobs.get(id)||{state:'idle'}
  if(op==='focus'&&!d)return focus.get(id)||{state:'idle'}
  if(op==='delete'){
   if(busy()||loading)throw Error('请等待当前分析结束。')
   if(samples.includes(id))throw Error('内置示例无法删除。')
   await publicVideo.remove(id)
   results.delete(id);jobs.delete(id);focus.delete(id);cameras.delete(id);localStorage.removeItem(key(id))
   return {}
  }
  if(op==='clip'){
   if(busy()||loading)throw Error('分析完成后可切换片段。')
   loading=true
   try{
    const builtIn=samples.includes(id)
    const meta=builtIn?await sample(id):current?.id===id?current:await publicVideo.open(id)
    if(builtIn)publicVideo.release?.()
    if(current?.id!==id)cameras.clear()
    current=meta
    const review=results.get(id)||JSON.parse(localStorage.getItem(key(id))||'null')
    const data={...meta,job:{state:'idle'},review,stageHint:await stage(meta,{stage:'auto',start:0,end:meta.count-1})}
    if(cameras.has(id))data.camera=await cameras.get(id)
    for(const q of [...(data.example?.issues||[]),...(data.issues||[]),...(data.notes||[])])q.level??=localLibrary.level(q)
    return data
   }finally{loading=false}
  }
  if(current?.id!==id)throw Error('片段已切换，请重新选择。')
  if(op==='track')return onlineTrack(current,d,f=>url(f,id))
  if(op==='camera')return camera(current)
  if(op==='stage')return stage(current,d)
  if(op==='review'||op==='focus'){
   if(busy()||loading)throw Error('已有分析进行中，请稍后重试。')
   const region=op==='focus'
   const taskId=uuid()
   const job=status(region?focus:jobs,id,{taskId})
   review(current,d,job,region).catch(err=>Object.assign(job,{state:'failed',message:err.message||'分析未能完成，请重新选择范围。'}))
   return {id,taskId}
  }
  throw Error('此操作在测试版不可用。')
 }
 return {api,url}
})()
