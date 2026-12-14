'use strict'
// Secrets are intentionally transient. Only opaque profile ids enter the review form.
;(()=>{
 const providers={
  router:['OpenRouter','https://openrouter.ai/api/v1',['openai/gpt-6.3-astra','google/gemini-4-hydrogen','qwen/qwen4-max','anthropic/claude-haiku-5.5'],'https://openrouter.ai/settings/keys'],
  openai:['OpenAI','https://api.openai.com/v1',['gpt-6.3-astra','gpt-4.1-mini'],'https://platform.openai.com/api-keys'],
  gemini:['Gemini','https://generativelanguage.googleapis.com/v1beta/openai',['gemini-4-hydrogen','gemini-2.5-flash'],'https://aistudio.google.com/apikey'],
  qwen:['通义千问 · 北京','https://dashscope.aliyuncs.com/compatible-mode/v1',['qwen3-vl-plus','qwen3-vl-flash','qwen4-max'],'https://help.aliyun.com/zh/model-studio/qwen-vl-compatible-with-openai'],
  intl:['通义千问 · 新加坡','https://dashscope-intl.aliyuncs.com/compatible-mode/v1',['qwen3-vl-plus','qwen3-vl-flash'],'https://help.aliyun.com/zh/model-studio/qwen-vl-compatible-with-openai'],
  ark:['豆包 · 火山方舟','https://ark.cn-beijing.volces.com/api/v3',['doubao-seed-2-1-pro-260915'],'https://console.volcengine.com/ark'],
  custom:['自定义 · OpenAI 兼容','',[],'']
 }
 const configs=new Map()
 let picked='browser', onUpdate=()=>{}, aborter=null, oauthCancel, temporaryKey='', epoch=0
 const label=p=>providers[p.vendor][0]+' / '+p.model
 const safeList=()=>Array.from(configs,([id,p])=>({id,name:label(p),host:new URL(p.root).host,vendor:p.vendor,model:p.model}))
 const apiRoot=str=>{
  let u
  try{u=new URL(str.trim())}catch{throw Error('请输入完整的 HTTPS 接口地址。')}
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!/^\/[a-zA-Z0-9_.~/-]*$/.test(u.pathname)||u.href.length>240)
   throw Error('接口只接受 HTTPS 地址，请移除密钥、查询参数和片段。')
  return u.origin+u.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')
 }
 const errorFor=code=>({400:'参数或图片格式不兼容，请核对多图能力与模型代号。',401:'凭证无效或已过期。',402:'当前账号额度不足。',403:'无访问权限，请核对模型、区域和账号。',404:'接口或模型不存在，部分平台不支持模型列表。',413:'图片过多，请缩短选区。',429:'触发用量或频率限制，请检查账号额度。'}[code]||'服务暂时不可用。')
 async function send(url,{token,body,signal,timeout=90000}={}){
  const ctl=new AbortController()
  if(signal?.aborted)throw Error('已停止。')
  const cancel=()=>ctl.abort(),timer=setTimeout(cancel,timeout)
  signal?.addEventListener('abort',cancel,{once:true})
  try{
   let response,raw
   try{
    response=await fetch(url,{method:body?'POST':'GET',mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
     headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
     body:body?JSON.stringify(body):undefined,signal:ctl.signal})
    if(response.ok)raw=await response.text()
   }catch{
    if(signal?.aborted)throw Error('已停止。已发出的请求可能计费。')
    throw Error(ctl.signal.aborted?'服务响应超时，未自动重试。':'无法直连接口，请核查网络、服务区域或跨域许可（CORS）。可改用 OpenRouter。')
   }
   if(!response.ok)throw Error('HTTP '+response.status+' · '+errorFor(response.status))
   if(!raw||raw.length>8000000)throw Error('接口返回空数据或响应过大。')
   let json
   try{json=JSON.parse(raw)}catch{throw Error('接口未返回 JSON，请核对 API 地址。')}
   if(!json||json.error)throw Error('服务未接受请求，请核查权限、余额和模型名称。')
   return json
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
 }
 function adapter(p,usage){
  return async ({system,prompt,images,signal})=>{
   const content=[{type:'text',text:prompt}]
   for(const img of images){
    content.push({type:'text',text:F(img.frame)},{type:'image_url',image_url:{url:img.url}})
   }
   const body={model:p.model,messages:[{role:'system',content:system},{role:'user',content}],stream:false}
   if(p.vendor==='openai'){body.store=false;body.max_completion_tokens=6000}
   else body.max_tokens=4400
   const data=await send(p.root+'/chat/completions',{token:p.token,body,signal})
   const choice=data.choices?.[0], raw=choice?.message?.content
   if(choice?.finish_reason==='length'||choice?.finish_reason==='content_filter'||choice?.message?.refusal||!raw||typeof raw!=='string')throw Error('输出被截断、拒绝或缺少文本。请核对模型支持的输入及选段长度。')
   if(p.token&&raw.includes(p.token))throw Error('服务返回了异常响应。')
   const n=Number(data.usage?.total_tokens)
   if(Number.isSafeInteger(n)&&n>0)usage.tokens+=n
   usage.calls++
   return raw
  }
 }
 const rand=()=>encode(crypto.getRandomValues(new Uint8Array(32)))
 const encode=a=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 async function authorize(update){
  if(!window.BroadcastChannel||!crypto.subtle)throw Error('请在 HTTPS 页面的现代浏览器中授权。')
  oauthCancel?.()
  const state=rand(),verifier=rand(),link=new BroadcastChannel('md.authorization.'+state)
  const ctl=new AbortController()
  const finish=()=>{link.close();clearTimeout(timer);ctl.abort();oauthCancel=null}
  const timer=setTimeout(()=>{finish();update('本次授权超时，可重新尝试。')},180000)
  oauthCancel=finish
  const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
  if(ctl.signal.aborted)return
  const params=new URLSearchParams({callback_url:new URL('./router-return.html',document.baseURI).href,state,code_challenge:challenge,code_challenge_method:'S256',expiration:'1-hour',limit:'1'})
  link.onmessage=async e=>{
   if(e.data?.state!==state||typeof e.data.code!=='string'||!e.data.code||e.data.code.length>2048)return
   link.postMessage('accepted');link.onmessage=null
   try{
    const resp=await send(providers.router[1]+'/auth/keys',{body:{code:e.data.code,code_verifier:verifier,code_challenge_method:'S256'},signal:ctl.signal,timeout:20000})
    if(!resp.key||typeof resp.key!=='string')throw Error('未获得有效授权。')
    if(!ctl.signal.aborted){temporaryKey=resp.key;$('mdSecret').value='';update('已授权 OpenRouter。请选择视觉模型，然后点击「启用模型」。',true)}
   }catch(e){if(!ctl.signal.aborted)update(e.message)}
   finally{if(!ctl.signal.aborted)finish()}
  }
  const url='https://openrouter.ai/auth?'+params.toString()
  update('等待新窗口授权。若窗口被拦截，请点击下方链接。')
  const a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';a.href=url;a.textContent='打开 OpenRouter 授权页'
  $('mdCheck').append(document.createElement('br'),a)
  window.open(url,'_blank','noopener,noreferrer')
 }
 function resetSecret(){epoch++;oauthCancel?.();temporaryKey='';if($('mdSecret'))$('mdSecret').value=''}
 function change(){
  const x=configs.get(picked)
  $('setModel').classList.toggle('connected',!!x)
  $('setModel').title=x?'当前选择 '+label(x):'模型设置 · 本机分析'
  $('mdModelText').textContent=x?providers[x.vendor][0].split(' · ')[0]:'模型设置'
  onUpdate()
 }
 function config(){
  const vendor=$('mdProvider').value, model=$('mdName').value.trim(), root=apiRoot(providers[vendor][1]||$('mdRoot').value)
  const token=temporaryKey||$('mdSecret').value.trim()
  if(!/^[\w.\-:/@+]{1,150}$/.test(model)||/^(sk-|AIza|ghp_)/.test(model))throw Error('请填入供应商提供的模型 ID 或推理接入点。')
  if(!/^[\x21-\x7e]{6,1024}$/.test(token))throw Error('请先授权，或填写个人限额凭证。')
  if(vendor==='custom'&&!$('mdTrusted').checked)throw Error('请确认自定义服务域名。')
  return {vendor,model,root,token}
 }
 function settings(refresh=()=>{},initial='router'){
  if(aborter){msg('正在送审，完成后可切换模型。');return}
  const popup=$('mdPrefs');resetSecret();onUpdate=refresh
  popup.innerHTML='<div class="dialogTitle">模型设置<button class="icon" id="mdDone" aria-label="关闭模型设置">'+ico('x')+'</button></div>'+
   '<div class="mdHint">本机分析不调用外部模型。云端由各自的 API 账号计费，审片前逐次确认。请勿填写共享或长期主密钥。</div>'+
   '<div id="mdProfiles"></div><div class="mdSection">添加视觉模型</div>'+
   '<label>模型服务<select id="mdProvider">'+Object.entries(providers).map(([v,p])=>'<option value="'+v+'">'+p[0]+'</option>').join('')+'</select></label>'+
   '<div id="mdEndpoint"></div><div id="mdOAuth"><button id="mdAuth" class="box">使用 OpenRouter 授权</button><small>预填 1 美元上限、1 小时有效，可在授权页修改。</small></div>'+
   '<label>模型 ID<input id="mdName" list="mdNames" maxlength="150" spellcheck="false" autocomplete="off" placeholder="输入支持多图的模型 ID"><datalist id="mdNames"></datalist></label>'+
   '<label id="mdSecretLabel"><span>个人 API Key 或短期令牌</span><input id="mdSecret" type="password" spellcheck="false" autocomplete="off" placeholder="仅当前标签页有效"></label>'+
   '<p class="mdFine">浏览器直连所选服务，凭证仅在本页内存中使用。刷新后需重新连接。建议使用授权、限额测试密钥或自有网关令牌。不要在共用设备上输入。</p>'+
   '<div role="status" id="mdCheck"></div><div class="row actions"><button class="box" id="mdVerify">测试连接</button><div class="grow"></div><button id="mdEnable" class="primary">启用模型</button></div>'
  const update=(s,good=false)=>{const box=$('mdCheck');box.textContent=s;box.className=good?'mdYes':''}
  const profiles=()=>{
   const entries=[{id:'browser',name:'本机分析',host:'无需密钥'},...safeList()]
   $('mdProfiles').innerHTML=entries.map(p=>'<div class="mdProfile"><button data-pick="'+p.id+'" aria-pressed="'+(p.id===picked)+'"><b>'+esc(p.name)+'</b><span>'+esc(p.host)+'</span></button>'+(p.id==='browser'?'':('<button data-unlink="'+p.id+'">移除</button>'))+'</div>').join('')
   for(const el of popup.querySelectorAll('[data-pick]'))el.onclick=()=>{picked=el.dataset.pick;change();popup.close()}
   for(const el of popup.querySelectorAll('[data-unlink]'))el.onclick=()=>{
    const id=el.dataset.unlink;configs.delete(id);if(picked===id)picked='browser';change();profiles();update('已从本页移除。若要撤销凭证，请前往服务商控制台。')
   }
  }
  const provider=$('mdProvider'),name=$('mdName'),key=$('mdSecret')
  const invalidate=()=>{epoch++;update('');$('mdVerify').disabled=false}
  const render=()=>{
   resetSecret();invalidate()
   const vendor=provider.value, [title,base,list,url]=providers[vendor]
   $('mdEndpoint').innerHTML=base?'<div class="mdAddress"><span>'+esc(new URL(base).host)+'</span><a href="'+url+'" rel="noopener noreferrer" target="_blank">服务商说明</a></div>':
    '<label>API Base URL<input id="mdRoot" type="url" autocomplete="off" placeholder="https://your-gateway.example/v1"></label><label><input type="checkbox" id="mdTrusted"> 我信任此域名接收凭证和所选画面。需支持跨域、多图和 Chat Completions。</label>'
   if(!base)$('mdRoot').oninput=()=>{resetSecret();invalidate();$('mdTrusted').checked=false}
   name.value=list[0]||'';name.placeholder=vendor==='ark'?'模型名或 ep- 开头的接入点':'输入支持多图的模型 ID'
   $('mdNames').replaceChildren(...list.map(v=>new Option(v,v)))
   $('mdOAuth').hidden=vendor!=='router';key.placeholder=vendor==='router'?'或输入 OpenRouter 限额密钥':'仅本页使用，刷新即清除'
  }
  provider.onchange=render
  name.oninput=invalidate
  key.oninput=()=>{temporaryKey='';oauthCancel?.();invalidate()}
  $('mdAuth').onclick=()=>{resetSecret();invalidate();authorize(update).catch(e=>update(e.message))}
  $('mdVerify').onclick=async()=>{
   let p
   try{p=config()}catch(e){update(e.message);return}
   const v=++epoch;$('mdVerify').disabled=true;update('仅查询授权或模型列表，不发送画面…')
   try{
    const x=await send(p.root+(p.vendor==='router'?'/key':'/models'),{token:p.token,timeout:15000})
    if(v!==epoch)return
    if(p.vendor==='router'){
     if(!x.data||typeof x.data!=='object')throw Error('授权信息无法验证。')
     update('授权有效。未调用推理，模型的多图能力需实测。',true)
    }else{
     const ids=(x.data||x.models||[]).map(a=>a.id||a.name).filter(id=>typeof id==='string').map(id=>id.replace(/^models\//,''))
     const ok=ids.includes(p.model)
     if(ids.length)$('mdNames').replaceChildren(...ids.slice(0,600).map(v=>new Option(v,v)))
     update(ok?'服务列出了该模型。未调用推理，仍需验证视觉能力。':'已连接，列表中未找到此 ID。请按控制台核实名称与多图权限。',ok)
    }
   }catch(e){if(v===epoch)update(e.message+' 测试只查询列表，不支持列表时仍可手动启用。')}
   finally{if(v===epoch)$('mdVerify').disabled=false}
  }
  $('mdEnable').onclick=()=>{
   try{
    const p=config()
    const id=Array.from(configs.keys()).find(k=>configs.get(k).root===p.root&&configs.get(k).model===p.model)||crypto.randomUUID()
    configs.set(id,p);picked=id;change();popup.close()
    if(!dialog.open)msg('已选 '+label(p)+' · 点击审片后确认送审范围',4500)
   }catch(e){update(e.message)}
  }
  $('mdDone').onclick=()=>popup.close()
  popup.onclose=()=>{resetSecret();popup.replaceChildren();onUpdate=()=>{}}
  profiles();provider.value=initial;render();popup.showModal()
 }


 const titles={director:'多轮复审 · 自动选段并核对前后帧',quick:'快速抽查 · 最多 8 帧',standard:'重点复核 · 最多 24 帧',exact:'逐帧精审 · 最多 240 帧'}
 const notices='所有推理均使用所选服务的个人额度。请先确认拥有素材外发权限。'
 function ask(form,region=false){
  const f=form.elements
  let area=document.createElement('div')
  area.className='mdChoose'
  area.innerHTML=(region?'':'<div class="mdControls"><label>审片模型<select name="engine"></select></label><button type="button" class="box" id="mdSetup">配置模型</button></div>')+
    '<div class="mdScope" hidden><label>检查范围<select name="depth">'+Object.entries(titles).filter(([k])=>!region||k!=='director').map(([k,v])=>'<option value="'+k+'"'+(k===(region?'standard':'quick')?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
    '<div class="mdCompare"></div><div class="mdReceipt"></div>'+
    '<label class="mdMemOpt"><input type="checkbox" name="sendMemory"> 同时发送匹配的本机经验（最多 3 条）</label>'+
    '<label class="mdConsent"><input type="checkbox" name="permit"> 同意发送以上画面、意图与审片规则，并使用所选账号的 API 额度</label></div>'
  if(region)$('regionCloud').after(area)
  else form.prepend(area)
  const pane=area.querySelector('.mdScope'), receipt=area.querySelector('.mdReceipt'),compare=area.querySelector('.mdCompare')
  if(!region){
   const bottom=document.createElement('div');bottom.className='mdChoose mdConfirm'
   bottom.append(receipt,...pane.querySelectorAll('.mdMemOpt,.mdConsent'))
   form.querySelector('.actions').before(bottom)
  }
  const ids=()=>[f.engine.value,...Array.from(compare.querySelectorAll('input:checked'),x=>x.value)]
  const setup=()=>{
   const list=safeList()
   f.engine.replaceChildren(new Option(region?'本机 · 框内运动分析':'本机分析 · 不上传','browser'),...list.map(p=>new Option(p.name,p.id)))
   f.engine.value=picked
   f.permit.checked=false
   choices()
   if(!region)form.dispatchEvent(new Event('input'))
  }
  function choices(){
   compare.replaceChildren()
   const list=safeList().filter(p=>p.id!==f.engine.value)
   if(list.length&&!region&&f.engine.value!=='browser'){
    compare.innerHTML='<details><summary>同帧对比 · 另选至多两个模型</summary>'+
     list.map(p=>'<label><input type="checkbox" value="'+p.id+'"> '+esc(p.name)+'</label>').join('')+'</details>'
   }
   present()
  }
  function present(){
   const cloud=f.engine.value!=='browser'
   pane.hidden=!cloud
   if(!region)form.querySelector('.mdConfirm').hidden=!cloud
   const send=region?$('regionSend'):$('submit')
   if(region){
    send.innerHTML=ico('sparkles')+(cloud?'云端复审':'框内分析')
    $('regionCloud').textContent=cloud?'会同时发送完整画面和框选区域的放大图。':'仅在浏览器内测量选区的运动变化。'
   }else{
    send.textContent=cloud?'确认送审':'开始审片'
    $('estimate').hidden=cloud
    form.querySelector('.reviewDetail').hidden=cloud
   }
   if(!cloud)return true
   const mem=$('useMem')?.checked
   form.querySelector('.mdMemOpt').hidden=!mem
   if(!mem)f.sendMemory.checked=false
   try{
    const selection=ids()
    if(selection.length>3)throw Error('一次最多选三个模型。')
    if(selection.some(i=>!configs.has(i)))throw Error('请重新选择模型。')
    const details={start:+f.start.value,end:+f.end.value,...(region?{frame}:{} )}
    const {frames,batches,maxCalls,maxFrames}=visionReview.plan(m,details,f.depth.value)
    const total=selection.length*batches.length
    receipt.innerHTML=(maxCalls?'<b>每个模型先看 '+frames+' 帧，再选最多 '+(maxCalls-batches.length)+' 段连续复核</b><br>初筛、专项筛选、独立复核、归并意见。复核只取所选区间内的画面，可能附局部放大。<br><b>全部模型合计最多 '+(maxFrames*selection.length)+' 张图（含重复） · '+(maxCalls*selection.length)+' 次请求</b><br>':'<b>每个模型 '+frames+' / '+(details.end-details.start+1)+' 帧 · 共 '+total+' 次请求</b><br>')+
     selection.map(id=>{const p=configs.get(id);return esc(label(p))+' · '+esc(new URL(p.root).host)}).join('<br>')+
     '<details><summary>查看'+(maxCalls?'初筛':'')+'帧号与费用说明</summary><div class="mdFrameList">'+batches.map(a=>a.map(F).join(' ')).join('<br>')+'</div>只发送原片截图和文字，不含音轨。各服务按实际令牌、图片和输出计费。'+(selection.some(id=>configs.get(id).vendor==='router')?'OpenRouter 将画面转给相应模型服务商。':'')+notices+'</details>'
    return true
   }catch(e){receipt.textContent=e.message;return false}
  }
  let agreed=''
  const signature=()=>JSON.stringify([ids(),f.start.value,f.end.value,f.depth.value,f.stage?.value,f.view?.value,f.style?.value,f.brief?.value,f.intent?.value,f.sendMemory.checked,window.mdLearn.pin()?.url])
  const revoke=()=>{f.permit.checked=false;agreed=''}
  const brief=f.brief||f.intent
  brief.addEventListener('md-dictate',()=>{revoke();present()})
  form.addEventListener('input',e=>{
   if($('mdFormError'))$('mdFormError').remove()
   if(e.target===f.permit)agreed=f.permit.checked?signature():''
   if(e.target!==f.permit&&e.target!==form)f.permit.checked=false
   if(e.target===f.engine)choices()
   else present()
  })
  form.addEventListener('change',e=>{if(e.target===f.engine)choices();else present()})
  if(!region){
   $('mdSetup').onclick=()=>settings(setup)
   setup()
  }else present()
  return ()=>{
   if(f.engine.value==='browser')return {engine:'browser'}
   if(!present())throw Error(receipt.textContent)
   if(!f.permit.checked||agreed!==signature()){revoke();f.permit.focus();throw Error('请先确认送审范围和 API 用量。')}
   return {engine:f.engine.value,cloudIds:ids(),depth:f.depth.value,sendMemory:!!f.sendMemory.checked}
  }
 }
 async function run({meta,d,input,getFrame,progress,memories}){
  const selected=d.cloudIds?.map(id=>configs.get(id))
  if(!selected?.length||selected.length>3||selected.some(p=>!p)||aborter)throw Error('请重新选择模型或稍后再试。')
  const ctl=new AbortController(),signal=ctl.signal
  aborter=ctl
  const batches=[],done=[],failed=[],usage={calls:0,tokens:0}
  const refs=window.mdLearn.choose(input,!!d.blind)
  try{
   for(const [i,p] of selected.entries()){
    if(signal.aborted)throw Error('已停止送审。已发出的请求可能计费。')
    try{
     const result=await visionReview.run({meta,opts:input,mode:d.depth,getFrame,progress:(v,s)=>progress((i*100+v)/selected.length,providers[p.vendor][0]+' · '+s),
      rules:refs.map(o=>window.mdLearn.rule(o)),memories:d.sendMemory?memories:[],signal,request:adapter(p,usage)})
     result.model=label(p)
     for(const q of result.issues)q.reviewer=label(p)
     done.push(result)
    }catch(e){
     if(signal.aborted)throw Error('已停止送审。已发出的请求可能计费。')
     failed.push(label(p)+' · '+e.message)
    }
   }
   if(!done.length)throw Error(failed.join(' / '))
   const first=done.reduce((x,y)=>y.framesSeen>x.framesSeen?y:x)
   const scans=done.map(x=>x.production).filter(Boolean)
   const conflict=new Set(scans.map(x=>x.stage)).size>1
   const production=conflict?undefined:scans[0]
   for(const r of done)if(r.partialFailure)failed.push(r.model+' · '+r.partialFailure)
   const summaries=done.map(r=>({name:r.model,count:r.issues.length,frames:r.framesSeen,summary:r.summary,stage:r.production?.stage,director:r.director,reviewRanges:r.reviewRanges}))
   const issues=done.flatMap(r=>r.issues).sort((a,b)=>a.frame-b.frame)
   const multi=selected.length>1
   const summary=multi?('完成 '+done.filter(r=>!r.partialFailure).length+' / '+selected.length+' 个模型。相同帧范围，独立审查，按来源列出。'+(failed.length?'部分请求未完成。':'')):first.summary
   return {...first,production,conflict,issues,model:multi?'多模型对比':first.model,summary,cloud:true,
    sources:refs.map(o=>o.title),ruleURLs:refs.map(o=>o.url),usage,failed,compared:multi?summaries:[],
    batchSummaries:done.flatMap(r=>r.batchSummaries.map(b=>({...b,summary:(multi?r.model+' · ':'')+b.summary}))),
    verdict:issues.length?(issues.some(q=>q.evidenceState!=='candidate')?'需调整':'证据不足'):failed.length?'证据不足':first.verdict}
  }finally{aborter=null}
 }
 function receipt(r){
  if(!r)return ''
  const n=r.reviewEnd-r.reviewStart+1
  if(!r.cloud){
   if(r.model==='既有审片示例'||r.engine==='example'||!Number.isFinite(r.poseFrames))return ''
   return '<div class="mdLimit">本机初筛 · '+(r.poseScanned?'人体关键点 '+r.poseFrames+' / '+r.framesSeen+' 帧':'只检测画面变化')+'<br>未核验手部接触与镜头表意</div>'+mdRounds.receipt(r)
  }
  return '<div class="mdLimit cloud">云端 · '+esc(r.model)+'<br>'+(r.compared?.length?'单模型最多覆盖 ':'有效返回覆盖 ')+r.framesSeen+' / '+n+' 帧'+(r.usage?.tokens?' · '+r.usage.tokens.toLocaleString()+' tokens':'')+
   (r.conflict?'<p>模型对制作阶段判断不一，请手动确认阶段。</p>':'')+
   (r.compared||[]).map(s=>'<details><summary>'+esc(s.name)+' · '+s.frames+' 帧 · '+s.count+' 条</summary>'+(s.stage?'阶段建议 '+esc(s.stage)+' · ':'')+esc(s.summary)+'</details>').join('')+
   (r.failed||[]).map(s=>'<p>未完成 · '+esc(s)+'</p>').join('')+
   '<details><summary>核实帧号与参考规则</summary>'+r.reviewRanges.map(a=>a[0]===a[1]?F(a[0]):F(a[0])+'–'+F(a[1])).join('、')+(r.compared?.length?'（覆盖最多的模型）':'')+'<br>'+r.sources.map(esc).join(' / ')+'</details></div>'+mdRounds.receipt(r)
 }
 function setupMain(){
  $('mdPrefs').addEventListener('keydown',e=>e.stopPropagation())
  $('setModel').onclick=()=>{stop();settings()}
  $('stopCloud').onclick=()=>{aborter?.abort()}
 }
 addEventListener('pagehide',()=>{aborter?.abort();configs.clear();picked='browser';resetSecret()})
 addEventListener('pageshow',e=>{if(e.persisted){$('mdPrefs').close();change()}})
 window.mdModels={profile:id=>safeList().find(p=>p.id===id),configure:cb=>settings(cb),setupMain,ask,run,receipt,options:()=>safeList().map(p=>[p.id,p.name]),active:()=>picked,cancel:()=>aborter?.abort(),running:()=>!!aborter}
})()

