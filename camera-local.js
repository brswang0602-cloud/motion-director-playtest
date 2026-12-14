// Sparse neighbourhood matching on the decoded frames. Camera = consensus
// screen displacement of separated features, never the 3-D camera transform.
;(()=>{
'use strict'
const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)]??0
const empty=()=>({bx:0,by:0,roll:0,fx:0,fy:0,rx:0,ry:0,cx:0,cy:0,px:0,py:0,bg:false,fg:false,bn:0,fn:0})
function measure(prev,next,w,h){
 const s=empty()
 if(!prev)return s
 const diff=(one,two,i,j)=>{
  let d=0
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)d+=Math.abs(one[i+a*w+b]-two[j+a*w+b])
  return d/25
 }
 function flow(one,two,i,r){
  let best=Infinity,dx=0,dy=0
  const search=(cx,cy,size,step)=>{
   for(let y=cy-size;y<=cy+size;y+=step)for(let x=cx-size;x<=cx+size;x+=step){
    const j=i+y*w+x
    if(j<2*w||j>=one.length-2*w||i%w+x<2||i%w+x>=w-2)continue
    const d=diff(one,two,i,j)+(x*x+y*y)*.017
    if(d<best){best=d;dx=x;dy=y}
   }
  }
  search(0,0,2,1)
  if(best>3){search(0,0,r,2);search(dx,dy,1,1)}
  return [dx,dy,best]
 }
 const pts=[]
 const step=Math.max(9,Math.round(w/19))
 for(let y=6;y<h-6;y+=step)for(let x=6;x<w-6;x+=step){
  let v=0,i=0
  for(let a=y;a<Math.min(h-5,y+step);a+=2)for(let b=x;b<Math.min(w-5,x+step);b+=2){
   const p=a*w+b,gx=Math.abs(prev[p-1]-prev[p+1]),gy=Math.abs(prev[p-w]-prev[p+w])
   const contrast=Math.min(gx,gy)+.15*Math.max(gx,gy)
   if(contrast>v){v=contrast;i=p}
  }
  if(v<10)continue
  const [dx,dy,err]=flow(prev,next,i,10)
  if(err>17)continue
  const [tx,ty]=flow(next,prev,i+dy*w+dx,10)
  if(Math.hypot(tx+dx,ty+dy)>1.55)continue
  pts.push({x:i%w,y:Math.floor(i/w),dx,dy})
 }
 if(pts.length<8)return s
 // Sample pairs as hypotheses for a 2-D similarity fit. Prefer broad coverage.
 let winner=null,score=0
 for(let i=0;i<Math.min(96,pts.length*2);i++){
  const p=pts[i%pts.length],q=pts[(i*17+Math.floor(i/5)+5)%pts.length]
  const u=q.x-p.x,v=q.y-p.y,D=u*u+v*v
  if(D<Math.min(w,h)**2*.065)continue
  const a=((q.dx-p.dx)*u+(q.dy-p.dy)*v)/D,b=((q.dy-p.dy)*u-(q.dx-p.dx)*v)/D
  if(Math.hypot(a,b)>.11)continue
  const X=z=>p.dx+a*(z.x-p.x)-b*(z.y-p.y)
  const Y=z=>p.dy+b*(z.x-p.x)+a*(z.y-p.y)
  let sum=0,x0=w,x1=0,y0=h,y1=0,count=0
  for(const z of pts){
   const norm=Math.hypot(z.dx-X(z),z.dy-Y(z))
   if(norm>1.25)continue
   sum+=(.5+Math.abs(z.x/w-.5)*1.3+.28*(1-z.y/h))/(1+norm*norm)
   count++;x0=Math.min(x0,z.x);x1=Math.max(x1,z.x);y0=Math.min(y0,z.y);y1=Math.max(y1,z.y)
  }
  const span=(x1-x0)/w
  if(count<7||span<.36||(y1-y0)/h<.15)continue
  sum*=span+.4
  if(sum>score){score=sum;winner={X,Y,b,a,count}}
 }
 if(!winner)return s
 const {X,Y,b,a,count}=winner,c={x:w/2,y:h/2}
 Object.assign(s,{bg:true,bn:count,bx:X(c)*100/w,by:Y(c)*100/h,roll:Math.atan2(b,1+a)*180/Math.PI})
 const rest=pts.map(z=>({...z,u:z.dx-X(z),v:z.dy-Y(z)})).filter(z=>Math.hypot(z.u,z.v)>1.6)
 let best=[]
 for(const p of rest){
  const near=rest.filter(q=>Math.hypot((p.x-q.x)/w,(p.y-q.y)/h)<.26&&Math.hypot(p.u-q.u,p.v-q.v)<1.7)
  if(near.length>best.length)best=near
 }
 if(best.length<4)return s
 const M=k=>median(best.map(z=>z[k]))
 const location={x:M('x'),y:M('y')}
 const cx=X(location)*100/w,cy=Y(location)*100/h,rx=M('u')*100/w,ry=M('v')*100/h
 return Object.assign(s,{fg:true,fn:best.length,cx,cy,rx,ry,fx:cx+rx,fy:cy+ry,px:location.x/w,py:location.y/h})
}
window.publicCamera=async(meta,frame,progress=()=>{})=>{
 const scale=Math.min(1,256/Math.max(meta.width,meta.height))
 const canvas=document.createElement('canvas'),w=canvas.width=Math.round(meta.width*scale),h=canvas.height=Math.round(meta.height*scale)
 if(Math.min(w,h)<36)throw Error('画幅过窄，无法可靠测量镜头。')
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),samples=[]
 let prev=null
 for(let i=0;i<meta.count;i++){
  const img=new Image()
  img.src=frame(i)
  await img.decode()
  ctx.drawImage(img,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  const next=new Uint8Array(w*h)
  for(let j=0;j<next.length;j++)next[j]=(77*pixels[4*j]+150*pixels[4*j+1]+29*pixels[4*j+2])>>8
  samples.push(measure(prev,next,w,h))
  prev=next
  if(i%6===0){progress(Math.round((i+1)*100/meta.count),'测量前景与背景位移');await new Promise(resolve=>setTimeout(resolve,0))}
 }
 return {gate:[0,0,1,1],samples}
}
window.cameraNote=(camera,a,b)=>{
 const rows=camera.samples.slice(a+1,b+1).filter(r=>r.fg&&r.bg)
 if(rows.length<3)return '可分离的前后景不足，无法判断镜头与主体的运动关系。'
 const axes=['x','y'].map(axis=>{
  const values=rows.filter(r=>Math.min(Math.abs(r['c'+axis]),Math.abs(r['r'+axis]))>.18)
  const n=values.filter(r=>r['c'+axis]*r['r'+axis]>0).length
  return values.length>2?(axis==='x'?'横向':'纵向')+'同向叠加 '+n+' 帧，反向抵消 '+(values.length-n)+' 帧':''
 }).filter(Boolean)
 return 'F'+a+'–F'+b+' 内有 '+rows.length+' 帧可分离前后景。'+(axes.length?axes.join('。')+'。':'')+'仅反映屏幕投影，测区可能随遮挡改变。'
}
})()
