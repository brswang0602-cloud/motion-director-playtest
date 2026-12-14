'use strict'
;(()=>{
 const bindings=new WeakMap()
 const issues={
  'not-allowed':'请检查网站和系统的麦克风权限。',
  'service-not-allowed':'浏览器语音服务不可用。',
  'language-not-supported':'此浏览器不支持普通话听写。',
  'audio-capture':'未能使用麦克风，请检查设备。',
  'no-speech':'没有听到语音，点话筒重试。',
  network:'语音服务连接失败。',
  aborted:'听写已中断。'
 }
 let current=null

 function browserSpeech(Recognizer){
  const engine=new Recognizer()
  const rec={start:()=>engine.start(),stop:()=>engine.stop(),abort:()=>engine.abort()}
  engine.lang='zh-CN'
  engine.continuous=true
  engine.interimResults=true
  engine.maxAlternatives=1
  engine.onstart=()=>rec.onstart?.()
  engine.onerror=e=>rec.onerror?.(issues[e.error]||'听写不可用。')
  engine.onend=()=>rec.onend?.()
  engine.onresult=e=>{
   // Each event holds the complete hypothesis including revised interim text.
   let text=''
   for(let i=0;i<e.results.length;i++)text+=e.results[i][0]?.transcript||''
   rec.ontext?.(text)
  }
  return rec
 }

 function bind({button,field,status,onChange,local=false}){
  bindings.get(button)?.dispose()
  const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition
  const supported=window.isSecureContext!==false&&(local?
   !!(navigator.mediaDevices?.getUserMedia&&window.AudioContext&&window.AudioWorkletNode):
   typeof Recognizer==='function')
  const fallback=/Mac/.test(navigator.platform)?'点输入框，按麦克风键或用「编辑 → 开始听写」。':'可在输入框用系统听写或直接打字。'
  const unavailable=(window.isSecureContext===false?'请用本机地址或 HTTPS。':'此浏览器未提供网页听写。')+fallback
  const notice=status.textContent.trim()||(local?'普通话 · 本机转写，不保存录音':'浏览器听写可能使用在线服务')
  const idle=[...button.childNodes]
  const dialog=field.closest('dialog')
  const hooks=new AbortController()
  const {signal}=hooks
  let live=null
  if(!status.hasAttribute('role'))status.setAttribute('role','status')
  function show(state,label,message){
   button.dataset.state=state
   button.setAttribute('aria-pressed',String(!!live))
   if(label)button.replaceChildren(label)
   else button.replaceChildren(...idle)
   status.textContent=message
  }
  function finish(s,message,abort=false){
   if(!s||live!==s)return
   live=null
   current=null
   clearTimeout(s.timer)
   s.watch.disconnect()
   const rec=s.rec
   rec.onstart=rec.ontext=rec.onerror=rec.onfinish=rec.onend=null
   if(abort)try{rec.abort()}catch{}
   show('idle',null,message||(s.heard?'听写已结束，可直接改字。':'未识别到文字，可重试或打字。'))
   s.resolve(!abort)
  }
  function cancel(){finish(live,'听写已停止，已保留当前文字。',true)}
  function dispose(){
   if(signal.aborted)return
   cancel()
   hooks.abort()
   bindings.delete(button)
  }
  function result(s,text){
   if(s!==live)return
   if(field.value!==s.last||!field.isConnected||!button.isConnected||field.disabled||field.readOnly){
    cancel()
    return
   }
   // Only replace the session's insertion; preserve the text on either side.
   text=text.trim()
   const space=field.maxLength-s.before.length-s.after.length
   const full=field.maxLength>=0&&text.length>space
   if(full)text=text.slice(0,Math.max(space,0)).replace(/[\uD800-\uDBFF]$/,'')
   const value=s.before+text+s.after
   if(value!==s.last){
    field.value=value
    s.heard=!!text
    s.last=field.value
    const caret=s.before.length+text.length
    field.setSelectionRange(caret,caret)
    onChange?.()
   }
   if(full)finish(s,'已达到字数上限，请精简后继续。',true)
  }
  function finalizing(s){
   if(live!==s||s.closing)return
   s.closing=true
   clearTimeout(s.timer)
   show('finishing','收尾中','正在确认最后一句…')
   s.timer=setTimeout(()=>finish(s,'已保留当前听写，请核对最后一句。',true),local?20000:2500)
  }
  // Callers await stop() before saving and use dispose() to discard late events.
  function stop(){
   const s=live
   if(!s)return Promise.resolve(true)
   if(!s.started)cancel()
   else if(!s.closing){
    finalizing(s)
    try{s.rec.stop()}catch{cancel()}
   }
   return s.done
  }
  function toggle(e){
   e.preventDefault()
   if(live){stop();return}
   if(!supported){
    status.textContent=unavailable
    field.focus()
    return
   }
   if(field.disabled||field.readOnly)return
   if(field.maxLength>=0&&field.value.length>=field.maxLength){
    status.textContent='已达到字数上限，请精简后继续。'
    return
   }
   current?.()
   const original=field.value,at=field.selectionEnd??original.length
   let rec
   try{rec=browserSpeech(Recognizer)}catch{status.textContent='无法打开网页听写。'+fallback;return}
   const s=live={rec,last:original,before:original.slice(0,at),after:original.slice(at)}
   s.done=new Promise(resolve=>{s.resolve=resolve})
   current=cancel
   show('starting','取消听写','正在请求麦克风权限…')
   s.watch=new MutationObserver(()=>{if(!field.isConnected||!button.isConnected)dispose()})
   s.watch.observe(document.body,{childList:true,subtree:true})
   s.timer=setTimeout(()=>finish(s,'听写未启动，请检查麦克风权限。'+fallback,true),20000)
   rec.onstart=()=>{
    if(live!==s)return
    s.started=true
    clearTimeout(s.timer)
    show('listening','结束听写',local?'本地听写中 · 普通话 · 最长 90 秒':'正在听普通话… 可直接改字。')
   }
   rec.ontext=text=>result(s,text)
   rec.onerror=message=>finish(s,message+fallback,true)
   rec.onfinish=()=>finalizing(s)
   rec.onend=()=>finish(s)
   try{rec.start()}catch{finish(s,'网页听写启动失败。'+fallback,true)}
  }
  const handle={stop,dispose,active:()=>!!live}
  bindings.set(button,handle)
  show(supported?'idle':'unsupported',supported?null:'听写帮助',supported?notice:unavailable)
  button.addEventListener('click',toggle,{signal})
  for(const event of ['beforeinput','input','compositionstart'])field.addEventListener(event,cancel,{signal})
  window.addEventListener('pagehide',cancel,{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()},{signal})
  dialog?.addEventListener('cancel',cancel,{signal})
  dialog?.addEventListener('close',dispose,{signal})
  return handle
 }
 window.MDDictation={bind}
})()
