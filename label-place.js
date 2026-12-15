// Canvas labels in frame coordinates. Keep the caller's transform for split views and exports.
;(function(){
 'use strict'
 const clip=(v,l,h)=>Math.min(h,Math.max(l,v))
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1
 const pair=p=>Array.isArray(p)&&p.length===2&&p.every(unit)
 const rect=r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)?
  [Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])].map(v=>clip(v,0,1)):null
 const px=(r,w,h)=>[r[0]*w,r[1]*h,r[2]*w,r[3]*h]
 const font=s=>'600 '+s+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 const items=a=>Array.isArray(a)?a:[]
 const clean=t=>typeof t==='string'?t.replace(/\s+/gu,' ').trim():''
 function scratch(w,h){
  const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{willReadFrequently:true})
 }

 // Rectangle queries have constant cost even on long freehand strokes.
 function integral(nx,ny,w,h,value){
  const stride=nx+1,data=new Float32Array(stride*(ny+1))
  for(let y=0;y<ny;y++){
   let sum=0
   for(let x=0;x<nx;x++){
    const i=(y+1)*stride+x+1
    sum+=value(x,y,4*(y*nx+x))
    data[i]=data[i-stride]+sum
   }
  }
  return (x,y,X,Y)=>{
   const i=clip(Math.floor(x*nx/w),0,nx),j=clip(Math.floor(y*ny/h),0,ny)
   const k=clip(Math.ceil(X*nx/w),0,nx),l=clip(Math.ceil(Y*ny/h),0,ny)
   return (data[l*stride+k]-data[l*stride+i]-data[j*stride+k]+data[j*stride+i])/Math.max(1,(k-i)*(l-j))
  }
 }

 function inkMap(marks,nx,ny,w,h){
  if(!marks.length)return ()=>0
  const c=scratch(nx,ny),s=Math.max(w,h)/1280
  c.scale(nx/w,ny/h);c.lineWidth=13*s;c.lineCap=c.lineJoin='round';c.font='bold '+22*s+'px sans-serif'
  for(const a of marks){
   const pts=items(a?.points).filter(pair)
   if(!pts.length)continue
   const x=pts[0][0]*w,y=pts[0][1]*h,u=pts[1]?.[0]*w,v=pts[1]?.[1]*h
   if(a.type==='text'){
    const length=c.measureText(clean(a.text)).width
    c.fillRect(x-3*s,y-24*s,length+6*s,31*s)
   }else if(a.type==='circle'&&pts[1]){
    c.beginPath();c.ellipse((x+u)/2,(y+v)/2,Math.abs(x-u)/2,Math.abs(y-v)/2,0,0,2*Math.PI)
    c.stroke();c.fill()
   }else{
    c.beginPath();c.moveTo(x,y)
    for(const p of pts)c.lineTo(p[0]*w,p[1]*h)
    c.stroke()
    if(a.type==='arrow'&&pts[1])c.fillRect(u-19*s,v-19*s,38*s,38*s)
    if(pts.length===1)c.fillRect(x-6*s,y-6*s,12*s,12*s)
   }
  }
  const p=c.getImageData(0,0,nx,ny).data
  return integral(nx,ny,w,h,(_,__,i)=>p[i+3]?1:0)
 }

 // Read only a small local copy, never the export canvas. A protected or
 // undecoded image simply falls back to geometry and the composition prior.
 function activityMap(photo,nx,ny,w,h){
  if(photo)try{
   const c=scratch(nx,ny)
   c.drawImage(photo,0,0,nx,ny)
   const p=c.getImageData(0,0,nx,ny).data
   const diff=(a,b)=>Math.max(Math.abs(p[a]-p[b]),Math.abs(p[a+1]-p[b+1]),Math.abs(p[a+2]-p[b+2]))/255
   const corners=[0,4*(nx-1),4*nx*(ny-1),4*(nx*ny-1)]
   return integral(nx,ny,w,h,(x,y,i)=>{
    const edges=(x?diff(i,i-4):0)+(y?diff(i,i-nx*4):0)
    // A shaded face can be nearly uniform at pixel scale. Compare wider
    // neighbours as well, including low-contrast gradients on the silhouette.
    const shape=(x>3?diff(i,i-16):0)+(y>3?diff(i,i-nx*16):0)
    const distinct=Math.min(diff(i,corners[0]),diff(i,corners[1]),diff(i,corners[2]),diff(i,corners[3]))
    return Math.min(1,edges*4)+Math.min(.25,shape)*.85+Math.min(.38,distinct)*.25
   })
  }catch{/* No pixel access. */}
  return ()=>0
 }

 function formats(ctx,chars,size,width,height){
  ctx.font=font(size)
  const measure=t=>ctx.measureText(t).width
  const variants=[]
  function add(lines){
   const rw=Math.ceil(Math.max(...lines.map(measure))+size*1.25),rh=Math.ceil(size*(1.28*lines.length+.55))
   if(rw<=width&&rh<=height)variants.push({lines,rw,rh,size})
  }
  const text=chars.join('')
  add([text])
  if(chars.length>=4){
   let best=Infinity,lines
   for(let i=1;i<chars.length;i++){
    const a=chars.slice(0,i).join('').trim(),b=chars.slice(i).join('').trim()
    const left=measure(a),right=measure(b)
    if(!a||!b||Math.max(left,right)+size*1.25>width)continue
    const awkward=/^[，。！？、：；）】,.!?]/u.test(b)||/[（【]$/u.test(a)||/[a-z0-9]$/i.test(a)&&/^[a-z0-9]/i.test(b)
    const weight=Math.abs(left-right)/size+(awkward?8:0)+(/[，。！？、：；,.!?]$/u.test(a)?-4:0)+(/[让把和与并再在将需]$/u.test(a)?4:0)
    if(weight<best){best=weight;lines=[a,b]}
   }
   if(lines)add(lines)
  }
  return variants
 }

 function overlap(x,y,X,Y,box){
  return Math.max(0,Math.min(X,box[2])-Math.max(x,box[0]))*
         Math.max(0,Math.min(Y,box[3])-Math.max(y,box[1]))
 }

 function locate(env,note,placed,size){
  const {w,h,base,controls,focus,ink,activity}=env
  const edge=Math.min(size*.72,w*.035,h*.035),gap=size*.38
  const variants=formats(env.ctx,note.chars,size,w-2*edge,h-2*edge)
  const center=note.anchor,target=note.bounds
  const tx=center?.[0]??(target?(target[0]+target[2])/2:w*.5)
  const ty=center?.[1]??(target?(target[1]+target[3])/2:h*.5)
  let best=null,lowest=Infinity
  for(const variant of variants){
   const {rw,rh,lines}=variant,area=rw*rh,maxX=w-edge-rw,maxY=h-edge-rh
   const wrap=(lines.length-1)*.33+(rw>w*.66 ? .55 : 0)
   function offer(left,top){
    const x=clip(left,edge,maxX),y=clip(top,edge,maxY),X=x+rw,Y=y+rh
    const a=x-gap,b=y-gap,A=X+gap,B=Y+gap
    for(const p of placed)if(overlap(a,b,A,B,p.box))return
    let cost=wrap
    for(const box of controls){
     const hit=overlap(a,b,A,B,box)
     if(hit)cost+=1000000+1000000*hit/area
    }
    if(cost>=lowest)return
    const stroke=ink(a,b,A,B)
    if(stroke>0)cost+=10000+10000*stroke
    if(cost>=lowest)return
    for(const box of focus){
     const hit=overlap(a,b,A,B,box)
     if(hit)cost+=100+100*hit/area
    }
    if(cost>=lowest)return
    const cx=x+rw/2,cy=y+rh/2,dx=(cx-tx)/base,dy=(cy-ty)/base
    if(center){
     // The user-selected centre wins over all aesthetic preferences.
     cost+=Math.hypot(dx,dy)
    }else{
     cost+=activity(a,b,A,B)*10
     cost+=overlap(x,y,X,Y,env.middle)/area*.8
     if(target){
      const ex=Math.max(0,target[0]-X,x-target[2]),ey=Math.max(0,target[1]-Y,y-target[3])
      cost+=Math.hypot(ex,ey)/base*.10+Math.hypot(dx,dy)*.019
     }else{
      cost+=Math.hypot(cx/w-.25,cy/h-.22)*.17
     }
    }
    if(cost<lowest){
     lowest=cost
     best={uid:note.uid,order:note.order,color:note.color,box:[x,y,X,Y],cost,...variant}
    }
   }
   offer(tx-rw/2,ty-rh/2)
   if(center&&lowest===0)break
   if(target){
    offer(tx-rw/2,target[1]-rh-2*gap);offer(tx-rw/2,target[3]+2*gap)
    offer(target[0]-rw-2*gap,ty-rh/2);offer(target[2]+2*gap,ty-rh/2)
   }
   for(const {box} of placed){
    offer(box[0],box[1]-rh-gap*1.4);offer(box[0],box[3]+gap*1.4)
   }
   const nx=Math.max(1,Math.ceil((maxX-edge)/(size*.93))),ny=Math.max(1,Math.ceil((maxY-edge)/(size*.87)))
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)offer(edge+(maxX-edge)*i/nx,edge+(maxY-edge)*j/ny)
  }
  return best
 }

 function paint(ctx,{box:[x,y],size,rw,rh,color,lines}){
  const path=new Path2D()
  if(path.roundRect)path.roundRect(x,y,rw,rh,size*.3)
  else path.rect(x,y,rw,rh)
  ctx.fillStyle='rgba(13,19,27,.88)';ctx.fill(path)
  ctx.fillStyle=color;ctx.fillRect(x+size*.27,y+size*.34,size*.14,rh-size*.68)
  ctx.fillStyle='#fafcff';ctx.font=font(size)
  lines.forEach((line,i)=>ctx.fillText(line,x+size*.74,y+rh/2+(i-(lines.length-1)/2)*size*1.28+size*.025,rw-size*1.18))
 }

 window.mdLabelPlace=function(ctx,{w,h,notes,marks,avoid,photo,displayWidth}={}){
  if(!ctx||!Number.isFinite(w)||!Number.isFinite(h)||w<16||h<16)return []
  const list=[]
  for(const n of items(notes)){
   const chars=Array.from(clean(n?.text))
   if(!chars.length)continue
   if(chars.length>22)chars.splice(21,chars.length-21,'…')
   const bounds=rect(n.bounds)
   list.push({uid:n.uid,chars,order:list.length,color:/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(n.color)?n.color:'#ff915b',
    anchor:pair(n.anchor)?[n.anchor[0]*w,n.anchor[1]*h]:null,bounds:bounds&&px(bounds,w,h)})
   if(list.length===3)break
  }
  if(!list.length)return []
  const base=Math.min(Math.max(12,Math.max(w,h)/53,displayWidth>0?Math.min(w/27,w*12.5/displayWidth):0),w/14,h/6.5)
  const factor=156/Math.max(w,h),nx=Math.max(2,Math.round(w*factor)),ny=Math.max(2,Math.round(h*factor))
  const env={ctx,w,h,base,ink:inkMap(items(marks),nx,ny,w,h),activity:activityMap(photo,nx,ny,w,h),
   controls:items(avoid).map(rect).filter(Boolean).map(r=>px(r,w,h)),focus:list.map(n=>n.bounds).filter(Boolean),
   middle:px([.32,.24,.68,.76],w,h)}
  // Place pinned labels first, then the most constrained widths. Preserve source order on return.
  list.sort((a,b)=>Number(!!b.anchor)-Number(!!a.anchor)||(!a.anchor?b.chars.length-a.chars.length:0))
  let result=[],lowest=Infinity
  ctx.save()
  try{
   ctx.textAlign='left';ctx.textBaseline='middle';ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
   ctx.shadowColor='transparent';ctx.filter='none'
   if('letterSpacing' in ctx)ctx.letterSpacing='0px'
   for(const scale of [1,.9,.79,.68]){
    const placed=[]
    for(const note of list){
     const item=locate(env,note,placed,base*scale)
     if(!item)break
     placed.push(item)
    }
    const total=placed.reduce((sum,item)=>sum+item.cost,0)+(1-scale)*10
    if(placed.length>result.length||placed.length===result.length&&total<lowest){result=placed;lowest=total}
    if(placed.length===list.length&&total<100)break
   }
   result.sort((a,b)=>a.order-b.order)
   for(const item of result)paint(ctx,item)
  }finally{ctx.restore()}
  return result.map(({uid,box:[x,y,X,Y]})=>({uid,box:[x/w,y/h,X/w,Y/h]}))
 }
})()
