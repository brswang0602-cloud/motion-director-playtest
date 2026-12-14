'use strict'
// A pose study for the supplied shot. Each sample ties the two wrist positions
// to one diagonal. The sleeves have their own angles, depth and foreshortening.
function wholePose(q,f){
 const rig=q.plan.stageRig,i=f-rig.first
 const k=rig.raw[i].map((u,j)=>u+(rig.keys[i][j]-u)*gain(q))
 const [x,y,angle,reach,spacing,offAngle,sz]=k
 const rad=Math.PI/180,a=angle*rad
 const ux=Math.cos(a),uy=Math.sin(a),X=x+spacing*ux,Y=y+spacing*uy
 const objects=[]
 const basis=(tx,ty,tilt,scale)=>new DOMMatrix().translate(tx,ty).rotate(tilt).scale(scale)
 // The distal silhouette turns away from camera during the last two frames.
 const turn=rig.turn?.[i]||0
 const prop=basis(x,y,angle,sz).scale(1-turn*.29,1-turn*.34)
 const rear=basis(X-17*sz,Y+27*sz,offAngle,sz*.89)
 const far=basis(X,Y,angle,sz*.90)
 const front=basis(x,y,reach,sz).scale(1,.85)
 const near=basis(x,y,angle,sz)
 function space(mat){
  const group={mat,marks:[]}
  objects.push(group)
  function form(d,shade,stroke='#151c23',thickness=2.1,solid=false){
   group.marks.push({d,shade,stroke,thickness,solid})
  }
  function ink(d,w=5){group.marks.push({d,w})}
  const edge=(d,w=1.8,color='#cfdae0')=>form(d,'',color,w)
  return [form,ink,edge]
 }
 // Far arm curves back under the bottom edge. Keep the open wedge under the wrist.
 {
  const [p,line,edge]=space(rear)
  p('M-24 -27 Q2 -43 58 -48 L191 -70 355 -109 590 -113 612 160 279 103 66 55 -19 40 Z','under','#0e1920',3,true)
  p('M36 -39 L214 -69 296 -76 374 -55 403 10 339 82 192 74 63 50Z','steel')
  p('M50 -28 L212 -46 254 -38 295 -24 257 2 110 21 68 12Z','blue')
  p('M34 25 L148 20 167 32 203 19 209 12 301 5 346 23 330 54 230 87 192 74 145 73 67 55Z','light')
  edge('M60 38 L146 35 169 47 306 24',3)
  edge('M70 -39 Q61 -6 75 43',5,'#273945')
  line('M-11 -33 Q20 -47 59 -50 L290 -88 548 -116',6.2)
  line('M-4 44 L120 66 237 90 363 88 565 144',5.3)
  line('M56 -43 Q41 23 68 54 M102 21 L178 28 299 13',3.6)
 }
 {
  const [p,line,edge]=space(far)
  p('M-60 -10 L-47 -34 Q-21 -53 24 -49 Q61 -48 66 -12 L64 24 Q57 57 34 85 L-21 97 -44 66 Q-53 26 -60 -10Z','blue','#17202a',2.6,true)
  p('M-39 27 Q15 36 55 19 L37 65 13 81 -25 77Z','steel')
  edge('M-33 39 Q-21 63 14 63 L31 57')
  line('M-56 -14 L-44 -37 Q-26 -51 25 -48 Q63 -42 62 -9',5)
  line('M-58 3 Q-51 54 -29 76 L-7 90 M54 24 Q53 55 23 81',4.6)
 }
 // The graphic silhouette of the prop is derived from the supplied viewport.
 {
  const [p,line,edge]=space(prop)
  p('M-180 -30 L1400 -38 1400 41 -175 28Z','graphite','#0b1219',3,true)
  edge('M-153 -22 L1231 -27',2.5,'#cbd3da')
  edge('M-177 15 L1090 22',1.5,'#0b111a')
  p('M-829 -17 L-780 -29 -525 -39 -452 -80 -334 -52 -251 -48 -211 -36 -127 -34 -117 30 -223 43 -315 66 -461 57 -583 32 -778 27 -828 16Z','coal','#0e1419',3,true)
  p('M-828 -20 L-772 -31 -747 29 -830 19Z','light')
  line('M-698 -33 L-781 -28 -829 -20 -829 20 -749 27 -651 34',5.6)
  if(turn<.95){
  p('M-630 -74 L-465 -129 Q-370 -149 -275 -129 Q-165 -99 -14 -96 Q-150 -80 -259 -84 L-430 -38Z','bronze','#211d18',2.6,true)
  p('M-604 -69 L-454 -118 -342 -119 -267 -95 -180 -90 -397 -66Z','coal')
  edge('M-454 -123 Q-285 -96 -98 -91',2.5,'#ef9850')
  }
  p('M-628 -40 L-514 -81 -385 -91 -275 -62 -233 -36 -235 -12 -433 -28 -520 -7 -627 -8Z','blue')
  p('M-482 -65 L-419 -74 -323 -65 -275 -48 -273 -35 -420 -47 -471 -29Z','coal')
  p('M-692 -26 L-465 -38 -341 -19 -310 3 -334 16 -421 14 -480 2 -525 16 -688 12Z','steel')
  p('M-529 22 L-420 24 -345 36 -283 24 -268 42 -322 63 -486 51Z','under')
  p('M-333 -11 L-265 -43 -198 -42 -152 -31 -146 31 -188 48 -271 44 -307 29Z','steel')
  p('M-295 -1 L-198 -6 -164 14 -161 31 -190 45 -269 40Z','coal')
  p('M-191 -41 L-133 -32 -128 30 -189 42 Q-211 -8 -191 -41Z','under')
  p('M-170 -34 L-111 -33 Q-119 -2 -108 31 L-172 32 Q-185 0 -170 -34Z','graphite')
  edge('M-333 -9 L-267 -38 -193 -38 M-171 -29 L-115 -28')
  if(turn<.95){
  line('M-709 -61 L-542 -82 -451 -123 Q-363 -140 -278 -121 Q-146 -91 -14 -96',5.9)
  line('M-20 -95 Q-182 -78 -275 -86 L-384 -65',3.5)
  }else line('M-698 -33 L-487 -60 -394 -70 -325 -50 -213 -33',5.5)
  line('M-718 36 L-371 61 -308 55 -277 45 -192 47 -138 32 -46 29',6.6)
  line('M-401 -77 L-323 -57 -252 -45 -200 -42 -148 -33 -57 -30',4.7)
  line('M-565 -22 L-337 -9 -292 17 M-190 -40 Q-210 0 -187 40 M-125 -32 Q-137 -1 -126 31',3.6)
  line('M39 -29 L1200 -36 M39 29 L1200 39',5.6)
 }
 // Far hand. The tips break the lower diagonal in silhouette.
 {
  const [p,line,edge]=space(far)
  for(let j=0;j<4;j++){
   const u=-44+j*24,v=[-8,-13,-10,-3][j],b=44+[0,6,3,-2][j]
   const d='M'+u+' '+v+' q-1 -13 10 -13 q12 -1 14 11 l0 '+(b-v-7)+' q-2 10 -11 11 q-10 0 -13 -9Z'
   p(d,j<3?'steel':'blue','#202931',2,true)
   edge('M'+(u+4)+' '+(v-5)+' l1 16',1.45)
   edge('M'+u+' 16 q11 5 24 -1',1.55,'#263744')
   line('M'+(u+1)+' 30 L'+(u+1)+' '+(v-3)+' q6 -13 17 -7 l5 11',3.7)
  }
  p('M-60 37 Q-70 -22 -50 -37 L-17 -38 Q-3 -24 -21 -16 L-32 -9 Q-36 30 -18 48 L-29 64Z','light','#172532',2.7,true)
  edge('M-56 21 L-51 -9 -42 -24 -19 -29',2.55)
  line('M-45 58 Q-72 21 -57 -27 Q-42 -49 -16 -37 L-11 -25 -31 -9 -28 17',4.8)
  line('M-25 45 Q6 61 46 40',3.5)
  line('M-11 71 Q9 80 26 70 L49 39',4.8)
 }
 // Near sleeve, articulated as three increasingly foreshortened volumes.
 {
  const [p,line,edge]=space(front)
  p('M12 -32 L93 -44 267 -57 331 -64 426 -61 570 -65 901 -111 989 245 579 175 359 93 220 64 49 38Z','under','#121c24',3,true)
  p('M300 -52 L352 -69 449 -69 Q498 -62 574 -12 L583 93 528 139 432 123 332 87 296 34Z','steel','#222e37',3)
  p('M413 20 L533 -35 700 -35 926 -69 960 224 562 173 433 134 395 76Z','coal','#0e151e',3,true)
  p('M470 24 L583 -20 789 -33 845 24 726 103 530 94 479 70Z','under')
  p('M465 33 L510 98 635 116 652 155 464 127 435 80Z','blue')
  edge('M426 94 Q403 53 430 26 L539 -24 799 -42',3.6,'#a2afb1')
  edge('M494 55 L555 82 696 91',1.8,'#627787')
  for(let i=0;i<4;i++)edge('M'+(361+i*10)+' 7 l21 -17',4,'#2b3741')
  p('M46 -31 L196 -49 313 -59 335 -43 319 44 302 74 238 66 132 51 73 39 37 22Z','blue')
  p('M60 12 L162 17 222 33 248 55 151 47 80 34Z','steel')
  p('M260 7 L322 8 316 49 299 73 256 64Z','under')
  p('M23 -27 L88 -40 115 -51 155 -51 193 -66 287 -89 351 -99 338 -56 312 -31 287 7 122 -5 50 -6Z','light','#17212b',2.5,true)
  p('M41 -22 L132 -24 220 -15 289 -15 283 5 106 -4 53 -5Z','blue')
  p('M256 -73 L344 -95 315 -54 293 -55 284 -30 271 -35Z','steel')
  edge('M63 -33 L134 -48 180 -52 282 -82 341 -93',2.7,'#eef0e2')
  edge('M127 -24 L196 -22 187 -48 208 -61 218 -31 261 -24 272 -7',3.4,'#273741')
  for(let j=0;j<3;j++){
   const d=89+j*23
   p('M'+d+' -39 l7 -16 l12 -2 l-5 19Z','steel','#324553',1.7)
  }
  line('M14 -28 L95 -43 152 -49 217 -70 350 -98 335 -57 305 -24 284 6 127 -4 62 -5',5.8)
  line('M43 33 Q125 56 201 59 L297 76 368 92 448 133 677 186',5.4)
  line('M331 -62 Q407 -84 513 -25 L709 -41',5.8)
  line('M420 96 Q399 53 427 24 L528 -28 M181 -50 L189 -25 230 -21 M301 9 L295 65',3.9)
 }
 {
  const [p,line,edge]=space(near)
  const palm='M-48 -6 Q-43 -35 -31 -42 L4 -52 36 -39 55 -20 52 19 29 35 -6 47 -34 37Z'
  p(palm,'under','#192632',2.6,true)
  p('M-37 -9 L-26 -33 -3 -41 27 -32 30 -11 14 18 -13 24 -38 15Z','steel')
  for(let i=0;i<4;i++){
   const u=-49+19*i,v=30+[0,7,6,-1][i]
   p('M'+u+' 10 l15 -5 6 19 -7 '+(v-17)+' -12 -1 -5 -13Z','blue','#1d272e',1.65,true)
   edge('M'+(u+2)+' 15 l2 13 5 3',1.7)
   line('M'+(u+2)+' 10 L'+(u-1)+' 26 l4 13 9 2',3.55)
  }
  p('M-2 -45 Q15 -55 31 -42 L65 -31 83 6 42 24 14 15 -8 -17Z','blue')
  edge('M4 -43 Q28 -37 45 -20 L52 1',2)
  line('M-48 22 L-47 -9 Q-42 -39 -27 -42 L4 -49 22 -46 54 -31',5.5)
  line('M-43 36 L-26 47 6 47 44 28 67 4 M17 -43 Q2 -21 21 13',4.8)
 }
 return {objects,paths:[],x,y,X,Y}
}
const costume={
 coal:['#455866','#253645','#15212c','#0d1721'],
 under:['#647888','#445865','#223747','#192531'],
 graphite:['#19232d','#7e909d','#435362','#0f1823'],
 blue:['#8eabba','#657f90','#445966','#2d3e49'],
 steel:['#aabdc9','#869ca8','#627c8c','#425561'],
 light:['#d8e2da','#aec2c7','#8ba2b0','#637d8e'],
 bronze:['#ffe1a8','#efac5c','#ae562a','#71351b']
}
function stageDraw(ctx,d,view,small=false){
 const body=view==='volume'||view==='mask',paper=view==='paper'
 ctx.save()
 if(d.move)ctx.translate(...d.move)
 ctx.lineJoin=ctx.lineCap='round'
 for(const {mat,marks} of d.objects){
  ctx.save()
  ctx.transform(mat.a,mat.b,mat.c,mat.d,mat.e,mat.f)
  for(const {d:data,shade,stroke,thickness,solid,w} of marks){
   const path=new Path2D(data)
   if(w){
    if(view==='mask')continue
    if(body){
     if(w<4.1)continue
     ctx.strokeStyle='#ffbf6a';ctx.lineWidth=2.2;ctx.stroke(path)
    }else drawInk(ctx,path,paper?'#c95808':'#ff9d32',w*(small?1.5:1),w>=5?'gesture':'detail',data)
    continue
   }
   if(!body){
    if(solid){ctx.fillStyle=paper?'#f4f2ec':'rgba(18,26,35,.84)';ctx.fill(path)}
    continue
   }
   if(view==='mask'){if(shade){ctx.fillStyle='white';ctx.fill(path)}continue}
   if(shade){
    const v=shapeBounds(data),grad=ctx.createLinearGradient(v.x,v.y,v.x+v.w*.11,v.y+v.h)
    costume[shade].forEach((col,j)=>grad.addColorStop([0,.31,.65,1][j],col))
    ctx.fillStyle=grad;ctx.fill(path)
   }
   ctx.strokeStyle=stroke;ctx.lineWidth=thickness;ctx.stroke(path)
  }
  ctx.restore()
 }
 ctx.restore()
}
const boundCache=new Map()
function shapeBounds(data){
 if(boundCache.has(data))return boundCache.get(data)
 const node=document.createElementNS('http://www.w3.org/2000/svg','path')
 node.setAttribute('d',data)
 const count=Math.max(16,Math.min(90,Math.ceil(node.getTotalLength()/10)))
 const xs=[],ys=[]
 for(let j=0;j<=count;j++){
  const v=node.getPointAtLength(node.getTotalLength()*j/count)
  xs.push(v.x);ys.push(v.y)
 }
 const x=Math.min(...xs),y=Math.min(...ys),box={x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}
 boundCache.set(data,box)
 return box
}

let stageOwner,stagePlate,stageLoading
async function preloadStage(q){
 if(!q?.plan?.stageRig)return
 if(stageOwner!==m||!stageLoading){
  const owner=stageOwner=m
  stagePlate=null
  stageLoading=getImage(q.plan.stageRig.back).then(img=>{
   if(owner===stageOwner)stagePlate=img
  }).catch(error=>{if(owner===stageOwner)stageLoading=null;throw error})
 }
 return stageLoading
}
function paintStage(ctx,q,f,src,alpha){
 const g=m.camera?.gate||[0,0,1,1],w=m.width,h=m.height
 ctx.drawImage(src,0,0,w,h)
 ctx.save()
 ctx.beginPath();ctx.rect(w*g[0],h*g[1],w*(g[2]-g[0]),h*(g[3]-g[1]));ctx.clip()
 ctx.scale(w/1322,w/1322)
 if(stageOwner===m&&stagePlate)drawBackdrop(ctx,f,stagePlate)
 if(alpha){
  ctx.globalAlpha=alpha/100
  ctx.drawImage(src,0,0,1322,h*1322/w)
  ctx.globalAlpha=1
 }
 stageDraw(ctx,positionedDrawing(q,f,1322,h*1322/w),'volume')
 ctx.restore()
}
