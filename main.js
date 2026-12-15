'use strict';
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)], el=s=>document.querySelector(s)
const ico=k=>icons[k]||'', esc=t=>String(t??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), F=n=>'F'+String(n).padStart(3,'0')
const cats={pose:'姿态',rhythm:'节奏',space:'空间'},colors={red:'#ff534e',blue:'#4ea9ff',green:'#36e697'}, dialog=el('dialog')
const range=q=>F(q.start)+(q.end===q.start?'':' – '+F(q.end)), clone=v=>structuredClone(v)
const stamp=t=>new Date(Math.max(0,Math.round(1000*t))).toISOString().slice(14,23)
const cache=new Map(), stack={}, frameURL=(f,id=m.id)=>publicStudio.url(f,id)
let m,frame=0,mode='marked',pen='select',color='red',zoom=1,dx=0,dy=0,playing=false,loop=true,speed=1,
    lo=0,hi=0,issues=[],active=null,tab='all',annotations={},selected=-1,model=null,working=false,flight=0,toastID,drag=null
$$('[data-i]').forEach(i=>i.outerHTML=ico(i.dataset.i))
function click(id,f){$(id).onclick=f}
function msg(t,ms=3400){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastID);toastID=setTimeout(()=>$('toast').hidden=true,ms)}
function warn(e){msg(e.message||String(e),6500)}
const api=publicStudio.api
function modal(title,html,locked=false){
 stop();$('modal').innerHTML='<div class="dialogTitle">'+esc(title)+(locked?'':'<button class="icon" id="close">'+ico('x')+'</button>')+'</div>'+html
 if(!locked)click('close',()=>dialog.close())
 dialog.oncancel=e=>{if(locked)e.preventDefault()}
 if(!dialog.open)dialog.showModal()
}
const action=(label,button='submit')=>'<div class="row actions"><button type="button" id="cancel">取消</button><button class="primary" id="'+button+'">'+label+'</button></div>'
function accept(handle){click('cancel',()=>dialog.close());el('dialog form').onsubmit=e=>{e.preventDefault();handle(new FormData(e.target))}}
function store(){
 if(!m)return
 try{localStorage.setItem('motiontest.md4.'+m.id,JSON.stringify({issues,annotations,review:model?.finished||0}))}
 catch{msg('浏览器本地存储空间不足，当前批注尚未保存。请导出。')}
}
function getImage(f){
 if(cache.has(f))return cache.get(f)
 const img=new Image();img.src=frameURL(f)
 let promise=img.decode().then(()=>img)
 promise.catch(()=>{if(cache.get(f)===promise)cache.delete(f)})
 cache.set(f,promise)
 if(cache.size>48)cache.delete(cache.keys().next().value)
 return promise
}
async function load(key,renew=false){
 window.mdCapture?.finish()
 endTake();stop();const data=await api('clip/'+key)
 flight++;m=data;model=m.review||m.example;cache.clear();Object.keys(stack).forEach(k=>delete stack[k])
 const saved=JSON.parse(localStorage.getItem('motiontest.md4.'+key)||'null')
 const fmt=(list,src)=>list.map(q=>({...q,src,status:'pending'}))
 if(saved&&!renew&&saved.review===(model?.finished||0)){issues=saved.issues;annotations=saved.annotations}
 else{
  const local=fmt(m.issues,'测量').filter(q=>!model?.issues.some(z=>z.category===q.category&&z.start<=q.frame&&z.end>=q.frame))
  const all=fmt(model?.issues||[],'AI')
  const manual=saved?.issues.filter(q=>q.src==='手动'||q.status==='accepted'||q.region)||[]
  issues=[...(m.review?[]:fmt(m.notes||[],'示范')), ...all,...local].filter(q=>!manual.some(a=>!a.region&&a.frame===q.frame&&a.title===q.title))
  issues.push(...manual)
  issues.sort((a,b)=>a.frame-b.frame)
  annotations={}
  for(const q of issues)if(q.marks?.length)(annotations[q.frame]??=[]).push(...clone(q.marks))
  if(saved)for(const [f,marks] of Object.entries(saved.annotations)){
   if(manual.some(q=>!q.capture&&!q.region&&q.frame==f))annotations[f]=marks
   else if(marks.some(z=>z.manual))annotations[f]=[...(annotations[f]||[]),...marks.filter(z=>z.manual)]
  }
 }
 initGuides();productionUI.load();window.regionReview?.load();window.motionMemory?.loaded()
 localStorage.setItem('motiontest.md-last',key)
 if(location.search.includes('clip=')&&key!==new URLSearchParams(location.search).get('clip'))history.replaceState(null,'',location.pathname)
 $('filename').textContent=m.name;$('example').hidden=!['study','demo'].includes(key)
 $('format').textContent=Number(m.fps.toFixed(2))+' FPS'+(m.vfr?' · VFR':'')
 $('count').textContent=m.count+' 帧 · '+m.sourceWidth+' × '+m.sourceHeight
 $('count').title=m.timeSource==='pts'?'按原视频显示时间戳定位，F0 起算':'时间戳不连续，按帧率估算'
 $('clock').lastElementChild.textContent=stamp(m.duration)
 for(const k of ['image','ink']){$(k).width=m.width;$(k).height=m.height}
 lo=0;hi=m.count-1;zoom=1;dx=dy=0;mode='marked';tab='all';active=issues.find(q=>q.status!=='ignored'&&productionUI.visible(q))||null;selected=-1
 frame=active?.frame??0;setTool('select');setMode(active?.plan&&(hasRough(active)||m.guide)?'suggest':'marked');layout();drawTimeline();update();cards(true);showJob(null)
 if(m.job.state==='working')monitor(key)
 else if(m.job.state==='failed')msg(m.job.message,6500)
}
function layout(){
 if(!m)return
 const rect=el('.screen').getBoundingClientRect(),box=visibleRect(),bw=box[2]-box[0],bh=box[3]-box[1],scale=Math.min(rect.width/(m.width*bw),rect.height/(m.height*bh))
 $('stage').style.clipPath='inset('+[box[1],1-box[2],1-box[3],box[0]].map(x=>x*100+'%').join(' ')+')'
 let w=m.width*scale,h=m.height*scale
 dx=clamp(dx,-Math.max(0,(zoom*w*bw-rect.width)/2),Math.max(0,(zoom*w*bw-rect.width)/2));dy=clamp(dy,-Math.max(0,(zoom*h*bh-rect.height)/2),Math.max(0,(zoom*h*bh-rect.height)/2))
 Object.assign($('stage').style,{width:w+'px',height:h+'px',transform:'translate(-50%,-50%) translate('+(dx+zoom*w*(.5-(box[2]+box[0])/2))+'px,'+(dy+zoom*h*(.5-(box[3]+box[1])/2))+'px) scale('+zoom+')'})
 $('reset').textContent=Math.round(zoom*100)+'%';if(mode==='split')paint()
}
async function paint(){
 if(!m)return
 const id=++flight, f=frame,ctx=$('image').getContext('2d')
 try{
  const q=currentGuide(), alt=previewFrame(q,f),preview=mode==='split'||mode==='suggest'||mode==='retake'
  const seq=preview?[f,alt]:mode==='onion'?[f,f-2,f+2].filter(x=>x>=0&&x<m.count):[f]
  if(preview&&q?.plan?.stageRig)await preloadStage(q)
  const imgs=await Promise.all(seq.map(getImage))
  if(id!==flight)return
  if(mode==='split'&&!showingRaw)renderPair($('duo'),q,f,imgs[0],imgs[1])
  if(mode==='retake'&&!showingRaw)takePaint(ctx,q,f,imgs[0],imgs[1])
  else if(preview)ctx.drawImage(imgs[showingRaw?0:1],0,0)
  else imgs.forEach((im,k)=>{ctx.globalAlpha=k?.23:1;ctx.drawImage(im,0,0)})
  ctx.globalAlpha=1;ink()
  for(let k=1;k<=(playing?10:4);k++)if(f+k<m.count)getImage(f+k)
 }catch(e){if(id===flight)msg('当前帧未能加载，请检查本地服务。')}
}
function update(){
 guideUpdate()
 $('frame').textContent=F(frame)
 $('clock').firstElementChild.textContent=stamp(m.times[frame])
 $('needle').style.left=pos(frame)+'%'
 $('loop').classList.toggle('on',loop);$('play').innerHTML=ico(playing?'pause':'play')
 const pct=x=>pos(x)+'%'
 $('selection').textContent=lo||hi<m.count-1?F(lo)+'–'+F(hi):''
 $('shade').style.background='linear-gradient(90deg,#0c0e15b0 '+pct(lo)+',transparent '+pct(lo)+' '+pct(hi)+',#0c0e15b0 '+pct(hi)+')'
 $('clear').classList.toggle('on',lo===0&&hi===m.count-1)
 $('undo').disabled=!stack[frame]?.length;$('erase').disabled=!annotations[frame]?.some(a=>productionUI.markVisible(a,frame))
 paint()
}
function seek(f){
 if(!m)return
 if(frame!==clamp(f,0,m.count-1))window.mdCapture?.finish()
 if(takeMode&&(f<takeMode.span[0]||f>takeMode.span[1]))setMode('suggest')
 frame=clamp(f,0,m.count-1);selected=-1;drag=null;update()
}
function stop(){
 if(playing){playing=false;cancelAnimationFrame(stop.raf);$('play').innerHTML=ico('play');if(m)paint()}
}
function go(f){stop();seek(f)}
function toggle(){
 window.mdCapture?.finish()
 if(!m)return
 if(playing){stop();return}
 if(frame<lo||frame>=hi)seek(lo)
 playing=true;setTool('select');selected=-1;update()
 let begin=performance.now(), at=m.times[frame], end=m.times[hi+1]??m.duration
 function tick(t){
  if(!playing)return
  let v=at+(t-begin)*.001*speed
  if(v>=end){
   if(!loop){go(hi);return}
   begin=t;v=at=m.times[lo]
  }
  let l=lo,r=hi
  while(l<r){let j=Math.ceil((l+r)/2);if(m.times[j]<=v)l=j;else r=j-1}
  if(l!==frame)seek(l)
  stop.raf=requestAnimationFrame(tick)
 }
 stop.raf=requestAnimationFrame(tick)
}
function setMode(k){
 if(!['marked','onion'].includes(k))window.mdCapture?.finish()
 if(takeMode&&k!=='retake'){endTake();update()}
 mode=k;['clean','marked','onion','suggest','split'].forEach(id=>$(id).classList.toggle('on',id===k))
 if(k==='clean'||k==='suggest'||k==='split'||k==='retake')setTool('select')
 guideUpdate()
 paint()
}
function setTool(k){
 if(k==='text'&&window.mdCapture)window.mdCapture.textTool()
 pen=k;selected=-1;$('palette').hidden=true
 if(k!=='select'){stop();if(mode!=='marked'&&mode!=='onion')setMode('marked')}
 $('ink').style.cursor=pen==='select'?(zoom>1?'grab':'default'):'crosshair'
 $$('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===k));ink()
}
function drawMark(ctx,a,chosen=false){
 const w=ctx.canvas.width,h=ctx.canvas.height,s=Math.max(w,h)/1280,pts=a.points.map(([x,y])=>[x*w,y*h])
 const [p,q]=pts,last=pts.at(-1)
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
 ctx.strokeStyle=ctx.fillStyle=colors[a.color]||colors.red;ctx.lineWidth=(a.weight||4.2)*s;ctx.shadowColor='#0005';ctx.shadowBlur=2*s
 ctx.beginPath()
 if(a.type==='circle'&&q)ctx.ellipse((p[0]+q[0])/2,(p[1]+q[1])/2,Math.abs(p[0]-q[0])/2,Math.abs(p[1]-q[1])/2,0,0,2*Math.PI)
 else if(a.type==='text'){ctx.font='bold '+(22*s)+'px sans-serif';ctx.fillText(a.text,...p)}
 else{
  ctx.moveTo(...p);pts.slice(1).forEach(x=>ctx.lineTo(...x))
  if(a.type==='arrow'&&q){
   const theta=Math.atan2(q[1]-p[1],q[0]-p[0])
   for(const t of [theta-.52,theta+.52]){ctx.moveTo(...q);ctx.lineTo(q[0]-20*s*Math.cos(t),q[1]-20*s*Math.sin(t))}
  }
 }
 ctx.stroke()
 if(a.type==='track')for(const pt of pts){ctx.beginPath();ctx.arc(...pt,5*s,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5*s;ctx.stroke()}
 if(chosen){ctx.fillStyle='white';for(const pt of [p,last]){ctx.beginPath();ctx.arc(...pt,6*s,0,Math.PI*2);ctx.fill();ctx.stroke()}}
 ctx.restore()
}
function ink(){
 inkLayers()
 if(m&&['marked','onion'].includes(mode)&&!showingRaw)window.mdCapture?.paint($('ink').getContext('2d'),frame)
 if(m&&(centerGuide||(mode==='marked'&&currentGuide()?.plan?.stageRig))&&(mode!=='split'||showingRaw))centerBrackets($('ink').getContext('2d'),m.width,m.height)
}
function inkLayers(){
 memoHit=null
 if(!m)return
 let ctx=$('ink').getContext('2d')
 ctx.clearRect(0,0,m.width,m.height)
 if(mode==='retake')return
 if(mode==='suggest'&&!showingRaw){const q=currentGuide();if(q)guidePaint(ctx,q,frame);return}
 if(mode==='marked'&&cameraOn&&!currentGuide()?.region&&!showingRaw&&!sketchAt(currentGuide(),frame))observedPaint(ctx,currentGuide(),frame)
 if(mode!=='clean'&&mode!=='split'&&!showingRaw)(annotations[frame]||[]).forEach((a,i)=>{if((!currentGuide()?.region||a.manual)&&productionUI.markVisible(a,frame)&&window.mdCapture?.visible(a)!==false)drawMark(ctx,a,i===selected)})
 if(mode==='marked'&&!showingRaw)window.regionReview?.draw(ctx,currentGuide(),frame)
}
function backup(){
 const h=stack[frame]??=[];h.push(clone(annotations[frame]||[]));if(h.length>35)h.shift()
}
function commit(){window.mdCapture?.reconcile();store();update();markers()}
function addMark(mark){
 backup();(annotations[frame]??=[]).push({...mark,manual:true,weight:window.mdDesk?.weight()});selected=-1;window.mdCapture?.drawn(annotations[frame].at(-1));commit()
}
function canvasPoint(e){let r=$('ink').getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)]}
function hit(point){
 const [x,y]=point,t=.014/zoom
 return (annotations[frame]||[]).findLastIndex(a=>{
  if(!productionUI.markVisible(a,frame)||window.mdCapture?.visible(a)===false)return false
  let px=a.points.map(p=>p[0]),py=a.points.map(p=>p[1])
  return x>=Math.min(...px)-t&&x<=Math.max(...px)+t+(a.type==='text'?a.text.length*.018:0)&&y>=Math.min(...py)-t-.02&&y<=Math.max(...py)+t
 })
}
$('ink').onpointerdown=async e=>{
 if(!m||e.button!==0||drag)return
 stop();const p=canvasPoint(e);$('palette').hidden=true
 if(pen==='track'){
  const f=frame,id=m.id;msg('正在追踪邻帧…')
  try{
   let {points}=await api('track/'+id,{frame:f,x:p[0],y:p[1]})
   if(id!==m.id||f!==frame)return
   addMark({points,color:'blue',type:'track'});msg('已追踪 '+points.length+' 帧 · 画面位移包含镜头运动')
  }catch(e){warn(e)}return
 }
 if(pen==='text'){window.mdCapture?.place(p);return}
 if(pen==='select'&&window.mdCapture?.startDrag(p)){$('ink').setPointerCapture(e.pointerId);return}
 $('ink').setPointerCapture(e.pointerId)
 const subject=currentGuide()
 if(mode==='suggest'&&zoom===1&&subject&&!showingRaw&&onNote(p,subject)){beginNote(subject,p);return}
 if(mode==='suggest'&&zoom===1&&sketchAt(subject,frame)&&!showingRaw){
  drag={kind:'draft',p,q:subject,at:frame,initial:subject.draftShift?.[frame]||[0,0]}
  return
 }
 if(pen==='select'){
  selected=mode==='clean'||mode==='suggest'||mode==='split'||mode==='retake'?-1:hit(p)
  drag=selected>=0?{kind:'move',p,pts:clone(annotations[frame][selected].points)}:{kind:'pan',x:e.clientX-dx,y:e.clientY-dy}
 }else{
  backup();(annotations[frame]??=[]).push({points:[p,p],color,type:pen,manual:true,weight:window.mdDesk?.weight()});drag={kind:'draw'}
 }
 ink()
}
$('ink').onpointermove=e=>{
 if(!drag)return
 const p=canvasPoint(e)
 if(drag.kind==='caption'){window.mdCapture.move(p);return}
 if(drag.kind==='note'){
  drag.target.place=[clamp(drag.x+(p[0]-drag.p[0])/drag.w,0,1),clamp(drag.y+(p[1]-drag.p[1])/drag.h,0,1)]
  ink();return
 }
 if(drag.kind==='draft'){
  if(drag.at!==frame)return
  const lengths=[1322,1322*m.height/m.width]
  const shift=lengths.map((s,i)=>Math.round(clamp(drag.initial[i]+(p[i]-drag.p[i])*s,-.26*s,.26*s)))
  ;(drag.q.draftShift??={})[frame]=shift
  ink();return
 }
 if(drag.kind==='pan'){dx=e.clientX-drag.x;dy=e.clientY-drag.y;layout();return}
 if(drag.kind==='move'){
  if(!drag.began){backup();drag.began=true}
  const a=annotations[frame][selected];a.manual=true;a.points=drag.pts.map(q=>q.map((v,i)=>clamp(v+p[i]-drag.p[i],0,1)))
 }else{
  let a=annotations[frame].at(-1)
  if(pen==='pen')a.points.push(p);else a.points[1]=p
 }
 ink()
}
$('ink').onlostpointercapture=()=>{
 if(!drag)return
 if(drag.kind==='caption'){drag=null;store();return}
 if(drag.kind==='draft'||drag.kind==='note'){drag=null;store();roughThumbs();return}
 if(drag.kind==='draw'){
  const a=annotations[frame].at(-1)
  if(a.points.length===2&&Math.hypot(...a.points[1].map((x,i)=>x-a.points[0][i]))<.002){annotations[frame].pop();stack[frame].pop()}
  else window.mdCapture?.drawn(a)
 }
 drag=null;commit()
}
click('undo',()=>{if(stack[frame]?.length){annotations[frame]=stack[frame].pop();selected=-1;commit()}})
click('erase',()=>{const marks=annotations[frame]||[],i=selected>=0?selected:marks.findLastIndex(a=>productionUI.markVisible(a,frame)&&window.mdCapture?.visible(a)!==false);if(i>=0&&marks[i]&&productionUI.markVisible(marks[i],frame)){backup();marks.splice(i,1);selected=-1;commit()}})
click('chooseColor',()=>$('palette').hidden=!$('palette').hidden)
$$('[data-col]').forEach(b=>b.onclick=()=>{
 color=b.dataset.col;el('#chooseColor span').style.background=colors[color];$('palette').hidden=true
 if(selected>=0){backup();annotations[frame][selected].color=color;annotations[frame][selected].manual=true;commit()}
})
$$('[data-tool]').forEach(b=>b.onclick=()=>{setTool(b.dataset.tool);if(pen==='track')msg('点选有纹理的关节或衣物边缘，向前后各追踪最多 8 帧')})
for(const k of ['clean','onion','marked'])click(k,()=>setMode(k))
for(const [k,z] of [['more',1],['less',-1],['reset',0]])click(k,()=>{zoom=z?clamp(zoom+.5*z,1,4):1;layout()})
click('focus',()=>{let full=document.body.classList.toggle('focus');$('focus').innerHTML=ico(full?'minimize-2':'maximize');layout()})
for(const [k,get] of Object.entries({first:()=>lo,back:()=>frame-1,next:()=>frame+1,last:()=>hi}))click(k,()=>go(get()))
click('play',toggle)
click('loop',()=>{loop=!loop;update()})
$('speed').onchange=e=>{let resume=playing;stop();speed=Number(e.target.value);if(resume)toggle()}
click('markIn',()=>{if(takeMode)setMode('suggest');stop();lo=frame;if(hi<=lo)hi=m.count-1;update()})
click('markOut',()=>{if(takeMode)setMode('suggest');stop();hi=frame;if(lo>=hi)lo=0;update()})
click('clear',()=>{if(takeMode)setMode('suggest');stop();lo=0;hi=m.count-1;update()})
const pos=f=>100*f/(m.count-1)
function markers(){
 $('markers').innerHTML=''
 const labels=new Map()
 for(const q of issues)if(q.status!=='ignored'&&productionUI.visible(q)){
  if(!labels.has(q.frame))labels.set(q.frame,[])
  labels.get(q.frame).push(q)
 }
 for(const [f,list] of Object.entries(annotations))if(list.some(a=>a.manual&&window.mdCapture?.visible(a)!==false)&&!labels.has(+f))labels.set(+f,[{frame:+f,category:'space',title:'手绘批注'}])
 // Keep an exact x for neighbouring frames and stagger the hit targets vertically.
 const rows=[-Infinity,-Infinity,-Infinity],width=$('markers').clientWidth
 function jump(q){if(issues.includes(q)){tab='all';choose(q,true)}else go(q.frame)}
 for(const [f,group] of [...labels].sort((a,b)=>a[0]-b[0])){
  const q=group[0],x=width*pos(f)/100
  let row=rows.findIndex(last=>x-last>=18)
  if(row<0)row=rows.indexOf(Math.min(...rows))
  rows[row]=x
  const b=document.createElement('button')
  b.title=F(f)+' · '+group.map(q=>q.title).join(' / ');b.style.left=pos(f)+'%';b.style.top=(-3+row*17)+'px';b.className=q.category
  if(group.length>1)b.style.boxShadow='0 0 0 1px #fff9'
  b.onclick=()=>{
   if(group.length===1){jump(q);return}
   modal(F(f)+'　选择反馈',group.map((v,i)=>'<button class="markerOption" data-jump="'+i+'"><span class="dot '+v.category+'">'+esc(v.src)+'</span>'+esc(v.title)+'</button>').join(''))
   for(const btn of $$('.markerOption'))btn.onclick=()=>{dialog.close();jump(group[Number(btn.dataset.jump)])}
  }
  $('markers').appendChild(b)
 }
}
function drawTimeline(){
 if(!m)return
 const r=$('scrub').getBoundingClientRect()
 if(!r.width)return
 let n=clamp(Math.floor(r.width/70),3,18),steps=Math.min(m.count-1,n)
 $('ruler').innerHTML=Array.from({length:steps+1},(_,i)=>'<span style="left:'+pos(Math.round(i*(m.count-1)/steps))+'%;transform:translateX(-'+(i===0?0:i===steps?100:50)+'%)">'+F(Math.round(i*(m.count-1)/steps))+'</span>').join('')
 n=Math.min(m.count,Math.max(4,Math.round(r.width/(r.height*.78))))
 $('strip').innerHTML=Array.from({length:n},(_,i)=>'<img alt="" src="'+frameURL(Math.round((i+.5)*(m.count-1)/n))+'">').join('')
 let g=$('graph');g.width=Math.round(r.width*2);g.height=Math.round(r.height*.60)
 let c=g.getContext('2d')
 c.beginPath();m.motion.forEach((v,i)=>c.lineTo(pos(i)*g.width/100,g.height*(.98-v*.0088)))
 c.strokeStyle='#96aac8';c.lineWidth=2.5;c.stroke();c.lineTo(g.width,g.height);c.lineTo(0,g.height)
 let gr=c.createLinearGradient(0,0,0,g.height);gr.addColorStop(0,'#88a6d562');gr.addColorStop(1,'#88a6d505');c.fillStyle=gr;c.fill()
 drawMotionGraph(c,g);markers()
}
let scrubbing=false
function scrub(e){const box=$('scrub').getBoundingClientRect();go(Math.round((e.clientX-box.left)/box.width*(m.count-1)))}
$('scrub').onpointerdown=e=>{if(e.target.closest('button')||!m)return;$('scrub').setPointerCapture(e.pointerId);scrubbing=true;scrub(e)}
$('scrub').onpointermove=e=>{if(scrubbing)scrub(e)}
$('scrub').onlostpointercapture=()=>scrubbing=false
new ResizeObserver(layout).observe(el('.screen'))
new ResizeObserver(drawTimeline).observe($('scrub'))
function choose(q,reveal=false){
 window.mdCapture?.finish()
 endTake();stop()
 drawTrails=false;active=q;lo=0;hi=m.count-1;zoom=1;dx=dy=0;layout();setMode(q.plan?(mode==='split'?'split':'suggest'):'marked');setTool('select');go(q.frame)
 cards();if(reveal)el('.card.active')?.scrollIntoView({block:'nearest'})
}
function cards(fresh=false){
 productionUI.render()
 const present=issues.filter(productionUI.visible)
 $('total').textContent=present.length
 const names={all:'全部',pending:'待确认',accepted:'已采纳',ignored:'已忽略'}
 $$('[data-tab]').forEach(b=>{
  let k=b.dataset.tab;b.classList.toggle('on',tab===k)
  const n=present.filter(q=>q.status===k).length;b.innerHTML=names[k]+(k==='all'?'':' <small>'+n+'</small>')
  b.onclick=()=>{tab=k;cards();$('scroll').scrollTop=0}
 })
 if(fresh){
  $('scroll').scrollTop=0
  $('summary').innerHTML=model?'<details><summary>'+ico('scan-eye')+'审片概览 · 分析 '+model.framesSeen+' 帧'+ico('chevron-down')+'</summary><p>'+esc(model.summary)+'</p><p>'+esc(model.model)+' · '+model.reviewRanges.map(([a,b])=>F(a)+'–'+F(b)).join(' / ')+'</p>'+(model.reminders?.length?'<p class="memRef">经验库复核提示 · 请对照本片判断</p>'+model.reminders.map(x=>'<p>'+esc(x)+'</p>').join(''):'')+(model.batchSummaries||[]).map(b=>'<p>'+range(b)+'　'+esc(b.summary)+'</p>').join('')+(m.id==='study'&&!m.review?'<p>这条记录由模型实际生成。送审时未告知异常部位与帧号，视频为人工设置了局部动作错误的测试片。</p>':m.id==='demo'&&!m.review?'<p>AI 实测发现 1 处停帧。另外两条标为「示范」的意见用于演示批注，不计入模型结果。</p>':'')+'</details>':'<details><summary>'+ico('activity')+'已在本机解析 '+m.count+' 帧'+ico('chevron-down')+'</summary><p>画面变化曲线包含镜头和特效影响，无法直接代表关节速度。点击「开始 AI 审片」审查表演和动作。</p></details>'
 }
 if(fresh&&model&&window.mdRounds){$('summary').insertAdjacentHTML('afterbegin',mdModels.receipt(model));mdRounds.bind(model)}
 window.mdDesk?.list(present)
 let items=present.filter(q=>tab==='all'||q.status===tab)
 $('cards').innerHTML=''
 if(!items.length){
  const first=tab==='all'&&!model
  $('cards').innerHTML='<div class="empty">'+ico('scan-search')+'<strong>'+(first?'视频已就绪':tab==='all'?(issues.length?'本阶段暂无待改项':'未定位到问题 · 仍需复核'):'这里暂无反馈')+'</strong>'+(first?'选择全片或设定入点和出点，再开始 AI 审片。<br>优先使用单人全身、背景清晰的片段。':tab==='all'?(model?.cloud?'仅对已送帧作判断，请结合动作意图复查。':'本机没有检查手与道具的接触关系和镜头表意。可配置云端视觉模型复核。'):'')+'</div>'
 }
 for(const q of items){
  const expanded=q===active,card=document.createElement('article');card.className='card '+q.category+(expanded?' active':'')
  const stills=[...new Set([q.frame===q.start?Math.max(0,q.frame-1):q.start,q.frame,q.frame===q.end?Math.min(m.count-1,q.frame+1):q.end])].sort((a,b)=>a-b)
  const evidence=expanded&&sketchAt(q,q.frame-1)&&sketchAt(q,q.frame+1)?sketchStrip(q):'<div class="evidence">'+stills.map(f=>'<button data-still="'+f+'" title="定位到 '+F(f)+'" class="'+(q.frame===f?'hero':'')+'"><img src="'+frameURL(f)+'" alt=""><b>'+F(f)+'</b></button>').join('')+'</div>'
  const btn=(k,txt,icon='')=>'<button class="'+k+'">'+ico(icon)+txt+'</button>'
  card.innerHTML='<div class="cardhead"><span class="badge dot">'+cats[q.category]+'</span><span class="fnums">'+range(q)+'</span><div class="grow"></div>'+(q.status==='accepted'?'<span class="accept">已采纳</span>':q.status==='ignored'?'已忽略':q.src==='AI'?'AI · '+esc(q.confidence)+'置信':esc(q.src))+ico(expanded?'chevron-up':'chevron-down')+'</div>'+(q.reviewer?'<div class="mdBy">'+esc(q.reviewer)+'</div>':'') +(window.mdRounds?.badge(q)||'')+'<h3>'+esc(q.title)+'</h3>'+(expanded?
   evidence+guideButtons(q)+(q.observation?'<p>'+esc(q.observation)+'</p>':'')+(q.advice?'<div class="opinion"><strong>修改建议</strong>'+esc(q.advice)+'</div>':'')+(q.check?'<p class="acceptance">复核　'+esc(q.check)+'</p>':'')+
   '<div class="ops">'+btn('replay','回放','play')+btn('edit','编辑','square-pen')+'<div class="grow"></div>'+(q.status==='pending'?btn('ignore','忽略')+btn('take','采纳','check'):btn('restore','撤回','undo-2'))+'</div>':'')
  card.onclick=e=>{
   let b=e.target.closest('button')
   if(!b){if(takeMode){choose(q);return}if(expanded&&frame===q.frame&&!playing){active=null;cards();guideUpdate();paint()}else choose(q);return}
   if(b.dataset.still){
    go(Number(b.dataset.still))
    if(b.querySelector('canvas')){drawTrails=false;guideUpdate();paint();if(mode!=='split')setMode('suggest');if(innerWidth<=920)el('.screen').scrollIntoView({block:'start'})}
    return
   }
   if(b.dataset.preview){previewAction(q,b.dataset.preview);if(innerWidth<=920)el('.screen').scrollIntoView({block:'start'});return}
   if(b.classList.contains('replay')){
    if(takeMode)setMode('suggest')
    lo=q.evidenceRange?.[0]??Math.max(0,q.start-4);hi=q.evidenceRange?.[1]??Math.min(m.count-1,q.end+4)
    loop=true;go(lo);speed=.5;$('speed').value='.5';toggle()
   }else if(b.className==='edit'){if(takeMode)setMode('suggest');if(q.capture)window.mdCapture.edit(q);else edit(q)}
   else{
    q.status=b.className==='take'?'accepted':b.className==='ignore'?'ignored':'pending'
    if(q.status==='ignored'){if(takeMode)setMode('clean');active=null}
    store();cards();markers();guideUpdate();paint();msg(names[q.status])
   }
  }
  window.regionReview?.card(card,q,expanded)
  window.mdDesk?.card(card,q,expanded)
  $('cards').append(card)
 }
 roughThumbs()
}
function edit(q){
 const f=q?.frame??frame,selectedRange=lo!==0||hi!==m.count-1
 const start=q?.start??(selectedRange?Math.min(lo,f):f),end=q?.end??(selectedRange?Math.max(hi,f):f)
 modal((q?'编辑':'添加')+'反馈 · '+F(f),'<form><div class="row"><label>分类<select name="category">'+Object.entries(cats).map(([k,v])=>'<option value="'+k+'" '+(q?.category===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>开始帧<input type="number" name="start" min="0" max="'+f+'" value="'+start+'" required></label><label>结束帧<input type="number" name="end" min="'+f+'" max="'+(m.count-1)+'" value="'+end+'" required></label></div><label>标题<input name="title" maxlength="64" required value="'+esc(q?.title)+'" placeholder="后摆肘与腰线重合，剪影不清"></label>'+[['observation','画面依据','后摆到极限位置时，肘尖与腰部轮廓重合，前臂剪影不清。'],['advice','修改建议','后摆肘略向外展，扩大前臂与腰线之间的负空间，保留原有摆臂节奏。'],['check','验收要点','以游戏视角原速回放，后摆肘轮廓清晰，肘部运动弧线连续。']].map(([k,v,hint])=>'<label>'+v+'<textarea name="'+k+'" rows="3" maxlength="650" placeholder="'+hint+'">'+esc(q?.[k])+'</textarea></label>').join('')+action('保存反馈')+'</form>')
 accept(d=>{
  let val=Object.fromEntries(d)
  if(!val.title.trim())return
  if(!q){q={src:'手动',status:'pending',frame:f,marks:[]};issues.push(q)}
  Object.assign(q,val,{src:'手动',start:+val.start,end:+val.end});issues.sort((a,b)=>a.frame-b.frame)
  tab='all';dialog.close();store();markers();choose(q,true)
 })
}
click('add',()=>edit())
async function frameData(f,marked,which){
 const q=which||currentGuide();if(marked&&q?.plan&&q.frame===f&&which)return guideReport(q)
 const canvas=document.createElement('canvas'),img=await getImage(f)
 const ratio=marked?1:Math.min(1,500/m.width)
 canvas.width=m.width*ratio;canvas.height=m.height*ratio
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height)
 if(marked&&!q?.region&&cameraOn&&mode==='marked'&&!which&&!sketchAt(q,f))observedPaint(ctx,q,f)
 if(marked)for(const a of annotations[f]||[])if((!q?.region||a.manual)&&productionUI.markVisible(a,f)&&(!which?window.mdCapture?.visible(a)!==false:which.capture?a.captureId===which.uid:!a.captureId))drawMark(ctx,a)
 if(marked&&(!which||which.capture))window.mdCapture?.paint(ctx,f,which,true,img)
 if(marked)window.regionReview?.draw(ctx,q,f)
 return canvas.toDataURL('image/jpeg',.94)
}
function saveAs(url,name){const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove()}
click('export',()=>{
 window.mdCapture?.finish()
 let list=issues.filter(q=>q.status!=='ignored'&&productionUI.visible(q))
 modal('导出反馈','<p>勾选要交给 CP 的意见。反馈单包含批注图和相邻原帧，可直接打开或打印为 PDF。</p><form>'+list.map((q,i)=>'<label class="row"><input type="checkbox" name="items" value="'+i+'" '+(q.status==='accepted'||q.capture?'checked':'')+'><span class="fnums">'+F(q.frame)+'</span>'+esc(q.title)+'</label>').join('')+'<p id="error" style="color:var(--hot)"></p><div class="row actions"><button type="button" id="single">'+ico('image')+'保存当前帧</button><div class="grow"></div><button id="cancel" type="button">取消</button><button class="primary" id="report">导出反馈单</button></div></form>')
 const base=m.name.replace(/\.[^.]+$/,'')
 click('single',async()=>{saveAs(await saveView(),base+'_'+F(frame)+'.jpg');dialog.close()})
 accept(async d=>{
  try{
   $('report').disabled=true
   const items=d.getAll('items').map(i=>({...list[i],marks:(annotations[list[i].frame]||[]).filter(a=>productionUI.markVisible(a,list[i].frame))}))
   const html=await window.makeReport({name:m.name,issues:items,summary:'',label:productionUI.caption()+'视频首帧为 F0 · '+(m.vfr?'可变帧率 · ':'')+'帧号对应原片显示顺序',fps:m.fps,count:m.count,frameData})
   const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));saveAs(url,base+'_动作反馈.html');setTimeout(()=>URL.revokeObjectURL(url),30000)
   dialog.close();msg('反馈单已导出 · '+items.length+' 条')
  }catch(e){$('error').textContent=e.message}finally{if($('report'))$('report').disabled=false}
 })
})
function showJob(job){
 document.body.classList.toggle('reviewed',!!model&&!job)
 working=!!job;$('ai').disabled=working;$('phaseChoice').disabled=working;$('job').hidden=!working
 $('ai').innerHTML=ico(working?'loader-circle':'sparkles')+(working?'审片中…':model?'重新审片':'开始 AI 审片')
 $('note').textContent=working?'分析中，请保留此页面':m.decodeMode==='seek'?'兼容模式 · 定位精度受浏览器影响':'默认仅本机 · 云端送审前需确认'
 $('stopCloud').hidden=!(job&&mdModels.running());if(job)$('job').innerHTML=esc(job.message)+'<progress value="'+Number(job.percent)+'" max="100"></progress>'
}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
let runID=0
async function monitor(key,local=false){
 const token=++runID
 try{
  while(true){
   const job=await api('status/'+key)
   if(token!==runID||!local&&m.id!==key)return
   if(job.state==='done'){
    if(!local&&(dialog.open||drag)){await delay(600);continue}
    if(local)dialog.close()
    await load(key,true);msg(local?(m.volatile?'存储空间不足，片段只在当前页保留，请及时导出。':'本机解析完成 · 点击「开始 AI 审片」检查姿态与节奏'):(model.failed?.length?'部分未完成 · 有效返回覆盖 ':'审片完成 · 已分析 ')+model.framesSeen+' 帧');return
   }
   if(job.state!=='working')throw Error(job.message||'审片任务已中断，请重新开始。')
   if(local){$('localProgress').value=job.percent;$('localText').textContent=job.message}
   else showJob(job)
   await delay(230)
  }
 }catch(e){if(local)dialog.close();showJob(null);warn(e)}
}
async function importFile(file){
 if(!file||dialog.open||$('mdPrefs').open)return
 if(!/\.(mp4|mov)$/i.test(file.name)||file.size>512*1024**2||!file.size){msg('请选择非空的 MP4 或 MOV，最大 512 MB。');return}
 modal('正在本机解析','<p>'+esc(file.name)+'</p><progress id="localProgress" max="100"></progress><p id="localText">正在导入…</p>',true)
 try{let data=await api('import',file);await monitor(data.id,true)}
 catch(e){dialog.close();warn(e)}
}
click('import',()=>$('file').click())
$('file').onchange=e=>{importFile(e.target.files[0]);e.target.value=''}
document.ondragover=e=>{e.preventDefault();if(!dialog.open&&!$('mdPrefs').open)$('drop').hidden=false}
document.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true}
document.ondrop=e=>{e.preventDefault();$('drop').hidden=true;importFile(e.dataTransfer.files[0])}
click('ai',async()=>{
 try{
  stop();const last=model?.request||{}
  const sel=(label,key,options)=>'<label>'+label+'<select name="'+key+'">'+options.map(([k,text])=>'<option value="'+k+'" '+(k===last[key]?'selected':'')+'>'+text+'</option>').join('')+'</select></label>'
  modal('动作审片','<form><div class="row">'+sel('视角','view',[['自动','自动识别'],['TPP','第三人称'],['FPP','第一人称'],['特写','局部特写']])+sel('风格','style',[['写实','写实'],['偏卡通','偏卡通'],['风格化','风格化']])+'</div><label>动作意图与审片重点<textarea name="brief" rows="3" maxlength="1400" placeholder="例如，这版是 Blocking，只看关键 Pose 和节奏。">'+esc(last.brief)+'</textarea></label><div class="row"><label>入点（从 F0 起）<input type="number" name="start" min="0" max="'+(m.count-2)+'" value="'+lo+'" required></label><label>出点（含）<input type="number" name="end" min="1" max="'+(m.count-1)+'" value="'+hi+'" required></label></div><details class="mdChecks"><summary>专业审片要点 · 来自拉片库</summary><p id="mdPinHint"></p><div class="mdRuleList" id="mdRuleList"></div><button type="button" id="mdOpenGuide">浏览拉片练习</button></details><p id="estimate" class="reviewIntro"></p><p class="reviewDetail">意图用于识别阶段和匹配经验。自动检查可见运动，表演意图、手指细节和 Pose 审美请人工复核。'+(model?'本次会更新自动草稿，已采纳和手动意见保留。':'')+'</p>'+action('开始审片')+'</form>')
  const form=el('dialog form')
  productionUI.connect(form,form.elements.brief)
  const memory=window.motionMemory?.connect(form,form.elements.brief)
  const routing=mdModels.ask(form);window.mdLearn.bind(form)
  const estimate=()=>{
   const n=+form.elements.end.value-form.elements.start.value+1
   $('submit').disabled=n<2
   const body=['自动','TPP'].includes(form.elements.view.value)
   $('estimate').textContent=n<2?'至少选择两帧。':'逐帧检查 '+n+' 帧。'+(body?'本机运行 MoveNet 姿态模型，首次需加载约 7 MB。人形不清晰时仅分析帧间变化。':form.elements.view.value==='FPP'?'检查整幅节奏及前后景运动，手部和道具请框选复核。':'检查帧间变化，局部运动可用框选复审。')+' 视频不会上传。'
  }
  $('mdOpenGuide').onclick=()=>$('mdLearn').click()
  form.oninput=estimate;estimate()
  accept(async d=>{
   if(memory&&!await memory.finish())return;if(!form.isConnected||!dialog.open)return;const opts=Object.fromEntries(new FormData(form));if(memory)opts.memory=memory.params();try{Object.assign(opts,routing())}catch(e){let err=$('mdFormError');if(!err){err=document.createElement('p');err.id='mdFormError';form.querySelector('.actions').before(err)}err.textContent=e.message;err.scrollIntoView({block:'nearest'});return}
   opts.start=+opts.start;opts.end=+opts.end
   $('submit').disabled=true
   try{let data=await api('review/'+m.id,opts);if(m.id!==data.id)return;dialog.close();showJob({percent:1,message:'整理画面'});monitor(data.id)}
   catch(e){dialog.close();warn(e)}
  })
 }catch(e){warn(e)}
})
async function historyList(){
 const cap=await api('history')
 modal('审片记录','<p>记录保存在此浏览器，清除站点数据后会丢失。请及时导出需要保留的反馈。</p><div id="historyList"></div>')
 for(const c of [...cap.history,{id:'study',name:'跑步循环 · 前臂异常实测'},{id:'demo',name:'跑步循环 · 停帧实测与批注示范'}]){
  const d=document.createElement('div');d.className='row'
  d.innerHTML='<button class="historyBtn">'+ico('film')+'<span>'+esc(c.name)+'</span></button>'+(c.created?'<small>'+new Date(c.created*1000).toLocaleDateString()+'</small><button class="icon" title="移除本机缓存">'+ico('trash-2')+'</button>':'')
  d.firstElementChild.onclick=()=>{dialog.close();load(c.id).catch(warn)}
  if(c.created)d.lastElementChild.onclick=async()=>{
   if(!confirm('移除此片段的本地缓存和审片记录？原始视频不受影响。'))return
   try{
    await api('delete/'+c.id,{});localStorage.removeItem('motiontest.md4.'+c.id);productionUI.forget(c.id)
    if(m.id===c.id)await load('study')
    d.remove()
   }catch(e){dialog.close();warn(e)}
  }
  $('historyList').append(d)
 }
}
click('history',()=>historyList().catch(warn))
click('help',()=>modal('审片说明','<div class="reviewDetail"><b>随帧批注</b><p>按 P 画，按 T 写，按 M 听写，按 N 新建本帧反馈。绘画和原话会自动保存在本机。点完成或换帧收起编辑，选择工具可以拖动旁注。右上角切换问题、画改与对照。</p><b>从样片开始</b><p>点击片名切换两条测试片。首条是预先制作的审片示例，橙线标出建议姿态。点「看修改效果」查看连帧示意，拖动原片透明度进行比较。</p><b>测试自己的片段</b><p>右上角导入，或将文件拖到网页。推荐桌面 Chrome 或 Edge，使用 H.264 MP4，兼容部分 MOV。上限 512 MB、60 秒、1,200 帧。以原片 F0 起算，静音回放。</p><b>本机分析的范围</b><p>「开始 AI 审片」在当前浏览器检查单人姿态和帧间节奏。选第一人称时测量前后景位移。遮挡、多人和镜头运动都会干扰判断。画心框只用于构图参考。识别不确定时先核对 Pose 与节奏。点选制作阶段可改判。</p><b>云端与拉片库</b><p>多轮复审先抽查，再按疑点独立复看连续帧。标记为待核的意见请先看原片。点击「盲测」可以用内置片段或自建标准答案测查漏报与误报。</p><p>点击「模型设置」授权 OpenRouter 或配置个人多图接口。可添加多个模型，同一批画面独立审片、分别计费。服务需支持浏览器跨域请求。选择「拉片库」可设定审片重点；笔记不会自动上传。</p><b>审片与交付</b><p>空格播放，左右键逐帧，G 连帧，I 和 O 设定范围。S 画改，B 对照，R 试演。切到「问题」后选画笔、箭头、圈选或轨迹。N 记录经验，M 听写。框选复审可量目标区域的运动变化，适合检查局部停顿或突跳。</p><b>数据与分享</b><p>分享网址仅分享工具。选择云端模型并确认后，将向所选服务发送截图、审片意图和规则，另行勾选才能发送匹配的经验。凭证仅在当前网页内存中使用。听写由浏览器提供，可能使用其在线服务。导出的反馈单含原片截图，发送前请核对。</p><p class="footnote">示范为 Xbot 跑步动作的渲染与测试改编。<a href="./credits.txt" target="_blank" rel="noopener">组件与许可</a></p></div>'))
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||dialog.open||$("mdPrefs").open||!m||e.target.matches('input:not([type=range]),textarea,select'))return
 let k=e.key.toLowerCase()
 if(e.metaKey||e.ctrlKey){if(k==='z'){e.preventDefault();$('undo').click()}return}
 const keys={n:'add',r:'retake',s:'suggest',b:'split',g:'compare',arrowleft:'back',arrowright:'next',' ':'play',l:'loop',f:'focus',i:'markIn',o:'markOut',escape:document.body.classList.contains('focus')?'focus':'clear',delete:'erase',backspace:'erase'}
 const tools={v:'select',p:'pen',a:'arrow',c:'circle',t:'text'}
 if(keys[k]){e.preventDefault();$(keys[k]).click()}else if(tools[k]){e.preventDefault();setTool(tools[k])}
})
const linkedClip=new URLSearchParams(location.search).get('clip')
load(/^[a-f0-9]{32}$/.test(linkedClip)?linkedClip:localStorage.getItem('motiontest.md-last')||'study').then(()=>{
 const requested=new URLSearchParams(location.search).get('pose')
 const at=Number(requested)
 const candidates=issues.filter(q=>productionUI.visible(q)&&q.status!=='ignored')
 const q=requested&&linkedClip===m.id&&Number.isInteger(at)&&at>=0&&at<m.count&&(
  candidates.find(q=>q.frame===at)||candidates.find(q=>sketchAt(q,at)))
 if(q){
  choose(q)
  if(q.frame!==Number(requested))go(Number(requested))
  const params=new URLSearchParams(location.search),preview=params.get('preview')
  if(params.get('center')==='1'&&!$('centerGuide').hidden)$('centerGuide').click()
  if(preview==='1'||preview==='still')startTake(q,preview==='1')
  if(innerWidth>920)el('.card.active')?.scrollIntoView({block:'nearest'})
 }
}).catch(async()=>{try{await load('study')}catch{await load('demo')}}).catch(warn)
function sheet(center=frame){
 let start=clamp(center-4,0,Math.max(m.count-9,0)),end=Math.min(start+8,m.count-1)
 const fs=Array.from({length:end-start+1},(_,i)=>start+i)
 modal('连续帧对照 · '+F(start)+' – '+F(end),'<div id="sheet">'+fs.map(f=>'<button data-f="'+f+'" class="'+(f===frame?'now':'')+'"><img src="'+frameURL(f)+'" alt="'+F(f)+'"><span>'+F(f)+'<i>'+Math.round(m.times[f]*1000)+' ms</i></span></button>').join('')+'</div><div class="sheetbar"><button id="prev9" '+(!start?'disabled':'')+'>'+ico('chevron-left')+'上一组</button><span>按显示顺序排列 · 点击任意原帧定位</span><button id="next9" '+(end>=m.count-1?'disabled':'')+'>下一组'+ico('chevron-right')+'</button></div>')
 click('prev9',()=>sheet(start-5));click('next9',()=>sheet(end+5))
 $$('[data-f]').forEach(b=>b.onclick=()=>{go(Number(b.dataset.f));dialog.close()})
}
click('compare',()=>sheet())
