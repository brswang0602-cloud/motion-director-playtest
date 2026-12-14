/* Local review windows are measurements, never additions to the issue list. */
;(()=>{
'use strict'
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(a,hi))
const median=arr=>arr.length?arr.sort((a,b)=>a-b)[arr.length>>1]:0
const label=f=>'F'+String(f).padStart(3,'0')
const brief=v=>v.toFixed(1)
function check(signal){
 if(signal?.aborted)throw new DOMException('本机复核已取消。','AbortError')
}
function mapRect(roi,[x,y,w,h]){
 const u=clamp(roi[0]+x*roi[2],0,1),v=clamp(roi[1]+y*roi[3],0,1)
 return [u,v,Math.min(1-u,w*roi[2]),Math.min(1-v,h*roi[3])]
}
// Summed area over the same 112 x 64 luma data the initial scan already computes.
// Keep one previous image, one scratch buffer and a few measurements per frame.
function motionTap(rows){
 const W=112,H=64,S=W+1,iw=24,ih=16,area=iw*ih
 const table=new Int32Array(S*(H+1))
 let last
 return ({f,gray,delta,person,attempted})=>{
  let peak=0,outer=0,loc=null
  if(last&&gray.length===W*H){
   let i=0
   for(let y=1;y<=H;y++){
    let row=0
    for(let j=y*S+1;j<=y*S+W;j++,i++){
     row+=Math.abs(gray[i]-last[i])
     table[j]=row+table[j-S]
    }
   }
   for(let y=0;y<=H-ih;y+=4)for(let x=0;x<=W-iw;x+=4){
    const a=y*S+x,b=a+ih*S
    const sum=table[b+iw]-table[b]-table[a+iw]+table[a]
    if(sum>peak){peak=sum;loc=[x/W,y/H,iw/W,ih/H]}
   }
   outer=(table[H*S+W]-peak)/(W*H-area)
   peak/=area
  }
  last=gray
  rows.push({f,delta,peak,outer,loc,gap:attempted&&!person})
 }
}
function select(rows,issues,meta,roi){
 if(rows.length<3)return []
 const first=rows[0].f,last=rows.at(-1).f,r=clamp(Math.round((meta.fps||30)*.1),2,5)
 const moving=rows.slice(1)
 const typical=median(moving.map(row=>row.delta)),usualPeak=median(moving.map(row=>row.peak))
 const boxAt=row=>row.loc&&row.peak>row.outer*1.25?row.loc:[.25,.25,.5,.5]
 const hits=[],gaps=[],peaks=[]
 for(const q of issues){
  const row=rows[q.frame-first]
  if(!row)continue
  const point=q.marks?.find(m=>m.type==='arrow')?.points?.[0]
  let rect=boxAt(row)
  if(point?.length===2&&point.every(Number.isFinite)){
   // Arrow origins are in original frame space, even when rechecking a selection.
   const x=(point[0]-roi[0])/roi[2],y=(point[1]-roi[1])/roi[3]
   rect=[clamp(x-.15,0,.7),clamp(y-.21,0,.58),.30,.42]
  }
  hits.push({frame:q.frame,rank:q.confidence==='高'?2:1,kind:'issue',rect})
 }
 for(const row of moving){
  const {delta,peak,outer,f,gap}=row
  const sudden=delta>=Math.max(3,typical*1.9,typical+2)
  const localized=peak>=Math.max(5,usualPeak*1.22,outer*1.9,outer+4)
  if(gap&&sudden)gaps.push({frame:f,rank:delta,kind:'gap',rect:boxAt(row)})
  // A uniform flash is not a local event. Global peaks without a pose attempt
  // (e.g. a first-person clip) must not be called pose failures either.
  if(localized)peaks.push({frame:f,rank:peak-outer,kind:'motion',rect:row.loc})
 }
 const windows=[]
 function pick(c){
  const {frame,kind}=c
  const start=Math.max(first,frame-r),end=Math.min(last,frame+r)
  if(windows.length===3||windows.some(w=>start<=w.end&&end>=w.start))return false
  windows.push({start,end,frame,kind,rect:mapRect(roi,c.rect)})
  return true
 }
 // Keep room for a different kind of evidence before adding a second window of one kind.
 const groups=[hits,gaps,peaks]
 for(const group of groups)group.sort((a,b)=>b.rank-a.rank).some(pick)
 for(const group of groups)for(const row of group){
  if(windows.length>=3)break
  pick(row)
 }
 return windows.sort((a,b)=>a.frame-b.frame)
}
// Two simultaneous crops of the same original frame: overview for comparison,
// and a higher density read of the selected rectangle. No second model pass.
const W=224,H=128,D=128,E=80
function image(ctx,img,roi,rect){
 const draw=([x,y,w,h],dx,dw,dh)=>ctx.drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,dx,0,dw,dh)
 draw(roi,0,W,H)
 draw(rect,W,D,E)
 const pixels=ctx.getImageData(0,0,W+D,H).data
 const gray=new Uint8Array((W+D)*H)
 for(let i=0,j=0;i<gray.length;i++,j+=4)gray[i]=(76*pixels[j]+150*pixels[j+1]+30*pixels[j+2])>>8
 return gray
}
function compare(prev,now,roi,rect){
 const x0=Math.floor((rect[0]-roi[0])/roi[2]*W),x1=Math.ceil((rect[0]+rect[2]-roi[0])/roi[2]*W)
 const y0=Math.floor((rect[1]-roi[1])/roi[3]*H),y1=Math.ceil((rect[1]+rect[3]-roi[1])/roi[3]*H)
 let inner=0,outer=0,area=0
 for(let y=0;y<H;y++){
  const base=y*(W+D)
  for(let i=base;i<base+W;i++){
   if(y>=y0&&y<y1&&i-base>=x0&&i-base<x1)continue
   outer+=Math.abs(now[i]-prev[i]);area++
  }
  if(y<E)for(let i=base+W;i<base+W+D;i++)inner+=Math.abs(now[i]-prev[i])
 }
 return {inner:inner/(D*E),outer:outer/Math.max(1,area)}
}
async function inspect(ctx,roi,window,getFrame,signal){
 const {start,end,frame,kind,rect}=window
 let previous
 const deltas=[]
 for(let f=start;f<=end;f++){
  const img=new Image()
  img.src=await getFrame(f)
  await img.decode()
  check(signal)
  const now=image(ctx,img,roi,rect)
  if(previous)deltas.push({f,...compare(previous,now,roi,rect)})
  previous=now
 }
 const peak=deltas.reduce((p,d)=>d.inner>p.inner?d:p)
 const focus=deltas.find(d=>d.f===frame)||deltas[0]
 if(kind==='motion'&&(focus.inner<2||focus.inner<focus.outer*1.2))return null
 let quiet=0,run=0
 for(const d of deltas){
  run=d.inner<.5?run+1:0
  quiet=Math.max(quiet,run)
 }
 const prefix=kind==='issue'?'初筛提示':kind==='gap'?'初筛未取得可用人体点':'局部变化集中'
 const stop=quiet>=2&&peak.inner>=2?'，框内连续 '+(quiet+1)+' 帧近静止':''
 const reason=prefix+'。'+label(focus.f-1)+'–'+label(focus.f)+' 灰度帧差，框内 '+brief(focus.inner)+'，框外 '+brief(focus.outer)+stop+'。'
 return {...window,reason,localDelta:+brief(focus.inner),outsideDelta:+brief(focus.outer)}
}
async function run(meta,opts={},getFrame,progress=()=>{},{signal=opts.signal}={}){
 check(signal)
 const rows=[],tap=motionTap(rows),roi=opts.rect||[0,0,1,1]
 const read=async f=>{check(signal);const src=await getFrame(f);check(signal);return src}
 const result=await window.publicAnalyze(meta,{...opts,onMotion:row=>{
  check(signal);tap(row);opts.onMotion?.(row)
 }},read,(p,s)=>{check(signal);progress(p*.85,s)})
 check(signal)
 const candidates=select(rows,result.issues||[],meta,roi)
 const localWindows=[]
 if(candidates.length){
  const canvas=document.createElement('canvas')
  canvas.width=W+D;canvas.height=H
  try{
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   for(let i=0;ctx&&i<candidates.length;i++){
    progress(85+Math.round(i*14/candidates.length),'本机局部复核 · '+(i+1)+' / '+candidates.length)
    try{
     const w=await inspect(ctx,roi,candidates[i],read,signal)
     if(w)localWindows.push(w)
    }catch(error){
     check(signal)
     if(error?.name==='AbortError')throw error
     // A failed optional re-read must never invent evidence or discard the first pass.
    }
   }
  }finally{canvas.width=canvas.height=0}
 }
 check(signal)
 progress(100,'本机复核完成')
 return {...result,localWindows}
}
window.localRounds=Object.freeze({run})
})()
