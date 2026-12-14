'use strict'
;(()=>{
 const names={confirmed:'两轮一致',candidate:'待核',new:'复核新增'}
 function badge(q){
  if(!names[q.evidenceState])return ''
  return '<div class="mdState '+esc(q.evidenceState)+'"><b>'+names[q.evidenceState]+'</b> '+esc(q.evidenceReason)+'</div>'+
   (q.evidenceRange?'<div class="mdFrameHint">复核 '+q.evidenceRange.map(F).join('–')+'　定位 '+q.evidenceFrames.map(F).join('、')+'</div>':'')+
   (q.evidenceConflict?'<div class="mdConflict">'+q.evidenceConflict.map(v=>F(v.frame)+' '+esc(v.title)).join('<br>')+'</div>':'')
 }
 const passes=r=>r.compared?.length?r.compared.map(x=>({...x.director,name:x.name})):r.director?[r.director]:[]
 function uncovered(d,a,b,i){
  const seen=new Set(d.scout)
  for(const w of d.windows)for(let k=w.start;k<=w.end;k++)seen.add(k)
  const list=[]
  for(let start=a;start<=b;){
   if(seen.has(start)){start++;continue}
   let end=start
   while(end<b&&!seen.has(end+1))end++
   list.push([start,end]);start=end+1
  }
  if(!list.length)return ''
  return '<details class="mdGaps"><summary>未核验 '+(b-a+1-seen.size)+' 帧 · 本机补看</summary><div>只预览原片，不会自动送审。</div>'+list.map(([x,y])=>'<button type="button" data-missing="'+x+'-'+y+'">'+F(x)+(x===y?'':'–'+F(y))+'</button>').join('')+'</details>'
 }
 function bands(r){
  const a=r.reviewStart,b=r.reviewEnd,len=b-a+1
  return passes(r).map((d,j)=>!d.windows?'':'<div class="mdPass">'+(d.name?'<div>'+esc(d.name)+'</div>':'')+
   '<strong>多轮复审 · '+d.calls+' 次请求</strong><div class="mdRail" aria-label="橙色为初筛帧，绿色为连续复核区间">'+d.scout.map(f=>'<i style="left:'+((f-a+.5)/len*100)+'%"></i>').join('')+d.windows.map(w=>'<b style="left:'+((w.start-a)/len*100)+'%;width:'+((w.end-w.start+1)/len*100)+'%"></b>').join('')+'</div>'+
   '<div class="mdCounts">初筛 '+d.scout.length+' 帧 · 连续复核 '+d.windows.length+' 段 · 含重复 '+d.sent+' 张<br>一致 '+d.confirmed+'　新增 '+d.new+'　待核 '+d.candidate+'　合并 '+d.merged+'</div>'+buttons(d.windows,j)+uncovered(d,a,b)+'</div>').join('')
 }
 function buttons(windows,j){
  return windows.map((w,k)=>'<button type="button" class="mdChunk" data-round="'+j+'" data-pos="'+k+'" aria-label="查看复核片段 '+F(w.start)+' 到 '+F(w.end)+'"><span>'+F(w.start)+'–'+F(w.end)+'</span> '+esc(w.reason)+(w.rect?' <small>局部</small>':'')+'</button>').join('')
 }
 function receipt(r){
  const local=r.localWindows||[]
  const selected=(r.ruleURLs||[]).map(url=>window.studyCards.find(c=>c.url===url)).filter(Boolean)
  return bands(r)+(local.length?'<div class="mdPass"><strong>本机局部复查 · '+local.length+' 段</strong><div class="mdCounts">运动变化是复看片段的线索，未计为错误。</div>'+buttons(local,-1)+'</div>':'')+
   (selected.length?'<details class="mdRuleList mdApplied"><summary>'+(r.cloud?'本轮参考':'人工复核要点')+' · '+selected.length+' 条</summary>'+mdLearn.list(selected)+'</details>':'')
 }
 function bind(r){
  const area=$('summary')
  for(const b of area.querySelectorAll('[data-missing]'))b.onclick=()=>{
   const [start,end]=b.dataset.missing.split('-').map(Number)
   inspect({start,end,reason:'本机补看 · 此区间未获模型核验',frame:start})
  }
  for(const btn of area.querySelectorAll('button.mdChunk')){
   const i=+btn.dataset.round
   const w=(i===-1?r.localWindows:passes(r)[i].windows)[Number(btn.dataset.pos)]
   btn.onclick=()=>inspect(w)
  }
 }
 function inspect(w){
  stop()

  let f=Number.isInteger(w.frame)?w.frame:Math.floor((w.start+w.end)/2)
  const zoom=w.rect?.length===4&&w.rect[2]>.01&&w.rect[3]>.01
  modal('连续复核　'+F(w.start)+'–'+F(w.end),'<div class="mdInspect"><div class="mdLine"><span>'+esc(w.reason)+'</span><b id="mdInspectFrame"></b></div><div id="mdViewPair" class="'+(zoom?'pair':'')+'"><div id="mdFull"><img alt="原片"></div>'+(zoom?'<canvas id="mdZoom" width="600" height="480"></canvas>':'')+'</div><div id="mdFrames"></div><div class="row actions"><button type="button" id="mdPrev">上一帧</button><button type="button" id="mdNext">下一帧</button><div class="grow"></div><button type="button" class="primary" id="mdJump">回到时间轴</button></div></div>')
  const strip=$('mdFrames'),full=$('mdFull'),img=full.firstElementChild,cv=$('mdZoom')
  if(zoom){
   const [x,y,width,height]=w.rect
   const crop=document.createElement('span')
   Object.assign(crop.style,{left:x*100+'%',top:y*100+'%',width:width*100+'%',height:height*100+'%'})
   full.append(crop)
   img.onload=()=>{
    const ctx=cv.getContext('2d'),rw=img.naturalWidth*width,rh=img.naturalHeight*height
    const s=Math.min(cv.width/rw,cv.height/rh)
    ctx.fillStyle='#0c0e11';ctx.fillRect(0,0,cv.width,cv.height)
    ctx.drawImage(img,x*img.naturalWidth,y*img.naturalHeight,rw,rh,(cv.width-rw*s)/2,(cv.height-rh*s)/2,rw*s,rh*s)
   }
  }
  const draw=k=>{
   f=clamp(k,w.start,w.end)
   img.src=frameURL(f);$('mdInspectFrame').textContent=F(f)
   $('mdPrev').disabled=f===w.start;$('mdNext').disabled=f===w.end
   if(!strip.children.length||f<+strip.firstElementChild.dataset.f||f>+strip.lastElementChild.dataset.f)thumbnails()
   for(const b of strip.children){
    const current=+b.dataset.f===f
    b.setAttribute('aria-pressed',String(current))
    if(current)strip.scrollLeft=b.offsetLeft-strip.firstElementChild.offsetLeft-strip.clientWidth/2+b.clientWidth/2
   }
  }
  function thumbnails(){
   strip.replaceChildren()
   const first=Math.max(w.start,Math.min(f-4,w.end-7))
   for(let k=first;k<=Math.min(first+7,w.end);k++){
   const b=document.createElement('button'),thumb=new Image()
   b.dataset.f=k;thumb.alt='';thumb.src=frameURL(k)
   b.append(thumb,F(k));b.onclick=()=>draw(k);strip.append(b)
   }
  }
  $('mdPrev').onclick=()=>draw(f-1);$('mdNext').onclick=()=>draw(f+1)
  $('mdJump').onclick=()=>{dialog.close();setMode('clean');go(f)}
  $('mdViewPair').parentElement.addEventListener('keydown',ev=>{if(/^Arrow(Left|Right)$/.test(ev.key)){ev.preventDefault();draw(f+(ev.key==='ArrowLeft'?-1:1))}})
  draw(f);$('mdJump').focus({preventScroll:true})
 }
 window.mdRounds={receipt,badge,bind,inspect}
})()
