'use strict'
// The hand study is opt-in per review. Articulated links flex towards the
// viewer and foreshorten. Dimensions are inferred from the specific shot.
function gatherHand(rig,f){
 // All five digits inherit the same wrist transform. The small delayed
 // flexion is shared, never a staggered closing motion or per-digit noise.
 const [wx,wy,roll,shorten,echo,forearm]=rig.keys[f-rig.first]
 const flex=rig.mode==='charge'?echo:0
 const R=Math.PI/180,t=-roll*R,c=Math.cos(t),s=Math.sin(t)
 const paths=[],parts=[]
 const xy=([x,y])=>[+(wx+x*c-y*s).toFixed(2),+(wy+x*s+y*c).toFixed(2)]
 const hideEnd=([x,y])=>Math.min(1,Math.max(0,(-y-28)/140))
 const palm=([x,y])=>[x,y*(1-(1-shorten)*hideEnd([x,y]))]
 const path=(pairs,k=0,closed=false)=>{
  const pts=pairs.map(xy),n=pts.length
  const v=(a,b,u)=>a.map((x,j)=>(x+(b[j]-x)*u).toFixed(1))
  let d=''
  for(let i=0;i<n;i++){
   const a=pts[(i+n-1)%n],b=pts[i],p=pts[(i+1)%n]
   if(!k||!closed&&(i===0||i===n-1))d+=(i?'L':'M')+b
   else d+=(i?'L':'M')+v(b,a,k)+'Q'+b+' '+v(b,p,k)
  }
  return d+(closed?'Z':'')
 }
 const line=(pts,role='detail',width=4,k=.28)=>paths.push({d:path(pts,k),role,width})
 function piece(points,shade,edge='#20282d',width=2,k=.19,seal=true){
  const d=path(points,k,seal)
  parts.push({d,shade,edge,width,pts:points.map(xy)})
 }
 const seam=(pts,color,w=2)=>piece(pts,null,color,w,.3,false)
 const base=(p,shade,edge,w,k)=>piece(p.map(palm),shade,edge,w,k)
 // The forearm stays attached to the wrist while the hand hinges.
 const armRoll=(roll-(rig.mode==='charge'?forearm:50))*R
 const arm=(x,y)=>[x*Math.cos(armRoll)-y*Math.sin(armRoll),x*Math.sin(armRoll)+y*Math.cos(armRoll)]
 const sleeve=[arm(-61,-35),arm(-62,31),arm(-108,236),arm(111,240),arm(66,36),arm(62,-35)]
 piece(sleeve,'cuff')
 piece([arm(-58,15),arm(-65,63),arm(-30,176),arm(64,202),arm(66,62),arm(62,10)],'plate')
 seam([arm(-60,51),arm(0,67),arm(66,46)],'#e1e5dd',3)
 piece([arm(-71,-30),arm(-61,20),arm(-42,30),arm(46,31),arm(67,13),arm(71,-27)],'joint')
 // Hand chassis, palm pads and knuckle rake.
 const left=[[-74,-5],[-98,-49],[-114,-136],[-109,-178],[-101,-191]]
 const right=[[79,-194],[105,-170],[121,-110],[104,-79],[88,-25],[69,-7]]
 const bridge=[[-67,-199],[-18,-205],[34,-206]]
 const lower=[[35,2],[-31,3]]
 base([...left,...bridge,...right,...lower],'body','#151b21',3)
 base([[-108,-169],[-68,-187],[28,-194],[74,-185],[97,-156],[105,-108],[84,-41],[47,-22],[-19,-20],[-78,-40],[-102,-123]],'plate')
 base([[-103,-143],[-58,-156],[-40,-145],[-43,-110],[-31,-86],[-34,-49],[-75,-56],[-97,-103]],'pad')
 base([[-20,-159],[44,-176],[79,-163],[85,-112],[67,-88],[31,-69],[-6,-87],[-29,-128]],'pad')
 base([[-84,-41],[-26,-35],[33,-37],[86,-50],[83,-21],[46,-4],[-27,1],[-66,-8]],'cuff')
 seam([[-66,-23],[-30,-13],[29,-16],[64,-29]].map(palm),'#e5ecdf',2.6)
 // Each phalanx is projected independently, with a visible pad at its end.
 function digit(x,y,w,lengths,angles,slants,side){
  angles=angles.map((u,i)=>u+flex*[.06,.25,.73][i])
  let X=x,Y=y*shorten,Z=0
  const nodes=[[X,Y]],normals=[],radii=[]
  for(let i=0;i<3;i++){
   const u=angles[i]*Math.PI/180,a=slants[i]*Math.PI/180
   const len=lengths[i]*Math.cos(u),z=lengths[i]*Math.sin(u)
   const radius=w*(1-.062*i+Z*.0006)
   normals.push([Math.cos(a),Math.sin(a)]);radii.push(radius)
   X+=Math.sin(a)*len;Y-=Math.cos(a)*len;Z+=z
   nodes.push([X,Y])
  }
  function at(i,along,across,off=0) {
   const A=nodes[i],B=nodes[i+1],n=normals[i],a=across*radii[i]
   return [A[0]+along*(B[0]-A[0])+n[0]*a+off*n[1],A[1]+along*(B[1]-A[1])+n[1]*a-off*n[0]]
  }
  function pad(i,along,sz,ratio){
   return Array.from({length:10},(_,j)=>at(i,along,Math.cos(j*.62832)*sz,Math.sin(j*.62832)*sz*ratio*radii[i]))
  }
  for(let i=0;i<3;i++){
   const a=(u,v,o=0)=>at(i,u,v,o)
   const front=Math.sin(angles[i]*Math.PI/180)
   const r=i===2?Math.max(.51,front)*radii[i]:5
   const link=[a(0,-.8,-5),a(.14,-1),a(.83,-.94),a(1,-.58,r*.87),a(1,0,r),a(1,.62,r*.86),a(.83,.94),a(.14,1),a(0,.8,-5)]
   piece(pad(i,0,1,.72),'joint')
   piece(link,i===2?'tip':i?'cuff':'body','#141c24',2,.35)
   if(i!==2||angles[i]<67){
    piece([a(.12,-.68),a(.76,-.7),a(.91,-.42),a(.88,.55),a(.22,.69),a(.13,.32)],'pad','#19242e',1.4)
    seam([a(.15,-.68),a(.74,-.68),a(.92,-.42)],'#e2e8dd',1.85)
   }
   if(i<2)seam([a(.83,-.82),a(.91,-.03,2),a(.83,.81)],'#151920',2)
   else{
    piece(pad(i,1,.83,Math.max(.62,front*.93)),'tip','#1c272e',1.6,.42)
    seam([a(1,-.7),a(1,-.57,r*.61),a(1,0,r*.8),a(1,.46,r*.7)],'#dce8e7',2)
   }
  }
  // Trace the flat side planes up to the foreshortened fingertip.
  const cap= Math.max(.65,Math.sin(angles[2]*R))*radii[2]
  const p=(w,h)=>at(2,1,w,h*cap)
  const rim=w>23?
   [at(0,.08,-.96),at(0,.67,-1),at(1,.5,-.95),at(2,.4,-.93),at(2,.97,-.86),at(2,1,-.65,14),at(2,1,0,20),at(2,1,.72,14),at(2,.89,.96),at(1,.65,1),at(0,.96,1),at(0,.15,.96)]:
   [at(0,.03,-.92),at(0,.86,-1),at(1,.64,-1),
   at(2,.64,-.95),p(-.92,.41),p(-.62,.86),p(-.14,1),p(.6,.91),p(.92,.41),at(2,.64,.95),at(1,.68,1),at(0,.84,1),at(0,.018,.95)]
  line(rim,'gesture',side?5.45:4.9,.31)
  seam(rim,'#ffba67',2.3)
  if(angles[2]>55){
   const r=10
   const edge=[at(2,1,-.79),at(2,1,-.56,-r*.82),at(2,1,.27,-r),at(2,1,.83,-2)]
   line(edge,'detail',3.65,.48)
  }else line([at(1,0,-.72),at(1,0,-.1,-4),at(1,0,.64)],'detail',3.2)
 }
 // Open, braced palm. The outer pair share one group and the thumb opposes.
 digit(-91,-180,17.7,[40,29,19],[19,51,73],[-15,-13,-6],true)
 digit(-47,-189,19.8,[56,39,27],[11,44,66],[-9,-10,-5],false)
 digit(2,-191,20,[62,44,30],[10,33,58],[-8,-10,-4],false)
 digit(55,-186,19.4,[58,39,27],[14,40,62],[3,0,-7],true)
 digit(76,-107,25,[55,53,39],[15,25,35],[58,32,-11],true)
 // Lines which describe the change in plane; omit the small surface detail.
 line(left.slice(0,4).reverse().map(palm).concat([arm(-62,34),arm(-77,101)]),'gesture',6)
 line([[102,-95],[97,-66],[84,-26],[66,-5]].map(palm).concat([arm(65,36),arm(83,119)]),'gesture',5.3)
 line([[-78,-26],[-45,-3],[-8,3],[49,-3],[74,-12]].map(palm),'detail',4)
 line([[-109,-162],[-65,-178],[-4,-180],[31,-177],[70,-170]].map(palm),'detail',4)
 line([[69,-124],[58,-99],[27,-82],[-6,-94]].map(palm),'detail',3.7)
 line([[-73,-151],[-49,-124],[-49,-88],[-41,-66]].map(palm),'detail',3)
 seam(left.slice(0,4).reverse().map(palm).concat([arm(-62,34),arm(-77,101)]),'#ffb75c',3.1)
 seam([[102,-95],[97,-66],[84,-26],[66,-5]].map(palm).concat([arm(65,36),arm(83,119)]),'#ffb75c',3.1)
 return {paths,parts}
}
const metal={
 body:['#647785','#425868','#203443','#25323e'],
 plate:['#ced8d9','#95abb2','#677989','#3d5264'],
 pad:['#b0bebf','#77909b','#556d7e','#374b5c'],
 cuff:['#81909c','#5f7585','#334a59','#19303f'],
 joint:['#425768','#243542','#101d28','#18252f'],
 tip:['#abbab9','#7f949a','#435969','#243740']
}
function drawVolume(ctx,d){
 ctx.save()
 if(d.move)ctx.translate(...d.move)
 ctx.lineJoin=ctx.lineCap='round'
 for(const {d:path,shade,edge,width,pts} of d.parts){
  const p=new Path2D(path)
  if(shade){
   const xs=pts.map(a=>a[0]),ys=pts.map(a=>a[1])
   const g=ctx.createLinearGradient(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys))
   metal[shade].forEach((a,i)=>g.addColorStop([0,.36,.74,1][i],a))
   ctx.fillStyle=g;ctx.fill(p)
  }
  ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke(p)
 }
 ctx.restore()
}

