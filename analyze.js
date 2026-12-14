/* Browser-only screening. Image coordinates and frame measurements, never rig data. */
;(()=>{
'use strict'
const workerURL=new URL('pose/worker.js',document.currentScript?.src||document.baseURI)
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
const center=(x,y)=>[(x[0]+y[0])/2,(x[1]+y[1])/2]
const dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const offset=(p,x,y)=>[p[0]+x,p[1]+y]
const median=v=>v.length?[...v].sort((a,b)=>a-b)[Math.floor(v.length/2)]:0
const mean=v=>v.reduce((a,b)=>a+b,0)/(v.length||1)
const maxIndex=v=>v.indexOf(Math.max(...v))
const frameName=i=>'F'+String(i).padStart(3,'0')
const range=(a,b)=>a===b?frameName(a):frameName(a)+'–'+frameName(b)
const jointName=j=>j>=15?'脚踝':j>=13?'膝部':j>=9?'手腕':'肘部'
const parent=j=>j-2
const cameraOnly=/FPP|第一人称|特写/i
function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d',{willReadFrequently:true})
}
function pixelDifference(a,b,skip=1){
 let s=0
 for(let i=0;i<a.length;i+=skip)s+=Math.abs(a[i]-b[i])
 return s/Math.ceil(a.length/skip)
}
function contains(rect,[x,y]){
 return x>=rect[0]&&x<=rect[0]+rect[2]&&y>=rect[1]&&y<=rect[1]+rect[3]
}
function gray(ctx,img,rect){
 const {width:w,height:h}=ctx.canvas
 const [x,y,c,d]=rect
 ctx.drawImage(img,x*img.width,y*img.height,c*img.width,d*img.height,0,0,w,h)
 const rgba=ctx.getImageData(0,0,w,h).data
 const flat=new Uint8Array(w*h)
 for(let i=0,j=0;i<flat.length;i++,j+=4)flat[i]=(rgba[j]*76+rgba[j+1]*150+rgba[j+2]*30)>>8
 return flat
}
// A worker per review isolates tensor memory and frees it even after cancellation or exceptions.
function modelWorker(){
 const worker=new Worker(workerURL)
 return {
  send(payload){
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('姿态模型未响应')),payload==='init'?45000:12000)
    worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message))}
    worker.onmessage=e=>{
     clearTimeout(timer)
     if(e.data?.error)reject(Error(e.data.error))
     else resolve(e.data)
    }
    worker.postMessage(payload,payload==='init'?[]:[payload])
   })
  },
  close(){worker.terminate()}
 }
}
async function pose(ctx,worker,img,box){
 const [x,y,len]=box,r=192/len
 ctx.fillStyle='black';ctx.fillRect(0,0,192,192)
 ctx.drawImage(img,-x*r,-y*r,img.width*r,img.height*r)
 const prediction=await worker.send(ctx.getImageData(0,0,192,192).data.buffer)
 if(!Array.isArray(prediction)||prediction.length!==51)throw Error('模型输出不兼容')
 const points=[]
 for(let i=0;i<51;i+=3){
  const px=x+len*prediction[i+1],py=y+len*prediction[i]
  const score=px>0&&py>0&&px<img.width&&py<img.height?prediction[i+2]:0
  points.push([px,py,score])
 }
 if(Math.min(...[5,6,11,12].map(j=>points[j][2]))<.29||points.filter(p=>p[2]>.4).length<6)return null
 const hip=center(points[11],points[12]),shoulder=center(points[5],points[6])
 const size=dist(hip,shoulder)
 if(size<Math.min(img.width,img.height)*.059||size>Math.min(img.width,img.height)*.83)return null
 return {points,hip,shoulder,size}
}
const minimumCrop=(w,h)=>Math.min(w,h)*.78
function personBox(person,w,h){
 const full=Math.max(w,h)
 if(!person)return [(w-full)/2,(h-full)/2,full]
 const c=center(person.hip,person.shoulder)
 const len=Math.min(full,Math.max(person.size*5.3,minimumCrop(w,h),
     ...person.points.filter(p=>p[2]>.33).map(p=>Math.max(Math.abs(p[0]-c[0]),Math.abs(p[1]-c[1]))*2.3)))
 return [clamp(c[0]-len/2,Math.min(0,w-len),Math.max(0,w-len)),
         clamp(c[1]-len/2,Math.min(0,h-len),Math.max(0,h-len)),len]
}
function groups(flags){
 const result=[]
 for(let i=0;i<flags.length;i++){
  if(!flags[i])continue
  let j=i
  while(flags[j+1])j++
  result.push([i,j]);i=j
 }
 return result
}
// Recurrence must be visible across many independent image pairs. Repeated snapshots
// of an idle screen and a coincidental match at a single key pose are not cycles.
function repetition(rows,fps){
 const n=rows.length
 if(n<14)return null
 const activity=median(rows.slice(1).map(r=>r.delta))
 if(activity<.32)return null
 let best=null
 for(let lag=Math.max(6,Math.round(.23*fps));lag<=Math.min(180,Math.floor(n*.59));lag++){
  const gap=[]
  for(let i=0;i<n-lag;i+=Math.max(1,Math.floor((n-lag)/44)))gap.push(pixelDifference(rows[i].gray,rows[i+lag].gray,11))
  const m=median(gap)
  if(m>activity*.32||gap.filter(x=>x<activity*.45).length<gap.length*.7)continue
  if(!best||m<best.m*.66)best={lag,m,activity}
 }
 if(best)best.errors=rows.slice(best.lag).map((r,i)=>pixelDifference(rows[i].gray,r.gray))
 return best
}
function stageEvidence(rows,fps){
 if(rows.length<14||rows.length/fps<.4)return null
 const joints=[7,8,9,10,13,14,15,16]
 // Use two-frame displacements relative to the hip midpoint. Single-frame
 // noise cannot qualify without a second independent, differently timed arc.
 for(let i=0;i<=rows.length-11;i++){
  const seq=rows.slice(i,i+11)
  if(seq.some((r,k)=>!r.pose||(k&&r.delta<.24)))continue
  const phases=[]
  for(const j of joints){
   if(seq.some(r=>r.pose.points[j][2]<.35))continue
   const pos=seq.map(({pose:p})=>[(p.points[j][0]-p.hip[0])/p.size,(p.points[j][1]-p.hip[1])/p.size])
   const moves=pos.slice(2).map((v,k)=>offset(v,-pos[k][0],-pos[k][1]))
   const speed=moves.map(v=>dist(v,[0,0]))
   if(Math.min(...speed)<.03||Math.max(...speed)>.85||Math.max(...speed)<.20||Math.max(...speed)<Math.min(...speed)*2)continue
   if(moves.slice(1).filter((v,k)=>v[0]*moves[k][0]+v[1]*moves[k][1]>0).length<7)continue
   const at=maxIndex(speed)+2
   phases.push({j,at})
  }
  for(const a of phases)for(const b of phases){
   if(jointName(a.j)===jointName(b.j)||Math.abs(a.at-b.at)<2)continue
   return {stage:'animation',confidence:'中',reason:range(seq[0].f,seq.at(-1).f)+' '+jointName(a.j)+'与'+jointName(b.j)+'相对胯部连续运动，跨两帧位移峰值分别在'+frameName(seq[a.at].f)+'、'+frameName(seq[b.at].f)+'。带插值的粗排也可能如此。'}
  }
 }
 return null
}
function review({rows,opts,w,h,roi,region,fps,failed,scanned,recognized}){
 const issues=[]
 const norm=p=>[clamp(p[0]/w),clamp(p[1]/h)]
 const inArea=p=>contains(roi,norm(p))
 const production=stageEvidence(rows,fps)
 const stage=(production&&opts.resolveStage?.(production))||opts.stage||'unknown'
 const early=!['animation','polish'].includes(stage)
 const activity=rows.slice(1).map(r=>r.delta)
 const reference=median(activity.filter(x=>x>.13))
 const period=repetition(rows,fps)
 const anchor=Number.isInteger(opts.frame)?opts.frame:null
 const prefix=region?'选框内':'整幅'
 const first=rows[0].f,last=rows.at(-1).f
 const modeSkip=cameraOnly.test(opts.view||'')||/第一人称|FPP/i.test(opts.brief||'')
 const add=q=>{
  if(anchor!=null&&Math.abs(q.frame-anchor)>Math.max(3,Math.ceil(fps*.3)))return
  if(issues.some(other=>Math.abs(other.frame-q.frame)<Math.max(3,.16*fps)))return
  if(issues.length>=4)return
  issues.push(q)
 }
 // Position corrections use adjacent joint directions and the current limb lengths.
 // A similar pose in another cycle is evidence only, not a drawing template.
 function limbIssue(a,b,j,offsetLag=0){
  const previous=rows[a-1].pose,after=rows[b+1].pose
  const joint=jointName(j),prox=parent(j),base=parent(prox)
  const key=rows[a],focus=key.pose.points[j]
  if(!inArea(focus))return
  const rel=p=>offset(p.points[j],-p.points[prox][0],-p.points[prox][1])
  const qa=rel(previous),qb=rel(after)
  const lengths=[dist(qa,[0,0]),dist(qb,[0,0])]
  if(Math.min(...lengths)<key.pose.size*.17||Math.max(...lengths)>key.pose.size*1.26)return
  const goal={}
  for(let i=a-1;i<=b+1;i++){
   const r=rows[i],p=r.pose.points
   const t=(r.time-rows[a-1].time)/(rows[b+1].time-rows[a-1].time)
   const trial=lerp(qa,qb,t)
   const target=offset(p[prox],...trial)
   const end=lerp(p[j],target,.72)
   const stroke=(role,...points)=>({role,points:points.map(norm)})
   const radius=dist(p[prox],end)*.055
   const traces=[]
   if(p[base][2]>.38&&dist(p[base],p[prox])<r.pose.size*1.15)traces.push(stroke('gesture',p[base],p[prox]))
   traces.push(stroke('gesture',p[prox],end))
   const ring=Array.from({length:9},(_,k)=>offset(end,radius*Math.cos(k*Math.PI/4),radius*Math.sin(k*Math.PI/4)))
   traces.push(stroke('detail',...ring))
   goal[r.f]={strokes:traces,end}
  }
  const target=goal[key.f].end
  const dx=target[0]-focus[0],dy=target[1]-focus[1]
  if(dist(focus,target)<key.pose.size*.13||!inArea(target))return
  const direction=(Math.abs(dx)>.65*Math.abs(dy)?dx<0?'左':'右':'')+(Math.abs(dy)>.65*Math.abs(dx)?dy<0?'上':'下':'')
  const proximal=j>=15?'膝部':'肘部'
  const subject=j>=15?'小腿':'前臂'
  const note=joint+'向'+direction+'方调整'
  const why='保留'+proximal+'动势'
  const sketch={subject,note,why,strokes:goal[key.f].strokes}
  const ref=offsetLag?range(rows[a+offsetLag].f,rows[b+offsetLag].f):''
  const delta=Math.round(dist(focus,target)/.72/h*100)
  const observation=frameName(key.f)+' 的'+joint+'投影相对'+proximal+'偏离邻帧趋势约画高的 '+delta+'%。'+
    (ref?'同相位 '+ref+' 未见同等幅度折返，需排除遮挡与估点漂移。':'相邻姿态间出现短促折返，需排除主动停顿与识别漂移。')
  const plan={kind:'pose',label:'调整'+subject+'动势',offset:0,sketch,keysByFrame:{}}
  for(const [f,d] of Object.entries(goal))plan.keysByFrame[f]={strokes:d.strokes}
  add({start:rows[a-1].f,end:rows[b+1].f,frame:key.f,category:'pose',title:early?joint+'姿态与相邻动势不连贯':joint+'轨迹短促折返',
   observation,advice:'如需连贯过渡，试将'+range(key.f,rows[b].f)+' 的'+joint+'向画面'+direction+'方调整，'+why+'和前后的关键姿势。',
   check:'叠看'+range(rows[a-1].f,rows[b+1].f)+'，核对'+subject+'朝向是否连续。若有意强调重音，保留原有折返。',
   confidence:'中',level:offsetLag?'structure':'animation',marks:[{type:'arrow',color:'blue',points:[norm(focus),norm(target)]}],plan})
 }
 // Only propose smoothing when both the measured image and the tracked endpoint
 // corroborate the outlier. Repeated poses with no break in direction are left alone.
 function anomaly(a,b,j){
  const seq=rows.slice(a-1,b+2)
  if(seq.some(r=>!r.pose||r.pose.points[j][2]<.36||r.pose.points[parent(j)][2]<.31))return 0
  const size=median(seq.map(r=>r.pose.size))
  const joints=seq.map(r=>r.pose.points[j])
  const pivots=seq.map(r=>r.pose.points[parent(j)])
  const vectors=joints.map((v,i)=>offset(v,-pivots[i][0],-pivots[i][1]))
  if(dist(vectors[0],vectors.at(-1))>.57*size)return 0
  if(pivots.slice(1).some((p,k)=>dist(p,pivots[k])>.42*size))return 0
  const strength=mean(vectors.slice(1,-1).map((p,k)=>dist(p,lerp(vectors[0],vectors.at(-1),(k+1)/(vectors.length-1)))))/size
  if(strength<.20)return 0
  return strength
 }
 // Compare only a compact image residual in a verified loop. Infer which pass
 // deviates from the adjacent frames using pixels, then independently localize
 // the movement with a confident joint near that residual. No outline copying.
 function residual(a,b,lag){
  const box={x:[],y:[]},err=[0,0]
  for(let k=a;k<=b;k++){
   const [p,q]=[rows[k].gray,rows[k+lag].gray]
   for(let i=0;i<p.length;i++){
    if(Math.abs(p[i]-q[i])<28)continue
    const t=(k+1-a)/(b+2-a)
    for(let m=0;m<2;m++){
     const l=rows[a-1+m*lag].gray[i],r=rows[b+1+m*lag].gray[i]
     err[m]+=Math.abs((m?q:p)[i]-l*(1-t)-r*t)
    }
    box.x.push((roi[0]+roi[2]*((i%112)+.5)/112)*w)
    box.y.push((roi[1]+roi[3]*(Math.floor(i/112)+.5)/64)*h)
   }
  }
  if(box.x.length<12||Math.max(...err)<Math.min(...err)*1.24||Math.max(...err)<box.x.length*32)return
  const pct=(arr,p)=>arr.sort((x,y)=>x-y)[Math.floor(arr.length*p)]
  const x1=pct(box.x,.02),x2=pct(box.x,.98),y1=pct(box.y,.02),y2=pct(box.y,.98)
  if(x2-x1>w*.28||y2-y1>h*.32)return
  const event=err[1]>err[0]?lag:0,compare=event?0:lag
  const i=a+event,e=b+event
  const p=rows[i].pose
  if(!p||!rows[e].pose)return
  const focus=[(x1+x2)/2,(y1+y2)/2]
  const j=[9,10,15,16].filter(j=>{
   const pt=p.points[j]
   return pt[2]>.43&&p.points[j-2][2]>.32&&dist(pt,focus)<p.size*.68&&
    pt[0]>=x1-p.size*.16&&pt[0]<=x2+p.size*.16&&pt[1]>=y1-p.size*.16&&pt[1]<=y2+p.size*.16
  }).sort((j,k)=>p.points[k][2]-p.points[j][2])[0]
  if(!j)return
  // A side-on silhouette can cause left/right swaps. Use the nearest visible
  // chain next to the same elbow or knee, independent of anatomical side.
  const at=t=>{
   const row=rows[t]?.pose
   if(!row)return null
   const candidate=[j,j%2?j+1:j-1].filter(k=>row.points[k][2]>.38&&row.points[k-2][2]>.25&&dist(row.points[k-2],p.points[j-2])<p.size*.37)
    .sort((x,y)=>dist(row.points[x-2],p.points[j-2])-dist(row.points[y-2],p.points[j-2]))[0]
   if(!candidate)return null
   const points=row.points.slice()
   for(let m=0;m<=4;m+=2)points[j-m]=row.points[candidate-m]
   return {...row,points}
  }
  const before=at(i-1)||at(a-1+compare)
  const after=at(e+1)||at(b+1+compare)
  if(!before||!after||dist(before.points[j],after.points[j])>p.size*.65)return
  const original=rows.slice(i-1,e+2).map(r=>r.pose)
  const chosen=[before,...rows.slice(i,e+1).map((_,idx)=>at(i+idx)),after]
  if(chosen.some(t=>!t))return
  try{
   chosen.forEach((t,k)=>{rows[i-1+k].pose=t})
   limbIssue(i,e,j,compare-event)
  }finally{
   original.forEach((t,k)=>{rows[i-1+k].pose=t})
  }
 }
 if(period){
  const {lag,errors,activity}=period
  const floor=median(errors)
  const unusual=errors.map(v=>v>Math.max(.3,activity*.22,floor*3.2))
  for(const [a,b] of groups(unusual)){
   if(a===0||b+1>=errors.length||b-a>=Math.ceil(fps*.14))continue
   let best=null
   for(const j of [9,10,15,16]){
    for(const offset of [lag,0]){
     const x=offset+a,y=offset+b,n=offset===0?lag:-lag
     const ref=rows[x+n].pose,cur=rows[x].pose
     if(!cur||!ref||!inArea(cur.points[j])||ref.points[j][2]<.35)continue
     if(dist(cur.points[j],ref.points[j])<cur.size*.25||dist(cur.points[j-2],ref.points[j-2])>cur.size*.17)continue
     const score=anomaly(x,y,j)
     if(score<.24||score<anomaly(x+n,y+n,j)*1.6)continue
     if(!best||score>best.score)best={x,y,j,n,score}
    }
   }
   if(best)limbIssue(best.x,best.y,best.j,best.n)
   else residual(a,b,lag)
  }
 }
 // Because inference uncertainty is largest near crossed limbs, use this test
 // only for a single, isolated reversal with clean and well separated endpoints.
 if(!early&&!period)for(let a=2;a<rows.length-2;a++){
  if(rows[a].delta<reference*.85||rows[a+1].delta<reference*.85)continue
  for(const j of [9,10,15,16]){
   if(anomaly(a,a,j)<.42)continue
   const group=rows.slice(a-2,a+3)
   if(!group.every(r=>r.pose&&r.pose.points[j][2]>.5&&r.pose.points[j-2][2]>.45&&
      dist(r.pose.points[j],r.pose.points[j%2?j+1:j-1])>.42*r.pose.size))continue
   const jumps=group.slice(1).map((r,i)=>dist(r.pose.points[j],group[i].pose.points[j]))
   if(Math.min(jumps[1],jumps[2])<Math.max(jumps[0],jumps[3])*2.6)continue
   limbIssue(a,a,j)
  }
 }
 // Extended limb approaches to a frame edge can be flagged without claiming
 // physical contact, occlusion or an exact frequency of the underlying rig.
 if(!region){
  for(const j of [9,10,15,16]){
   for(const edge of [0,1]){
    const close=rows.map(r=>{
     const p=r.pose?.points[j]
     if(!p||p[2]<.54||r.pose.points[j-2][2]<.47)return false
     const x=p[0]/w
     return (edge?1-x:x)<.032
    })
    for(const [a,b] of groups(close)){
     if(b-a+1<Math.max(3,Math.ceil(fps*.12)))continue
     const i=Math.floor((a+b)/2),r=rows[i],pt=r.pose.points[j]
     const d=edge?'右':'左',goal=offset(pt,(edge?-1:1)*w*.06,0)
     const side=jointName(j)
     add({start:rows[a].f,end:rows[b].f,frame:r.f,category:'space',title:side+'停留在画框边缘',
      level:'structure',confidence:'中',observation:range(rows[a].f,rows[b].f)+' 的'+side+'估计位置持续贴近画面'+d+'缘，投影边距不足画宽的 4%。',
      advice:'若这段需要读清完整姿势，试将构图向画内调整，保留主体的动势和重音时机。',
      check:'按实际游戏画幅复看，极值姿态应留出清晰的边缘负形。若设计为出画，可保留当前构图。',
      marks:[{type:'arrow',color:'blue',points:[norm(pt),norm(goal)]}]})
    }
   }
  }
 }
 // Multiple regular holds are often intentional, especially in blocking.
 const still=groups(rows.map((r,i)=>i>0&&r.delta<=Math.min(.48,reference*.075)))
 const heldCount=still.reduce((n,[a,b])=>n+b-a+1,0)
 const allowHolds=reference>.36&&heldCount<rows.length*.26&&still.length<=Math.max(2,rows.length/45)
 const intended=/有意停|设计停|刻意停|卡顿是|定格|一拍二|一拍三|阶梯|停顿.{0,6}(保留|不改)|保留.{0,8}停顿/.test(opts.brief||'')
 if(allowHolds&&!intended){
  for(const [l,b] of still){
   const a=l-1
   if(a<1||b+1>=rows.length||b-a<2||rows[a].delta<reference*.45||rows[b+1].delta<reference*.65)continue
   const k=rows[Math.floor((a+b)/2)]
   const span=range(rows[a].f,rows[b].f)
   const ms=Math.round((rows[b].time-rows[a].time)*1000)
   if(ms<25)continue
   const immediatelyActive=rows[b+1].delta>reference*1.3
   const marks=[]
   if(region)marks.push({color:'blue',type:'circle',points:[roi.slice(0,2),[roi[0]+roi[2],roi[1]+roi[3]]]})
   add({start:rows[a-1].f,frame:k.f,end:rows[b+1].f,category:'rhythm',level:'structure',confidence:'中',
    title:prefix+'在运动间短暂停留',marks,
    observation:span+' '+prefix+'连续 '+(b-a+1)+' 帧近似静止，跨度约 '+ms+' 毫秒。'+frameName(rows[b+1].f)+(immediatelyActive?' 的画面变化幅度明显高于本段常态。':' 恢复变化。'),
    advice:early?'核对停留是否对应节奏重音。若只是占位或阶梯保持，可保留当前时值。':'先排除录屏重帧。若源动画无意停顿，保留前后关键姿势和总时长，重新分配过渡帧。',
    check:'原速连播 '+range(rows[a-1].f,rows[b+1].f)+'，确认停留时值与表演意图一致。'})
  }
 }
 issues.sort((a,b)=>a.frame-b.frame)
 const motionPeak=activity.length&&reference>.05?rows[maxIndex(activity)+1]:null
 const poseText=modeSkip?'当前视角只测画面变化，无法判断手指或道具姿态。':
   (failed?'姿态模型未完整运行。':'')+(recognized?'有 '+recognized+' 帧取得可用人体关键点，遮挡时请核实估点。':'未取得稳定人体关键点，仅核对帧间变化。')
 const intro=range(first,last)+' '+prefix+(!activity.length?'仅有单帧，无法核对时间变化。':
  motionPeak?'画面变化峰值在 '+frameName(motionPeak.f)+'，可能包含机位、剪辑或特效影响。':'变化不足以定位运动重音。')
 const findings=issues.length?'找到 '+issues.length+' 处待复核位置。':'当前测量未定位到明确修改项，表演意图仍需人工复核。'
 const summary=intro+(period?'可见约 '+period.lag+' 帧的重复节拍。':'')+poseText+findings
 return {summary,issues,framesSeen:rows.length,detailFrames:rows.length,reviewRanges:[[first,last]],
    reviewStart:first,reviewEnd:last,poseScanned:scanned,poseFrames:recognized,
    ...(production?{production}:{}),...(region?{verdict:'证据不足'}:{}),
    model:(scanned?'MoveNet Lightning · ':'')+'本地帧差测量'}
}
// A compressed duplicate can change a detector's crop slightly from one
// cycle to the next. Recheck compact repeat anomalies with the same square
// crop across both occurrences, preserving the original confidence gates.
async function refineLoop({rows,w,h,fps},input,worker,getFrame){
 const period=repetition(rows,fps)
 if(!period)return null
 const {lag,errors,activity}=period
 const threshold=Math.max(.3,activity*.22,median(errors)*3.2)
 const probe=new Set()
 for(const [a,b] of groups(errors.map(v=>v>threshold))){
  if(a===0||b+1>=errors.length||b-a>=Math.ceil(fps*.14))continue
  if(probe.size+2*(b+3-a)>48)break
  for(let i=a-1;i<=b+1;i++){probe.add(i);probe.add(i+lag)}
 }
 if(!probe.size)return null
 const people=[...probe].map(i=>rows[i].pose).filter(Boolean)
 if(people.length<3)return null
 // Use the tracker’s existing minimum crop. Otherwise the frame dimensions
 // dominate the torso estimate and shrink the very endpoints being checked.
 const side=Math.min(Math.max(w,h),Math.ceil(Math.max(minimumCrop(w,h),median(people.map(p=>p.size))*4.4)/32)*32)
 const mid=[w/2,h/2],c=mid.map((v,k)=>{
  const coord=median(people.map(p=>center(p.hip,p.shoulder)[k]))
  return Math.abs(coord-v)<side*.12?v:coord
 })
 const box=[c[0]-side/2,c[1]-side/2,side],adjusted=rows.slice()
 for(const i of probe){
  const img=new Image()
  img.src=await getFrame(rows[i].f)
  await img.decode()
  const found=await pose(input,worker,img,box)
  if(found)adjusted[i]={...rows[i],pose:found}
 }
 return {rows:adjusted,count:probe.size}
}
window.publicAnalyze=async function(meta,opts={},getFrame,progress=()=>{}){
 const start=Number(opts.start??0),end=Number(opts.end??meta.count-1)
 const count=end-start+1
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>=meta.count||count<1||count>1200)
  throw Error('请在视频内选择 1 到 1200 帧。')
 const region=Array.isArray(opts.rect)&&opts.rect.length===4
 const roi=region?opts.rect:[0,0,1,1]
 if(!roi.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||roi[2]<=0||roi[3]<=0||roi[0]+roi[2]>1.001||roi[1]+roi[3]>1.001)
  throw Error('请在画面内重新框选。')
 const fps=clamp(+meta.fps||30,1,240),w=meta.width,h=meta.height
 const view=canvas(112,64),input=canvas(192,192)
 const rows=[]
 let worker=null,failed=false,scanned=0,recognized=0
 let box=personBox(null,w,h)
 try{
  if(!cameraOnly.test(opts.view||'')&&!/第一人称|FPP/i.test(opts.brief||'')){
   progress(2,'正在加载本地人体姿态模型')
   try{
    worker=modelWorker()
    await worker.send('init')
   }catch{failed=true;worker?.close();worker=null}
  }
  let tick=performance.now()
  for(let f=start;f<=end;f++){
   const src=await getFrame(f)
   if(!src)throw Error(frameName(f)+' 无法读取，请重新导入素材。')
   const img=new Image()
   img.src=src
   try{await img.decode()}catch{throw Error(frameName(f)+' 无法解码，请重新导入素材。')}
   if(img.width!==w||img.height!==h)throw Error('图像尺寸与帧信息不符，请重新导入视频。')
   const grayFrame=gray(view,img,roi)
   const delta=rows.length?pixelDifference(grayFrame,rows.at(-1).gray):0
   let person=null
   if(worker){
    try{
     person=await pose(input,worker,img,box)
     scanned++
     if(person)recognized++
     box=personBox(person,w,h)
    }catch{failed=true;worker.close();worker=null}
   }
   rows.push({f,time:meta.times?.[f]??f/fps,gray:grayFrame,delta,pose:person})
   opts.onMotion?.({f,gray:grayFrame,delta,person,attempted:!!worker})
   if(performance.now()-tick>110||f===end||f===start){
    progress(5+Math.round(90*rows.length/count),(worker?'姿态与节奏':'帧间变化')+' · '+rows.length+' / '+count+' 帧')
    tick=performance.now()
   }
  }
  progress(96,'核对连续姿态与重复节拍')
  const data={rows,opts,w,h,roi,region,fps,failed,scanned,recognized}
  const result=review(data)
  // A detected hold or framing issue does not resolve a separate limb anomaly.
  if(!worker||!recognized||result.issues.some(q=>q.category==='pose'))return result
  let recheck=null
  try{recheck=await refineLoop(data,input,worker,getFrame)}catch{/* Primary pass is complete. */}
  if(!recheck)return result
  const retry=review({...data,rows:recheck.rows,recognized:recheck.rows.filter(r=>r.pose).length})
  // Refinement must not displace an earlier finding through the issue cap
  // or temporal deduplication. Keep the primary review if that happens.
  const retained=result.issues.every(q=>retry.issues.some(r=>r.category===q.category&&r.frame===q.frame&&r.title===q.title))
  const improved=retained&&retry.issues.length>result.issues.length
  return {...(improved?retry:result),poseRechecked:recheck.count}
 }finally{worker?.close()}
}
})()
