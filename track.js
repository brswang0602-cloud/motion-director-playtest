'use strict'
// Follow only the selected 2-D texture, using forward/backward matching.
// No requests to an external service and no inference of 3-D joint motion.
;(()=>{
 const hint='请点选袖口、鞋尖等纹理明显的位置，避开纯色区域和画面边缘。'
 window.onlineTrack=async (meta,{frame,x,y},getFrame)=>{
  if(!Number.isInteger(frame)||frame<0||frame>=meta.count||![x,y].every(t=>Number.isFinite(t)&&t>=0&&t<=1))throw new Error('请在当前画面内选择要追踪的位置。')
  const factor=Math.min(1,640/Math.max(meta.width,meta.height))
  const w=Math.round(meta.width*factor),h=Math.round(meta.height*factor),size=Math.max(w,h)
  const r=Math.max(6,Math.round(size*.017)),radius=Math.floor(.15*size)
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
  const seed=[Math.round(x*w),Math.round(y*h)]
  const valid=([u,v])=>u>=r&&v>=r&&u<w-r&&v<h-r
  const dist=([a,b],[u,v])=>Math.hypot(a-u,b-v)
  if(!valid(seed))throw new Error(hint)
  async function luminance(f){
   const img=new Image(),url=getFrame(f)
   if(!url)throw new Error('请重新载入片段后追踪。')
   img.src=url
   try{await img.decode()}catch{throw new Error('当前帧无法加载，请重新打开片段。')}
   c.drawImage(img,0,0,w,h)
   const data=c.getImageData(0,0,w,h).data
   const values=new Uint8Array(w*h)
   for(let i=0;i<values.length;i++)values[i]=(77*data[4*i]+150*data[4*i+1]+29*data[4*i+2]+128)>>8
   return values
  }
  // Subtract the patch mean and normalize the two variances. This avoids
  // treating an overall brightness change as a displacement.
  function correlation(a,[px,py],b,step=1){
   const idx=[],sample=[]
   let avg=0,power=0
   for(let i=-r;i<=r;i+=step)for(let j=-r;j<=r;j+=step){
    const off=i*w+j
    idx.push(off)
    const v=a[py*w+px+off]
    sample.push(v);avg+=v
   }
   const n=sample.length
   avg/=n
   for(let k=0;k<n;k++){sample[k]-=avg;power+=sample[k]*sample[k]}
   if(power<9*n)return null
   return (u,v)=>{
    let sum=0,e=0,dot=0
    const base=v*w+u
    for(let i=0;i<n;i++){
     const t=b[base+idx[i]]
     sum+=t;e+=t*t;dot+=sample[i]*t
    }
    const norm=e-sum*sum/n
    return norm<9*n?-1:dot/Math.sqrt(power*norm)
   }
  }
  function find(a,p,b,predict){
   const coarse=correlation(a,p,b,2),fine=correlation(a,p,b)
   if(!coarse||!fine)return null
   const refs=[p,predict],winners=[]
   const score=(u,v,value)=>value-.002*Math.hypot(u-predict[0],v-predict[1])
   const x0=p[0]-radius,y0=p[1]-radius,x1=p[0]+radius,y1=p[1]+radius
   for(let j=y0;j<=y1;j+=3){
    if(j<r||j>=h-r)continue
    for(let i=x0;i<=x1;i+=3){
     if(i<r||i>=w-r)continue
     const s=score(i,j,coarse(i,j))
     if(s<.25||winners.length===5&&s<=winners[4].s)continue
     winners.push({s,i,j});winners.sort((a,b)=>b.s-a.s)
     if(winners.length>5)winners.pop()
    }
   }
   for(const {i,j} of winners)refs.push([i,j])
   let best=-Infinity,out=null
   for(const [cx,cy] of refs){
    for(let j=cy-3;j<=cy+3;j++)for(let i=cx-3;i<=cx+3;i++){
     if(!valid([i,j]))continue
     const raw=fine(i,j),s=score(i,j,raw)
     if(s>best&&raw>=.63){best=s;out=[i,j]}
    }
   }
   if(!out||dist(out,p)>radius)return null
   return out
  }
  const first=await luminance(frame)
  if(!correlation(first,seed,first))throw new Error(hint)
  const trace=async dir=>{
   let last=first,p=seed,predicted=seed
   const path=[]
   for(let n=1;n<=8;n++){
    const index=frame+dir*n
    if(index<0||index>=meta.count)break
    const curr=await luminance(index)
    const q=find(last,p,curr,predicted)
    if(!q)break
    const back=find(curr,q,last,q)
    if(!back||dist(back,p)>2||correlation(first,seed,curr)(...q)<.38)break
    path.push([x+(q[0]-seed[0])/w,y+(q[1]-seed[1])/h])
    predicted=[2*q[0]-p[0],2*q[1]-p[1]]
    last=curr;p=q
   }
   return path
  }
  const prev=await trace(-1),after=await trace(1)
  const points=[...prev.reverse(),[x,y],...after]
  if(points.length<2)throw new Error('相邻帧没有可靠匹配。'+hint)
  if(points.every(pt=>Math.hypot((pt[0]-x)*w,(pt[1]-y)*h)<.75))throw new Error('该点在邻帧中几乎没有位移，请尝试另一处。')
  return {points}
 }
})()
