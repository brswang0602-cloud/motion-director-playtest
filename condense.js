'use strict'
// Synchronous, local editorial pass. Only the supplied wording can contribute
// an instruction. The library's reusable rules and other reviews stay separate.
;(()=>{
 const uniq=a=>[...new Set(a)]
 const empty=()=>({title:'',note:'',advice:'',category:'pose',tags:[],suggestedFrame:null})
 const plain=v=>typeof v==='string'?v.normalize('NFKC')
  .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ')
  .replace(/<[^<>\n]*?>/g,p=>/^<\/?[a-z][^>]*>$/i.test(p)?' ':p)
  .replaceAll('<','＜').replaceAll('>','＞').replace(/[ \t]+/g,' ').trim():''
 const nums='零一二三四五六七八九'
 function integer(s){
  if(/^\d+$/.test(s))return Number(s)
  s=s.replaceAll('两','二').replaceAll('〇','零')
  if(!/[十百千]/.test(s))return Number(Array.from(s,c=>nums.indexOf(c)).join(''))
  let total=0,current=null,prev=10000
  for(const ch of s){
   const scale=({千:1000,百:100,十:10})[ch]
   if(scale){
    if(prev<=scale||current===0||(current===null&&scale!==10))return NaN
    total+=(current??1)*scale;current=null;prev=scale
   }else{
    if(current!==null&&current!==0)return NaN
    current=nums.indexOf(ch)
   }
  }
  return total+(current||0)
 }
 // A numbered duration ("再停两帧") is never a timecode. Ambiguous references
 // or invalid coordinates must not move the playhead to the current frame.
 function suggested(s,count){
  const re=/(?<![a-z0-9_])F\s*(\d+)(?![a-z0-9_]|\.\d)|第\s*(\d+|[零〇一二两三四五六七八九十百千]+)\s*帧/gi
  const found=Array.from(s.matchAll(re))
  if(!found.length)return null
  const values=found.map(m=>integer(m[1]||m[2]))
  const valid=n=>Number.isSafeInteger(n)&&n>=0&&(count==null||n<count)
  if(!values.every(valid))return null
  if(found.some(m=>/(?:不要|不是|并非|排除|别看|不在|不看|跳过)\s*$/.test(s.slice(0,m.index))))return null
  if(uniq(values).length>1){
   if(values.length!==2)return null
   const between=s.slice(found[0].index+found[0][0].length,found[1].index)
   if(!/^\s*(?:到|至|[-–—~])\s*$/.test(between)||values[1]<values[0])return null
  }
  const end=s.slice(found.at(-1).index+found.at(-1)[0].length).match(/^\s*(?:到|至|[-–—~])\s*(\d+)(?![\d.])/)
  if(end&&(!valid(+end[1])||+end[1]<values.at(-1)))return null
  return values[0]
 }
 const lead=/^(?:(?:嗯+|呃+|唔+|我(?:个人)?(?:觉得|感觉|认为|想说的是|希望)|我想提一下|麻烦你们?|请帮我|说白了|其实|就是说|还有就是|这(?:个地方|一块|边|里)(?:的话)?|然后呢|并且|以此来)\s*)+/
 const anchor=/^(?:F\d+(?![a-z0-9._])|第[\d零〇一二两三四五六七八九十百千]+帧)(?:附近|左右)?(?!\s*(?:附近|左右|之后|以前|再|前|后|到|至|起|开始|时|[-–—~]))\s*/i
 function trim(v){
  return v.trim().replace(lead,'').replace(/(?:了吧|好吧|对吧|这样子|吧|啊|呢|嘛|哈)+$/,'').trim()
 }
 function edit(v){
  let s=trim(v)
  if(!s||/^(?:好的?|那个|这个|就是|然后|可以吗|看一下|怎么说|就这样|(?:的)?是一个比较大的问题)$/.test(s))return ''
  // Retain relative timing, quantities, side, question markers and negation.
  s=s.replace(/手碗(?=带|主|颤|抖|微颤)/g,'手腕')
   .replace(/手指头/g,'手指').replace(/整个手掌/g,'整掌').replace(/手心/g,'掌心')
   .replace(/(?:整个|整体)\s*pose\b/gi,'整体姿势').replace(/\bpose\b/gi,'姿势')
   .replace(/胳膊/g,'手臂').replace(/肩膀/g,'肩部').replace(/的时候/g,'时')
   .replace(/画面(?:的)?(?:视觉)?中心(?:点)?|视觉中心点|镜头中心/g,'画心')
   .replace(/来进行优化|来进行调整/g,'').replace(/来表现出|来模拟出/g,'表现')
   .replace(/手指动态的僵硬感/g,'指节的紧绷感').replace(/(?:增强|加强)指节的紧绷感/g,'增强指节张力')
   .replace(/^手指(?:的动作)?(?:应该|需要|要)?(?:增强|加强)(一些|一点)?僵硬感$/,'手指增强$1紧绷感')
   .replace(/轻微的?抖动/g,'微颤').replace(/带动整掌去(?=颤)/g,'带动整掌')
   .replace(/((?:左|右)?(?:手指|手腕|整掌))的(?=颤抖|抖动|微颤|轨迹|弧线)/g,'$1')
   .replace(/轻微颤[动抖]/g,'微颤').replace(/颤抖(?:之中)?/g,'颤动')
   .replace(/^(?:应该)?(?:更多)?以手腕颤动为主[、和与]手指颤动为辅$/,'手腕主颤，手指跟颤')
   .replace(/(手腕|手指)颤动为主/g,'$1主颤').replace(/(手腕|手指)颤动为辅/g,'$1跟颤')
   .replace(/(手腕|手指|指节|整掌)都在颤动/g,'$1颤动')
   .replace(/^(?:要|需要|应该)(?=增强|强化|保持|保留|明确|核对)/,'')
   .replace(/(手腕|手指|手臂|肩部|躯干|骨盆|脚掌)和(?=手|肩|腰|胯|身|躯干|骨盆)/g,'$1与')
   .replace(/往(?=左|右|上|下|前|后)/g,'向')
   .replace(/(?<=[\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g,'')
   .replace(/^(双手|双臂|[左右]手)[和与](道具|手臂|前臂|躯干|肩部)的姿势整体(?=下压|上抬|下移|压低|前移|后撤)/,'$1与$2整体')
   .replace(/^(?:给)?(画心|视野|画面上方|画面下方)(至少|至多|最多)?留出\s*(\d+(?:\.\d+)?%)\s*(?:的)?空间$/,'$1$2留出$3')
   .replace(/^(别|不要)把(画心|视野|镜头)挡这么久$/,'$1长时间遮挡$2')
   .replace(/^(?:这个|这段)(?:镜头|动作)(?:我觉得)?(?:这个地方)?太拖了$/,'节奏拖沓')
   .replace(/(力的传递|传力|动势线|运动轨迹|弧线)(?:有点)?(?:断掉了|断了|不太顺|不顺畅|没接上)$/,'$1不连贯')
   .replace(/(轨迹|弧线)折了一下$/,'$1出现折角')
   .replace(/剪影(?:这一块)?(?:看起来)?(?:并)?(?:读不清|看不清楚?|不清楚|不够清晰)$/,'剪影不清')
   .replace(/(停顿|预备|起势|收势|缓冲)(?:的时间|时间)?太(长|短)了?$/,'$1时值偏$2')
   .replace(/(时值|节奏|帧间距)(?:有点)?(?:太均匀|太平均|太匀)了?$/,'$1过于均匀')
   .replace(/(遮挡|挡住?)(画心|视野|镜头)(?:的时间)?太(?:久|长)了?$/,'遮挡$2时间过长')
   .replace(/^(支撑脚|重心|骨盆|落地)(?:看起来)?(?:有点|太)?(?:发飘|漂浮|不太稳)了?$/,'$1不稳')
   .replace(/^(?:这个)?姿势(?:看起来)?(?:不够|不)好看$/,'姿势美感不足')
  return s.trim()
 }
 const negative=/别|不(?!错)|无须|无需|避免|禁止|勿|没|未|严禁|而非|并非/
 const measure=/\d|[零〇一二两三四五六七八九十百千半]+(?:帧|拍|秒|度|次|步|段|成|倍|下|指|根|分之|厘米|毫米)/
 const timing=/先|再(?!强调|说一下)|随后|然后|提前|延后|延迟|晚|早|同步|同拍|保持|仍|持续|保留|才/
 const spatial=/向[左右上下前后]|[左右](?:侧|手|脚|腿|臂|肩|掌|腕|膝|肘)|上抬|下压|压低|拉远|推近/
 const action=/调整|抬|转|压|移|降|收|放|提|拉|推|起|停|跟|带动|主颤|领动|绷|发力|增强|加强|减|加|延|缩|改|错开|留|稳|控制|减弱|避免|保持|明确|核对|保留|分开|先|再|锁|贴|压|减速|加速/
 const conditional=/^(?:若|如果|只要|只有|除非|要是|假如|等到|宁可|一旦|当.+时)|(?:的话|前提下|时才)$/
 const subjects=/(?:左侧|右侧|左|右|近侧|远侧|双)?(?:手腕|手指|掌心|整掌|手掌|腕部|指节|肩部|肩胯|腰胯|骨盆|躯干|胸腔|肩|胯|手臂|前臂|上臂|肘部|手肘|手|支撑脚|脚掌|脚尖|脚跟|脚踝|脚|膝盖|小腿|大腿|头部|头发|发梢|衣摆|披风|尾巴|视线|眼神|面部|道具|角色)/g
 function describe(s){
  const subject=uniq(s.match(subjects)||[])
  let body=subject.slice(0,2).join('与')
  if(body.length>9)body=subject[0]
  const topic=(category,title,tag)=>({category,title,tags:uniq([tag,...subject]).slice(0,5)})
  if(/画心|视野|遮挡|挡住|挡镜|挡得|画面中心|视觉中心|占屏/.test(s))
   return topic('space',/画心|视觉中心|视野/.test(s)?'画心留白与遮挡范围':'画面遮挡与主体构图','遮挡')
  if(/机位|构图|景别|运镜|出画|入画|画框|画幅|切镜|切点|镜头|相机|地平线/.test(s))
   return topic('space',/切镜|切点/.test(s)?'切镜前后的动作衔接':'镜头机位与画面构图','构图')
  if(/剪影|负形|轮廓粘连|外轮廓/.test(s))return topic('pose','关键姿势的剪影与负形','剪影')
  if(/接触|悬空|没(?:有)?握|未握|空握|间隙|穿插|滑脱|没碰到|脱离/.test(s))
   return topic('pose',body?body+'的接触关系':'动作接触与位置关系','接触')
  if(/颤|抖动|抖/.test(s)&&/手|掌|指|腕/.test(s)){
   const aim=s.match(/蓄能|蓄力/)
   return topic('pose',aim&&!/(?:不(?:是|要|用)|别|非).{0,3}(?:蓄能|蓄力)/.test(s)?aim[0]+'时的手部张力':'手部颤动的主次关系','颤动')
  }
  if(/重心|承重|支撑|脚.{0,6}滑|滑步|脚底|落地不稳/.test(s))return topic('pose','身体重心与支撑关系','重心')
  if(/重叠(?:动作|动画)|跟随|余摆|余动|同起同停|错开|同步启动|滞后|拖尾|随动/.test(s))
   return topic('rhythm',body?body+'的跟随时序':'重叠动作与跟随时序','重叠动作')
  if(/传力|力的传递|发力|力没传|动力链/.test(s))return topic('pose','动作发力与传递顺序','力的传递')
  if(/节奏|节拍|停顿|停留|时值|速度|预备|快慢|过快|过慢|提前|延迟|延后|错峰|缓入|缓出|间距|时间|[早晚慢快停加减多留].{0,5}[帧拍秒]|timing|spacing/i.test(s))
   return topic('rhythm',/帧间距|spacing/i.test(s)?'帧间距与速度变化':'动作节奏与时值分配','节奏')
  if(/轨迹|弧线|折返|运动路径/.test(s))return topic('pose',(body||'动作')+'的运动轨迹','轨迹')
  if(/动势|姿势|造型|关键帧/.test(s))return topic('pose','关键姿势与动作动势','姿势')
  if(/表演|情绪|眼神|视线|表情/.test(s))return topic('pose','角色表演与动作意图','表演')
  return topic('pose',body?body+'的关键姿态调整':'动作表现与修改重点','动作反馈')
 }
 // Keep paired qualifications attached. The screen annotation may name a
 // topic when a condition is too long to express safely as an instruction.
 function units(s){
  const parts=s.split(/[,，。；;！!\n]+|(?<=\D):|(?<=[?？])|(?<=\D)\.(?=\s|$)/)
   .map(edit).filter(Boolean).flatMap(line=>line.split('，')).filter(Boolean)
  const out=[]
  let linked=false
  for(const p of parts){
   const prev=out.at(-1)
   if(prev===p)continue
   if(prev&&(linked||/^(?:而是|才|否则|那么|也不要|而非|而不是|也别|就让|才能|再让)/.test(p)))out[out.length-1]+='，'+p
   else out.push(p)
   linked=conditional.test(p)||/^(?:不是|并不是|并非|并不只是|不只是)/.test(p)
  }
  return out
 }
 function weight(p){
  return 9*negative.test(p)+7*measure.test(p)+5*timing.test(p)+4*spatial.test(p)+5*action.test(p)+2*subjectsPresent(p)-4*(p.length<4)-3*/^(?:表现|为了|因为|所以|例如|比如)/.test(p)
 }
 const subjectsPresent=p=>p.search(subjects)>=0
 function shortNote(parts,title){
  const hasSeveral=parts.join('，').match(/F\d+|第[\d零〇一二两三四五六七八九十百千]+帧/gi)?.length>1
  const lines=parts.map((p,i)=>i||hasSeveral?p:trim(p.replace(anchor,''))).filter(Boolean)
  if(!lines.length)return title
  if(lines.join('，').length<=22)return lines.join('，')
  let best='',value=-Infinity
  for(let i=0;i<lines.length;i++){
   let text='',rank=0
   for(let j=i;j<lines.length;j++){
    text+=(text?'，':'')+lines[j]
    if(text.length>22)break
    rank+=weight(lines[j])
    if(/^(?:而是|否则|那么|才|以便|来表现|例如|比如|时|以后|左右|的|再跟|的话)/.test(text)||!text.replace(anchor,'').trim())continue
    if(conditional.test(text)&&!text.includes('，'))continue
    const score=rank+3*(text.length>=8&&text.length<=16)+3*subjectsPresent(text)
    if(score>value){best=text;value=score}
   }
  }
  return best||title
 }
 function advice(parts){
  let chosen=parts
  if(parts.join('，').length>54){
   const must=p=>negative.test(p)||measure.test(p)||spatial.test(p)||timing.test(p)||conditional.test(p)
   const picked=new Set(parts.flatMap((p,i)=>must(p)?[i]:[]))
   let size=[...picked].reduce((n,i)=>n+parts[i].length+1,0)
   const ranked=parts.map((p,i)=>({i,w:weight(p)})).filter(x=>x.w>0).sort((a,b)=>b.w-a.w)
   for(const {i} of ranked)if(!picked.size||(!picked.has(i)&&size+parts[i].length+1<=55)){
    picked.add(i);size+=parts[i].length+1
   }
   chosen=picked.size?parts.filter((p,i)=>picked.has(i)):parts.slice(0,1)
  }
  const text=chosen.join('，').replace(/[?？]，(?=.*[?？])/gu,'，').replace(/([?？])，/g,'$1')
  if(text.length<=27||chosen.length<2||/[?？]/.test(text))return text+(/[?？]$/.test(text)?'':'。')
  let split=0,delta=Infinity,width=-1
  for(let i=1;i<chosen.length;i++){
   width+=chosen[i-1].length+1
   if(width<6||/^(?:表现|才|而是|同时|以便)/.test(chosen[i]))continue
   const d=Math.abs(text.length/2-width)
   if(d<delta){delta=d;split=i}
  }
  return split?chosen.slice(0,split).join('，')+'。'+chosen.slice(split).join('，')+'。':text+'。'
 }
 window.mdCondense=function(raw,{count}={}){
  const s=plain(raw).replace(/(?<![a-z\d_])f\s*(?=\d)/gi,'F')
   .replace(/第\s+([\d零〇一二两三四五六七八九十百千]+)/g,'第$1')
   .replace(/([\d零〇一二两三四五六七八九十百千])\s+(?=[帧拍度秒%])/g,'$1')
   .replace(/(?<=[\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g,'')
  const parts=units(s)
  if(!parts.length)return empty()
  const profile=describe(parts.join('，'))
  const label=profile.title.length<8?'核对'+profile.title:profile.title
  const note=shortNote(parts,label)
  const title=label.length<8?'当前'+label:label
  return {...profile,title,note,advice:advice(parts),suggestedFrame:suggested(s,count)}
 }
})()
