'use strict'
// The subject pass uses full-frame image coordinates. The only clip-specific
// drawings are referenced by id from that clip's own review, never by frame alone.
let draftOnly=false, splitPaper=false, drawTrails=false
function sketchAt(q,f){
 const p=q?.plan
 if(!p||f<q.start||f>q.end)return false
 if(p.stageRig)return !!p.stageRig.keys[f-p.stageRig.first]
 if(p.handRig)return !!p.handRig.keys[f-p.handRig.first]
 if(p.keysByFrame?.[f]?.strokes?.length)return true
 if(p.block)return !!p.block.keys[f-p.block.first]
 if(p.sheets)return !!p.sheets[f]
 return !!(p.sketch?.strokes?.length||p.sketch?.note||p.sketch?.why)&&f===q.frame
}
const hasRough=q=>!!(q?.plan?.sheets||q?.plan?.stageRig||q?.plan?.handRig||q?.plan?.keysByFrame||q?.plan?.block||q?.plan?.sketch?.strokes?.length||q?.plan?.sketch?.note||q?.plan?.sketch?.why)
const isStudyProp=q=>!!q?.plan?.block
const hasTrail=q=>isStudyProp(q)||q?.plan?.track||q?.plan?.sketch?.strokes?.some(z=>z.role==='trail')
const onlyArc=q=>!!q?.plan?.sketch?.strokes?.length&&q.plan.sketch.strokes.every(s=>s.role==='trail')
const onlyWords=q=>!!q?.plan?.sketch&&!q.plan.sketch.strokes?.length
const usingArc=q=>!!hasTrail(q)&&(!q.plan.keysByFrame||frame===q.frame)&&(drawTrails||onlyArc(q))
const onPaper=()=>mode==='split'?splitPaper:draftOnly
function roughControls(q,shown){
 const k=shown&&sketchAt(q,frame)
 $('editWriting').hidden=!k&&!(shown&&q?.plan?.focus==='pause')
 $('isolate').hidden=!k||onlyWords(q)
 $('showArc').hidden=!k||!hasTrail(q)||onlyArc(q)||!!(q.plan.keysByFrame&&frame!==q.frame)
 if(!k)return
 const paper=onPaper()
 $('isolate').textContent=paper?'叠回原片':'只看草图'
 $('isolate').classList.toggle('on',paper)
 $('showArc').textContent=drawTrails?'看姿势':'看轨迹'
 $('showArc').classList.toggle('on',drawTrails)
 $('showArc').setAttribute('aria-pressed',String(drawTrails))
 const alphaOnly=!isStudyProp(q)&&!q.plan.stageRig
 $('guideRange').max=alphaOnly?100:150
 $('guideRange').disabled=false
 $('guideRange').value=alphaOnly?(q.draftOpacity??100):(q.strength??100)
 $('guideRange').title=alphaOnly?'草图浓度':q.plan.stageRig?'整组试调幅度，0% 对应原片近似落点':'试调幅度（0% 为原始位置）'
 $('guideValue').textContent=(alphaOnly?'浓度 ':q.plan.stageRig?'整组 ':'试调 ')+$('guideRange').value+'%'
 const p=q.plan
 $('guideHint').textContent=showingRaw?'原片 · 松开恢复':usingArc(q)?(p.sketch?'橙线为建议运动轨迹':'白虚线为原轨迹 · 橙线为建议轨迹 · 每点一帧'):(p.sketch?.subject||p.subject||'主体')+'  /  '+(p.label||'建议姿势')
 $('guideHint').title=$('guideHint').textContent+' · 画改模式下可分别拖动文字和动势线'
}
window.addEventListener('DOMContentLoaded',()=>{
 click('isolate',()=>{if(mode==='split')splitPaper=!splitPaper;else draftOnly=!draftOnly;guideUpdate();paint()})
 click('showArc',()=>{drawTrails=!drawTrails;guideUpdate();paint()})
})
function smoothDraft(list){
 const path=new Path2D(); if(!list?.length)return path
 path.moveTo(...list[0])
 for(let i=1;i<list.length;i++){
  const a=list[i-2]||list[i-1],b=list[i-1],c=list[i],d=list[i+1]||c
  path.bezierCurveTo(b[0]+(c[0]-a[0])*.12,b[1]+(c[1]-a[1])*.12,c[0]-(d[0]-b[0])*.12,c[1]-(d[1]-b[1])*.12,c[0],c[1])
 }
 return path
}
function roughModel(p,w,h){
 const res={paths:[]}
 for(const item of p.sketch.strokes||[]){
  const pts=item.points.map(([x,y])=>[x*w,y*h])
  if(item.role==='trail'){res.arc=pts;continue}
  const path=smoothDraft(pts)
  const closed=item.role==='outline'&&pts.length>=4&&Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<2
  if(closed)path.closePath()
  res.paths.push({path,pts,role:item.role,open:!closed})
 }
 return res
}
function poseDrawing(q,f,w,h){
 const p=q.plan
 if(p.stageRig)return wholePose(q,f)
 if(p.handRig)return gatherHand(p.handRig,f)
 if(f!==q.frame&&p.keysByFrame?.[f])return roughModel({sketch:p.keysByFrame[f]},w,h)
 if(p.block)return draftBlock(p.block,f,gain(q))
 if(p.sheets)return {paths:p.sheets[f],...p.track,idx:p.track?f-p.track.first:undefined}
 return roughModel(p,w,h)
}
// As in a draw-over review, one layer answers one question. Pose lines remain
// open. Motion paths only appear when the reviewer explicitly asks for spacing.
const noteFont='"LXGW WenKai","Kaiti SC","STKaiti",sans-serif'
const writingFonts=new Map()
let memoHit=null
function preloadWriting(text){
 if(!text||!document.fonts)return Promise.resolve()
 if(!writingFonts.has(text)){
  const task=document.fonts.load('36px '+noteFont,text).catch(()=>[]).then(()=>{
   if(m&&!playing)requestAnimationFrame(()=>paint())
  })
  writingFonts.set(text,task)
 }
 return writingFonts.get(text)
}
function noteKey(arc){return arc?'arcNote':'poseNote'}
function labelAt(q,arc,f){
 const key=noteKey(arc)
 return q[key]||q.lettering?.[q.frame]?.[key]||Object.values(q.lettering||{}).find(row=>row[key])?.[key]
}
function setLabel(q,arc,f,value){
 q[noteKey(arc)]=value
 return value
}
function sideText(q,arc=false,f=q.frame){
 const p=q?.plan||{},sk=p.sketch||p
 const own=labelAt(q,arc,f)
 if(own)return [own.title,own.reason]
 if(arc&&p.arcText)return p.arcText
 if(p.focus==='pause'){
  const n=Math.round(gain(q)*p.offset)
  return [n?'入画'+(n<0?'提前 ':'延后 ')+Math.abs(n)+' 帧':'保持入画时机',p.why]
 }
 return [sk.note||p.label||'',sk.why||'']
}
function brush(ctx,path,color,width,shadow=true){
 ctx.save()
 ctx.lineCap='round';ctx.lineJoin='round'
 ctx.strokeStyle=color;ctx.lineWidth=width
 if(shadow){ctx.shadowColor='#211306a0';ctx.shadowOffsetY=.8;ctx.shadowBlur=1.9}
 ctx.stroke(path);ctx.restore()
}
function gesturePass(ctx,d,paper,arc,small,weight){
 const ink=paper?'#c95808':'#ff9519'
 ctx.save();ctx.lineCap=ctx.lineJoin='round'
 ctx.translate(d.dx||0,d.dy||0)
 if(arc&&d.arc){
  const start=d.idx==null?0:Math.max(0,d.idx-2)
  const path=(list,color,selected)=>{
   if(!list||list.length<2)return
   const pts=d.idx==null?list:list.slice(start,d.idx+3)
   ctx.save()
   if(!selected)ctx.setLineDash([9,8])
   drawInk(ctx,smoothDraft(pts),color,selected?4.8:2.7,selected?'trail':'original',pts)
   ctx.restore()
   for(const [i,point] of pts.entries()){
    const isHere=i+start===d.idx
    ctx.beginPath();ctx.arc(...point,isHere?8.4:4.8,0,Math.PI*2)
    ctx.lineWidth=2;ctx.strokeStyle=paper?'#fff7ed':'#231104'
    ctx.fillStyle=color;ctx.fill();ctx.stroke()
   }
   if(selected&&Math.hypot(...pts.at(-1).map((v,j)=>v-pts.at(-2)[j]))>28)
    pointer(ctx,moved(pts.at(-2),pts.at(-1),.78),pts.at(-1),ink,3.3)
  }
  if(!paper)path(d.before,'#fff4dc',false)
  path(d.arc,ink,true)
 }else{
  ctx.save();if(d.move)ctx.translate(...d.move)
  const old=d.paths.some(e=>e.role==='outline')
  const strokes=old?d.paths.filter(e=>['gesture','outline'].includes(e.role)).slice(0,4):d.paths
  for(const ent of strokes){
   if(ent.role==='shade')continue
   const path=ent.path||new Path2D(ent.d)
   const lw=(ent.width||(ent.role==='gesture'?6.1:4.65))*(small?1.55:1)*weight
   drawInk(ctx,path,ink,lw,ent.role,ent.d||ent.pts,ent.warp)
  }
  ctx.restore()
 }
 ctx.restore()
}
// Full-segment placement. Work in the same 1322-unit space as gesturePass,
// including motion offsets and the camera gate. Only offscreen vector shapes
// go into this mask, never samples from the footage or from another clip.
const captionLayouts=new WeakMap()
function captionMask(q,box,arc){
 const W=1322,H=W*m.height/m.width,[l,t,r,b]=box,w=r-l,h=b-t
 const unit=Math.max(w,h)/232
 const canvas=document.createElement('canvas')
 const nx=canvas.width=Math.ceil(w/unit),ny=canvas.height=Math.ceil(h/unit)
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.scale(1/unit,1/unit);c.translate(-l,-t)
 c.lineJoin=c.lineCap='round'
 c.lineWidth=14
 // Slightly oversize the stroke to include the variable-width nib, the
 // underline's clearance, and the path ends at a sharp reversal.
 function stroke(d){
  const path=d.path||new Path2D(d.d)
  c.lineWidth=Math.max(14,(d.width||d.w||5)*2.2)
  c.stroke(path)
  if(d.role==='outline'||/z\s*$/i.test(d.d||''))c.fill(path)
 }
 function trail(pts,width){
  if(!pts?.length)return
  c.lineWidth=width;c.stroke(smoothDraft(pts))
  for(const p of pts){c.beginPath();c.arc(...p,width/2,0,Math.PI*2);c.fill()}
 }
 for(let i=q.start;i<=q.end;i++){
  if(!sketchAt(q,i))continue
  const d=positionedDrawing(q,i,W,H)
  c.save()
  c.translate(d.dx||0,d.dy||0)
  if(arc&&d.arc){
   const start=d.idx==null?0:Math.max(0,d.idx-2),end=d.idx==null?d.arc.length:d.idx+3
   for(const pts of [d.before,d.arc])trail(pts?.slice(start,end),25)
  }else{
   if(d.move)c.translate(...d.move)
   // Include the interior of the hand and the articulated volumes, since
   // the same caption also accompanies the shaded preview and split view.
   for(const part of d.parts||[])if(part.shade)c.fill(new Path2D(part.d))
   for(const group of d.objects||[]){
    c.save()
    const a=group.mat
    c.transform(a.a,a.b,a.c,a.d,a.e,a.f)
    for(const mark of group.marks){
     if(mark.w)stroke(mark)
     else if(mark.shade)c.fill(new Path2D(mark.d))
    }
    c.restore()
   }
   for(const path of d.paths||[])if(path.role!=='shade')stroke(path)
  }
  c.restore()
 }
 // Keep graph legends clear even when a timing issue has no contour.
 if(q.plan.focus==='pause'){
  c.fillRect(l+26,t+34,236,64)
  c.fillRect(l+32,b-146,w-64,124)
 }
 // A summed-area table prices every possible two-line rectangle in O(1).
 const pixels=c.getImageData(0,0,nx,ny).data
 const stride=nx+1,area=new Uint32Array(stride*(ny+1))
 for(let y=0;y<ny;y++){
  let row=0
  for(let x=0;x<nx;x++){
   if(pixels[(y*nx+x)*4+3])row++
   const i=(y+1)*stride+x+1
   area[i]=area[i-stride]+row
  }
 }
 return (x,y,X,Y)=>{
  const i=clamp(Math.floor((x-l)/unit),0,nx),j=clamp(Math.floor((y-t)/unit),0,ny)*stride
  const k=clamp(Math.ceil((X-l)/unit),0,nx),v=clamp(Math.ceil((Y-t)/unit),0,ny)*stride
  return area[v+k]-area[v+i]-area[j+k]+area[j+i]
 }
}
function wordPos(q,box,ww,hh,arc,f){
 const [l,t,r,b]=box,w=r-l,h=b-t
 const own=labelAt(q,arc,f),fixed=own?.place
 const seed=fixed||q.plan.place||[.64,.54]
 const ax=!fixed&&q.plan.stageRig?Math.max(seed[0],.655):seed[0]
 const start=[l+ax*w,t+seed[1]*h]
 // A drag is an explicit override. Shipped placements are preferences only.
 if(fixed||!document.createElement){
  const scale=fixed?clamp(own.size??1,.58,1):1
  return [clamp(start[0],l+w*.025,r-ww*scale-w*.025),clamp(start[1],t+(hh*.04+ww*.042)*scale,b-hh*scale-h*.04),scale]
 }
 const key=[box,ww,hh,arc,q.start,q.end,q.frame,q.strength,JSON.stringify(q.draftShift)].join('|')
 const prev=captionLayouts.get(q)
 if(prev?.key===key&&prev.plan===q.plan)return prev.result
 const count=captionMask(q,box,arc)
 const safe=[l+.352*w,t+.28*h,l+.648*w,t+.72*h]
 const pad=Math.min(w,h)*.018
 let best=Infinity,result
 // Check the entire rotated text, its second baseline and the underline.
 // Prefer a common unobstructed slot before reducing lettering in tight shots.
 for(const scale of [1,.93,.86,.79,.72,.65,.58]){
  const a=ww*scale,d=hh*scale,top=d*.04+a*.042,right=a+d*.045
  const xmin=l+w*.028,xmax=r-right-w*.028
  const ymin=t+h*.14+top,ymax=b-d-h*.145
  const cols=Math.max(1,Math.ceil((xmax-xmin)*150/w)),rows=Math.max(1,Math.ceil((ymax-ymin)*85/h))
  for(let j=0;j<=rows;j++){
   const y=ymin+(ymax-ymin)*j/rows
   for(let i=0;i<=cols;i++){
    const x=xmin+(xmax-xmin)*i/cols
    const x0=x-pad,y0=y-top-pad,x1=x+right+pad,y1=y+d+pad
    // Two diagonal corners can be empty even when the rectangular
    // envelope grazes a stroke. Use the actual tilt in tight spaces.
    let ink=count(x0,y0,x1,y1)
    if(ink&&ink<85&&scale<1){
     ink=0
     for(let k=0;k<4;k++){
      const A=x+right*k/4,B=A+right/4
      ink+=count(A-pad,y-d*.04-(B-x)*.042-pad,B+pad,y+d-(A-x)*.041+pad)
     }
    }
    const middle=Math.max(0,Math.min(x1,safe[2])-Math.max(x0,safe[0]))*Math.max(0,Math.min(y1,safe[3])-Math.max(y0,safe[1]))
    const near=ink?0:count(x0-pad,y0-pad,x1+pad,y1+pad)
    const cost=ink*10/(scale*scale)+middle/(a*d)*3+(1-scale)*1.25+
     Math.hypot((start[0]-x)/w,(start[1]-y)/h)*.3+Math.min(1,near/12)*.055
    if(cost<best){best=cost;result=[x,y,scale]}
   }
  }
  if(best<(1-scale+.07)*1.25)break
 }
 captionLayouts.set(q,{key,plan:q.plan,result})
 return result
}
function writeBeside(ctx,q,f,box,paper,arc,remember=false){
 const own=labelAt(q,arc,f)
 if(own?.hide)return
 const words=sideText(q,arc,f).map(s=>String(s||'').trim().slice(0,16)).filter(Boolean)
 if(!words.length)return
 preloadWriting(words.join(''))
 const [l,t,r,b]=box,w=r-l,h=b-t
 const count=Math.max(5,words[0].length,(words[1]?.length||0)*.83)
 // Longer pose notes must not cover the center of the first-person study.
 // Respect manual placement and keep a single type size across the segment.
 const width=q.plan.stageRig ? .30 : .49
 let size=Math.min(w*.0405,h*.093,w*width/count)
 let ww=size*count,hh=size*(words.length===2?2.45:1.27)
 const [x,y,scale]=wordPos(q,box,ww,hh,arc,f)
 size*=scale;ww*=scale;hh*=scale
 if(remember)memoHit={q,arc,x,y,scale,w:ww,h:hh,box}
 ctx.save();ctx.translate(x,y);ctx.rotate(-.041);ctx.lineCap=ctx.lineJoin='round'
 const ink=paper?'#b74d0e':'#ff9b22'
 ctx.fillStyle=ink;ctx.strokeStyle=ink;ctx.textBaseline='middle'
 if(!paper){ctx.shadowColor='#180c00ce';ctx.shadowBlur=3;ctx.shadowOffsetY=.9}
 for(let j=0;j<words.length;j++){
  const s=size*(j?.815:1),text=words[j]
  ctx.font='400 '+s+'px '+noteFont
  ctx.lineWidth=s*(j?.022:.039)
  const xx=j?size*.08:0, yy=(j?1.98:.5)*size
  ctx.strokeText(text,xx,yy);ctx.fillText(text,xx,yy)
  if(j===0){
   const length=Math.min(ww,ctx.measureText(text).width)
   ctx.lineWidth=size*.058
   ctx.beginPath();ctx.moveTo(-size*.03,size*1.14)
   ctx.quadraticCurveTo(length*.44,size*1.02,length*.9,size*1.12);ctx.stroke()

  }
 }
 ctx.restore()
}
function positionedDrawing(q,f,w,h){
 const d=poseDrawing(q,f,w,h)
 if(q.draftShift){
  d.move=q.draftShift[f]
  if(d.arc)d.arc=d.arc.map((v,i)=>{
   const offset=q.draftShift[d.idx==null?f:f+i-d.idx]
   return offset?v.map((a,k)=>a+offset[k]):v
  })
 }
 return d
}
function renderSketch(ctx,q,f,box,paper,print=false,thumb=false){
 const [l,t,r,b]=box
 const d=positionedDrawing(q,f,1322,1322*m.height/m.width)
 ctx.save()
 const opacity=print||isStudyProp(q)||q.plan.stageRig?1:(q.draftOpacity??100)/100
 if(paper){ctx.fillStyle='#f4f2ec';ctx.fillRect(l,t,r-l,b-t)}
 const arc=!!d.arc&&(onlyArc(q)||(!thumb&&drawTrails&&!print))
 ctx.globalAlpha*=opacity
 if(d.objects)stageDraw(ctx,d,paper?'paper':'draw',thumb)
 else gesturePass(ctx,d,paper,arc,thumb,clamp((r-l)/1017,.8,1.15))
 if(!thumb)writeBeside(ctx,q,f,box,paper,arc,!print&&ctx.canvas===$('ink'))
 ctx.restore()
}
function onNote(point,q){
 const hit=memoHit,x=point[0]*1322,y=point[1]*1322*m.height/m.width
 return hit&&hit.q===q&&x>=hit.x-8&&x<=hit.x+hit.w+8&&y>=hit.y-10&&y<=hit.y+hit.h+6
}
function beginNote(q,p){
 const {x,y,box:[l,t,r,b],arc}=memoHit
 const [title,reason]=sideText(q,arc,frame)
 const target=setLabel(q,arc,frame,{title,reason,size:memoHit.scale,place:labelAt(q,arc,frame)?.place})
 drag={kind:'note',p,target,x:(x-l)/(r-l),y:(y-t)/(b-t),w:(r-l)/1322,h:(b-t)*m.width/(1322*m.height)}
}
function editWriting(){
 const q=currentGuide()
 if(!q?.plan)return
 stop();ink()
 const arc=usingArc(q),prev=labelAt(q,arc,frame)
 const [a,b]=sideText(q,arc,frame)
 modal((q.start===q.end?F(frame):F(q.start)+' – '+F(q.end))+(arc?'　轨迹旁注':'　画面旁注'),'<form><label>调整部位与改法<input name="title" maxlength="15" placeholder="错开肩肘启动时机" value="'+esc(a)+'"></label><label>动作意图或保留项<input name="reason" maxlength="15" placeholder="明确发力顺序" value="'+esc(b)+'"></label><label class="row"><input type="checkbox" name="hide" '+(prev?.hide?'checked':'')+'>隐藏这条旁注</label><p>整段共用一个位置，每行最多 15 字。自动避开图示，拖动可指定位置。</p>'+(prev?.place?'<label class="row"><input type="checkbox" name="auto">恢复自动避让</label>':'')+action('应用')+'</form>')
 accept(d=>{
  const val=Object.fromEntries(d)
  setLabel(q,arc,frame,{...prev,place:val.auto?undefined:prev?.place,title:val.title.trim(),reason:val.reason.trim(),hide:!!val.hide})
  store();dialog.close();update()
 })
}
window.addEventListener('DOMContentLoaded',()=>click('editWriting',editWriting))
// Three landmarks on the same rigid visual mass define its screen-space
// basis. Apply the proposed rotation and translation to the entire drawing.
function draftBlock(block,f,strength){
 const {keys,first,source,tilt,shift,origin}=block,idx=f-first
 const basis=(a,b,c)=>new DOMMatrix([b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]])
 function points(i,u){
  const [ax,ay,x,y,cx,cy,weight]=keys[i],k=u*weight
  const theta=tilt*Math.PI/180*k,c=Math.cos(theta),s=Math.sin(theta)
  const [sx,sy]=block.tweak?.[i+first]||[0,0]
  const rot=(X,Y)=>[cx+(X-cx)*c-(Y-cy)*s+shift[0]*k+sx*u,cy+(X-cx)*s+(Y-cy)*c+shift[1]*k+sy*u]
  return [rot(ax,ay),rot(x,y),rot(cx,cy)]
 }
 const warp=basis(...points(idx,strength)).multiply(basis(...points(source,0)).inverse())
 const paths=block.paths.map(({role,d})=>{
  const path=new Path2D()
  path.addPath(new Path2D(d),warp)
  return {role,path,d,warp}
 })
 return {paths,arc:keys.map((_,i)=>points(i,strength)[1]),before:keys.map(row=>row.slice(2,4)),idx,dx:origin[0],dy:origin[1]}
}

