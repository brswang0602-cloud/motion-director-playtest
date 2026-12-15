'use strict'
// Screen space, never a claim about the DCC rig. Vectors use local background flow.
let cameraOn=false, cropGate=false, showingRaw=false, readingClip=null
const teal='#5df7cc', sky='#64baff', coral='#ff756a', gold='#ffc36b'
function visibleRect(){return cropGate&&m.camera?.gate||[0,0,1,1]}
// A visual reference only. The bracket does not assume an occlusion threshold.
let centerGuide=false
function centerBrackets(ctx,w,h){
 const [l,t,r,b]=m.camera?.gate||[0,0,1,1]
 const cx=(l+r)*w/2,cy=(t+b)*h/2,rx=(r-l)*w*.138,ry=(b-t)*h*.2
 const size=Math.min(rx,ry)*.19
 ctx.save()
 ctx.translate(cx,cy)
 ctx.lineJoin=ctx.lineCap='round'
 ctx.beginPath()
 for(const x of [-rx,rx]){
  for(const y of [-ry,ry]){
   ctx.moveTo(x-Math.sign(x)*size,y);ctx.lineTo(x,y);ctx.lineTo(x,y-Math.sign(y)*size)
  }
  ctx.moveTo(x-size*.34,0);ctx.lineTo(x+size*.34,0)
 }
 ctx.moveTo(2,0);ctx.arc(0,0,1.8,0,2*Math.PI)
 ctx.strokeStyle='#12191cac';ctx.lineWidth=size*.26;ctx.stroke()
 ctx.strokeStyle='#ddfff6';ctx.lineWidth=size*.125;ctx.stroke()
 ctx.restore()
}
// A saved review caches its cards. Refresh editorial copy only on untouched
// suggestions. Keep the artist's labels, drawing offsets and marks separate.
function refreshGuideText(q,source){
 if(!source||q.status!=='pending'||q.region||!['示范','本片补评'].includes(q.src))return
 for(const key of ['title','observation','advice','check']){
  if(typeof source[key]==='string')q[key]=source[key]
 }
}
function initGuides(){
 centerGuide=false
 $('centerGuide').hidden=!m.camera&&model?.request?.view!=='FPP'
 $('centerGuide').setAttribute('aria-pressed','false')

 showingRaw=false;draftOnly=false;splitPaper=false;drawTrails=false
 if(!m.review&&m.notes?.length){
  for(const q of issues)if(q.src==='示范'){
   refreshGuideText(q,m.notes.find(note=>note.frame===q.frame&&note.category===q.category))
  }
 }
 const same=m.guide?.review&&m.guide.review===model?.finished
 if(same){
  // Retire only the superseded suggestions in this revision of the same cut.
  // Manual marks, focus reviews and previously accepted work remain intact.
  issues=issues.filter(q=>{
   if(q.region||q.status==='accepted'||!m.guide.obsolete?.some(o=>o.src===q.src&&o.frame===q.frame&&o.title===q.title))return true
   if(annotations[q.frame])annotations[q.frame]=annotations[q.frame].filter(a=>a.manual||!q.marks?.some(b=>JSON.stringify(b)===JSON.stringify(a)))
   return false
  })
  for(const q of issues){
   const custom=m.guide.plans[q.frame]
   if(custom&&!q.region&&q.src==='AI'&&q.status==='pending')q.plan=clone(custom)
  }
  for(const note of m.guide.notes){
   let prev=issues.find(q=>!q.region&&q.frame===note.frame&&q.plan?.focus===note.plan.focus)
   if(!prev){prev={...clone(note),status:'pending',src:'本片补评'};issues.push(prev)}
   else if(prev.src==='本片补评'&&prev.status==='pending'){
    if(!hasRough(prev)&&hasRough(note)){
     const marks=annotations[note.frame]||[]
     annotations[note.frame]=[...marks.filter(a=>a.manual||!prev.marks?.some(b=>JSON.stringify(b)===JSON.stringify(a))),...clone(note.marks)]
     Object.assign(prev,clone(note))
    }else{
     refreshGuideText(prev,note)
     if(note.plan.simple)prev.plan=clone(note.plan)
    }
   }
   if(!annotations[note.frame])annotations[note.frame]=clone(note.marks)
  }
  issues.sort((a,b)=>a.frame-b.frame)
 }
 for(const q of issues){
  // A written suggestion with no usable geometry or temporal reference
  // should not produce an identical before-and-after panel.
  const p=q.plan
  if(p&&!p.focus&&!p.source?.length&&!hasRough(q)){
   const canShift=p.offset&&q.end-q.start>=2&&q.frame>q.start&&q.frame<q.end
   if(!(canShift&&(p.kind==='timing'||(p.kind==='camera'&&m.camera?.samples.slice(q.start,q.end+1).every(z=>z.bg)))))delete q.plan
  }
  if(!q.plan){
   const a=q.marks?.find(z=>z.type==='arrow')
   if(a){q.plan={kind:q.category,source:[a.points[0]],target:[a.points[1]],label:'图示调整方向',offset:0}}
  }
 }
 cameraOn=!!m.camera
 cropGate=cameraOn&&m.camera.gate[0]>.01
 const text=[...new Set([model?.cameraSummary, same?m.guide.summary:'',...(model?.batchSummaries||[]).map(b=>b.cameraSummary)].filter(Boolean))]
 $('coupling').innerHTML='<details><summary>'+ico('camera')+'<strong>镜头联动</strong><b id="camFrame"></b>'+ico('chevron-down')+'</summary><div id="readings"></div><p><span id="coverage"></span>测区背景 + 前景相对运动 = 前景屏幕位移。横向按取景宽、纵向按取景高计，右下为正。背景位移反映视点变化，方向不能直接当成相机方向。测区可能换点，缺测显示 —。</p>'+text.map(v=>'<p class="cameraSummary">'+esc(v)+'</p>').join('')+'</details><div class="legendrow" id="camResult"></div>'
 for(const q of issues)if(q.plan){
  preloadWriting(sideText(q,onlyArc(q)).join(''))
  if(hasTrail(q))preloadWriting(sideText(q,true).join(''))
 }
 if(!m.camera&&model?.request?.view==='FPP')measure()
}
async function measure(){
 const clip=m
 if(readingClip===clip)return
 readingClip=clip;$('cameraToggle').disabled=true
 try{
  const data=await api('camera/'+clip.id,{})
  if(clip!==m)return
  m.camera=data;cameraOn=true;cropGate=data.gate[0]>.01;$('centerGuide').hidden=false
  drawTimeline();layout();update()
 }catch(e){warn(e)}
 finally{if(readingClip===clip){readingClip=null;$('cameraToggle').disabled=false}}
}
function localFlow(s){return [s.cx??(s.fx-s.rx),s.cy??(s.fy-s.ry)]}
function direction(b,r,name){
 if(Math.min(Math.abs(b),Math.abs(r))<.18)return '<i>'+name+'单层为主</i>'
 return b*r>0?'<i class="additive">'+name+'叠加</i>':'<i class="oppose">'+name+'抵消</i>'
}
function number(x){return Number.isFinite(x)?(x>0?'+':'')+x.toFixed(2)+'%':'—'}
function readCamera(){
 $('gateView').hidden=!(m.camera?.gate[0]>.01)
 $('gateView').classList.toggle('on',cropGate)
 $('cameraToggle').classList.toggle('on',cameraOn)
 $('coupling').hidden=!cameraOn
 if(!cameraOn)return
 const s=m.camera.samples[frame], ok=s?.bg&&s?.fg,[x,y]=ok?localFlow(s):[s?.bx,s?.by]
 if(!$('coverage').textContent){
  const rows=m.camera.samples
  $('coverage').textContent='本机测量 '+rows.length+' 帧，背景有效 '+rows.filter(r=>r.bg).length+' 帧，前景可分离 '+rows.filter(r=>r.fg&&r.bg).length+' 帧。'
 }
 $('camFrame').textContent=F(frame)
 $('camResult').innerHTML=(ok?direction(x,s.rx,'横向')+direction(y,s.ry,'纵向'):'<i>'+(!s?.bg?'背景参照不足':'前景未可靠分离')+'</i>')+(s?.bg?'<div class="grow"></div>滚转 '+(s.roll>0?'+':'')+s.roll.toFixed(2)+'°':'')
 const row=(color,name,on,x,y)=>'<span style="color:'+color+'">'+name+'</span><span>'+number(on?x:null)+'</span><span>'+number(on?y:null)+'</span>'
 $('readings').innerHTML='<span>上一帧 → 本帧</span><span>横向</span><span>纵向</span>'+row(teal,ok?'测区背景':'中心背景',s?.bg,x,y)+row(sky,'前景相对',ok,s?.rx,s?.ry)+row('#fff','前景屏幕',ok,s?.fx,s?.fy)
}
function drawMotionGraph(c,g){
 if(!cameraOn||!m.camera){
  $('curveLabel').innerHTML=ico('activity')+'画面变化'
  g.title='相邻帧间的画面变化强度，包含镜头及特效影响';return
 }
 $('curveLabel').innerHTML='<b style="background:'+teal+'"></b>背景<b style="background:'+sky+'"></b>前景相对'
 g.title='同尺度屏幕速度 · 取景框中心背景与局部前景相对速度 · 缺测断线'
 const [a,b,d,e]=m.camera.gate, aspect=m.height*(e-b)/(m.width*(d-a))
 const seq=m.camera.samples.map((s,i)=>{
  const dt=i?m.times[i]-m.times[i-1]:0
  return [s.bg&&dt?Math.hypot(s.bx,s.by*aspect)/dt:null,s.bg&&s.fg&&dt?Math.hypot(s.rx,s.ry*aspect)/dt:null]
 })
 const max=Math.max(.5,...seq.flat().filter(Number.isFinite))
 c.clearRect(0,0,g.width,g.height)
 for(const k of [0,1]){
  let start=true;c.beginPath()
  seq.forEach((v,i)=>{if(v[k]===null){start=true;return}const x=g.width*pos(i)/100,y=(.95-.88*v[k]/max)*g.height
   if(start)c.moveTo(x,y);else c.lineTo(x,y);start=false
  })
  c.lineWidth=2.6;c.strokeStyle=k?sky:teal;c.stroke()
 }
}
function currentGuide(){
 if(!m)return null
 if(active&&productionUI.visible(active)&&frame>=active.start&&frame<=active.end)return active
 return issues.find(q=>productionUI.visible(q)&&q.frame===frame&&q.status!=='ignored')||issues.find(q=>productionUI.visible(q)&&q.plan&&q.status!=='ignored'&&frame>=q.start&&frame<=q.end)||null
}
const gain=q=>(q?.strength??100)/100
const moved=(p,t,u)=>p.map((x,i)=>x+(t[i]-x)*u)
function previewFrame(q,f){
 const p=q?.plan
 if(!p||p.kind!=='timing'||!p.offset)return f
 // Preserve the frame the pose was drawn for when looking at a still.
 if(p.sketch&&(!playing&&mode!=='retake'||mode==='retake'&&!onlyWords(q))&&sketchAt(q,f))return f
 const n=Math.round(gain(q)*p.offset)
 if(p.focus==='pause'){
  const a=p.settle, b=p.cut+n
  return f<=a?f:f>=b?Math.min(m.count-1,f-n):Math.round(a+(f-a)*(p.cut-a)/(b-a))
 }
 const target=clamp(q.frame+n,q.start+1,q.end-1)
 if(q.end-q.start<2||f<=q.start||f>=q.end)return f
 return Math.round(f<=target?q.start+(q.frame-q.start)*(f-q.start)/(target-q.start):q.frame+(q.end-q.frame)*(f-target)/(q.end-target))
}
function guideUpdate(){
 if(!m)return
 const q=currentGuide(), p=q?.plan, guided=mode==='suggest'||mode==='split', pair=mode==='split'&&!showingRaw
 el('.screen').classList.toggle('paired',pair)
 $('duo').hidden=!pair;$('guideBar').hidden=!guided
 takeUI()
 el('.screen').classList.toggle('guided',guided||mode==='retake')
 if(guided){
  const v=gain(q),n=Math.round(v*(p?.offset||0))
  $('guideHint').textContent=showingRaw?'原片 · 松开恢复':!p?'选中有建议的反馈，查看修正示意':p.focus==='pause'?'原片 '+F(frame)+' → 试排 '+F(previewFrame(q,frame))+' · 前景留白 '+(21+n)+' 帧':p.focus==='vertical'?'横向保留 · 背景上移试减 '+Math.round(40*v)+'%':p.offset?(p.kind==='camera'?'背景参照':'节奏试排')+' · '+(n===0?'原时标':(n>0?'延后 ':'提前 ')+Math.abs(n)+' 帧'):p.label||'轮廓试调'
  if(!showingRaw&&p?.source?.length&&!p.offset)$('guideHint').textContent='红虚线为原位 · 青线为建议　'+$('guideHint').textContent
  if(!showingRaw&&p&&!p.focus&&!p.offset&&frame!==q.frame&&!sketchAt(q,frame))$('guideHint').textContent='建议标在 '+F(q.frame)+' · 其余帧保留原画'
  $('guideHint').title=$('guideHint').textContent
  $('guideRange').max=150;$('guideRange').title='试调幅度'
  $('guideRange').disabled=!p||(!p.offset&&!p.source?.length&&!p.focus)
  $('guideRange').value=q?.strength??100
  $('guideValue').textContent=$('guideRange').disabled?'':(q.strength??100)+'%'
 }
 el('.screen').classList.toggle('movable',mode==='suggest'&&sketchAt(q,frame)&&zoom===1)
 roughControls(q,guided)
 window.mdDesk?.mode(q,guided)
 readCamera()
}
function guideButtons(q){
 if(!q.plan)return ''
 return '<div class="guideBtns"><button data-preview="marked">看问题</button><button data-preview="suggest">'+ico('pencil')+ (hasRough(q)?(onlyArc(q)?'看轨迹':onlyWords(q)?'看旁注':'姿势画改'):'建议图')+'</button><button data-preview="split">'+ico('play')+ (hasRough(q)&&!q.plan.block&&!q.plan.sheets&&!q.plan.handRig&&!q.plan.stageRig&&!q.plan.keysByFrame?'并排对照':'同步对照')+'</button></div>'
}
function previewAction(q,k){
 stop();active=q;if(k==='suggest')drawTrails=false;go(q.frame);setMode(k)
 if(k==='split'){
  lo=q.start;hi=q.end
  if(q.plan.keysByFrame){const span=takeSpan(q);if(span)[lo,hi]=span}
  if(hasRough(q)&&!q.plan.block&&!q.plan.sheets&&!q.plan.handRig&&!q.plan.stageRig&&!q.plan.keysByFrame){go(q.frame);return}
  loop=true;speed=q.plan.focus==='pause'||q.plan.stageRig||q.plan.handRig?1:hi-lo<8?.25:.5;$('speed').value=String(speed).replace(/^0/,'');go(lo);toggle()
 }
}
window.addEventListener('DOMContentLoaded',()=>{
 for(const k of ['split','suggest'])click(k,()=>{
  const q=currentGuide()
  if(k==='suggest')drawTrails=false
  if(!q?.plan&&active?.plan)go(active.frame)
  setMode(k)
 })
 click('centerGuide',()=>{
  centerGuide=!centerGuide
  $('centerGuide').setAttribute('aria-pressed',String(centerGuide))
  paint()
 })
 click('gateView',()=>{cropGate=!cropGate;dx=dy=0;zoom=1;layout();update()})
 click('cameraToggle',()=>{
  if(!m.camera){measure();return}
  cameraOn=!cameraOn;drawTimeline();guideUpdate();paint()
 })
 $('guideRange').oninput=e=>{const q=currentGuide();if(q){stop();if(sketchAt(q,frame)&&!isStudyProp(q)&&!q.plan.stageRig)q.draftOpacity=+e.target.value;else q.strength=+e.target.value;guideUpdate();paint()}}
 $('guideRange').onchange=()=>{store();roughThumbs()}
 click('guideReset',()=>{const q=currentGuide();if(q){q.strength=100;q.draftOpacity=100;if(q.draftShift)delete q.draftShift[frame];if(q.arcNote)delete q.arcNote.place;if(q.poseNote)delete q.poseNote.place;for(const text of Object.values(q.lettering?.[frame]||{}))delete text.place;roughThumbs();guideUpdate();paint();store()}})
 $('ab').onpointerdown=e=>{e.preventDefault();$('ab').setPointerCapture(e.pointerId);showingRaw=true;guideUpdate();paint()}
 $('ab').onlostpointercapture=()=>{showingRaw=false;guideUpdate();paint()}
})
function penLine(ctx,pts,col,lw=3,dotted=false,fill=false){
 if(!pts?.length)return
 ctx.save();ctx.beginPath();ctx.lineCap=ctx.lineJoin='round';ctx.moveTo(...pts[0]);for(const xy of pts.slice(1))ctx.lineTo(...xy)
 ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.shadowColor='#0a0e16';ctx.shadowBlur=2
 if(fill){ctx.fillStyle=col+'28';ctx.fill()}
 if(dotted)ctx.setLineDash([7,6])
 ctx.stroke();ctx.restore()
}
function spot(ctx,xy,c,r=5){
 ctx.save();ctx.fillStyle=c;ctx.strokeStyle='#0d1521';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(...xy,r,0,7);ctx.fill();ctx.stroke();ctx.restore()
}
function pointer(ctx,p,t,col,lw=3){
 const dx=t[0]-p[0],dy=t[1]-p[1],l=Math.hypot(dx,dy)
 if(l<4)return
 const n=Math.min(l*.45,12),ux=dx/l,uy=dy/l
 penLine(ctx,[p,t],col,lw)
 penLine(ctx,[[t[0]-ux*n+uy*n*.54,t[1]-uy*n-ux*n*.54],t,[t[0]-ux*n-uy*n*.54,t[1]-uy*n+ux*n*.54]],col,lw)
}
function pill(ctx,txt,xy,col,align='left',size=16){
 ctx.save();ctx.font='600 '+size+'px -apple-system, sans-serif'
 const w=ctx.measureText(txt).width+22,h=size+16,x=xy[0]-(align==='right'?w:align==='center'?w/2:0),y=xy[1]-h/2
 ctx.fillStyle='#0b101bef';ctx.beginPath();ctx.roundRect(x,y,w,h,7);ctx.fill()
 ctx.fillStyle=col;ctx.textBaseline='middle';ctx.fillText(txt,x+11,xy[1]+1);ctx.restore()
}
function shapePlan(ctx,q,f,p,gate){
 const geo=p.keys?.[f]||(f===q.frame?p:null)
 if(!geo?.source?.length||geo.source.length!==geo.target?.length){
  if(q.frame===f&&!p.offset)pill(ctx,'点位不足 · 请核对文字建议',[gate[0]+45,gate[3]-38],gold)
  return
 }
 const gainValue=gain(q), xy=([x,y])=>[x*1322,y*(1322*m.height/m.width)],src=geo.source.map(xy),dst=geo.target.map((a,i)=>moved(src[i],xy(a),gainValue))
 const custom=!!p.keys
 penLine(ctx,src,coral,3,true,custom)
 penLine(ctx,dst,teal,3.6,false,custom)
 const dist=src.map(([x,y],i)=>Math.hypot(x-dst[i][0],y-dst[i][1])),j=dist.indexOf(Math.max(...dist))
 if(!custom)for(let i=0;i<src.length;i++){spot(ctx,src[i],coral,4);spot(ctx,dst[i],teal,4)}
 if(dist[j]>8)pointer(ctx,src[j],dst[j],gold)
 if(!p.focus){
  const tx=clamp(dst[j][0],gate[0]+90,gate[2]-90)
  pill(ctx,'建议位置',[tx,clamp(dst[j][1]-42,gate[1]+36,gate[3]-30)],teal,'center',15)
 }
}
function retimedIndex(q,f,offset,anchor=q.frame){
 if(!offset||f<=q.start||f>=q.end||q.end-q.start<2)return f
 const t=clamp(anchor+offset,q.start+1,q.end-1)
 return f<=t?q.start+(f-q.start)*(anchor-q.start)/(t-q.start):anchor+(f-t)*(q.end-anchor)/(q.end-t)
}
function interpolate(pts,t){
 t=clamp(t,0,pts.length-1)
 return moved(pts[Math.floor(t)],pts[Math.ceil(t)],t-Math.floor(t))
}
function timePlot(ctx,q,f,box,seq,alt,txt,trial,at){
 const [x0,y0,x1,y1]=box,w=x1-x0,h=y1-y0
 ctx.save();ctx.beginPath();ctx.roundRect(x0,y0,w,h,11);ctx.fillStyle='#09111feb';ctx.fill()
 const low=Math.min(0,...seq,...alt),high=Math.max(.01,...seq,...alt)
 const x=i=>x0+20+(w-40)*i/(seq.length-1), y=v=>y1-21-(v-low)/(high-low)*(h-69)
 pill(ctx,txt,[x0+10,y0+22],coral,'left',16)
 pill(ctx,trial,[x1-10,y0+22],teal,'right',16)
 const idx=clamp(f-at,0,seq.length-1)
 penLine(ctx,[[x0+20,y(0)],[x1-20,y(0)]],'#697683',1)
 penLine(ctx,[[x(idx),y0+39],[x(idx),y1-10]],'#fff8',1)
 for(const [values,c] of [[seq,coral],[alt,teal]]){
  let pts=values.map((v,i)=>[x(i),y(v)])
  penLine(ctx,pts,c,2.5,c===coral)
  pts.forEach((pt,i)=>spot(ctx,pt,c,idx===i?6:3))
 }
 ctx.restore()
}
function cameraPlan(ctx,q,f,box){
 const p=q.plan,s=m.camera?.samples[f],n=Math.round(p.offset*gain(q)),[left,top,right,bottom]=box
 const w=right-left,h=bottom-top,dt=f-q.start
 if(m.camera&&q.end>q.start&&p.offset){
  const seq=m.camera.samples.slice(q.start,q.end+1)
  if(seq.every(z=>z.bg)){
   const horizontal=p.focus!=='lag'&&Math.max(...seq.map(z=>Math.abs(z.bx)*w))>Math.max(...seq.map(z=>Math.abs(z.by)*h))
   const values=seq.map(z=>horizontal?z.bx:-z.by)
   const motion=[0]
   values.slice(1).forEach(v=>motion.push(motion.at(-1)+v))
   // Shift the speed peak itself, preserving the total travel in each direction.
   const data=values.map(v=>[v])
   const raw=values.map((_,i)=>interpolate(data,retimedIndex(q,i+q.start,n)-q.start)[0])
   const area=(list,sign)=>list.slice(1).reduce((sum,v)=>sum+Math.max(0,sign*v),0)
   const plus=area(values,1)/(area(raw,1)||1),minus=area(values,-1)/(area(raw,-1)||1)
   const alt=raw.map((v,i)=>!i?v:v*(v>0?plus:minus))
   const shifted=[0]
   alt.slice(1).forEach(v=>shifted.push(shifted.at(-1)+v))
   timePlot(ctx,q,f,[left+34,bottom-170,left+w*.49,bottom-22],values,alt,horizontal?'背景右移速度':'背景向上速度','试调',q.start)
  }
 }
 shapePlan(ctx,q,f,p,box)
}
function guidePaint(ctx,q,f,print=false){
 const p=q.plan
 if(!p||f<q.start||f>q.end)return
 const W=1322,H=W*m.height/m.width, g=m.camera?.gate||[0,0,1,1],box=[g[0]*W,g[1]*H,g[2]*W,g[3]*H]
 ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H)
 const [left,top,right,bottom]=box
 ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip()
 if(sketchAt(q,f)){
  if(print||previewFrame(q,f)===f)renderSketch(ctx,q,f,box,print?false:onPaper(),print)
 }
 else if(p.kind==='camera')cameraPlan(ctx,q,f,box)
 else if(p.kind==='timing'&&p.offset){
  const trial=previewFrame(q,f)
  pill(ctx,'试排取自 '+F(trial),[left+50,top+65],teal)
  if(p.focus==='pause'){
   const n=Math.round(gain(q)*p.offset)
   if(!playing||print)writeBeside(ctx,q,f,box,false,false,!print&&ctx.canvas===$('ink'))
   const x=left+240,y=bottom-106,w=(right-left-310)
   ctx.fillStyle='#111925da';ctx.beginPath();ctx.roundRect(left+42,y-31,right-left-84,104,10);ctx.fill()
   for(const [a,len,c] of [[0,21,coral],[43,21+n,teal]]){
    pill(ctx,(a?'试排留白 ':'原片留白 ')+len+' 帧',[left+63,y+a],c)
    penLine(ctx,[[x,y+a],[x+w,y+a]],'#536173',3)
    for(let i=0;i<len;i++)penLine(ctx,[[x+w*i/25,y+a-8],[x+w*i/25,y+a+8]],c,3)
    const xx=x+w*len/25
    pill(ctx,F(212+len)+' 入画',[xx,y+a],c,'left',14)
    if(f>=212&&f<212+len)spot(ctx,[x+w*(f-212)/25,y+a],'white',6)
   }
  }else if(q.end>q.start){
   const walk=Array.from({length:q.end-q.start+1},(_,i)=>i)
   timePlot(ctx,q,f,[left+40,bottom-154,right-48,bottom-22],walk,walk.map(i=>previewFrame(q,i+q.start)-q.start),'原帧序','建议帧序',q.start)
   if(f===trial)shapePlan(ctx,q,f,p,box)
  }
 }else shapePlan(ctx,q,f,p,box)
 ctx.restore()
}
function pairRect(q,f){
 const g=visibleRect(),p=q?.plan
 if(hasRough(q))return g
 if(!p||p.kind==='timing'||p.kind==='camera')return g
 const geo=p.keys?.[f]||p
 if(!geo.source?.length)return g
 const pts=[...geo.source,...geo.target],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2
 const half=Math.max(.14,(Math.max(...xs)-Math.min(...xs))*.79,(Math.max(...ys)-Math.min(...ys))*.49)
 const v=half*m.width/m.height*.80
 const rect=[Math.max(g[0],cx-half),Math.max(g[1],cy-v),Math.min(g[2],cx+half),Math.min(g[3],cy+v)]
 return p.focus==='hand'?[.121,.205,.515,.795]:p.focus==='arm'?[.206,.183,.88,.814]:rect
}
function compose(ctx,q,f,img,alt,report=false){
 const w=ctx.canvas.width,h=ctx.canvas.height
 ctx.fillStyle='#101318';ctx.fillRect(0,0,w,h)
 const staged=q?.plan?.stageRig&&sketchAt(q,f)&&(report||!splitPaper)
 const view=pairRect(q,f), [l,t,r,b]=view, width=(r-l)*m.width,height=(b-t)*m.height
 const stacked=!report&&h/w>1.04,dx=stacked?w:w/2,dy=stacked?h/2:h
 const gap=report?10:5, top=report?0:48,bot=report?0:45,availH=dy-(top+bot)/(stacked?2:1),c=Math.max(.01,Math.min((dx-gap*2)/width,(availH-(report?70:45))/height))
 const sw=width*c,sh=height*c
 for(let i=0;i<2;i++){
  let x=(stacked?0:i*dx)+(dx-sw)/2,y=(stacked?i*dy:0)+(availH-sh)/2+(stacked&&!i?top:stacked?0:top)+(report?20:12)
  const text=i?(q?.capture?'手绘批注 · ':staged?'整体姿势试演 · 背景推算 · ':sketchAt(q,f)?(!report&&usingArc(q)||onlyArc(q)?'轨迹 · ':'姿势画改 · '):'建议示意 · ')+F(previewFrame(q,f)):'原片 · '+F(f)
  pill(ctx,text,[x,y-(report?27:22)],i?teal:'#eee','left',report?21:14)
  ctx.save();ctx.beginPath();ctx.rect(x,y,sw,sh);ctx.clip();ctx.translate(x-l*m.width*c,y-t*m.height*c);ctx.scale(c*m.width/w,c*m.height/h);if(i&&staged){
   ctx.scale(w/m.width,h/m.height)
   paintStage(ctx,q,f,img,0)
   takeNote(ctx,q,f)
  }else{
   ctx.drawImage(i?alt:img,0,0,w,h)
   if(i&&q?.plan)guidePaint(ctx,q,f,report)
   if(i&&q?.capture)window.mdCapture?.pair(ctx,q,img,w,h)
  }
  if(centerGuide&&!report&&ctx.canvas===$('duo'))centerBrackets(ctx,w,h)
  if(!i&&report)window.regionReview?.draw(ctx,q,f)
  if(!i&&report&&!q?.region&&!sketchAt(q,f)&&(q?.plan?.kind==='camera'||q?.plan?.focus==='pause'))observedPaint(ctx,q,f)
  if(!i&&report)for(const a of annotations[f]||[])if(!a.captureId&&((!q?.region&&!sketchAt(q,f))||a.manual)&&productionUI.markVisible(a,f))drawMark(ctx,a)
  ctx.restore()
 }
}
function renderPair(canvas,q,f,img,alt){
 const r=el('.screen').getBoundingClientRect()
 canvas.width=Math.max(1,Math.round(r.width));canvas.height=Math.max(1,Math.round(r.height))
 compose(canvas.getContext('2d'),q,f,img,alt)
}
async function guideReport(q,f=q.frame){
 await preloadStage(q)
 const canvas=document.createElement('canvas')
 canvas.width=1880;canvas.height=hasRough(q)?Math.max(515,Math.min(1260,Math.round(945*(visibleRect()[3]-visibleRect()[1])*m.height/((visibleRect()[2]-visibleRect()[0])*m.width))+80)):569
 await preloadWriting(sideText(q,onlyArc(q),f).join(''))
 const [a,b]=await Promise.all([getImage(f),getImage(previewFrame(q,f))])
 compose(canvas.getContext('2d'),q,f,a,b,true)
 return canvas.toDataURL('image/jpeg',.95)
}
async function saveView(){
 const q=currentGuide()
 await preloadStage(q)
 if(q?.plan)await preloadWriting(sideText(q,usingArc(q),frame).join(''))
 if(mode==='split'&&(q?.plan||q?.capture)){
  const c=document.createElement('canvas');c.width=1960;c.height=690
  compose(c.getContext('2d'),q,frame,await getImage(frame),await getImage(previewFrame(q,frame)))
  return c.toDataURL('image/jpeg',.96)
 }
 if((mode==='suggest'||mode==='retake')&&q?.plan){
  const c=document.createElement('canvas');c.width=m.width;c.height=m.height;const ctx=c.getContext('2d')
  if(mode==='retake')takePaint(ctx,q,frame,await getImage(frame),await getImage(previewFrame(q,frame)))
  else{ctx.drawImage(await getImage(previewFrame(q,frame)),0,0);guidePaint(ctx,q,frame)}
  if(cropGate){
   const [l,t,r,b]=visibleRect()
   const cut=document.createElement('canvas')
   cut.width=Math.round((r-l)*c.width);cut.height=Math.round((b-t)*c.height)
   cut.getContext('2d').drawImage(c,-Math.round(l*c.width),-Math.round(t*c.height))
   return cut.toDataURL('image/jpeg',.96)
  }
  return c.toDataURL('image/jpeg',.95)
 }
 return frameData(frame,mode!=='clean')
}

