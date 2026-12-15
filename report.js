/* Independent, printable CP handoff. Only explicitly selected notes are passed in. */
(() => {
  'use strict';

  const categories = new Map([
    ['pose', ['姿态与动势', '#d4323d']],
    ['rhythm', ['节奏与轨迹', '#1768cf']],
    ['space', ['空间与构图', '#078653']]
  ]);
  const special = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const clean = value => String(value ?? '').trim();
  const escape = value => clean(value).replace(/[&<>"']/g, c => special[c]);
  const number = value => String(value).padStart(2, '0');
  const raster = /^data:image\/(?:jpeg|png|webp|avif);base64,[a-z0-9+/]+={0,2}$/i;

  // Always show the source frame next to its neighbours. Include both ends of
  // a longer interval as well. A clip boundary must never create a bogus frame.
  function evidence(start, frame, end, count) {
    const frames = new Set([start, frame, end]);
    for (const n of [frame - 1, frame + 1, frame + 2, frame - 2]) {
      if (frames.size >= 5) break;
      if (n >= 0 && n < count) frames.add(n);
    }
    return [...frames].sort((a, b) => a - b);
  }


  // No source object, transcript, storage key or hidden JSON is embedded.
  // Pass only the public drawing attributes to the host's frame renderer.
  const comparable = s => clean(s).normalize('NFKC').replace(/[\s\p{P}\u200B-\u200F]/gu,'').toLowerCase();
  function captureFields(q) {
    const raw = comparable(q.raw);
    function publicText(value) {
      const v = typeof value === 'string' ? clean(value) : '';
      return !q.approvedFields && raw && comparable(v).includes(raw) ? '' : v;
    }
    const uid = q.uid;
    const owned = mark => uid != null && uid !== '' && mark?.captureId === uid;
    const marks = (Array.isArray(q.marks) ? q.marks : []).filter(owned).map(mark => {
      const {type, points, color, manual, captureId} = mark;
      return {type, points, color, manual, captureId, ...(type==='text'?{text:publicText(mark.text)}:{})};
    });
    return {
      uid, capture:true, src:'手动', frame:q.frame, start:q.start ?? q.frame, end:q.end ?? q.frame,
      category:q.category, note:publicText(q.note), title:publicText(q.title),
      advice:publicText(q.advice), captionColor:q.captionColor, anchor:q.anchor, marks
    };
  }

  // Keep a single copy of each unmarked JPEG. The in-page targets work
  // offline with scripts disabled and are reset to the strip for printing.
  function neighborStrip(images, current, sheetId) {
    if (images.length < 2) return '';
    const target = j => sheetId+'-f'+images[j].n;
    const strip = images.map(({n, src},j) => `
      <figure class="still${n === current ? ' active' : ''}" id="${target(j)}">
        <a class="thumb" href="#${target(j)}" aria-label="查看原片 F${n}"><img alt="原片 F${n}" src="${src}"></a>
        <figcaption>F${n}</figcaption>
        <nav aria-label="原帧浏览">
          ${j ? '<a href="#'+target(j-1)+'">F'+images[j-1].n+'　←</a>':''}
          <a class="back" href="#${sheetId}">返回批注</a>
          ${j+1<images.length ? '<a href="#'+target(j+1)+'">→　F'+images[j+1].n+'</a>':''}
        </nav>
      </figure>`).join('');
    return `<div class="neighbors"><div class="row caption"><span>原片对照</span><span>点击查看原帧</span></div><div class="strip" style="--cols:${images.length}">${strip}</div></div>`;
  }

  function captureSheet({q, i, total, hero, neighbors, file, rate, count, spec, category, color, range}) {
    const sheetId='sheet-'+(i+1);
    // The host has already drawn note on the annotated frame. Do not
    // repeat a one-line note as both headline and instruction underneath.
    const same = (a,b) => comparable(a) === comparable(b);
    const title = q.title && !same(q.title,q.advice) && !same(q.title,q.note) ? q.title : '';
    const advice = q.advice && !same(q.advice,q.note) ? q.advice : '';
    const frame = q.frame;
    const tag = q.start === q.end ? range : range + '　·　定位 F' + frame;
    return `<article id="${sheetId}" class="capture" style="--type:${color}">
      <header><div class="brand">Motion Director</div><div class="row"><b>动作批注</b><span class="folio">${number(i+1)} / ${number(total)}</span></div></header>
      <div class="meta"><span>${file}</span><span class="spec">${rate}${count} 帧</span></div>
      <div class="topic"><span class="badge">${category}</span><span class="range">${tag}</span>${title ? '<h1>'+escape(title)+'</h1>':''}</div>
      <div class="capture-body">
        <figure class="hero"><img alt="批注图 F${frame}" src="${hero}"></figure>
        ${advice ? '<p class="instruction">'+escape(advice)+'</p>':''}
        ${neighborStrip(neighbors, frame, sheetId)}
      </div>
      <footer><span>${spec}</span></footer>
    </article>`;
  }

  const css = `
    *{box-sizing:border-box}
    :root{--accent:#ff723c;--ink:#18202a;--dim:#526071;--line:#dce1e7}
    body{margin:0;background:#edf0f3;color:var(--ink);font:14px/1.52 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;overflow-wrap:anywhere}
    main{max-width:930px;margin:auto;padding:1px 0}
    article{background:#fff;padding:34px 42px;margin:24px 0;box-shadow:0 2px 18px #172a4310;display:flex;flex-direction:column}
    header,footer,.row,.meta,.topic,.brand,.badge{display:flex;align-items:center;gap:10px}
    header,footer,.row,.meta{justify-content:space-between}
    header{border-bottom:2px solid var(--ink);padding-bottom:10px}
    .brand{font:bold 17px/1.2 Arial,sans-serif;letter-spacing:-.5px}
    .brand:before{content:"";display:block;width:5px;height:16px;border-inline:5px solid var(--accent);transform:skewX(-20deg);margin:0 3px}
    .folio,.stamp,.range,.spec,figcaption{font:600 12px/1.3 "SFMono-Regular",Consolas,monospace;letter-spacing:.02em}
    .folio,.spec,.stamp{white-space:nowrap}
    .folio,.spec,footer,.caption,figcaption{color:var(--dim)}
    .meta{font-size:12px;color:var(--dim);margin:9px 0 14px;flex-wrap:wrap;gap:4px 10px}
    .spec{font-weight:400;font-size:11px}
    .topic{gap:14px;flex-wrap:wrap}
    .badge{gap:6px;color:var(--type);font-weight:700;font-size:13px}
    .badge:before{content:"";height:9px;width:9px;border-radius:50%;background:currentColor}
    .range{font-size:16px}
    h1{font-size:23px;line-height:1.28;letter-spacing:.01em;margin:5px 0 12px}
    figure,p,dl,dd{margin:0}
    img{display:block;width:100%;object-fit:contain;background:#f2f4f7}
    .hero img{height:auto;max-height:455px}
    .caption{margin:8px 0 5px;font-size:12px}
    .strip{display:grid;gap:6px;grid-template-columns:repeat(var(--cols),minmax(0,1fr))}
    .strip img{height:auto;aspect-ratio:16/9;max-height:126px}
    .active img{outline:2px solid var(--accent);outline-offset:-2px}
    figcaption{font-size:11px;margin:4px 0 2px}
    .active figcaption{font-weight:700;color:var(--ink)}
    dl{margin:12px 0}
    .note{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px;padding:9px 0;border-top:1px solid var(--line);break-inside:avoid}
    dt{font-weight:650;color:var(--dim)}
    dd,.overview{white-space:pre-wrap}
    .action{border:0;background:#fff4ec;padding-inline:12px;margin-inline:-12px;box-shadow:inset 3px 0 var(--accent);font-weight:600}
    .action dt{color:#9c3c0c}
    .action+.note{border:0}
    .overview{font-size:12px;color:var(--dim);padding-bottom:10px}
    footer{padding-top:9px;border-top:1px solid var(--line);font-size:11px;margin-top:auto}
    .strip.motion img{object-fit:contain;aspect-ratio:1.5;background:#202831;height:auto;max-height:176px}
    @media print{.strip.motion img{max-height:38mm}}
    .spacing{display:flex;gap:16px;align-items:center;padding-top:10px;break-inside:avoid}
    .spacing img{width:39%;max-height:126px;aspect-ratio:2.55;background:#101318}
    .spacing div{display:grid;gap:4px;font-size:13px}
    .spacing small{font-size:12px;color:var(--dim)}
    .spacing strong{font-size:14px;color:#a2460e}
    .draft figcaption span{color:#444f60;font:normal 12px/1.4 sans-serif}

    .capture{padding-block:25px;scroll-margin-top:12px}
    .capture .meta{margin:8px 0}
    .capture .topic{margin-bottom:12px;gap:6px 15px}
    .capture h1{font-size:18px;margin:0}
    .capture .range{font-size:15px}
    .capture .hero img{max-height:560px;background:#14171c}
    .capture .instruction{margin:12px 0 0;padding:8px 13px;background:#fff3e9;border-left:3px solid var(--accent);font-size:16px;font-weight:600}
    .capture .caption{margin-top:13px}
    .capture footer{margin-top:10px}
    .still a{display:block;color:inherit;text-decoration:none}
    .still nav{display:none}
    .still a:focus-visible{outline:3px solid var(--accent);outline-offset:1px}
    @media screen{
      .still .thumb{cursor:zoom-in}
      .still .thumb:hover img{outline:2px solid var(--accent);outline-offset:-2px}
      .still:target{display:flex;flex-direction:column;align-items:center;justify-content:center;background:#101419fa;position:fixed;inset:0;z-index:5;padding:12px;gap:8px}
      .still:target .thumb{display:contents}
      .still:target img{width:100%;max-width:1040px;max-height:calc(100vh - 120px);object-fit:contain;background:transparent;outline:0;aspect-ratio:auto}
      .still:target figcaption{color:white;font-size:16px}
      .still:target nav{display:flex;gap:10px;align-items:center;color:white;font-weight:600}
      .still nav a{padding:9px 14px;border:1px solid #676c74;border-radius:6px}
      .still nav .back{background:white;color:var(--ink)}
    }
    @media screen and (max-width:700px){
      article{padding:20px 16px;margin:0 0 12px}
      .capture .topic{gap:6px 10px}
      .capture h1{font-size:16px}
      .capture .instruction{font-size:15px}
      .capture .strip{gap:5px;display:grid}
      .capture .strip figcaption{font-size:10px}
      .still nav a{padding:8px}
      .strip{display:flex;overflow-x:auto}
      .strip figure{flex:1 0 110px}
      .spacing{align-items:start;flex-direction:column;gap:6px}.spacing img{width:100%;max-height:none}
      .topic{gap:4px 10px}.range{font-size:14px}.badge{font-size:12px}
      .brand{font-size:15px}.folio{font-size:10px}h1{font-size:20px}
      .note{grid-template-columns:1fr;gap:3px}
    }
    @page{size:A4 portrait;margin:12mm}
    .strip.draft img{background:#f4f2ec;max-height:105px;aspect-ratio:2.15}
    @media print{
      .strip.draft img{max-height:22mm}
      .spacing img{max-height:32mm}.spacing div,.spacing strong{font-size:9pt}.spacing small,.draft figcaption span{font-size:8pt}
      *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{background:#fff;font-size:10pt;line-height:1.45}
      main{padding:0;margin:0;max-width:none}
      article{box-shadow:none;padding:0;margin:0;min-height:270mm}
      article+article{break-before:page}
      .hero img{max-height:102mm}
      .strip img{max-height:29mm}
      h1{font-size:16pt}
      .note{padding-block:7px}
      .dense{font-size:9.5pt}
      .dense .hero img{max-height:79mm}
      .dense .strip img{max-height:22mm}
      .dense .note{padding-block:5px}
      .long .hero img{max-height:58mm}
      .long .note{break-inside:auto}
      .long .meta{margin:5px 0}
      .long dl{margin:6px 0}
      .capture{display:block;min-height:0;break-inside:avoid;padding:0}
      .capture+.capture{break-before:auto;margin-top:6mm}
      .capture header{padding-bottom:1.2mm;border-width:1px}
      .capture .brand{font-size:11pt}
      .capture .meta{margin:1mm 0;font-size:8pt}
      .capture .topic{margin-bottom:1.5mm}
      .capture h1{font-size:11pt}
      .capture .range,.capture .badge{font-size:9pt}
      .capture-body{display:grid;grid-template-columns:minmax(0,1fr) 30mm;gap:1.5mm 2mm}
      .capture .hero:only-child,.capture .hero:nth-last-child(2):has(+.instruction){grid-column:1/-1}
      .capture .hero img{height:84mm;max-height:84mm}
      .capture .neighbors{grid-area:1/2}
      .capture .strip{display:flex;flex-direction:column;justify-content:space-between;height:84mm;gap:0}
      .capture .strip img{height:16mm;max-height:16mm}
      .capture .strip figure{position:relative}
      .capture .strip figcaption{position:absolute;bottom:1px;left:1px;background:#000c;color:white;margin:0;padding:1px 2px;font-size:7pt}
      .capture .caption{display:none}
      .capture .instruction{grid-column:1/-1;font-size:10pt;margin:0;padding:1mm 2mm}
      .capture footer{margin-top:1mm;padding-top:1mm;font-size:7pt}
      .capture a{color:inherit;text-decoration:none}
    }`;

  window.makeReport = async function makeReport({name, fps, count, summary, issues, label, frameData}) {
    if (!Array.isArray(issues) || !issues.length) throw new Error('请先选择要导出的修改意见。');
    if (!Number.isSafeInteger(count) || count < 1) throw new Error('原片帧数无效。');
    const file = escape(name) || '未命名动作';
    const rate = Number(fps) > 0 && Number.isFinite(Number(fps)) ? Number(Number(fps).toFixed(3)) + ' fps · ' : '';
    const spec = escape(label) || '首帧为 F0';
    const sheets = [];
    const cache = new Map();
    async function picture(n, annotated, issue) {
      if (!annotated && cache.has(n)) return cache.get(n);
      const src = await frameData(n, annotated, issue);
      if (typeof src !== 'string' || !raster.test(src)) throw new Error('无法嵌入 F' + n + ' 的图片，请检查导出格式。');
      if (!annotated) cache.set(n, src);
      return src;
    }

    // Summaries can reference unselected material. Suppress them entirely
    // for capture exports, even when the first row happens to be AI.
    const mixed = issues.some(q => q.capture);
    for (const [i, original] of issues.entries()) {
      const issue = original.capture ? captureFields(original) : original;
      const {frame, start = frame, end = frame, title, observation, advice, check} = issue;
      if (![start, frame, end].every(Number.isInteger) || start < 0 || end >= count || frame < start || frame > end)
        throw new Error('请检查第 ' + (i + 1) + ' 条意见的帧区间与定位帧。');
      const [category, color] = categories.get(issue.category) || ['动作反馈', '#526071'];
      const range = start === end ? 'F' + start : 'F' + start + ' – F' + end;
      if (issue.capture) {
        const hero = await picture(frame, true, issue);
        const neighbors = [];
        if (count > 1) {
          for (const n of evidence(start, frame, end, count))
            neighbors.push({n,src:await picture(n,false)});
        }
        sheets.push(captureSheet({q:issue, i, total:issues.length, hero, neighbors, file, rate, count, spec, category, color, range}));
        continue;
      }
      const overview = i === 0 && !mixed ? clean(summary) : '';
      const lines = [title, observation, advice, check, overview].reduce((sum, s) =>
        sum + clean(s).split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 42)), 0), 0);
      // The host may reuse a single canvas to make all pictures. Await each seek.
      const hero = await picture(frame, true, issue);
      const strip = [];
      const presets = issue.plan?.stageRig?[196,200,205,207,210]:issue.plan?.handRig?[82,85,88,91,97]:null;
      for (const n of presets?.every(n=>n<count) ? presets : evidence(start, frame, end, count)) {
        strip.push(`<figure class="${n === frame ? 'active' : ''}"><img alt="原片 F${n}" src="${await picture(n, false)}"><figcaption>F${n}</figcaption></figure>`);
      }
      const drafts=[];
      if (issue.plan?.sheets||issue.plan?.stageRig||issue.plan?.block||issue.plan?.handRig||issue.plan?.keysByFrame){
        for(const f of issue.plan.stageRig?.hero||[frame-1,frame,frame+1]){
          if(f<0 || f>=count || !sketchAt(issue,f))continue;
          const c=document.createElement('canvas');
          roughThumb(issue,f,c);
          drafts.push('<figure><img alt="建议草图 F'+f+'" src="'+c.toDataURL('image/png')+'"><figcaption>F'+f+'</figcaption></figure>');
        }
      }
      const phases=[];
      if(issue.plan?.handRig){
        for(const f of new Set([start,frame,frame+6])){
          if(f<0 || f>=count || !sketchAt(issue,f))continue;
          const phase=await phaseImage(issue,f);
          if(raster.test(phase))phases.push('<figure><img src="'+phase+'" alt="试演 F'+f+'"><figcaption>F'+f+'</figcaption></figure>');
        }
      }
      const study=issue.plan && typeof spacingStudy==='function' ? await spacingStudy(issue) : null;
      const spacing=study && raster.test(study.img) ? '<section class="spacing"><img alt="逐帧轨迹" src="'+study.img+'"><div><b>'+escape(study.period)+'</b><strong>'+escape(study.title)+'</strong><small>'+escape(study.legend)+'</small></div></section>' : '';
      // Drafts and motion strips consume vertical space in a printout too.
      // Count them to avoid stranding an acceptance line on its own page.
      const weight = lines + (drafts.length>1 ? 4:0) + (phases.length>1 ? 6:0) + (spacing ? 5:0);
      const density = weight > 17 ? 'dense long' : weight > 9 ? 'dense' : '';
      const row = (heading, body, style = '') => clean(body)
        ? `<div class="note ${style}"><dt>${heading}</dt><dd>${escape(body)}</dd></div>` : '';
      sheets.push(`<article class="${density}" style="--type:${color}">
        <header><div class="brand">Motion Director</div><div class="row"><b>动作画改反馈</b><span class="folio">${number(i+1)} / ${number(issues.length)}</span></div></header>
        <div class="meta"><span>${file}</span><span class="spec">${rate}${count} 帧</span></div>
        <div class="row"><div class="topic"><span class="badge">${category}</span><span class="range">${range}</span></div><span class="stamp">${issue.marks?.length ? '批注帧' : '定位帧'} F${frame}</span></div>
        <h1>${escape(title) || category}</h1>
        <figure class="hero"><img src="${hero}" alt="动作定位图 F${frame}"></figure>
        <div class="row caption"><span>原片对照</span><span>橙框为定位帧</span></div>
        <div class="strip" style="--cols:${strip.length}">${strip.join('')}</div>
        ${drafts.length>1?'<div class="row caption"><span>关键姿势草图</span><span>按原帧号排列</span></div><div class="strip draft" style="--cols:'+drafts.length+'">'+drafts.join('')+'</div>':''}
        ${phases.length>1?'<div class="row caption"><span>蓄能试演　·　腕掌主导，指节微幅随动</span><span>原片底层 29%</span></div><div class="strip motion" style="--cols:'+phases.length+'">'+phases.join('')+'</div>':''}
        ${spacing}
        <dl>${row('画面依据',observation)}${row('修改建议', advice, 'action')}${row('试调示意', issue.plan?.stageRig || issue.plan?.handRig ? '' : issue.plan?.label && ((issue.draftShift?.[frame]?'图中含人工位置微调。':'')+((issue.strength??100)===100 ? issue.plan.label : '默认方案为“'+issue.plan.label+'”，本图按 '+issue.strength+'% 试调')))}${row('验收要点', check)}</dl>
        ${overview ? '<p class="overview"><b>整体意见　</b>' + escape(overview) + '</p>' : ''}
        <footer><span>${spec}</span><span class="stamp">${range}</span></footer>
      </article>`);
    }
    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>${file} · 动作画改反馈</title><style>${css}</style></head><body><main>${sheets.join('')}</main></body></html>`;
  };
})();