function roughThumb(q,f,canvas){
 const w=1322,h=w*m.height/m.width
 const g=m.camera?.gate||[0,0,1,1]
 const box=[w*g[0],h*g[1],w*g[2],h*g[3]]
 const [a,b,c,d]=q.plan.crop||g
 canvas.width=480;canvas.height=Math.round(480*(d-b)*h/((c-a)*w))
 const ctx=canvas.getContext('2d')
 ctx.scale(canvas.width/((c-a)*w),canvas.height/((d-b)*h))
 ctx.translate(-w*a,-h*b)
 ctx.fillStyle='#f4f2ec';ctx.fillRect(a*w,b*h,w*(c-a),h*(d-b))
 renderSketch(ctx,q,f,box,true,true,true)
}
function roughThumbs(){
 if(!active||!hasRough(active))return
 for(const el of $$('.card.active canvas[data-draft]'))roughThumb(active,+el.dataset.draft,el)
}
function sketchStrip(q){
 return '<div class="evidence rough">'+(q.plan.stageRig?.hero||[q.frame-1,q.frame,q.frame+1]).filter(f=>sketchAt(q,f)).map(f=>'<button class="'+(f===q.frame?'hero':'')+'" title="查看 '+F(f)+' 姿势画改" data-still="'+f+'"><canvas data-draft="'+f+'"></canvas><b>'+F(f)+'</b></button>').join('')+'</div>'
}