// In the problem view draw the actual screened displacement as a sum.
// Both axes use the same pixel scale, with a fixed anchor inside a small inset.
function observedPaint(ctx,q,f){
 const data=m.camera,s=data?.samples[f]
 if(!data||!s)return
 const g=data.gate,W=1322,H=W*m.height/m.width
 const l=g[0]*W,t=g[1]*H,w=g[2]*W-l,h=g[3]*H-t
 ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H)
 ctx.beginPath();ctx.rect(l,t,w,h);ctx.clip()
 const x0=l+w*.5,y0=t+h*.835,focus=q?.plan?.focus
 if(focus==='pause'){
  const x=x0-312, y=y0-22
  ctx.fillStyle='#0c1220e8';ctx.beginPath();ctx.roundRect(x-20,y-18,664,86,10);ctx.fill()
  pill(ctx,'F212 – F232　前景留白 21 帧 · 0.70 秒',[x,y+2],coral)
  for(let i=0;i<21;i++)penLine(ctx,[[x+9+i*25,y+24],[x+9+i*25,y+42]],i===f-212?'white':coral,i===f-212?6:3)
  pill(ctx,'F233 入画',[x+525,y+33],sky)
 }else if(s.bg&&s.fg){
  const [bx,by]=localFlow(s),u=[s.rx*w,s.ry*h],v=[bx*w,by*h],r=[s.fx*w,s.fy*h]
  const unit=75/Math.max(1,Math.hypot(...u),Math.hypot(...v),Math.hypot(...r))
  const pts=[[0,0],u,r].map(a=>a.map(k=>k*unit))
  const ctr=[0,1].map(i=>(Math.min(...pts.map(p=>p[i]))+Math.max(...pts.map(p=>p[i])))/2)
  const [a,b,c]=pts.map(p=>[x0-127+p[0]-ctr[0],y0+p[1]-ctr[1]])
  ctx.fillStyle='#0a101bf0';ctx.beginPath();ctx.roundRect(x0-206,y0-55,412,110,11);ctx.fill()
  penLine(ctx,[a,c],'#fff',5,true)
  pointer(ctx,a,b,sky,3.6);pointer(ctx,b,c,teal,3.6);spot(ctx,a,'#fff',3.4);spot(ctx,c,'#fff',3.4)
  const dir=(bg,rel)=>Math.min(Math.abs(bg),Math.abs(rel))<.18?'单层':bg*rel>0?'叠加':'抵消'
  pill(ctx,'前景相对',[x0-63,y0-28],sky)
  pill(ctx,'+ 背景',[x0+22,y0-28],teal)
  pill(ctx,'= 投影',[x0+106,y0-28],'white')
  pill(ctx,'横向'+dir(bx,s.rx)+'　·　纵向'+dir(by,s.ry),[x0-63,y0+15],gold,'left',19)
 }
 ctx.restore()
}
