'use strict'
;(()=>{
 const create=(tag,id,cls,html='')=>{const n=document.createElement(tag);if(id)n.id=id;if(cls)n.className=cls;n.innerHTML=html;return n}
 const hint=(b,title,short=title)=>{b.dataset.hint=title;b.setAttribute('aria-label',short);b.removeAttribute('title');return b}
 const btn=(id,icon,title,short)=>hint(create('button',id,'dcIcon',ico(icon)),title,short)
 const by=k=>el('[data-tool="'+k+'"]')
 const tip=create('div','dcTip')
 tip.hidden=true;document.body.append(tip)
 let tipNode,timer
 const hide=()=>{clearTimeout(timer);tipNode=null;tip.hidden=true}
 function hover(e){
  const b=e.target.closest?.('[data-hint]')
  if(!b||b===tipNode||e.pointerType==='touch'||drag)return
  hide();tipNode=b
  timer=setTimeout(()=>{
   if(!b.isConnected||!b.offsetWidth||dialog.open)return
   const r=b.getBoundingClientRect()
   tip.textContent=b.dataset.hint;tip.hidden=false
   const rail=b.closest('#pens')&&innerWidth>760
   const x=rail?r.right+12:r.left+(r.width-tip.offsetWidth)/2
   const y=rail?r.top+(r.height-tip.offsetHeight)/2:r.top<65?r.bottom+8:r.top-8-tip.offsetHeight
   tip.style.left=clamp(x,5,innerWidth-tip.offsetWidth-5)+'px'
   tip.style.top=clamp(y,6,innerHeight-tip.offsetHeight-6)+'px'
  },260)
 }
 for(const ev of ['pointerover','focusin'])document.addEventListener(ev,hover)
 for(const ev of ['pointerdown','focusout','keydown','scroll'])document.addEventListener(ev,hide,true)
 document.addEventListener('pointerout',e=>{if(tipNode&&!tipNode.contains(e.relatedTarget))hide()})
 let fly=null,trigger=null
 function close(){if(fly){fly.hidden=true;trigger?.setAttribute('aria-expanded','false');fly=trigger=null}}
 function position(){
  if(!fly)return
  const r=trigger.getBoundingClientRect(),w=fly.offsetWidth,h=fly.offsetHeight
  const x=trigger.closest('#pens')&&innerWidth>760?r.right+11:r.right-w
  const y=r.bottom+h+14<innerHeight?r.bottom+7:r.top-h-8
  Object.assign(fly.style,{top:clamp(y,8,innerHeight-h-8)+'px',left:clamp(x,8,innerWidth-w-8)+'px'})
 }
 function popup(b,node,auto=true){
  node.hidden=true;node.classList.add('dcMenu');document.body.append(node)
  b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls',node.id)
  b.onclick=()=>{
   const again=fly===node
   close();if(again)return
   fly=node;trigger=b;node.hidden=false;b.setAttribute('aria-expanded','true');position()
  }
  if(auto)node.addEventListener('click',e=>{if(e.target.closest('button'))close()})
 }
 document.addEventListener('pointerdown',e=>{if(fly&&!fly.contains(e.target)&&!trigger.contains(e.target))close()},true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fly){e.preventDefault();e.stopPropagation();const b=trigger;close();b.focus()}},true)
 window.addEventListener('resize',()=>{close();hide()})
 const screen=el('.screen'),bench=el('.bench')
 const toolbox=btn('dcTools','more-horizontal','更多工具')
 const resources=create('div','dcResources')
 for(const [id,name] of [['setModel','模型设置'],['library','经验库'],['mdLearn','拉片库'],['mdTest','盲测'],['shareSite','分享测试网址'],['help','使用说明与快捷键']]){
  const b=$(id)
  b.setAttribute('aria-label',name)
  if(id==='help')b.append('快捷键与帮助')
  if(id==='shareSite')b.lastElementChild.textContent='分享网址'
  resources.append(b)
 }
 $('export').before(toolbox)
 popup(toolbox,resources)
 hint($('export'),'导出反馈单或当前帧','导出反馈')
 hint($('import'),'导入 MP4 或 MOV 到本机','导入视频')
 const row=create('section','dcViewer')
 screen.before(row)
 const tools=$('pens')
 row.append(tools,screen)
 const strip=el('.timelabel'),transport=el('.transport')
 const lens=el('.lens'),listButton=btn('dcOptions','sliders-horizontal','画面与时间轴')
 const modeList=el('.modes');modeList.id='dcViews'
 const switcher=create('div','dcSwitcher')
 const cycle=hint(create('button','dcCycle'), '切换画面','切换画面')
 const drop=btn('dcDrop','chevron-down','选择查看模式')
 switcher.append(cycle,drop)
 const playtools=create('div','dcPlayTools')
 const settings=btn('dcGuide','settings-2','画改选项')
 const alt=$('retake')
 playtools.append(alt,settings,switcher)
 screen.append(playtools)
 $('guideBar').hidden=false
 const panel=create('div','dcAdjust')
 panel.append($('guideBar'))
 popup(settings,panel,false)
 popup(drop,modeList)
 const names={clean:'原片',marked:'批注',suggest:'画改',split:'对照',onion:'洋葱皮',retake:'预演'}
 const glyph={clean:'film',marked:'pencil',suggest:'square-pen',split:'git-compare',onion:'layers-2',retake:'play'}
 for(const k of ['clean','marked','suggest','split','onion']){
  const b=$(k)
  b.innerHTML=ico(glyph[k])+({marked:'看问题与批注',suggest:'提示修改',split:'同步对照'}[k]||names[k])
 }
 let lastMode='',paired=null
 function view(q,guided){
  if(paired&&mode!=='split'){
   const a=paired;paired=null
   if(m.id===a.id){
    speed=a.speed;loop=a.loop;$('speed').value=a.val
    if(lo===a.testLo&&hi===a.testHi){lo=a.lo;hi=a.hi}
    queueMicrotask(()=>{if(m?.id===a.id)update()})
   }
  }
  const cap=q?.capture&&q.status!=='ignored'
  const plan=!cap&&!!(q?.plan||active?.plan)
  $('suggest').disabled=!plan;$('split').disabled=!(plan||cap)
  settings.hidden=!guided||!plan
  if(settings.hidden&&fly===panel)close()
  const val=mode+!!plan+!!cap
  if(val!==lastMode){
   lastMode=val;cycle.innerHTML=ico(glyph[mode])+names[mode]
   hint(cycle,'当前为'+names[mode]+' · 点击切换'+(plan?'问题 / 画改 / 对照':cap?'批注 / 对照 / 原片':'原片 / 批注'),'切换画面 · '+names[mode])
  }
  hint(alt,mode==='retake'?'退出预演 (R)':'看修改效果 (R)','看修改效果')
 }
 cycle.onclick=()=>{
  const cur=currentGuide()
  if(cur?.capture&&cur.status!=='ignored'){
   stop();setMode(mode==='marked'?'split':mode==='split'?'clean':'marked')
   return
  }
  const q=currentGuide()?.plan?currentGuide():active?.plan?active:null
  const seq=q?['marked','suggest','split','clean']:['marked','clean']
  const to=seq[(seq.indexOf(mode)+1)%seq.length]
  if(q&&(to==='split'||to==='suggest')){
   const was={id:m.id,lo,hi,speed,loop,val:$('speed').value}
   previewAction(q,to)
   if(to==='split')paired={...was,testLo:lo,testHi:hi}
  }
  else{stop();setMode(to);if(q&&['clean','marked'].includes(to))go(q.frame)}
 }
 const viewOptions=create('div','dcViewOptions')
 const graph=hint(create('button','dcGraph','',ico('chart-spline')+'运动曲线'),'显示或收起运动曲线')
 graph.setAttribute('aria-pressed','false')
 graph.onclick=()=>{graph.setAttribute('aria-pressed',String(bench.classList.toggle('dcCurve')));layout();drawTimeline()}
 const anchor=btn('dcAnchor','flag','标记入点、出点和选区')
 const marks=create('div','dcRange')
 marks.append($('markIn'),$('markOut'),$('clear'))
 popup(anchor,marks)
 viewOptions.append($('compare'),$('cameraToggle'),graph,$('centerGuide'),$('gateView'))
 popup(listButton,viewOptions)
 transport.firstElementChild.append($('clock'))
 const miniZoom=create('div','dcMiniZoom')
 for(const [id,label] of [['less','缩小'],['reset','还原'],['more','放大']]){
  const b=create('button','','',label);b.onclick=()=>$(id).click();miniZoom.append(b)
 }
 viewOptions.append(miniZoom)
 const mobileMarks=create('div','dcMiniRange')
 for(const [id,label] of [['markIn','入点'],['markOut','出点'],['clear','全片']]){
  const b=create('button','','',label);b.onclick=()=>$(id).click();mobileMarks.append(b)
 }
 viewOptions.append(mobileMarks)
 const rightbox=create('div','dcPlayerRight')
 rightbox.append($('selection'),anchor,listButton,lens,$('focus'))
 transport.append(rightbox)
 for(const s of ['first','back','next','last','loop','less','more','focus','reset']){
  const b=$(s);hint(b,b.title||b.textContent.trim())
 }
 hint($('play'),'播放 / 暂停　空格')
 $('frame').parentElement.title='视频首帧为 F000'
 strip.hidden=true
 const mic=$('quickMemory')
 mic.replaceChildren(mic.querySelector('svg'))
 hint(mic,'语音反馈　M','语音反馈')
 const add=$('add');add.replaceChildren(add.querySelector('svg'));hint(add,'添加本帧反馈　N','添加本帧反馈')
 const region=$('focusReview')
 region.replaceChildren(region.querySelector('svg'));hint(region,'框选复审')
 const inkset=btn('dcInkMore','more-horizontal','更多标注工具'),extra=create('div','dcExtra')
 const track=by('track')
 extra.append(track,region)
 track.append('运动轨迹');region.append('框选复审')
 const legacy=btn('dcManual','file-text','添加分段反馈');legacy.append('分段反馈');legacy.onclick=()=>edit()
 extra.append(legacy);popup(inkset,extra)
 const sw=$('chooseColor'),pal=$('palette')
 const swatches=create('div','dcSwatches'),widths=create('div','dcWidths')
 pal.append(swatches,widths)
 let weight=4.2
 for(const [id,col,txt] of [['red',colors.red,'红色'],['amber','#ff9c30','橙色'],['blue',colors.blue,'蓝色'],['green',colors.green,'绿色'],['white','#fafafa','白色']]){
  colors[id]=col
  const b=el('[data-col="'+id+'"]')||create('button')
  b.dataset.col=id;b.style.setProperty('--ink',col);b.replaceChildren();b.setAttribute('aria-label',txt)
  swatches.append(b)
  b.onclick=()=>{
   color=id;sw.firstElementChild.style.background=col
   if(selected>=0){backup();annotations[frame][selected].color=color;annotations[frame][selected].manual=true;commit()}
   for(const x of swatches.children)x.setAttribute('aria-pressed',String(x===b))
   close()
  }
  b.setAttribute('aria-pressed',String(id===color))
 }
 for(const [n,name] of [[2.6,'细'],[4.2,'中'],[7.6,'粗']]){
  const b=create('button','','','<i style="height:'+n+'px"></i>')
  b.setAttribute('aria-label',name+'笔');b.setAttribute('aria-pressed',String(n===weight))
  b.onclick=()=>{weight=n;for(const x of widths.children)x.setAttribute('aria-pressed',String(x===b));if(selected>=0){backup();annotations[frame][selected].weight=weight;commit()}close()}
  widths.append(b)
 }
 popup(sw,pal)
 tools.replaceChildren(by('select'),by('pen'),by('arrow'),by('circle'),by('text'),mic,create('em'),sw,$('undo'),$('erase'),inkset)
 for(const [b,label] of [[by('select'),'选择与移动　V'],[by('pen'),'画笔　P'],[by('arrow'),'箭头　A'],[by('circle'),'圈选　C'],[by('text'),'文字反馈　T'],[sw,'颜色与笔触'],[$('undo'),'撤销　⌘ Z'],[$('erase'),'擦除选中项或末笔']])hint(b,label)
 const title=el('.aTitle'),tabs=el('.tabs')
 const filter=btn('dcFilter','list-filter','筛选反馈')
 tabs.id='dcTabs'
 popup(filter,tabs)
 title.insertBefore(filter,add)
 const report=create('details','dcReceipt','','<summary>'+ico('scan-eye')+'审片详情'+ico('chevron-down')+'</summary>')
 const partial=create('div','dcWarn')
 $('summary').before(partial,report)
 report.append($('summary'))
 function list(present){
  const label=({all:'全部',accepted:'已采纳',pending:'待确认',ignored:'已忽略'})[tab]
  filter.innerHTML=(tab==='all'?'':label)+ico('list-filter')
  filter.classList.toggle('dcOn',tab!=='all')
  $('total').textContent=tab==='all'?present.length:present.filter(q=>q.status===tab).length+' / '+present.length
  report.hidden=!model||$('summary').hidden
  const gap=model?.failed?.length
  partial.hidden=!gap
  partial.textContent=gap?'有未完成的请求 · 展开详情核对':''
  if(!report.hidden)report.firstElementChild.innerHTML=ico('scan-eye')+(model===m.example?'示范意见':model.cloud?'视觉审片':'本机初筛')+' · '+(model.framesSeen||0)+' / '+m.count+' 帧'+ico('chevron-down')
 }
 const needs=new WeakSet()
 function compactCard(card,q,expanded){
  const h=card.querySelector('h3'),hrow=card.querySelector('.cardhead')
  const old=card.onclick
   const text=q.advice||q.observation||''
  const first=text.split(/[。！？\n]/)[0].trim()
  const short=first.replace(/^(修改建议|建议)[：:\s]*/,'').replace(/^先修(?=F\d)/,'')
  const brief=short.match(/^.{9,35}?(?=，(?:参考|再看|可参考|复核|再确认|注意))/)
  const summary=q.capture?text:(brief?.[0]||short)
  const sub=create('div','','dcAdvice')
  if(summary&&summary!==q.title){sub.textContent=summary;sub.title=text}
  else sub.hidden=true
  const tag=q.evidenceState?({candidate:'待核',confirmed:'两轮一致',new:'新增'}[q.evidenceState]):q.capture?'批注':q.src==='手动'?'手动':q.src
  hrow.replaceChildren()
  hrow.innerHTML='<span class="dot '+q.category+'">'+cats[q.category]+'</span><span class="fnums">'+(q.start===q.end?F(q.frame):range(q))+'</span><div class="grow"></div><span class="dcSource">'+esc(q.status==='ignored'?'已忽略':q.status==='accepted'?'已采纳':tag)+'</span>'
  hrow.lastElementChild.title=[q.reviewer,q.confidence&&q.confidence+'置信',q.evidenceReason].filter(Boolean).join(' · ')
  const ops=card.querySelector('.ops')
  if(q.reviewer){
   const vendor=q.reviewer.split(' / ')[0]
   const chip=create('span','','dcVendor',esc(vendor));hint(chip,q.reviewer)
   hrow.insertBefore(chip,hrow.lastElementChild)
  }
  const more=create('div','','dcDetails')
  for(const n of [...card.children])if(n!==hrow&&n!==h&&n!==ops)more.append(n)
  const togg=hint(create('button','','dcFold'), '查看依据、连帧与完整建议','展开详情')
  if(q.capture&&q.raw){
   const raw=create('details','','dcRaw','<summary>我的原话</summary><p>'+esc(q.raw)+'</p>');more.append(raw)
  }
  if(q.capture){
   const remember=create('button','','dcSaveMemory',ico('bookmark')+'存入经验库')
   remember.onclick=e=>{e.stopPropagation();window.mdCapture.remember(q)}
   more.append(remember)
  }
  const redraw=()=>{
   const open=expanded&&needs.has(q)
   more.hidden=!open
   togg.setAttribute('aria-expanded',String(open));togg.setAttribute('aria-label',open?'收起详情':'展开详情')
   togg.innerHTML=(open?'收起':'详情')+ico(open?'chevron-up':'chevron-down')
   sub.hidden=!!open||!summary||summary===q.title
   if(open)roughThumbs()
  }
  togg.onclick=e=>{e.stopPropagation();if(needs.has(q)&&expanded)needs.delete(q);else needs.add(q);if(!expanded)choose(q,true);else redraw()}
  if(ops){
   const rows=[['replay','play','回放区间'],['edit','square-pen','编辑反馈'],['take','check','采纳'],['ignore','x','忽略'],['restore','undo-2','撤回']]
   for(const [cls,icon,label] of rows){const b=ops.querySelector('.'+cls);if(b){b.innerHTML=ico(icon);hint(b,label)}}
   ops.prepend(togg)
  }else hrow.append(icoNode('chevron-right'))
  h.after(sub,more)
  if(ops)card.append(ops)
  card.onclick=e=>{
   if(e.target.closest('.dcRaw,.dcDetails a,.dcDetails summary,details')||(!e.target.closest('button')&&e.target.closest('.dcDetails')))return
   if(!e.target.closest('button')&&expanded&&frame===q.frame&&!playing){togg.click();return}
   if(e.target.closest('.ops button:not(.dcFold)'))window.mdCapture?.finish()
   old(e)
  }
  card.tabIndex=0
  card.onkeydown=e=>{if(e.target===card&&e.key==='Enter'){e.preventDefault();card.click()}}
  redraw()
 }
 function icoNode(id){const a=create('span','','dcArrow',ico(id));return a}
 const original=$('focus').onclick
 $('focus').onclick=()=>{if(window.mdCapture?.isOpen())window.mdCapture.finish();original()}
 for(const id of ['mdTest','setModel','history','ai','import','library','export','focusReview','shareSite','help'])$(id).addEventListener('click',()=>window.mdCapture?.finish(),true)


 window.mdDesk={mode:view,list,card:compactCard,weight:()=>weight,close}
 if(m){view(currentGuide(),mode==='suggest'||mode==='split');cards(true);layout();drawTimeline()}
})()