let takeMode=null,underlay=29
function takeSpan(q){
 if(!q?.plan||q.status==='ignored')return null
 const f=q.frame
 if(sketchAt(q,f)&&!onlyWords(q)){
  let a=f,b=f
  while(a>q.start&&sketchAt(q,a-1))a--
  while(b<q.end&&sketchAt(q,b+1))b++
  return [a,b]
 }
 if(q.plan.offset&&q.plan.kind==='timing'&&q.end>q.start)return [q.start,q.end]
 return null
}
function takeLabel(q,span){
 return q.plan.stageRig?'整体姿势试演 · 背景推算':q.plan.handRig?'蓄能试演 · 腕掌微颤':q.plan.kind==='timing'&&q.plan.offset&&(!hasRough(q)||onlyWords(q))?'节奏试排':span[0]===span[1]?'单帧画改':'连帧画改'
}
function startTake(q,autoplay=true){
 const span=takeSpan(q)
 if(!span){msg('这条反馈暂无可以预演的姿势或节奏。');return}
 if(mode==='retake')endTake()
 stop()
 takeMode={q,span,lo,hi,speed,loop,underlay,anchor:frame>=span[0]&&frame<=span[1]?frame:q.frame}
 active=q;[lo,hi]=span;loop=true
 if(q.plan.stageRig)underlay=0
 speed=q.plan.stageRig||q.plan.handRig||q.plan.kind==='timing'&&q.plan.offset?1:.5
 $('speed').value=String(speed).replace(/^0/,'')
 zoom=1;dx=dy=0;layout()
 mode='retake';frame=autoplay?lo:takeMode.anchor;setMode('retake');update()
 if(autoplay&&hi>lo)toggle()
 if(innerWidth<=920)el('.screen').scrollIntoView({block:'start'})
}
function endTake(){
 if(!takeMode)return
 stop()
 const t=takeMode;takeMode=null
 lo=t.lo;hi=t.hi;loop=t.loop;speed=t.speed
 if(t.q.plan.stageRig)underlay=t.underlay
 $('speed').value=String(speed).replace(/^0\./,'.')
 mode='suggest';showingRaw=false
}
function takeUI(){
 const taking=mode==='retake'&&!!takeMode
 const q=taking?takeMode.q:currentGuide()
 const span=takeSpan(q)
 $('actionBar').classList.toggle('singleShot',!!span&&span[0]===span[1])
 $('takeHelp').textContent=span&&span[0]===span[1]?'仅有一帧建议，可调原片透明度':'播放建议动作，可调原片透明度'
 $('retake').hidden=!span
 $('retake').classList.toggle('on',taking)
 $('retake').lastElementChild.textContent=taking?'退出预演':span&&span[0]===span[1]?'看单帧效果':'看修改效果'
 $('takeBar').hidden=!taking
 if(!taking)return
 const [a,b]=takeMode.span
 $('takeLabel').textContent=takeLabel(q,takeMode.span)+'　'+F(a)+(a!==b?' – '+F(b):'')
 $('ghostAlpha').value=underlay
 $('alphaValue').textContent=underlay+'%'
}
function takeNote(ctx,q,f){
 const g=m.camera?.gate||[0,0,1,1]
 ctx.save()
 ctx.scale(m.width/1322,m.width/1322)
 writeBeside(ctx,q,f,g.map((v,i)=>v*1322*(i%2?m.height/m.width:1)),false,false)
 ctx.restore()
}
function takePaint(ctx,q,f,src,alt,alpha=underlay,labels=true){
 if(!q?.plan)return
 if(q.plan.stageRig&&sketchAt(q,f)){
  paintStage(ctx,q,f,src,alpha)
  if(labels)takeNote(ctx,q,f)
  return
 }
 const w=m.width,h=m.height,scale=w/1322
 const g=m.camera?.gate||[0,0,1,1]
 ctx.save()
 if(!hasRough(q)||onlyWords(q)){
  ctx.drawImage(alt,0,0,w,h);ctx.globalAlpha=alpha/100;ctx.drawImage(src,0,0,w,h)
  ctx.restore();return
 }
 ctx.fillStyle='#151b22';ctx.fillRect(0,0,w,h)
 ctx.globalAlpha=alpha/100
 ctx.drawImage(src,0,0,w,h)
 ctx.globalAlpha=1
 if(sketchAt(q,f)){
  ctx.beginPath();ctx.rect(g[0]*w,g[1]*h,(g[2]-g[0])*w,(g[3]-g[1])*h);ctx.clip()
  ctx.scale(scale,scale)
  const d=positionedDrawing(q,f,1322,h/scale)
  if(d.parts)drawVolume(ctx,d)
  else gesturePass(ctx,d,false,onlyArc(q),false,1.16)
 }else{
  ctx.globalAlpha=1-alpha/100;ctx.drawImage(alt,0,0,w,h)
 }
 ctx.restore()
 if(labels&&q.plan.handRig&&sketchAt(q,f))takeNote(ctx,q,f)
}
window.addEventListener('DOMContentLoaded',()=>{
 click('retake',()=>{
  if(takeMode){const home=takeMode.anchor;setMode('suggest');go(home);return}
  const q=currentGuide()
  if(takeSpan(q))startTake(q)
 })
 $('ghostAlpha').oninput=e=>{underlay=+e.target.value;$('alphaValue').textContent=underlay+'%';paint()}
 const ab=$('takeAB')
 ab.onpointerdown=e=>{e.preventDefault();ab.setPointerCapture(e.pointerId);showingRaw=true;paint()}
 ab.onlostpointercapture=()=>{showingRaw=false;paint()}
 click('takeAnchor',()=>{if(takeMode)go(takeMode.q.frame)})
})

// The handoff shows three different phases, leaving the adjacent contour
// drawings intact. Rendering is independent of the user's current slider.
async function studyImage(q,f,backing=q?.plan?.stageRig?0:.29){
 await preloadStage(q)
 const canvas=document.createElement('canvas')
 canvas.width=m.width;canvas.height=m.height
 const c=canvas.getContext('2d')
 const src=await getImage(f)
 takePaint(c,q,f,src,src,backing*100,false)
 return canvas
}
async function phaseImage(q,f){
 const src=await studyImage(q,f)
 const c=document.createElement('canvas')
 c.width=520;c.height=383
 c.getContext('2d').drawImage(src,603,215,520,383,0,0,520,383)
 return c.toDataURL('image/jpeg',.94)
}
