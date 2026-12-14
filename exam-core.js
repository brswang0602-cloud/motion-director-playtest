'use strict'
// Local-only scorer. No clip IDs, model names, annotations or user data are used for classification.
;(()=>{
 const topics=Object.freeze({
  contact:'接触',framing:'机位与遮挡',pose:'姿态与剪影',rhythm:'节奏与间距',
  support:'重心与步态',overlap:'传力与跟随',acting:'表演意图'
 })
 const keys=Object.keys(topics)
 const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key)
 const code=s=>typeof s==='string'&&(own(topics,s)?s:keys.find(k=>topics[k]===s))||null
 const clean=s=>typeof s==='string'?s.slice(0,600).toLowerCase().replace(/\s/g,''):''
 // Match relationships, not isolated object names. A blocked hand is a framing problem
 // unless the wording actually describes a contact failure.
 const patterns={
  contact:[/接触|贴合|穿插|穿模|穿透|穿帮|交穿|悬空|离缝|触点|脱手|握空|空握|虚握|抓空|握持|未握|没(?:有)?握|没(?:有)?抓|握不住|握偏|没(?:有)?碰到|(?:手|指|掌|道具|物体|物件|物品|桌面|接点|掌心).{0,18}(?:脱离|错位|间隙|缝隙|空隙|漏光|分离|分开|偏离|滑动|滑脱|偏移|脱开|飘离|没碰|没贴|有缝|未贴|悬浮|滑移|脱节|留白|相离)|contact|clipping/,
    /间隙|缝隙|脱离|错位|分离|贴紧|相交|抓握|相碰|不贴|留缝/],
  support:[/重心|质心|移重|承重|步态|步频|跨步|步幅|支撑[脚腿足面点]|支承|脚滑|滑步|滑脚|滑足|踏空|踏地|踩空|落脚|步伐|脚步|换脚|换重|配重|(?:足|脚|鞋).{0,10}(?:打滑|滑动|滑移|漂移|位移|锁定|平移|滑行|锁地|飘移|漂浮|漂滑|没踩|发飘|滑出|未锁|踩实)|(?:落地|着地).{0,7}(?:缓冲|支撑|不稳|发飘|踩实)|weightshift|foot(?:slide|slip|plant)/,
    /骨盆|髋部|腾空|落地|着地|地面|平衡|支撑|离地|膝盖|起跳|步子|足底|脚底/],
  framing:[/机位|镜头|镜位|运镜|画幅|构图|景别|切镜|切点|转场|切换镜|出画|入画|越轴|焦距|推拉|视野|视域|画心|视点|视觉中心|画面中心|视线引导|地平线|前景|遮挡|遮住|挡住|挡视线|挡镜|被挡|挡脸|占屏|贴边|贴近画|画框|画外|截断|剪切点|跳轴|取景|相机|camera|framing|occlusion/,
    /视角|中心区|视区|被裁|裁切|裁掉|出框|画边|边缘|透视|特写|近景|远景|画面切换/],
  overlap:[/传力|力的传|力传|发力顺序|发力链|动力链|力量传|重叠动画|跟随|随动|先导|领动|滞后|拖尾|余势|余振|余摆|余动|惯性|错峰|错帧|错时|次级运动|次要动作|(?:肩|髋|手|腰|胯|胸|腕|头|臂|末端|四肢|躯干|衣摆|发梢|头发|尾巴).{0,14}(?:同拍|同步|同时|一起|同帧|齐停|齐动|拖后|抢先|迟滞|延迟)|(?:同步|一起|同时|同帧)(?:启停|制动|启动|停下|落定)|overlap|followthrough/,
    /带动|传递|主次|迟滞|收势|跟进|拖拽|衔接顺序|错开|先后|领起|先动|滞留/],
  acting:[/表演|意图|意愿|动机|情绪|情感|眼神|表情|神态|情境|性格|心理|视线落点|视线目标|眼睑|视线游离|僵硬感|面部|紧张感|角色状态|注意力|情节|反应不足|蓄能感|蓄力感|acting|expression/,
    /视线|凝视|眼睛|迟疑|神情|紧张|放松|表意|蓄力|蓄能|目的|情感|情绪/],
  pose:[/姿势|姿态|轨迹.{0,4}(?:折返|反折|突跳)|剪影|负形|负空间|轮廓|动作线|动势线|造型|切线相切|重合|轮廓相切|关节反折|反关节|轴线|肢体重叠|手型|手形|轮廓粘|粘连|贴身|姿形|pose|silhouette/,
    /轨迹|腕部|弧线|动势|肢体|姿态|折返|扭曲|可读性|僵硬|方向感/],
  rhythm:[/节奏|节拍|拍点|帧间距|间距|时值|时长|时间分配|加速|减速|变速|缓入|缓出|等速|匀速|快慢|速度|停顿|停帧|停留|定格|僵停|跳帧|丢帧|掉帧|卡帧|重帧|顿挫|卡顿|停滞|拖拍|抢拍|密度|时机|过快|过慢|过长|过短|拖沓|timing|spacing|hold/,
    /预备|预动|预期|缓冲|启动|停住|收尾|断拍|不连贯|迟缓|猝停|滞空/]
 }
 const aliases={space:'framing',空间:'framing',构图:'framing',机位:'framing',姿态:'pose',姿势:'pose',剪影:'pose',节奏:'rhythm',表演:'acting',重心:'support',传力:'overlap'}
 function classify(issue){
  if(!issue||typeof issue!=='object')return null
  const explicit=code(issue.topic)
  if(explicit)return explicit
  const category=clean(issue.category),fallback=code(category)||(own(aliases,category)?aliases[category]:null)
  const fields=[clean(issue.title),clean(issue.observation),clean(issue.advice||issue.suggestion||issue['建议'])]
  let best=null,max=0
  for(const [topic,[specific,hint]] of Object.entries(patterns)){
   let rank=topic===fallback?3:0
   fields.forEach((s,i)=>{
    if(s)rank+=specific.test(s)?[16,9,4][i]:hint.test(s)?[5,2,1][i]:0
   })
   if(rank>max){best=topic;max=rank}
  }
  return best
 }
 function number(x,name){
  if(!Number.isSafeInteger(x)||x<0)throw new TypeError(name+'须为非负整数')
  return x
 }
 function entry(q){
  if(!q||typeof q!=='object'||Array.isArray(q))throw new TypeError('无效的评分项')
 }
 function range(q){
  if(number(q.start,'起始帧')>number(q.end,'结束帧'))throw new TypeError('起始帧晚于结束帧')
 }
 // Successive shortest augmenting paths on a unit-capacity bipartite graph.
 // Always maximize valid pair count first, then minimize total distance to target intervals.
 // Reverse residual edges allow earlier pairings to be replaced rather than greedily locked in.
 function match(truth,issues,tolerance){
  const n=truth.length,m=issues.length,source=n+m,sink=source+1
  const graph=Array.from({length:sink+1},()=>[])
  function edge(u,v,cost){
   const fwd={to:v,cost,open:true},rev={to:u,cost:-cost,open:false}
   fwd.reverse=rev;rev.reverse=fwd
   graph[u].push(fwd);graph[v].push(rev)
  }
  const tags=issues.map(classify)
  truth.forEach((t,i)=>{
   const tag=code(t.topic)
   edge(source,i,0)
   issues.forEach((q,j)=>{
    if(tags[j]!==tag)return
    const error=Math.max(0,t.start-q.frame,q.frame-t.end)
    if(error<=tolerance)edge(i,n+j,error)
   })
  })
  issues.forEach((_,j)=>edge(n+j,sink,0))
  while(true){
   const dist=Array(graph.length).fill(Infinity),prev=[],queued=[],queue=[source]
   dist[source]=0
   for(let h=0;h<queue.length;h++){
    const u=queue[h]
    queued[u]=false
    if(u===sink)continue
    for(const e of graph[u]){
     if(!e.open||dist[u]+e.cost>=dist[e.to])continue
     dist[e.to]=dist[u]+e.cost;prev[e.to]=e
     if(!queued[e.to]){queue.push(e.to);queued[e.to]=true}
    }
   }
   if(!prev[sink])break
   for(let u=sink;u!==source;){
    const e=prev[u]
    e.open=false;e.reverse.open=true;u=e.reverse.to
   }
  }
  const matches=[],missed=[],used=new Set()
  for(let i=0;i<n;i++){
   const e=graph[i].find(e=>e.to!==source&&!e.open)
   if(!e){missed.push(i);continue}
   const issueIndex=e.to-n
   matches.push({truthIndex:i,issueIndex,error:e.cost});used.add(issueIndex)
  }
  const extra=[]
  for(let j=0;j<m;j++)if(!used.has(j))extra.push(j)
  return {matches,missed,extra}
 }
 function metrics({matches,missed,extra},sampleCount,negativeCases,falsePositiveCases){
  const tp=matches.length,fn=missed.length,fp=extra.length
  const truthCount=tp+fn,issueCount=tp+fp
  const sumError=matches.reduce((s,v)=>number(s+v.error,'累计帧差'),0)
  return {tp,fp,fn,truthCount,issueCount,sampleCount,positiveCases:sampleCount-negativeCases,
   negativeCases,falsePositiveCases,cleanNegatives:negativeCases-falsePositiveCases,
   smallSample:sampleCount<5||truthCount<5,precision:issueCount?tp/issueCount:null,
   recall:truthCount?tp/truthCount:null,f1:truthCount+issueCount?2*tp/(truthCount+issueCount):null,
   mae:tp?sumError/tp:null,sumError,matches,missed,extra}
 }
 function score(truth,issues,{tolerance=2}={}){
  if(!Array.isArray(truth)||!Array.isArray(issues))throw new TypeError('需提供标注与检出数组')
  number(tolerance,'定位容差')
  for(const t of truth){
   entry(t);range(t)
   if(!code(t.topic))throw new TypeError('无效的标注主题')
  }
  for(const q of issues){
   entry(q);number(q.frame,'定位帧')
   if(own(q,'start')||own(q,'end'))range(q)
  }
  return metrics(match(truth,issues,tolerance),1,truth.length?0:1,!truth.length&&issues.length?1:0)
 }
 // Concatenate scored samples, never match a prediction against a different clip.
 function aggregate(scores){
  if(!Array.isArray(scores))throw new TypeError('需提供评分数组')
  const matches=[],missed=[],extra=[]
  let n=0,m=0,count=0,neg=0,wrong=0
  for(const s of scores){
   entry(s)
   for(const [key,list] of [['tp','matches'],['fp','extra'],['fn','missed']]){
    if(!Array.isArray(s[list])||number(s[key],key)!==s[list].length)throw new TypeError('评分明细与计数不一致')
   }
   const size=number(s.sampleCount,'样本数'),nc=number(s.negativeCases,'负样本数'),fc=number(s.falsePositiveCases,'负样本误报数')
   if(fc>nc||nc>size)throw new TypeError('无效的样本统计')
   for(const x of s.matches)matches.push({truthIndex:n+number(x.truthIndex,'标注序号'),issueIndex:m+number(x.issueIndex,'检出序号'),error:number(x.error,'帧差')})
   for(const x of s.missed)missed.push(n+number(x,'标注序号'))
   for(const x of s.extra)extra.push(m+number(x,'检出序号'))
   n+=s.tp+s.fn;m+=s.tp+s.fp;count+=size;neg+=nc;wrong+=fc
  }
  return metrics({matches,missed,extra},count,neg,wrong)
 }
 window.examCore=Object.freeze({topics,classify,score,aggregate})
})()
