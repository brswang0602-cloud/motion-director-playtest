'use strict'
;(()=>{
 const publicLink=new URL('./',document.baseURI).href
 click('shareSite',()=>{
  modal('分享测试网址','<div class="reviewDetail"><p>对方打开链接会先看到跑步样片。链接不含素材或凭证。选择云端模型并确认送审才会向所选服务发送截图与文字。</p><input id="shareUrl" aria-label="测试版网址" readonly><p id="shareHint" role="status">如需发给外包，请用「导出反馈」生成带图反馈单。</p><div class="row actions"><button id="shareHelp">使用说明</button><div class="grow"></div><button class="primary" id="copyLink">复制网址</button></div></div>')
  const input=$('shareUrl');input.value=publicLink
  $('shareHelp').onclick=()=>$('help').click()
  $('copyLink').onclick=async()=>{
   try{await navigator.clipboard.writeText(publicLink);$('shareHint').textContent='已复制测试网址，可以发给朋友。';$('copyLink').textContent='已复制'}
   catch{input.focus();input.select();$('shareHint').textContent='请复制上方选中的网址。'}
  }
 })
})()
