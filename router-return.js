'use strict'
;(()=>{
 const q=new URLSearchParams(location.search),state=q.get('state'),code=q.get('code')
 history.replaceState(null,'',location.pathname)
 const label=document.querySelector('main')
 if(!code||!state||!/^[\w-]{43}$/.test(state)||!window.BroadcastChannel){
  label.textContent='授权已取消或已过期，请关闭此页并返回审片工具。';return
 }
 const link=new BroadcastChannel('md.authorization.'+state)
 link.onmessage=e=>{if(e.data==='accepted'){label.textContent='已交回审片页。可关闭此窗口。';link.close();window.close()}}
 link.postMessage({state,code})
 setTimeout(()=>{link.close();label.textContent='请返回原来的审片页确认状态。如果未完成，请重新授权。'},8000)
})()
