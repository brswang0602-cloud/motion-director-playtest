'use strict';
;(() => {
// Offline animation review rules. No user footage, prompts, tokens or prior reviews are embedded.
const topics=[{"group":"身体力学","key":"force","title":"力的传递","en":"Body mechanics","terms":["力的传递","力才能传","力没传","力没有传","力的传导","发力","传力","出力","驱动","发劲","没劲","使劲","力量感","领动","动力链"],"principle":"沿可见的支撑点、主动部位和受力端核对启动与制动的先后。用动作关系说明力量感，单机位无法测出实际受力。","observation":"推箱起势时，双臂已伸直，躯干才前移。身体的前送与手部推力脱节。","note":"支撑腿先蹬伸，躯干前送带动双臂","check":"复看发力至箱体启动，掌根接触稳定，蹬伸、前送与伸臂之间没有停顿。","sources":[["Animation Mentor · 身体力学与重心转移","https://www.animationmentor.com/blog/animation-tips-tricks-what-makes-or-breaks-a-good-body-mechanics-shot/"],["Animation Mentor · 姿态对比与发力","https://www.animationmentor.com/blog/why-your-animation-needs-contrast-part-1-posing/"]]},{"group":"身体力学","key":"balance","title":"重心转移","en":"Weight shift","terms":["重心","换重","转移重量","支撑脚","支撑腿","承重","落地","落脚","脚底","发飘","滑步"],"principle":"以支撑面、骨盆投影和胸廓走势判断承重转换。跑跳的动态平衡允许重心投影越出支撑面。","observation":"侧移起步时，抬脚已离地，骨盆仍停在两足之间，单腿承重不明确。","note":"骨盆先移向支撑腿，再抬起摆动腿","check":"按原速复看起步，换重连续，支撑足没有横向漂移。缺少固定地面参照时只评价姿态。","sources":[["Animation Mentor · 身体力学与重心转移","https://www.animationmentor.com/blog/animation-tips-tricks-what-makes-or-breaks-a-good-body-mechanics-shot/"],["Animation Mentor · 角色姿态设计","https://www.animationmentor.com/blog/tutorial-building-appealing-character-poses-for-animation/"]]},{"group":"身体力学","key":"anticipation","title":"预备动作","en":"Anticipation","terms":["预备动作","预备姿势","预备","起跳","下蹲","反向预备","蓄势","起势"],"principle":"预备姿势应交代下一动作的方向或受力变化。反向幅度和时长服从动作意图及游戏响应要求。","observation":"跳起前髋、膝屈曲幅度小，预备与蹬伸的姿态对比不足。","note":"加深预备姿势的屈髋屈膝，保留离地时机","check":"固定离地帧复看，压缩与伸展清晰可辨，预备没有额外延长。","sources":[["Richard Williams ·《动画师生存手册》","https://books.google.com/books/about/The_Animator_s_Survival_Kit.html?id=w1ADDQAAQBAJ"],["Adobe · 动画十二原则","https://www.adobe.com/creativecloud/animation/discover/principles-of-animation.html"]]},{"group":"姿态与构图","key":"pose","title":"动势线与姿态对比","en":"Line of action · Posing","terms":["动势","动势线","动作线","pose","造型","姿势美感","姿态设计","姿势设计","关键姿势","肩胯","肩线","胯线","对称","反扭","对拉","反拧"],"principle":"评价关键 Pose 时，先看贯穿主形体的动势线，再比较肩胯倾角、伸展侧与压缩侧。保留有意的对称和僵直。","observation":"侧身探望时肩线与胯线近乎平行，躯干两侧等长，前探动势主要依靠头部偏转。","note":"肩线向前探侧倾斜，拉开躯干两侧的伸缩对比","check":"遮住头部后，胸廓与骨盆的关系仍能传达前探方向，脚下支撑保持稳定。","sources":[["Animation Mentor · 角色姿态设计","https://www.animationmentor.com/blog/tutorial-building-appealing-character-poses-for-animation/"],["Animation Mentor · 姿态对比与发力","https://www.animationmentor.com/blog/why-your-animation-needs-contrast-part-1-posing/"]]},{"group":"姿态与构图","key":"silhouette","title":"剪影与负形","en":"Silhouette · Negative space","terms":["剪影","负形","负空间","轮廓","相切","切线","叠在一起","看不清手","粘连"],"principle":"检查肢体与躯干之间的空隙及轮廓相切处。只有影响意图辨识的交叠才需要调整。","observation":"后摆肘与腰线相切，前臂被躯干遮挡，手臂前后摆向难以区分。","note":"后摆肘向外展开，留出肘腰间负形","check":"缩至游戏画幅检查剪影，后摆方向清晰，肘部没有额外外翻。","sources":[["Animation Mentor · 角色姿态设计","https://www.animationmentor.com/blog/tutorial-building-appealing-character-poses-for-animation/"]]},{"group":"姿态与构图","key":"staging","title":"视觉重心与视野","en":"Staging","terms":["构图","视野","画心","挡住","遮挡","视觉中心","镜头","画面中心","第一人称","fpp","视觉重心","前景"],"principle":"按实际取景框对照主体进入、停留与退出，检查前景剪影对视觉焦点的遮挡时长。区分短暂掠过和持续遮挡。","observation":"第一人称停留段，双臂与道具在画心交叠，手部轮廓粘连，前方目标持续被遮挡。","note":"双臂与道具整体下移，分离剪影并留出中心视野","check":"按原速复看整段，双手轮廓可辨，画心留有连续视野。遮挡容许量取决于当前玩法。","sources":[["Adobe · 动画十二原则","https://www.adobe.com/creativecloud/animation/discover/principles-of-animation.html"],["Animation Mentor · 角色姿态设计","https://www.animationmentor.com/blog/tutorial-building-appealing-character-poses-for-animation/"]]},{"group":"节奏与轨迹","key":"timing","title":"时值与节奏","en":"Timing","terms":["timing","时值","节拍","时长","节奏","时间分配","太快","太慢","太久","拖沓","停留","停顿","提前","延后","空拍"],"principle":"比较起势、接触、极值与回稳各自出现的时机和持续时间。先确认玩法锁定的关键帧。","observation":"回身结束后停留过长，视线转向与下一次起步之间出现空拍。","note":"缩短转身后的停留，保留视线先行","check":"按原速复看，视线转移先于脚步启动，两段动作间没有多余等待。","sources":[["Richard Williams ·《动画师生存手册》","https://books.google.com/books/about/The_Animator_s_Survival_Kit.html?id=w1ADDQAAQBAJ"],["Animation Mentor · 时值与间距","https://www.animationmentor.com/blog/tutorial-animate-with-timing-and-spacing-in-mind/"]]},{"group":"节奏与轨迹","key":"spacing","title":"帧间距与缓入缓出","en":"Spacing · Slow in / Slow out","terms":["spacing","间距","帧间位移","疏密","匀速","太匀","加速","减速","缓入","缓出","等距","速度变化","机械"],"principle":"按等时间间隔追踪同一点，位置疏密体现速度变化。调整帧间距可以保留动作总时长与两端关键帧。","observation":"前摆末段腕点连续等距移动，到达极值时突然静止，减速过程不充分。","note":"保留前摆极值帧，逐步收小腕点间距","check":"叠看腕点轨迹，末段间距逐渐收小，极值处无额外停帧。先排除录屏重帧。","sources":[["Richard Williams ·《动画师生存手册》","https://books.google.com/books/about/The_Animator_s_Survival_Kit.html?id=w1ADDQAAQBAJ"],["Animation Mentor · 时值与间距","https://www.animationmentor.com/blog/tutorial-animate-with-timing-and-spacing-in-mind/"]]},{"group":"节奏与轨迹","key":"arc","title":"运动弧线","en":"Arcs","terms":["弧线","轨迹","运动弧","掉帧","跳帧","折角","跳点","跑偏","突跳","抖一下"],"principle":"以同一可辨部位跨帧取点，检查路径的转折和切向连续性。单帧动势线不能证明轨迹异常。","observation":"前摆中段腕点先下坠再上跳，肩肘走势连续，腕部轨迹出现局部折角。","note":"修顺腕点前摆弧线，保留肩肘节奏","check":"叠看折角前后各帧，排除镜头移动、遮挡和主动变向，复核弧线与原极值衔接。","sources":[["Adobe · 动画十二原则","https://www.adobe.com/creativecloud/animation/discover/principles-of-animation.html"],["Richard Williams ·《动画师生存手册》","https://books.google.com/books/about/The_Animator_s_Survival_Kit.html?id=w1ADDQAAQBAJ"]]},{"group":"运动层次","key":"overlap","title":"重叠动作","en":"Overlapping action","terms":["重叠动画","重叠动作","overlap","同时启动","同时停","同起同停","一起动","一起停","同步转","同时动","同步启动","同拍","起止时序","先后关系","错开时间","同步起","同启同停"],"principle":"重叠动画通过部位之间的启动、转向及到位时差形成层次。判断时要看连续帧。单帧的轮廓交叠归入剪影问题。","observation":"转身时骨盆、胸廓与肩带同步启动、同步到位，躯干旋转缺少层次。","note":"骨盆先转，胸廓随后转入，错开到位时机","check":"按原速复看，胸廓在骨盆尚未停稳时接续转动，转身保持一个完整节拍。","sources":[["Richard Williams ·《动画师生存手册》","https://books.google.com/books/about/The_Animator_s_Survival_Kit.html?id=w1ADDQAAQBAJ"],["Animation Mentor · 重叠动作与跟随","https://www.animationmentor.com/blog/follow-through-and-overlapping-action-the-12-basic-principles-of-animation/"]]},{"group":"运动层次","key":"follow","title":"拖曳与跟随","en":"Drag · Follow-through","terms":["跟随","随动","跟动","拖曳","拖拽","惯性","余势","回摆","回弹","收势","急停","余动","披风","衣摆","发梢","惯性延续","甩动","跟进"],"principle":"主动部位加速时检查末端滞后，主体制动后检查惯性延续和衰减。结合材质与连接松紧判断幅度。","observation":"躯干急停时衣摆也在同一帧静止，末端惯性消失。","note":"保留躯干制动，衣摆顺势前摆后衰减回稳","check":"衣摆延续原运动方向，再逐步回稳。避免等幅往复或对刚性连接强加摆动。","sources":[["Animation Mentor · 重叠动作与跟随","https://www.animationmentor.com/blog/follow-through-and-overlapping-action-the-12-basic-principles-of-animation/"],["Richard Williams ·《动画师生存手册》","https://books.google.com/books/about/The_Animator_s_Survival_Kit.html?id=w1ADDQAAQBAJ"]]},{"group":"运动层次","key":"secondary","title":"次要动作","en":"Secondary action","terms":["次要动作","辅助动作","次级动作","抢戏","抢镜","视线表演","喧宾夺主"],"principle":"次要动作通过表演补充主动作的情绪或意图。惯性引起的被动摆动归入跟随动作。","observation":"迟疑地伸手时，连续大幅转头转移了注意力，伸手前的犹豫不易辨认。","note":"收小转头幅度，以短暂移视强化迟疑","check":"先单看伸手动作能辨认意图，再加入移视，确认没有增加额外节拍。","sources":[["Animation Mentor · 次要动作","https://www.animationmentor.com/blog/secondary-action-the-12-basic-principles-of-animation/"]]},{"group":"运动层次","key":"hand","title":"手部张力与主次","en":"Hand posing · Overlap","terms":["蓄能","张掌","指节","手指","指尖","手心","掌心","腕掌","整掌","颤动","微颤"],"principle":"比较整掌位移与指节相对掌心的变化。按表演目标判断指组张力，区分主动开合与小幅随动。","observation":"张掌蓄能时各指独立开合，指间距变化过大，削弱了蓄能阶段的持续张力。","note":"手腕主导整掌微颤，指节保持张力、微幅随动","check":"跟踪掌根与指尖，掌形保持张开，指尖仅有微幅随动。抓握或恐惧表演应另行判断。","sources":[["Animation Mentor · 角色姿态设计","https://www.animationmentor.com/blog/tutorial-building-appealing-character-poses-for-animation/"],["Animation Mentor · 重叠动作与跟随","https://www.animationmentor.com/blog/follow-through-and-overlapping-action-the-12-basic-principles-of-animation/"]]}]
const titles={"layout":"Layout","blocking":"Blocking","animation":"Animation","polish":"Polish","unknown":"阶段待确认"}
const priorities={"layout":"先看机位、构图、角色调度、关键 Pose 与大节奏","blocking":"先看关键 Pose、动势、剪影、重心和节奏重音","animation":"检查传力、重心转移、运动弧线、帧间距与重叠动作","polish":"复核接触稳定性、末端随动、细微表演和收势","unknown":"先看构图、关键 Pose 和节奏，暂缓细节"}
const intents=["寒冷","恐惧","抓握","握拳","疲劳","蓄能"]
const broad=["交互","停顿","双手","回收","左右手","手臂","支撑","构图","联动","节奏","跟随","道具","重心","镜头","预备","颤动"]
const inspectTerms={"力的传递":"核对发力顺序","重叠动作":"核对各部位起止时序","跟随动作":"核对末端余动的衰减","关键姿势的动势线":"检查主动态线走向","剪影与负形":"检查轮廓间的负形","关键姿势设计":"检查动势线与剪影","帧间距":"检查加减速变化","运动轨迹":"逐帧核对转折点","重心与支撑":"核对支撑与承重时机","节奏与时值":"核对关键姿势时值","前景遮挡与视野":"核对遮挡时长","蓄能时的手部张力":"检查腕掌和指节的主次"}
const _TOKEN=new RegExp("(?<![a-z])(?:(?<layout>lay[ _-]?out|镜头布局阶段|布局阶段|机位预演|动态分镜)|(?<blocking>blocking|blockout|粗动画|粗调(?:阶段|版|稿)?|粗稿阶段|粗排阶段|关键姿势阶段|大姿势阶段|摆[大]?pose阶段)|(?<animation>animation|splin(?:e|ing)|动画阶段|(?:动作|动画)细化(?:阶段)?|细化(?:阶段|版|稿)?)|(?<polish>polish(?:ing)?|精修(?:阶段|版|稿)?|打磨(?:阶段|版|稿)?|精调(?:阶段|版|稿)?|终修版))(?![a-z])","gi")
const _LABEL_REQUEST=new RegExp("(?:按|按照|依据|用|作为|先看|当作|当成|视为|只审|以|评为|当做|review as|review at|treat as|use)\\s*$","i")
const _PRESENT=new RegExp("(?:阶段|现在|目前|当前|本轮|这轮|这版|这一版|这次|这个是|这是|处于|进入|正在做|做到|已到|切到|还是|仍是|当前为|版本到了|这一稿|this is|current(?:ly)?|still|stage|phase|we.re in|now in|now at)(?:的|是|在|为|了|还|已|经|就|才|只|做|一版|一个|[ :]|is |in |at ){0,10}$","i")
const _EXCLUDE=new RegExp("(?:不(?:是|算|用|做|看|按|属于|需要|要求|到)|还没|未到|没到|未进入|未进|未做|没有|没|不要|不提|不审|暂不|不必|并非|避免|无需|不考虑|排除|还未|未进行|不是按|非|先别|别按|\\b(?:not|no|skip|without|before|ignoring|ignore|isn't|don't|don't need|haven't|exclude))(?:\\s|到|达|进入|进|阶段|是|做|提|审|推进到|按|当作|当成|看|做过|开始|属于|进行|达到|考虑|过|这么|需要|yet|at|in|the|even|a|an|ready for|reached|do|to|any|for|review){0,8}$","i")
const _OTHER=new RegExp("(?:前一版|上次|上一版|上版|已经完成|已过|过了|做完|之前|原来|下次|后面|以后|下个阶段|后续|留到|稍后|再到|等到|等|将来|留给|准备|还要|之后|参考|目标|比如|例如|如果|要是|未来|计划|将进入|\\b(?:next|later|until|after|from|previous|prior|reference|future|if|toward|towards|finished|for example))(?:\\s|在|的|是|再|做|要|到|了|还|进入|is|it.s|the|in|at|for|阶段|版本|才|交给|后面|后期|先|提|提过){0,6}$","i")
const _NONCURRENT=new RegExp("^\\s*(?:阶段|版|稿|pass|stage)?\\s*(?:再[做说看提]|留给后面|是后面|还要等|以后|之后|之前|才|留到|放到|已结束|已经结束|已完成|做完了|已通过|还没|尚未|还未|没到|是下一|next\\b|later\\b|is done|is next|is later|comes later|hasn't|has not|not yet|isn't|only later)","i")
const _UNSURE=new RegExp("(?:是否是|是否|还是不是|是不是|可能|也许|类似|有点像|好像|判断是|判断一下|识别|大概|perhaps|maybe|could be|looks like)\\s*$","i")
const _CONNECT=new RegExp("^(?:^(?:阶段|版|稿|stage|pass)?(?:\\s|[/、和或及与跟+]|者|也|还是|以及|and|or|nor|either)*$)$","i")
const _NOT_THIS_PASS=new RegExp("(?:下一轮|下轮|下一版|下版|下周|下阶段|下一阶段|下一步|下次|留给以后|后面再|后续再|之后再|以后再)[^.,;:!?。！？，、；：\\n]{0,12}$","i")
const _DEFER_DETAIL=new RegExp("(?:没(?:有)?(?:做|调|到|进|开始|完成)|没(?=细化|精修|打磨)|尚未|还未|未做|未到|没有|还没|不(?:要|用|做|看|查|讲|评|审|提|谈|必|需要|考虑|关注)|先别|别(?:做|看|讲|评|提|谈)|暂不|无需|跳过|忽略|推迟)[^.,;:!?。！？，、；：\\n]{0,12}(?:细化|细节|细微动作|微表演|末端随动)|(?:细化|细节|细微动作|微表演|末端随动)(?:部分|相关问题|问题|这块|这一块|方面|的内容|阶段|还|暂时|先|都|这次|本轮|这版|就|可以|\\s){0,5}(?:(?:没(?:有)?(?:做|调|到|进|开始|完成)|没(?=细化|精修|打磨)|尚未|还未|未做|未到|没有|还没|不(?:要|用|做|看|查|讲|评|审|提|谈|必|需要|考虑|关注)|先别|别(?:做|看|讲|评|提|谈)|暂不|无需|跳过|忽略|推迟)|放到|留到|留给|之后再|以后再|后面再|下一版再|后续再)","i")
const _SCOPE=new RegExp("(?<!别)(?<!不)(?<!不要)(?<!不用)(?<!不能)(?<!不必)(?<!无需)(?<!不应)(?:只|仅|先|暂时只|先只|先仅)(?:需要|帮我|想|给我|用|重点)?(?:看|审|查|核对|检查|评估|提|讲|分析|评|关注|讨论|过|复核)(?:一下|整体|主要|关键|核心|全局|总体|全身|大|这段的|这版的|下|一遍|\\s){0,5}(?:poses?\\b|pose|节奏|节拍|时值|姿势|姿态|构图|动势|剪影|机位|站位|镜头调度|轮廓|结构|关键帧|大形|形体)|(?:poses?|大节奏|关键姿势|构图)(?:和|与|、|及|\\s|poses?|节奏|关键姿势){0,5}(?:就行|即可|就好)|\\b(?:only (?:review |check |focus on )?(?:key )?(?:poses?|timing|staging)|(?:poses?|timing|staging) only|no details|skip (?:the )?details)\\b","i")
const _ASK_DETAIL=new RegExp("(?:然后|再|还要|并且|也要|也|同时|接着|顺便|包括|再帮我|再请|再一起)(?:审|评|看|核对|查|检查|提|分析|关注)?[^.,;:!?。！？，、；：\\n]{0,7}(?:细节|细化|手指|指节|表情|随动|末端|精修|polish)","i")
const _DETAIL=new RegExp("逐指|(?:指[节尖肚甲]|手指|各指|拇指|小指|腕掌|手腕|掌根).{0,12}(?:颤|抖|错[帧开]|依次|先后|晚收|弯曲|开合|弹动|晃动|随动|微动|时差|张力)|微颤|跟颤|微动|微抖|微表情|眼睑|眨眼|口型|细小跳动|(?:毛发|发梢|发丝|发尾|衣角|衣摆|裙摆|布料|披风|末端).{0,10}(?:随动|跟随|惯性|衰减|回摆|余动|抖动|滞后|晃动)|细微.{0,6}(?:随动|颤动|抖动)|曲线切线|切线手柄|平滑(?:过渡|曲线|插值)|插值(?:不够)?(?:平滑|生硬)|去抖|逐帧修|帧间距微调|次级晃动|finger (?:curl|tremor)|micro[ -]?motion|lip sync","i")
const _SMALL=new RegExp("指[节尖肚甲]|毛发|发梢|发丝|发尾|衣角|衣摆|裙摆|布料","i")
const _SHAPE=new RegExp("关键姿[态势]|轮廓|遮[住挡]|负[形空]|剪影|构图|辨识|画心|遮蔽|交叠|切线粘连|视线|出画","i")
const _MECHANICS=new RegExp("重叠动作|重叠动画|精修弧线|缓入缓出|跟随动作|末端惯性|过冲回摆|平滑弧线|运动弧线突跳|间距不均|次级动作|二级动作|次要动作|末端跟随|帧间距不均","i")
const _ACTION=new RegExp("让|压|收|抬|挪|移|靠|推|拉|绷|撑|提前|推迟|延后|晚[点些一]|早[点些一]|加|提[高速]|减|降低|缩|延长|放[慢松]|增|保[持留]|跟|留|贴|错开|避免|需要|统一|分开|检查|缓冲|再|补|调整|改成|换成|主颤|带动|轻颤|停[留住]|先|优化","i")
const _NEG=new RegExp("别|不要|不应|不用|不必|不能|不许|不需|不[做改收动是]|勿|禁止|保持不变|避免|无需|不可|没必要|非要","i")
const _NUM=new RegExp("\\d+(?:\\.\\d+)?%?|[零一二三四五六七八九十两半]+(?:帧|拍|秒|度|成)","i")
const _COND=new RegExp("如果|只有|除非|假如|若|一旦|(?:的时候|时|阶段|情况下)$","i")
const _FR=new RegExp("(?<![a-zA-Z])F\\d+(?:\\s*(?:到|至|[-–~—])\\s*F?\\d+)?(?:左右|附近)?","i")
const _ERROR=new RegExp("报错|失败|卡[死在住]|不动|没[有反]|无[法响]|崩溃|闪退|消失|丢失|点不了|打不开|不见|异常|不对|变成|空白|黑屏|错位|出错|无法","i")
const _REQUEST=new RegExp("增加|新增|支持|希望|需要|最好|想要|能否|能不能|可[以否]|一键|允许|加[一个上入]|提供|想[让做]","i")
const _SEP=new RegExp("[，,。；;！!？?\\n]+","i")
const _NOISE=new RegExp("动作|动画|第一人称|第三人称|写实|卡通|风格化|反馈|建议|优化|哪里|问题|关注|表现|判断|检查|场景|现在|目前|有点|感觉|需要|是否|不够|注意|画面|视频|片段|时候|这里|进行|这个|角色|整体|播放|制作|希望|节奏|姿势|姿态|过于|反复|fpp|tpp|pose|游戏|镜头|画面|技术|比较|重点|一下|调整","gi")
const _WORD=new RegExp("[\\u4e00-\\u9fff]{2,}|[a-z]{3,}","gi")
const terms=[["蓄能",new RegExp("蓄[力能]|聚[力能气]|充能|积蓄力量|攒力|能量[凝汇聚]","i")],["寒冷",new RegExp("冻得|发冷|寒冷|受冻|冷得|着凉","i")],["恐惧",new RegExp("恐惧|惊吓|惊恐|害怕|胆怯","i")],["疲劳",new RegExp("疲劳|疲惫|无力|力竭|筋疲力尽","i")],["握拳",new RegExp("握拳|攥拳|握成拳|握紧拳","i")],["抓握",new RegExp("抓取|抓握|抓住|握住|握持|拿起","i")],["急停",new RegExp("急停|刹[车住]|停步|骤停","i")],["起跳",new RegExp("起跳|蹬地|腾空|跳跃","i")],["落地",new RegExp("落地|着地|落脚|落下时|触地|落点缓冲","i")],["走跑",new RegExp("行走|走路|跑步|走跑|奔跑|步态|迈步|步幅|走动","i")],["待机",new RegExp("待机|站立循环|呼吸循环","i")],["转身",new RegExp("转身|转体|转向|回身","i")],["交互",new RegExp("交互|接过|传递(?:道具|物件)|递给|交接","i")],["力的传递",new RegExp("传力|传导力|发力(?:点|顺序|次序|链)?|动力链|力量?(?:的)?(?:传导|传递)|力量?(?:没(?:有)?传|传不|未传)[到过上]|kinetic[ -]?chain","i")],["动势线",new RegExp("动态线|动作线|动势|姿态线|line of action","i")],["姿势设计",new RegExp("关键姿势|姿势设计|姿势美感|pose[ 的]*审美|posing|姿态设计|肩胯[线角]|对称构图|双侧对称","i")],["次要动作",new RegExp("次要动作|辅助动作|secondary action","i")],["重叠动作",new RegExp("重叠(?:动画|动作|运动)|错(?:开|峰)(?:起动|起势|启动|起止|收势|运动|时序)|分段启动|overlap(?:ping)?(?:[ -]action)?","i")],["跟随动作",new RegExp("跟随(?:动画|动作|运动)|跟进动作|随动|惯性延续|余摆|余动|拖动收势|follow[ -]?through","i")],["视野",new RegExp("画心|画面中[央心间]|视觉中[心央]|视野|正中间|中心[区点]|挡[住着]?(?:镜头|前方|视线)|准星","i")],["遮挡",new RegExp("遮[挡住蔽]|挡[住掉了得着在]|遮得|挡.{0,4}(?:画心|视野|前方|视线|镜头|中心)|被挡|盖住","i")],["剪影",new RegExp("剪影|轮廓|粘连|黏连|负[形空]|[交重]叠(?!动|运动)|叠在一起|糊在一起|silhouette|negative space","i")],["构图",new RegExp("构图|留白|取景|空镜|画面占比|空间关系|切边|出画","i")],["镜头",new RegExp("镜头|相机|机位|运镜|推镜|拉镜|camera","i")],["联动",new RegExp("叠加|抵消|联动|反向|同步|同向","i")],["颤动",new RegExp("颤|发抖|抖动|震动|抖得|在抖|手抖|震颤|打哆嗦","i")],["手腕",new RegExp("腕","i")],["手掌",new RegExp("手[部掌心背]|掌心|整掌|腕掌|张掌|掌根|虎口|手型|手形","i")],["手指",new RegExp("手指|[四五拇食中小]指|无名指|指[尖头节缝组根]|每[根个]指|逐指","i")],["双手",new RegExp("双手|两只手|左右手|两手|双臂|两臂|两条胳膊","i")],["左右手",new RegExp("[左右]手(?![腕指掌臂])","i")],["手臂",new RegExp("胳膊|臂|肘|袖[口子]","i")],["肩胸",new RegExp("肩|胸腔|上身|身体|躯干|胸口|上半身","i")],["腰胯",new RegExp("腰|髋|胯|骨盆","i")],["腿部",new RegExp("腿|膝|下肢","i")],["脚部",new RegExp("脚|足[底尖部]|步子|踝","i")],["滑步",new RegExp("滑步|滑脚|脚[底掌尖跟]?.{0,3}滑|脚[底掌尖跟](?:发)?[漂飘]|打滑","i")],["支撑",new RegExp("支撑|接触|踩实|踩稳|站稳|踩地|踏实","i")],["重心",new RegExp("重心|重量|份量|分量|轻飘|失重|承重","i")],["表情",new RegExp("表情|嘴[角型]|口型|眨眼|眉毛","i")],["视线",new RegExp("眼[神睛球]|视线|目光|注视|看向","i")],["头部",new RegExp("头[部顶颈]|脑袋|点头|抬头|低头|脖子","i")],["披风",new RegExp("披风|斗篷|披肩|披帛","i")],["衣摆",new RegExp("衣摆|裙摆|下摆|布料|衣角","i")],["发梢",new RegExp("头发|发梢|辫子|马尾|发丝","i")],["特效",new RegExp("特效|粒子|光效|拖尾|残影","i")],["循环",new RegExp("循环|首尾|接缝|接不上|loop","i")],["穿插",new RegExp("穿插|穿模|穿帮|穿透","i")],["轨迹",new RegExp("轨迹|弧线|运动路径|路径|弧度|弧顶|折返|弧形|\\barcs?\\b","i")],["间距",new RegExp("帧间距|疏密|spacing|帧间位移|逐帧位移|每帧(?:都)?(?:移动|位移|走|挪)","i")],["节奏",new RegExp("节奏|节拍|timing|时值|拍数|速度|抢拍|慢了|快了","i")],["缓入缓出",new RegExp("缓入|缓出|渐快|渐慢|ease[ -]?(?:in|out)|slow[ -]?(?:in|out)","i")],["停顿",new RegExp("停顿|停留|定格|空拍|停[一两三几0-9]|卡顿","i")],["跟随",new RegExp("跟[随进上]|随动|惯性|拖动|延迟|滞后|错帧|错开时间|余摆","i")],["预备",new RegExp("预备|预动|前摇|起势|起手|启动|anticipation","i")],["回收",new RegExp("回收|收势|回正|后摇|复位|回弹|收尾","i")],["道具",new RegExp("道具|前景|物件","i")],["导出",new RegExp("导出|下载|保存|pdf","i")],["播放",new RegExp("播放|预览|播放器|预演|回放","i")],["语音",new RegExp("语音|识别|话筒|录音|麦克风|转写|听写","i")],["批注",new RegExp("批注|标注|旁注|画改|反馈文字","i")],["时间轴",new RegExp("时间[轴线]|进度条|拖帧|帧号","i")],["快捷键",new RegExp("快捷键|热键|按键|一键","i")]]
const views=[["第一人称",new RegExp("\\bfpp\\b|第一(?:人称|视角)|主观视角","i")],["第三人称",new RegExp("\\b(?:tpp|tps)\\b|第三(?:人称|视角)","i")],["特写",new RegExp("局部特写|特写","i")]]
const editorial=[
[new RegExp("^(?:感觉)?(?:这里|这边|这块|这一段|这个地方)?的?(?=这个pose|pose|动作|肩胯|姿势|节奏|动势线|重心|手腕)","ig"),""],
[new RegExp("^(?:第一人称)?(?:这里)?不[光只]是一只手(?:的问题)?$","ig"),"需复核整体姿势"],
[new RegExp("^(整体姿势|前景|双手|双臂)(?:都)?挡在画面中间太久了?$","ig"),"$1持续遮挡画心"],
[new RegExp("^(双手|双臂|手臂)(?:和|跟|与)(道具|前景|物件)(?:要|应该|需要)?一起(?:往下压|压低|向下移)(一[点些])?$","ig"),(_,a,b,c)=>a+'与'+b+'整体'+(c?'略':'')+'下移'],
[new RegExp("^前后(?:的)?动作(?:也)?(?:要|需要|得)?(?:接得上|连起来)$","ig"),"保持前后动势连贯"],
[new RegExp("^(转身|起身|落地|起跳|动作)(?:看起来|有点|太|过于)(?:僵硬|僵|硬)了?$","ig"),"$1偏僵硬"],
[new RegExp("^动作(?:有点|太|过于)(?:飘|轻|轻飘飘)了?$","ig"),"动作重量感不足"],
[new RegExp("^(?:好像|感觉)力(?:量)?没(?:有)?传到(手|脚|肘|肩|腕)上?$","ig"),"需复核传力是否延续至$1部"],
[new RegExp("^(?:肩胯|肩和胯)(?:没有|没)拉开$","ig"),"肩胯对比不足"],
[new RegExp("^(?:应该|需要)?先转胯$","ig"),"胯部先转"],
[new RegExp("^(?:然后)?(?:再)?带动肩膀$","ig"),"带动肩部跟转"],
[new RegExp("^这样力(?:量)?才能传过去$","ig"),"保持传力连贯"],
[new RegExp("^(?:这个手是|这里是)(?:在)?蓄能$","ig"),"表现掌心蓄能"],
[new RegExp("^手腕这条弧线","ig"),"手腕弧线"],
[new RegExp("^(手腕|肩部|肩膀|肘部|重心)不要动$","ig"),"保持$1位置不变"],
[new RegExp("^(转身后|回身后|急停后)?(披风|衣摆|发梢)跟身体","ig"),"$1$2与躯干"],
[new RegExp("^(?:让)?(披风|衣摆|发梢)再飘(.{1,6}帧)$","ig"),"$1余动延续$2"],
[new RegExp("^手腕主颤，手指轻微跟颤$","ig"),"手腕主导微颤，手指微幅随动"],
[new RegExp("^指节绷住$","ig"),"指节保持张力"],
[new RegExp("^手指略僵硬$","ig"),"指节保持适度张力"],
[new RegExp("^(?:这段(?:动作)?|这(?:个|一)拍|这时候|现在这个)(?=肩|胯|髋|手|脚|头|镜头|双|两|节奏|重心|前景|动作|姿势|pose)","ig"),""],
[new RegExp("^(?:在这里|这段|感觉|看着|看起来|这边感觉|其实就是|看上去)(?:有点)?(?=肩|手|力|脚|胯|重心|每一?帧|动作|动势|整体)","ig"),""],
[new RegExp("^在这里$","ig"),""],
[new RegExp("(?:这个\\s*pose|这个姿势)\\s*","ig"),"当前姿势"],
[new RegExp("(?:整体|整个|整组)\\s*pose\\s*","ig"),"整体姿势"],
[new RegExp("^(?:当前姿势|这个动作)(?:看起来|看上去|显得)?(?:没有力|没劲|没力量|缺乏力量感)$","ig"),"关键姿势的力量感不足"],
[new RegExp("^(?:这个)?(重叠动[画作]|跟随动作)(?:没有|没)(?:做出来|体现出来|表现出来)$","ig"),(_,a)=>(a.startsWith('重叠')?'重叠动作':'跟随动作')+'不足'],
[new RegExp("^(?:先转胯|胯先转)$","ig"),"胯部先转"],
[new RegExp("^(?:转身时)?(胯和肩|肩和胯|肩胯)(?:都)?一起转了?$","ig"),"肩胯同步转动"],
[new RegExp("^(肩膀|肩部|肩|手臂|胸腔|上身|手腕|胸廓)(?:晚|慢)([一二三四五六七八九十两0-9.]+帧)(?:再)?(?:跟上|跟进|跟转)$","ig"),(_,a,b)=>(a.startsWith('肩')?'肩部':a)+'延后'+b+'跟进'],
[new RegExp("^手臂没有传递出来$","ig"),"手臂传力不明确"],
[new RegExp("^手指不要跟着抖$","ig"),"避免指节随动"],
[new RegExp("^动作是刻意僵硬的$","ig"),"保留刻意的僵直感"],
[new RegExp("^(?:而)?不是说每个手指都在乱抖$","ig"),"避免各指独立颤动"],
[new RegExp("^(?:他的|她的|角色的)?手腕应该有一个力的传导$","ig"),"明确腕部的传力过程"],
[new RegExp("^这个动作看不出动势$","ig"),"动势不明确"],
[new RegExp("^肩胯的扭转不够$","ig"),"肩胯扭转不足"],
[new RegExp("^力的传递在([肩肘腕膝髋胯])部断开了?$","ig"),"力的传递在$1部中断"],
[new RegExp("^(手臂|前后臂|前臂)的负形太小$","ig"),"$1间负形过窄"],
[new RegExp("^(?:这个)?关键姿势的动势线不够明确$","ig"),"关键姿势的动势线不明确"],
[new RegExp("^双臂的剪影也需要拉开$","ig"),"拉开双臂剪影"],
[new RegExp("^肩胯(?:有点|太|显得)平了?$","ig"),"肩胯线倾斜不足"],
[new RegExp("^(整体姿势|当前姿势|动作)(?:看起来|有点|太|过于)(?:僵硬|僵|硬)了?$","ig"),"$1偏僵硬"],
[new RegExp("^力(?:量)?(?:的)?传递(?:有问题|不够|得不够|不够清楚|不太清楚|看不清楚|不明显)$","ig"),"力的传递不明确"],
[new RegExp("^(?:力量|力)(?:没(?:有)?传|传不)过去$","ig"),"传力不连贯"],
[new RegExp("^(?:要?先动胯|(?:让|要让)?胯先(?:动|带起来|启动|发力))$","ig"),"胯部先启动"],
[new RegExp("^(?:应该)?(?:把|让)?重心(?:再)?往下压$","ig"),"下压重心"],
[new RegExp("^(?:应该)?(?:把|让)?(手臂|前臂|胯部|肩部|肩膀|手肘|手腕|肩|膝盖|肘|腕|头部|胯)(?:往后错(?:开)?|晚|慢)([^,，]{1,6}帧)(?:再跟上)?$","ig"),"$1延后$2"],
[new RegExp("^(?:最好|应该|需要)?(?:把|让)?(手臂|前臂|胯部|肩膀|手肘|手腕|肘|腕|头部|胯)错开(.{1,6}帧)$","ig"),"$1错开$2"],
[new RegExp("^(?:看着|看起来|显得)?(?:太|有点|比较)(?:硬|僵|僵硬)了?$","ig"),"动作偏僵硬"],
[new RegExp("^(?:应该|可以)?再飘(.{1,6}帧)$","ig"),"余动延续$1"],
[new RegExp("^(?:重叠动画|重叠动作)(?:有点少|不太够|不够|不足)$","ig"),"重叠动作不足"],
[new RegExp("^(?:跟随动作|跟随动画)(?:有点少|不太够|不够|不足)$","ig"),"跟随动作不足"],
[new RegExp("(?:都)?(?:一起动一起停|同时动同时停|同一拍动同一拍停)了?$","ig"),"同起同停"],
[new RegExp("^(?:要让|让|由)?手腕带着整掌(?:轻微地?|微微)?(?:颤抖|抖动|抖)$","ig"),a=>'手腕带整掌'+(a.includes('微')?'微颤':'颤动')],
[new RegExp("^手指(?:还是)?抖得(?:太|有点)散了?$","ig"),"各指颤动节奏分散"],
[new RegExp("^手指不是独立在抖$","ig"),"手指不独立颤动"],
[new RegExp("^(?:手指|指节)(?:稍微绷紧|绷紧一点)$","ig"),"指节保持适度张力"],
[new RegExp("^手腕颤动为主$","ig"),"手腕主颤"],
[new RegExp("^手指轻微跟上$","ig"),"手指小幅跟随"],
[new RegExp("^重心没到位$","ig"),"重心位置未到位"],
[new RegExp("^手臂拉开(?:一点|点)$","ig"),"略拉开手臂间距"],
[new RegExp("^速度(?:可以)?拉开(?:一些|一点|点)$","ig"),"增强速度对比"],
[new RegExp("^胳膊和身体","ig"),"手臂与躯干"],
[new RegExp("^手臂和身体","ig"),"手臂与躯干"],
[new RegExp("^手臂再跟上$","ig"),"手臂随后跟进"],
[new RegExp("^力的传递要更清楚$","ig"),"明确传力顺序"],
[new RegExp("^手腕的(弧线|轨迹)","ig"),"手腕$1"],
[new RegExp("力(?:量)?(?:有点|感觉)?(?:没(?:有)?传|传不)(到|过去|出去)","ig"),"力量未传$1"],
[new RegExp("(?:力的传递|传力|力量传递)(?:有点|感觉)?(?:断了|断掉了|不连贯|没接上|断开了)$","ig"),"力的传递不连贯"],
[new RegExp("([肩胯腰髋膝肘腕胸手脚臂头身腿体])(?:膀|部)?(?:都)?(?:一块儿?|一起|同时)(?:在)?(?:开始动|起动|启动|动起来了?|起步|起势)(?:了)?$","ig"),"$1同步启动"],
[new RegExp("([肩胯腰髋膝肘腕胸手脚臂头身腿体])(?:膀|部)?(?:都)?(?:一块儿?|一起|同时)(?:在)?动(?:了)?$","ig"),"$1同步运动"],
[new RegExp("^(胯|肩膀?|手肘|肩部|手臂|披风)跟(肩膀?|胯|身体|躯干|手肘)","ig"),"$1与$2"],
[new RegExp("肩膀","ig"),"肩部"],
[new RegExp("(?:一起|同一拍|同时)(?:都)?停(?:下(?:来)?了?|了|住了?)?$","ig"),"同步停稳"],
[new RegExp("(?:姿势|pose)(?:看起来|感觉)?(?:不太|不够|不)好看$","ig"),"姿势美感不足"],
[new RegExp("(?:动势|动态|动作)线(?:条)?(?:有点|看起来)?(?:断了|断掉了|不太顺|不顺|不连贯|不流畅)$","ig"),"动势线不连贯"],
[new RegExp("(?<!不)(?:都|全)?(?:糊|粘|黏|重叠)(?:到|成|在)一(?:块儿?|起|团)了?$","ig"),"轮廓粘连"],
[new RegExp("剪影(?:这一块)?(?:看起来)?(?:并)?(?:读不清|(?:不太|不够|不|没那么)清(?:楚|晰))了?$","ig"),"剪影不清"],
[new RegExp("(?:挡住?|遮挡)(画面中心|画心|视觉中心|视野|镜头)(?:的时间)?(?:有点|太|过于)(?:久|长)了?$","ig"),"遮挡$1时间过长"],
[new RegExp("^(?:把)?(?:整体姿势|整个姿势)(?:最好|应该|需要|要)?(?:再)?(?:往下压|向下压|压低)一(?:点|些)(?:儿)?$","ig"),"整体姿势略下压"],
[new RegExp("(?<!不)至少给画心让出([\\d.]+%)的空间","ig"),"画心至少留出$1空间"],
[new RegExp("(?:太|过于|比较)匀速了?$","ig"),"速度变化不足"],
[new RegExp("(?:每(?:一)?帧(?:都)?(?:走|移|挪)(?:动)?的?(?:距离|幅度)|帧间距)(?:都)?(?:差不多|一样|一样大|太平均|太均匀)了?$","ig"),"帧间位移均匀"],
[new RegExp("节奏(?:有点|显得)?(?:太|过于)(?:匀|平均|均匀|平)了?$","ig"),"节奏缺少强弱变化"],
[new RegExp("(停顿|预备|起势|收势|缓冲)(?:时间|停的时间)?(?:有点|好像)?(?:太|过于)(长|短)了?$","ig"),"$1时值偏$2"],
[new RegExp("(轨迹|弧线|路径)(?:有点|好像)?(?:折了|折了一下|拐了一下|有个折角|有点折|不太顺|不顺畅|不顺)了?$","ig"),"$1不连贯"],
[new RegExp("重心(?:看起来|感觉)?(?:还是|有点|比较|太)?(?:飘|漂|发飘|不太稳|不稳)了?$","ig"),"重心不稳"],
[new RegExp("落地(?:感觉|看起来)?(?:有点|太)?(?:飘|轻飘飘|发飘)了?$","ig"),"落地重量感不足"],
[new RegExp("手指(?:看起来|感觉)?(?:有点|太|过于)(?:散|散开|松散|分散)了?$","ig"),"手指过于分散"],
[new RegExp("^(?:每个|每根)手指都会有颤抖$","ig"),"各指均有颤动"],
[new RegExp("^颤动要统一$","ig"),"统一颤动节奏"],
[new RegExp("^手指不要各自抖动$","ig"),"避免逐指独立颤动"],
[new RegExp("^(?:想要|希望有|要有)(?:一种)?((?:整掌|掌心|张掌)?(?:蓄能|蓄力))(?:的)?(?:感觉|力量感)$","ig"),"突出$1张力"],
[new RegExp("^表现(?:出)?((?:整掌|掌心|张掌)?(?:蓄能|蓄力))的(?:力量感|感觉)$","ig"),"表现$1"]
]
const checks={"蓄能时的手部张力":"对照腕掌与指节的运动幅度，检查手形能否维持蓄能张力","腕掌与指节的运动层次":"以掌根为参照，对照腕掌整体运动与指节的相对变化","前景遮挡与视野":"连看前景进入、停留和退出，核对画心遮挡范围与持续时间","力的传递":"沿可见发力方向比对各环节起动与加速的先后，检查力量传递是否连贯","跟随动作":"对照主体制动前后，检查末端余动的方向与衰减过程","重叠动作":"对照各部位的起动、换向和停稳时机，检查先后关系是否符合动作意图","关键姿势的动势线":"沿发力或运动方向检查主动态线，核对关键姿势之间的动势衔接","剪影与负形":"按实际机位检查轮廓交叠和负形，确认主动作能否辨认","关键姿势设计":"缩小画面检查主动态线、形体对比与轮廓辨识度","帧间距":"在相同时间间隔下比较同一点的位移，检查加减速是否符合动作意图","运动轨迹":"逐帧追踪同一标志点，核对弧线转折是否符合运动方向","重心与支撑":"对照支撑点变化与身体重心轨迹，核对承重和重心转移的时机","缓入缓出":"对照起止段逐帧位移的疏密变化，检查加速与制动过程","次要动作":"确认辅助表演能否补充主动作的意图，避免分散视觉焦点","节奏与时值":"对照各关键姿势的到位时间和停留时长，检查节奏重音"}
const tidyMap=[["手指头","手指"],["整个手掌","整掌"],["手心","掌心"],["手腕的颤抖","手腕颤动"],["手指的颤抖","手指颤动"],["整个pose","整体姿势"],["来进行优化",""],["的这个感觉","的感觉"],["的时候","时"],["来表现出","表现"],["来模拟出","表现"],["手指动态的僵硬感","指节的紧绷感"],["颤抖之中","颤动"],["手腕带动整掌","手腕带整掌"],["轻微颤抖","微颤"],["轻微颤动","微颤"],["千万不要","不要"],["不要再往上抬","不要再抬高"]]
const descriptive=new RegExp("^(?:(?:转身时)?(?:肩和胯|胯与肩|肩胯)(?:同起同停|同步启动|同步运动|同步转动)|需复核整体姿势|(?:当前)?姿势美感不足|各指颤动节奏分散|(?:动作|转身|起身|落地|起跳)偏僵硬|(?:整体姿势|双臂|双手|前景)持续遮挡画心|(?:双手|双臂)与?和?道具遮挡画面中心时间过长|(?:转身后|急停后)?(?:披风|衣摆|发梢)与躯干同步停稳)$","i")
const filler=new RegExp("^(?:[嗯呃唔啊]|然后呢|我(?:个人)?(?:觉得|认为|感觉|想说的是)|我希望|这(?:个地方|一块|边|里)(?:的话)?|其实|就是说|说白了|就是|能不能|麻烦你|请帮我|我想(?:要|让)|并且|还有就是|以此来|的话就是)+","i")
const omitLater=new RegExp("(?:没(?:有)?(?:做|调|到|进|开始|完成)|没(?=细化|精修|打磨)|尚未|还未|未做|未到|没有|还没|不(?:要|用|做|看|查|讲|评|审|提|谈|必|需要|考虑|关注)|先别|别(?:做|看|讲|评|提|谈)|暂不|无需|跳过|忽略|推迟)[^.,;:!?。！？，、；：\\n]{0,12}$","i")
const text=(v,n=2000)=>typeof v==='string'?v.trim().replace(/\s+/g,' ').slice(0,n):''
const norm=v=>typeof v==='string'?v.normalize('NFKC').trim().toLowerCase():''
const uniq=v=>Array.from(new Set(v))
const byLength=(a,b)=>b.length-a.length||(a<b?-1:a>b?1:0)
const fail=message=>{throw new Error(message)}
const stageNames=['layout','blocking','animation','polish']
const tokens=s=>Array.from(s.matchAll(_TOKEN),m=>({token:m[0],stage:stageNames.find(k=>m.groups[k]),at:m.index}))
function level(q={}){
 const p=q.plan||{}
 if(['animation','polish'].includes(q.level))return q.level
 const s=[q.title,q.advice,q.observation,q.check,p.label,p.note,p.why].filter(Boolean).join('\n')
 return _DETAIL.test(s)||(_SMALL.test(s)&&!_SHAPE.test(s))?'polish':_MECHANICS.test(s)?'animation':'structure'
}
function readBrief(v){
 const s=norm(v).slice(0,4000).replace(/’/g,"'"), all=tokens(s)
 const general=_DEFER_DETAIL.test(s)||(_SCOPE.test(s)&&!_ASK_DETAIL.test(s))
 const scored=new Map(),exclude=new Set()
 if(/识别|判断|区分|哪个阶段|什么阶段|which stage|which pass/.test(s)&&uniq(all.map(t=>t.stage)).length>1&&!/按|不是|不做|不要|暂不|未到|还没|只看|当前是|这版是|\b(?:not|no)\b/.test(s))return {named:[],exclude,general}
 let last=null,prior=0
 for(const {token,stage,at} of all){
  const pre=s.substring(Math.max(0,at-34),at).replace(/[ '「“【]+$/,'')
  const end=at+token.length, post=s.slice(end,end+30).replace(/^[ '」”】]+/,'')
  const linked=last!==null&&_CONNECT.test(s.slice(last,at))
  last=end
  let score=1
  if(_EXCLUDE.test(pre)||_OTHER.test(pre)||_NONCURRENT.test(post)||_NOT_THIS_PASS.test(pre)||
    (['animation','polish'].includes(stage)&&omitLater.test(pre)&&!_PRESENT.test(pre)&&!_LABEL_REQUEST.test(pre))||
    /^(?:阶段)?(?:暂时|暂|先|还|这次)?不(?:用做|需要|考虑|审|看|做|提)(?:了|[，,。;]|$)/.test(post))score=0
  else if(linked)score=prior
  else if(_UNSURE.test(pre)||/^(?:阶段)?\s*(?:吗|么|[?])/.test(post)){prior=0;continue}
  else if(_LABEL_REQUEST.test(pre))score=3
  else if(_PRESENT.test(pre))score=2
  else if((['打磨','精调','精修','细化','粗调','animation','动画细化','动作细化'].includes(token)&&(pre||post)&&!/^\s*(阶段|版|稿|pass|stage|phase|[,。;!]|$)/.test(post))||
    (token==='animation'&&/\b(?:character|game|action|3d|this|my|our|an|the)\s*$/.test(pre))){prior=0;continue}
  prior=score
  if(score)scored.set(stage,Math.max(score,scored.get(stage)||0))
  else exclude.add(stage)
 }
 for(const k of scored.keys())exclude.delete(k)
 const best=Math.max(0,...scored.values())
 return {named:[...scored.keys()].filter(k=>scored.get(k)===best),exclude,general}
}
function describe(stage,source,confidence,reason){
 const coreOnly=['unknown','layout','blocking'].includes(stage)||confidence==='低'
 const scope=coreOnly&&['animation','polish'].includes(stage)?'unknown':stage
 return {stage,source,confidence,reason:text(reason,80),scope,coreOnly,title:titles[stage],priority:priorities[scope]}
}
const unsure=reason=>describe('unknown','uncertain','低',reason+'，先核对关键姿势与节奏。')
const median=a=>{const b=Array.from(a).sort((a,b)=>a-b),i=b.length>>1;return b.length%2?b[i]:(b[i-1]+b[i])/2}
function motion(meta,a,b){
 const {times,motion}=meta
 if(!motion||!times||times.length!==motion.length)return unsure('缺少连续帧变化或时间信息')
 if(b-a<14)return unsure('区间较短，无法确认制作阶段')
 const vs=Array.from(motion.slice(a+1,b+1)), pts=Array.from(times.slice(a,b+1))
 if(![...vs,...pts].every(Number.isFinite)||Math.min(...vs)<0||Math.max(...vs)>100||pts.at(-1)-pts[0]<.50)return unsure('连拍时长或数据不足')
 const dt=pts.slice(1).map((v,i)=>v-pts[i])
 if(Math.min(...dt)<=0||Math.max(...dt)>2.5*median(dt))return unsure('存在不规则显示间隔，需排除录屏与导出影响')
 const sorted=vs.slice().sort((x,y)=>x-y), peak=sorted[Math.floor(vs.length*.95)]
 if(peak<3)return unsure('画面变化不足，无法判断动作完成度')
 const changes=vs.map((v,i)=>v>Math.max(.25,peak*.015)?i:-1).filter(i=>i>=0)
 const gaps=changes.slice(1).map((v,i)=>v-changes[i]), hist=new Map()
 for(const g of gaps)hist.set(g,(hist.get(g)||0)+1)
 if(gaps.length>=3&&changes.length<vs.length*.65&&[...hist].some(([g,n])=>g>=2&&n>=.85*gaps.length))return unsure('画面按固定间隔更新，可能存在重复采样或风格化抽帧')
 const holds=gaps.filter(g=>g>=3), span='F'+a+'–F'+b
 if(holds.length>=3&&uniq(holds).length>1&&changes.length<=vs.length*.4&&holds.reduce((n,h)=>n+h,0)>=.5*vs.length&&median(changes.map(i=>vs[i]))>.18*peak)
  return describe('blocking','motion','中',span+' 有 '+holds.length+' 段不等长停留与集中跳变，接近阶梯式节拍。需排除剪切或刻意停帧。')
 if(changes.length>=vs.length*.85&&median(vs)>.05*peak&&sorted[Math.floor(4*vs.length/5)]-sorted[Math.floor(vs.length/5)]>=peak*.20&&uniq(vs.map(v=>v.toFixed(1))).length>=8)
  return describe('animation','motion','低',span+' 画面连续变化并有快慢对比。镜头运动或带插值的粗排也可能如此，仍需核对角色过渡。')
 return unsure('仅凭整幅画面的变化，无法确认角色完成度')
}
function vision(scan,a,b){
 if(!scan)return
 const k=norm(scan.stage), conf=scan.confidence, why=text(scan.reason,80)
 if(!stageNames.includes(k)||!['高','中'].includes(conf)||why.length<5)return
 const refs=Array.from(why.matchAll(/(?:F(?:rame)?\s*|第\s*)(\d+)/ig),x=>+x[1])
 if(b>=0&&(b-a<2||refs.some(n=>n<a||n>b)))return
 if(['animation','polish'].includes(k)&&/看不[到清出]|无法|不能确认|不能确定|不足以|不确定|尚不明确|难以|不易|证据不足|依据不足|信息不足|缺乏|未见|不明确|未能核实|不清楚|未展示|缺少|uncertain|unclear|cannot|can't|insufficient|not visible|no evidence/i.test(why))return
 const proof={
  layout:/机位|运镜|构图|走位|调度|景别|占位|镜头路径|分镜|摄影机|镜头运动|camera|staging|framing/i,
  blocking:/姿[势态]|关键动作|关键帧|大形|pose|阶梯|造型|breakdown/i,
  animation:/重心|姿势|姿态|角色|主体|部位|动作|肢体|肩|胯|腕|腿|脚|躯干|身体|关节|手部|接地|受力|转身|随动|支撑|pose|transition|weight/i,
  polish:/指[尖节]|手指|末端|衣摆|发梢|微调|表情|眼神|次级|次要|细微|微动|接触|指缝|余动|衰减|fingers?|facial|secondary/i
 }
 if(!proof[k].test(why))return
 if(k==='animation'&&!/连续|衔接|完整|接续|时差|错开|过渡|随动|承接|先后|分段|转移|连贯|变速|转换|加速|减速|流畅|衰减|弧线|传力|主动运动|传递|接触|shift|transition|continuous|smooth|overlap/i.test(why))return
 if(k==='polish'&&(conf!=='高'||!/连续|稳定|衔接|到位|完整|收势|跟随|主动作|过渡|回稳|落地|随动|连贯|贯穿|完成|timing|settle|stable|continuous/i.test(why)))return
 return describe(k,'vision',conf,why)
}
function decide(opts,meta={}){
 const k=norm(opts.stage||'auto'),count=meta.count||meta.times?.length||0
 const a=opts.start??0,b=opts.end??(count-1)
 if(count&&(!Number.isInteger(a)||!Number.isInteger(b)||a<0||a>b||b>=count))fail('请先确认送审范围。')
 if(stageNames.includes(k))return describe(k,'manual','高','本次审片已手动指定 '+titles[k]+'。')
 if(k!=='auto'&&k!=='unknown')fail('请从自动识别、Layout、Blocking、Animation 和 Polish 中选择制作阶段。')
 const {named,exclude,general}=readBrief(opts.brief??opts.intent??opts.query)
 if(general&&!(named.length===1&&['layout','blocking'].includes(named[0])))return describe('unknown','brief','低','需求限定本轮只审构图、关键姿势与节奏，暂缓细节，不据此推定制作阶段。')
 if(named.length===1)return describe(named[0],'brief','高','审片需求明确指定 '+titles[named[0]]+'。')
 const visual=vision(opts.scan,a,b)
 if(named.length)return visual&&named.includes(visual.stage)?visual:unsure('需求同时提到多个阶段，未明确当前阶段')
 const labels=uniq(tokens(norm(meta.name).split(/[\\/]/).pop().slice(0,250)).map(t=>t.stage).filter(t=>!exclude.has(t))),file=labels.length===1?labels[0]:''
 if(visual&&!exclude.has(visual.stage))return file&&file!==visual.stage?unsure('文件名中的阶段与画面初筛不一致'):visual
 if(file){
  if(['animation','polish'].includes(file))return describe(file,'filename','低','仅文件名含 '+titles[file]+' 标记，缺少可核实的角色运动依据，先看关键姿势与节奏。')
  return describe(file,'filename','中','文件名含 '+titles[file]+' 阶段标记，需核对当前送审版本。')
 }
 const local=motion(meta,a,b)
 return exclude.has(local.stage)?unsure('画面节奏线索与需求中排除的阶段不符'):local
}

// The wording comes from the current reviewer. Examples never vote or supply a diagnosis.
function digits(v){
 if(/^\d+$/.test(v))return v
 const ns='零一二三四五六七八九'
 v=v.replace(/〇/g,'零').replace(/两/g,'二')
 if(!/[十百千]/.test(v))return Array.from(v,c=>ns.indexOf(c)).join('')
 let total=0,n=0
 for(const c of v){
  if(ns.includes(c))n=ns.indexOf(c)
  else{total+=(n||1)*({十:10,百:100,千:1000}[c]);n=0}
 }
 return String(total+n)
}
function normalize(v){
 return text(v,2100).normalize('NFKC').replace(/([\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g,'$1').replace(/(?<![a-z])f\s*(?=\d)/ig,'F')
 .replace(/第\s*([\d]+|[零〇一二两三四五六七八九十百千]+)\s*(?:帧\s*)?(?:到|至|[-–~—])\s*第?\s*([\d]+|[零〇一二两三四五六七八九十百千]+)\s*帧/g,(_,a,b)=>'F'+digits(a)+'–F'+digits(b))
 .replace(/第\s*(\d+|[零〇一二两三四五六七八九十百千]+)\s*帧/g,(_,a)=>'F'+digits(a))
 .replace(/百分之([零〇一二两三四五六七八九十百千]+)(?![点零〇一二两三四五六七八九十百千])/g,(_,a)=>digits(a)+'%')
 .replace(/(?<=\d)\s+(?=[帧度秒拍%])/g,'').replace(/\.(?![a-zA-Z0-9])/g,'。')
}
function dictate(s){
 if(_ERROR.test(s)||/误识别|听写|转写|录音|文件名|错别字|识别成/.test(s))return s
 return s.replace(/(?<=姿势的)洞市县(?=不|需|太|偏|过|应)/g,'动势线').replace(/尖夸(?=的?扭转)/g,'肩胯').replace(/立得传递(?=在[肘肩腕膝髋胯])/g,'力的传递')
 .replace(/(?<=阶段的)证件剧/g,'帧间距').replace(/前后必得复行(?=太小|过小|不足|不够)/g,'前后臂的负形').replace(/(?<=惯性和)鱼摆/g,'余摆')
 .replace(/(?<=手腕主导)整长(?=微颤)/g,'整掌').replace(/(?<=动作)幅幅+度/g,'幅度').replace(/(?<=部断)开开了/g,'开了')
 .replace(/(?<=剪影)业需要/g,'也需要').replace(/轻轻+微(?=颤抖|颤动|抖动|跟颤)/g,'轻微').replace(/手碗(?=带动|带着|颤抖|微颤|主导|带整掌)/g,'手腕')
 .replace(/((?:手掌|整掌|掌心|手心|手部|手腕|指节|手指头?|双手|五指|四指|两手)(?:再|自然|略微|微微|稍微|始终|继续|保持|完全|慢慢|需要|不要|要|应该|向外){0,4})(?:张张+开|张凯|张开开)(?=$|[\s,，。！？!?、；;]|一[些点]|状态|时|着|来|但|并且|然后|手[掌指腕]|指节)/g,'$1张开')
 .replace(/((?:手掌|整掌|掌心|手心|手部|手腕|指节|手指头?|双手|五指|四指|两手)(?:都|应当|应该|必须|需要|再|要|继续|始终|有|的|保持|增强|增加|加强|保留|失去|维持|一点|一些|一定的){1,4})(?:张理|张莉|张利|涨力)(?=$|[\s,，。！？!?、；;]|一[些点]|状态|时|着|来|但|并且|然后|手[掌指腕]|指节)/g,'$1张力')
 .replace(/(颤动|颤抖|微颤|张开|抖动|绷住|握拳|张力)(?=手掌|整掌|掌心|手心|手部|手腕|指节|手指头?|双手|五指|四指|两手)/g,'$1，')
}
function tag(s){
 const aim=s.replace(/(?:别|并?不是|不[要用必能]|避免|禁止|不能像|而非|并非|不要再|不可|勿)(?:要|像|做成|画成|变成|做|再|去|让|表现成|做一个|有|提前|是|\s){0,4}(?:握拳|握成拳|抓握|蓄能|蓄力|恐惧|疲劳|寒冷)/g,' ')
 return terms.filter(([t,p])=>{
  const v=intents.includes(t)?aim:s
  return p.test(v)||(t!=='间距'&&v.includes(t))||v.trim()===t
 }).map(([t])=>t)
}
const viewName=s=>views.find(([,r])=>r.test(String(s||'').replace(/(?<![a-z])(fpp|tpp|tps)(?![a-z])/gi,' $1 ')))?.[0]||''
const amount=s=>(s.match(new RegExp(_NUM.source,'g'))||[]).join(',')
function tidy(s){
 let p=s.trim().replace(filler,'').trim(), f=p.match(_FR)
 const prefix=f?.index===0?f[0]+' ':''
 if(prefix)p=p.slice(f[0].length).trim().replace(filler,'')
 p=p.replace(/(?:了吧|好吧|对吧|这样子|你看一下|的话|吧|啊|呢|嘛|哈)+$/,'')
 if(/^(那个|这个|然后|好的|对|就是|好像|可以吗|就这样|怎么说|我觉得|看一下|应该是这个逻辑)$/.test(p))return prefix.trim()
 for(const [a,b] of tidyMap)p=p.replaceAll(a,b)
 p=p.replace(/就可以了$/,'').replace(/^能有一个(.{2,})的功能$/,'增加$1功能').replace(/^应该(?=手腕|整掌|保持|让|由)/,'')
 .replace(/^(?:并)?不是(?:要|在)(?=握拳|抓握)/,'不要').replace(/^(?:需要)?加强指节的紧绷感$/,'指节绷住')
 .replace(/^手指(?:则)?有(?:一些|点)偏僵硬的变化$/,'手指略僵硬').replace(/^(?:并)?不是每根手指都在抖$/,'手指不要各自抖动')
 .replace(/^(?:而是)?整掌(?:都在)?颤动$/,'整掌颤动').replace(/^(?:但)?这个颤抖感应该比较统一(?:、更加写实一些)?$/,'颤动要统一')
 .replace(/^(?:应该)?(?:更多)?以手腕颤动为主[、和]手指颤动为辅/,'手腕主颤，手指轻微跟颤')
 return (prefix+p.replace(/^[ 、，。]+|[ 、，。]+$/g,'')).trim()
}
function topicFor(s,tags){
 const has=t=>tags.includes(t), any=(...v)=>v.some(has)
 if(has('蓄能')&&any('手指','手腕','手掌'))return '蓄能时的手部张力'
 if(has('颤动')&&has('手指')&&any('手腕','手掌'))return '腕掌与指节的运动层次'
 if(has('视野')&&has('遮挡'))return '前景遮挡与视野'
 if(has('力的传递'))return '力的传递'
 if(has('跟随动作')||(any('披风','发梢','衣摆')&&/停稳|停下|停止|收势|余动|跟随/.test(s)))return '跟随动作'
 if(has('重叠动作')||(['腰胯','肩胸','手臂','手腕','手掌','手指','头部','腿部','脚部','发梢','披风','衣摆'].filter(has).length>=2&&/同步启动|同步运动|同步停稳|同时动|一起动|同起同停|一块动|同时起|一起起|同一帧动|同时收|一起收|同时停|错开起/.test(s)))return '重叠动作'
 if(has('动势线'))return '关键姿势的动势线'
 if(has('剪影'))return '剪影与负形'
 if(has('姿势设计')||s.includes('姿势美感不足'))return '关键姿势设计'
 if(has('间距')&&/帧|spacing|疏密|位移|速度|轨迹|缓入|缓出/i.test(s))return '帧间距'
 if(has('轨迹'))return '运动轨迹'
 if(has('重心')&&(s.includes('重心')||any('落地','走跑','脚部','支撑','腿部','腰胯','急停','起跳','转身')))return '重心与支撑'
 if(has('缓入缓出'))return '缓入缓出'
 if(has('次要动作'))return '次要动作'
 if(any('节奏','停顿')||s.includes('时值'))return '节奏与时值'
 return ''
}
function select(lines,kind,limit){
 if(lines.join('，').length<=limit)return lines.join('，')
 function score(s){
  const weight=kind==='bug'?6*_ERROR.test(s):kind==='request'?5*_REQUEST.test(s)+2*_ACTION.test(s):
   5*_ACTION.test(s)+8*_NEG.test(s)+4*/整掌|绷住|轻微|略僵硬/.test(s)
  return weight+3*_NUM.test(s)-2*(s.length<4)
 }
 const priorities=lines.map((c,i)=>[i,score(c)]).sort((a,b)=>b[1]-a[1])
 const keep=new Set()
 let left=limit+1
 for(const [i] of priorities){
  const group=[i]
  if(i>0&&(_COND.test(lines[i-1])||/^(而是|才|否则|就|那么)/.test(lines[i])))group.push(i-1)
  if(i+1<lines.length&&(_COND.test(lines[i])||/^(而是|才|否则|那么)/.test(lines[i+1])))group.push(i+1)
  const cost=group.reduce((n,j)=>keep.has(j)?n:n+lines[j].length+1,0)
  if(cost<=left){left-=cost;group.forEach(j=>keep.add(j))}
 }
 return lines.filter((_,i)=>keep.has(i)).join('，')
}
function reusable(topic,s,labels,scope){
 if(_NEG.test(s)||/如果|除非|假如|只有|刻意|有意|保持同步|必须|限定|不允许|保留同步|本片特例|有意图|不要|例外|不必/.test(s))return ''
 const explicit=viewName(s), phases=['转身','起跳','落地','急停','走跑','待机','蓄能'].filter(t=>labels.includes(t)&&s.includes(t)).slice(0,2)
 const prefix=(explicit?explicit+'下，':'')+(phases.length?phases.join('、')+'时，':'')
 if(topic==='前景遮挡与视野'&&['双手','道具','手臂'].some(t=>labels.includes(t)))return (!explicit&&scope?scope+'下，':'')+prefix+'核对前景进入、停留和退出时的组合剪影。若持续遮挡画心，复核整体姿态、留白和前后动势。'
 if(topic==='蓄能时的手部张力'&&phases.includes('蓄能')&&/手腕主导|手腕带整掌/.test(s)&&s.includes('指节')&&/张力|绷紧|紧绷/.test(s)&&/随动|跟颤|跟随/.test(s))return prefix+'以腕部主导整掌微颤，指节保持张力并微幅随动。复核时，对照掌根和指尖的相对位移，确认掌形稳定。'
 if(['重叠动作','力的传递'].includes(topic)&&labels.includes('肩胸')&&labels.includes('腰胯')&&s.includes('胯')&&s.includes('肩'))return prefix+'对照肩胯的启动、转向与到位时机。若同起同停削弱传力层次，可按发力方向错开时序。复核时，确认躯干动势连续。'
 if(topic==='跟随动作'&&s.includes('余动'))return prefix+'比较主体制动与'+(['披风','衣摆','发梢'].find(k=>s.includes(k))||'末端')+'回稳的时机。复核时，检查惯性延续的方向、幅度与衰减是否符合材质。'
 if(_NUM.test(s)||_FR.test(s)){
  const body=['手腕','手指','手臂','支撑脚','脚尖','腰胯','肩部','躯干','骨盆','头部','衣摆','披风'].filter(t=>s.includes(t)).slice(0,3)
  return prefix+(body.length?'以'+body.join('、')+'为参照，':'')+checks[topic]+'。按当前片段的表演意图重新确认时机和幅度。'
 }
 return ''
}
function analyze(d){
 const kind=d.kind||'advice',advice=kind==='advice',raw=text(d.raw)
 if(!raw)fail('请先输入反馈。')
 const original=normalize(raw)
 const lines=uniq((advice?dictate(original):original).split(_SEP).map(tidy).filter(Boolean))
 if(!lines.length)return {title:'',note:'',rule:'',tags:[],caution:'',topics:[]}
 const source=lines.join('，'), scope=viewName(d.view)||viewName(source), spoken=tag(source)
 let labels=spoken.length?spoken:tag(text(d.sourceTitle,72)).filter(t=>!intents.includes(t)).slice(0,2)
 let tags=[...(scope&&advice?[scope]:[]),...labels], anchor='',edit=lines.slice()
 if(!tags.length)tags.push(kind==='bug'?'工具报错':kind==='request'?'功能需求':'动作反馈')
 const anchors=Array.from(source.matchAll(new RegExp(_FR.source,'gi')))
 if(anchors.length===1&&anchors[0].index===0&&source.length>anchors[0][0].length){
  anchor=anchors[0][0]+' ';edit[0]=edit[0].slice(anchors[0][0].length).trim()
  if(!edit[0])edit.shift()
 }
 edit=edit.flatMap(s=>s.length<=30?[s]:s.split(/(?=另外|同时|并且|但是|然后|以便|因为|以及|可以再|最好|并让|还要|来表现|来模拟)/)).filter(Boolean)
 let topic=''
 if(advice){
  edit=edit.flatMap(s=>s.split(/(?<=不够)(?=力的传递)|(?<=不够明确)(?=双臂)|(?<=太小)(?=影响)|(?<=传递得不够)(?=肩|手|胯)|(?<=一起动)(?=要让|先让|希望|应该)|(?<=先带起来)(?=肩|手|头)|(?<=先动胯)(?=肩|手|头)/)).map(s=>editorial.reduce((v,[p,r])=>v.replace(p,r),s)).filter(Boolean)
  if(anchor&&edit.length)edit[0]=edit[0].replace(/^的(?=手|肩|胯|脚|重心|动势|前臂)/,'')
  if(edit.some(v=>/肩胯对比|动势线|剪影|负形/.test(v)))edit=edit.filter(s=>s!=='姿势美感不足')
  const wording=edit.join('，'),combined=wording.replaceAll('手腕主导微颤，手指微幅随动，指节保持张力','手腕主导微颤，指节保持张力并微幅随动')
  if(combined!==wording)edit=combined.split('，')
  labels=uniq([...spoken,...tag(combined)])
  topic=topicFor(combined,labels)
  if(labels.length)tags=uniq([scope,terms.some(([k])=>k===topic)?topic:'',...labels].filter(Boolean))
 }
 const temp=advice&&edit.length>1?edit.filter(s=>s!==scope):edit, screen=temp.length?temp:edit
 const phrase=edit.join('，')
 let note=select(screen,kind,30-anchor.length)
 if(anchor.length+phrase.length<=42&&amount(note)!==amount(phrase))note=phrase
 if(!note)note=select(edit,kind,48-anchor.length)||select(edit,kind,80-anchor.length)
 if(advice){
  if(phrase.length+anchor.length<=80&&edit.some(s=>!note.includes(s)&&(_NEG.test(s)||_NUM.test(s)||_COND.test(s)||/先|后|[左右]侧/.test(s))))note=phrase
  if(note&&screen.length>1){
   const specific=screen.filter(s=>!descriptive.test(s)),short=specific.join('，')
   if(specific.length&&specific.length<screen.length&&short.length+anchor.length<=30&&(_ACTION.test(short)||phrase.includes('余动延续')))note=short
  }
 }
 if(note)note=anchor+note
 let rule=select(edit,kind,160),title=select(edit,kind,22)||tags.slice(0,3).join(' · ')
 if(title.length>22)title=tags.slice(0,2).join(' · ')
 let caution=note.length>48||!note||!rule||source.length>160?'口述较长，请对照原话核对取舍。':''
 if(advice){
  const purpose=rule.match(/，(?:表现|模拟)(?:出)?([\u4e00-\u9fff]{2,10}?)(?:的力量感|的感觉)?$/)
  if(purpose&&tag(purpose[1]).some(t=>intents.includes(t)))rule=purpose[1]+'时，'+rule.slice(0,purpose.index)
  if(labels.includes('蓄能')&&note.includes('手腕')&&note.includes('指节'))note=note.replace(/，表现(?:掌心|整掌|张掌)?蓄能$/,'')
  if(scope&&!viewName(rule)&&scope.length+3+rule.length<=160&&rule)rule=scope+'下，'+rule
  if(topic){
   title=topic
   if(note&&edit.length===1&&inspectTerms[topic]&&!_NEG.test(phrase)&&/不足|偏僵硬|不连贯|分散|未到位|不稳|不明确|不清|同起同停|粘连|未传到/.test(phrase)){
    const prompt='，'+inspectTerms[topic];if(note.length+prompt.length<=30)note+=prompt
   }
   const suffix='。复核时，'+checks[topic]+'。', adapted=reusable(topic,phrase,labels,scope)
   if(adapted&&adapted.length<=160)rule=adapted
   else if(rule&&rule.length+suffix.length<=160)rule+=suffix
  }
  if(_NUM.test(source))caution+='帧号和调整量以原片为准，换片需复核。'
  if(!_ACTION.test(source)&&!_NEG.test(source))caution+='仅记录观察，需确认修改方向。'
 }else if(kind==='request'&&note.startsWith('一个')&&note.length<=28){
  note='增加'+note
  if(title.startsWith('一个')&&title.length<=20)title='增加'+title
  if(rule.startsWith('一个')&&rule.length<=158)rule='增加'+rule
 }
 const result={title,note,rule,tags:tags.slice(0,6),caution}
 if(advice){
  const query=[title,note,raw].join(' ').toLowerCase()
  result.topics=topics.map(t=>[t.key,t.terms.reduce((n,w)=>n+(query.includes(w)?Math.min(5,w.length):0),0)]).filter(([,score])=>score>0).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([key])=>key)
 }
 return result
}

const styleName=s=>/写实|真实|realistic/i.test(s)?'写实':/卡通|二次元|风格化|cartoon/i.test(s)?'卡通':''
const includesAny=(collection,tags)=>tags.some(t=>collection.includes(t))
function grams(s){
 const out=new Set()
 for(const piece of s.toLowerCase().replace(_NOISE,' ').match(_WORD)||[]){
  if(/^[a-z]+$/.test(piece))out.add(piece)
  else for(const size of [2,3])for(let i=0;i+size<=piece.length;i++)out.add(piece.slice(i,i+size))
 }
 return out
}
const shared=(a,b)=>[...a].filter(t=>b.has(t))
function rank(items,query,v,st){
 const value=normalize(query), qView=viewName(v)||viewName(value), qStyle=styleName(st)||styleName(value)
 const labels=tag(value), words=grams(value), hits=[]
 if(!labels.length&&!words.size)return []
 for(const row of items){
  if(row.kind!=='advice'||row.state!=='active'||row.vote===-1||row.paused)continue
  const body=[row.title,row.note,row.rule].map(v=>v.split('。复核时，')[0]).join(' ')
  const view=viewName(row.view)||viewName(body)||viewName(row.tags.join(' '))
  if(qView&&view&&qView!==view)continue
  const style=styleName(row.style), concepts=uniq([...tag(body),...tag(row.tags.join(' '))]), same=labels.filter(t=>concepts.includes(t))
  if(includesAny(labels,intents)&&includesAny(concepts,intents)&&!includesAny(same,intents))continue
  const exact=row.tags.filter(t=>t.length>1&&value.includes(t)&&!terms.some(([k])=>t===k)&&!views.some(([k])=>t===k)&&grams(t).size&&!['张力','力量','动作反馈','表演','角色','重点','整体'].includes(t)).sort(byLength)
  const phrases=shared(words,grams(body)),specific=same.filter(t=>!broad.includes(t))
  const direct=phrases.length&&words.size===1&&(same.length||phrases.includes(value)), long=phrases.some(p=>p.length>=3)
  if(!specific.length&&!exact.length&&!direct&&same.length<2&&!long&&phrases.length<2)continue
  if(specific.length===1&&!exact.length&&labels.some(t=>!concepts.includes(t)&&!broad.includes(t))){
   if(specific[0]==='遮挡'&&labels.includes('视野')!==concepts.includes('视野')&&!includesAny(same,broad))continue
   if(!long&&!includesAny(same,intents)&&['手腕','手指','手掌','脚部','腿部','头部','腰胯','肩胸'].includes(specific[0]))continue
  }
  let reasons=[...specific,...exact]
  if(!reasons.length)reasons=same.length?same.slice():phrases.sort(byLength).slice(0,1)
  let score=4*specific.length+same.length+3*includesAny(same,intents)+4*!!exact.length
  score+=5*phrases.length/Math.max(1,words.size)+Math.min(2,phrases.length*.25)
  if(qView&&view){score+=1.5;reasons.unshift(view)}
  if(qStyle&&style)score+=qStyle===style?.8:-1.8
  score+=Math.min(2,Math.log2(Math.max(1,row.support))*.45)+Math.min(2,.6*Math.log2(1+row.positive))-Math.min(4,1.5*Math.log2(1+row.negative))
  if(score<=0)continue
  const reason='匹配'+reasons.slice(0,4).join('、')+(qStyle&&style&&qStyle!==style?'，风格不同':'')
  hits.push({item:{...row,reason,score:+score.toFixed(3)},key:row.rule.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g,''),parts:grams(row.rule),neg:_NEG.test(row.rule),amount:amount(row.rule)})
 }
 const chosen=[]
 for(const hit of hits.sort((a,b)=>b.item.score-a.item.score)){
  if(chosen.some(old=>old.key===hit.key||(old.neg===hit.neg&&old.amount===hit.amount&&shared(old.parts,hit.parts).length>.77*new Set([...old.parts,...hit.parts]).size)))continue
  chosen.push(hit)
  if(chosen.length>=4)break
 }
 return chosen.map(hit=>hit.item)
}
// One project is one atomic IndexedDB record. No remote connection is made.
let connection
function database(){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const root=new URL('.',location.href).pathname
  const req=indexedDB.open('motion-local-memory:'+root,1)
  req.onupgradeneeded=()=>req.result.createObjectStore('projects')
  req.onsuccess=()=>{
   const db=req.result
   db.onversionchange=()=>{db.close();connection=null}
   resolve(db)
  }
  req.onerror=req.onblocked=()=>{connection=null;reject(Error('无法打开本机经验库。请允许浏览器在此站点存储数据。'))}
 })
 return connection
}
async function transaction(key,write,fn){
 const db=await database()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('projects',write?'readwrite':'readonly'),store=tx.objectStore('projects')
  const req=store.get(key)
  let result
  req.onsuccess=()=>{
   try{
    const project=req.result||{items:[],manager:''}
    result=fn(project)
    if(write)store.put(project,key)
   }catch(err){reject(err);tx.abort()}
  }
  tx.oncomplete=()=>resolve(result)
  tx.onabort=()=>reject(Error('无法读写经验库。请检查可用空间和网站存储权限。'))
 })
}
const createID=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
const clean=(d,kind)=>{
 if(!['advice','request','bug'].includes(kind))fail('请选择反馈类型。')
 const c={title:text(d.title,48),note:text(d.note,110),rule:text(d.rule,300),caution:text(d.caution,180),view:text(d.view,14),style:text(d.style,20)}
 c.tags=Array.isArray(d.tags)?uniq(d.tags.map(t=>text(t,16)).filter(Boolean)).slice(0,6):[]
 if(!c.title||!c.note||!c.rule)fail('请把标题、批注和整理内容补充完整。')
 return c
}
function itemDefaults(name,kind,scope){
 const state=scope==='team'&&kind==='advice'?'pending':'active',now=Date.now()/1000
 return {id:createID(),author:name,kind,state,scope,version:1,updated:now,created:now,vote:0,uses:0}
}
function exchange(db,items,name){
 if(!Array.isArray(items)||!items.length||items.length>200)fail('每次可导入 1 至 200 条经验。')
 const signature=q=>JSON.stringify([q.rule,q.caution,q.view,q.style])
 const seen=new Set(db.items.filter(q=>q.kind==='advice').map(signature))
 let added=0
 for(const d of items){
  if(!d||d.kind!=='advice')fail('请选择本工具导出的动作经验包。')
  for(const [k,n] of Object.entries({rule:300,note:110,title:48,caution:180})){
   if(k==='caution'&&d[k]===undefined)continue
   if(typeof d[k]!=='string'||d[k].length>n)fail('经验正文过长或格式异常。')
  }
  const data=clean(d,'advice')
  if(!['FPP','TPP','特写',''].includes(data.view)||!['写实','偏卡通','风格化',''].includes(data.style))fail('经验包的适用视角或风格无效。')
  const key=signature(data)
  if(seen.has(key))continue
  db.items.push({...data,...itemDefaults(name,'advice','team'),clip:'',frame:null,imported:true})
  added++;seen.add(key)
 }
 return {added,skipped:items.length-added}
}
async function memory(op,d,meta){
 if(op==='analyze')return analyze(d)
 if(!/^[a-f0-9]{32,64}$/.test(d.client))fail('当前浏览器身份无效，请刷新网页。')
 const project=text(d.project,32)||'默认项目',name=text(d.name,20)||'审片人 '+d.client.slice(0,4)
 return transaction([d.client,project],!['list','match'].includes(op),db=>{
  if(op==='claim'){
   if(db.manager)fail('本机项目已有审核人。')
   db.manager=name
  }
  if(['claim','list','match'].includes(op)){
   const rows=db.items.map(q=>({...q,own:true,manage:true,support:1,positive:+(q.vote===1),negative:+(q.vote===-1),paused:false})).sort((a,b)=>b.updated-a.updated)
   if(op==='match'){
    const early=!!d.stage&&decide(d,meta).coreOnly
    const filtered=early?rows.filter(q=>[q.title,q.note,q.rule,q.caution].every(s=>level({advice:s})==='structure')):rows
    return {items:rank(filtered,d.query,d.view,d.style)}
   }
   return {project,name,items:rows,lead:!!db.manager,manager:db.manager}
  }
  if(op==='exchange')return exchange(db,d.items,name)
  if(op==='used'){
   const ids=new Set(d.ids||[])
   for(const q of db.items)if(ids.has(q.id)&&q.kind==='advice'&&q.state==='active')q.uses++
   return {ok:true}
  }
  if(op==='add'){
   const {kind,clip,start,frame,end}=d,fields=clean(d,kind),raw=typeof d.raw==='string'?d.raw.trim():''
   if(!raw||raw.length>2000)fail('请输入不超过 2000 字的反馈。')
   if(!clip||(meta.id&&meta.id!==clip)||![start,frame,end].every(Number.isInteger)||!(0<=start&&start<=frame&&frame<=end&&end<meta.count))fail('片段帧号已变化，请重新定位。')
   const scope=d.scope==='team'?'team':'private'
   const rect=Array.isArray(d.rect)&&d.rect.length===4&&d.rect.every(n=>Number.isFinite(n)&&n>=0&&n<=1)?d.rect.slice():null
   const check={...fields,clip,start,frame,end,scope,kind,rect,raw}
   const dup=db.items.find(q=>q.state!=='archived'&&Object.keys(check).every(k=>JSON.stringify(check[k])===JSON.stringify(q[k])))
   if(dup)return {id:dup.id,duplicate:true}
   const item={...check,...itemDefaults(name,kind,scope),sourceTitle:text(d.sourceTitle,72),inputMode:d.inputMode==='voice'?'voice':'text'}
   db.items.push(item)
   return {id:item.id,duplicate:false}
  }
  const q=db.items.find(x=>x.id===d.id)
  if(!q)fail('该记录不存在。')
  if(q.version!==d.version)fail('内容已更新，请重新打开经验库后操作。')
  if(op==='vote'){
   if(![-1,0,1].includes(d.choice)||q.kind!=='advice'||q.state!=='active')fail('当前不能评价这条记录。')
   q.vote=d.choice;return {id:q.id}
  }
  if(op==='delete'){
   db.items=db.items.filter(x=>x.id!==q.id)
   return {id:q.id}
  }
  if(op==='edit'||(op==='share'&&q.state==='active'&&q.scope==='private')){
   if(op==='edit')Object.assign(q,clean(d,q.kind))
   else q.scope='team'
   q.vote=0
   if(q.scope==='team'&&q.kind==='advice')q.state='pending'
  }else if(op==='publish'&&q.state==='pending'&&db.manager){q.state='active';q.approvedBy=name}
  else if(op==='archive')q.state='archived'
  else if(op==='restore'&&q.state==='archived')q.state=q.scope==='team'&&q.kind==='advice'?'pending':'active'
  else fail('当前状态不支持此操作。')
  if(q.state!=='active')delete q.approvedBy
  q.updated=Date.now()/1000;q.version++
  return {id:q.id}
 })
}
async function localLibrary(op,d={},meta={}){
 if(op==='craft')return {items:structuredClone(topics)}
 if(op==='stage')return decide(d||{},meta||{})
 if(op.startsWith('memory/'))return memory(op.slice(7),d||{},meta||{})
 fail('未知的经验库操作。')
}
localLibrary.level=level
localLibrary.decide=decide
window.localLibrary=localLibrary

})()