// A short, cropped spacing study for offline reviews. Use the same drawing,
// manual offsets and frame window as the paused player.
async function spacingStudy(q){
 const f=q.frame
 if(!hasTrail(q)||onlyArc(q)||!sketchAt(q,f))return null
 const W=1322,H=W*m.height/m.width,d=positionedDrawing(q,f,W,H)
 if(!d.arc?.length)return null
 const lo=d.idx==null?0:Math.max(0,d.idx-2),hi=d.idx==null?d.arc.length:Math.min(d.arc.length,d.idx+3)
 const points=d.arc.slice(lo,hi).concat((d.before||[]).slice(lo,hi))
 const xs=points.map(a=>a[0]+(d.dx||0)),ys=points.map(a=>a[1]+(d.dy||0))
 const [l,t,r,b]=visibleRect().map((v,i)=>v*(i%2?H:W))
 const width=Math.min(r-l,(b-t)*2.55,Math.max(260,Math.max(...xs)-Math.min(...xs)+88,(Math.max(...ys)-Math.min(...ys)+62)*2.55))
 const height=width/2.55
 const x=clamp((Math.max(...xs)+Math.min(...xs)-width)/2,l,r-width)
 const y=clamp((Math.max(...ys)+Math.min(...ys)-height)/2,t,b-height)
 const c=document.createElement('canvas')
 c.width=812;c.height=318
 const ctx=c.getContext('2d')
 ctx.scale(c.width/width,c.height/height);ctx.translate(-x,-y)
 ctx.drawImage(await getImage(f),0,0,W,H)
 gesturePass(ctx,d,false,true,false,1)
 const title=labelAt(q,true,f)?.hide?'':sideText(q,true,f).filter(Boolean).join('，')
 const period=d.idx==null?'建议运动轨迹':F(f+lo-d.idx)+' – '+F(f+hi-1-d.idx)+'　运动轨迹与帧间距'
 const legend=d.before?'白虚线为原轨迹，橙线为建议轨迹。每点一帧，放大点标记 '+F(f)+'。':'橙线为建议运动轨迹。'
 return {img:c.toDataURL('image/jpeg',.96),title,period,legend}
}
