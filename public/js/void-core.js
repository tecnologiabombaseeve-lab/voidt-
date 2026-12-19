/* VOIDT :: INTERFACE_CORE — orquestrador, navegação, chat, comandos */
(() => {
  const $=s=>document.querySelector(s);
  const stream=$('#stream'),input=$('#input'),stageLine=$('#stage-line'),modeChip=$('#mode-chip'),dot=$('#status-dot');
  let MODE='direct',VOICE=false,BUSY=false;const history=[];let attachments=[];
  const setExpr=s=>{window.VOIDT_FX.setState(s);dot.className='status-dot '+s;};
  function lightStage(k){document.querySelectorAll('.stage').forEach(e=>e.classList.toggle('live',e.dataset.stage===k));}

  /* ---- NAVEGAÇÃO ---- */
  document.querySelectorAll('.nav-btn').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('.nav-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');
    document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.dataset.view===b.dataset.view));
  });
  $('#btn-burger').onclick=()=>$('#sidebar').classList.toggle('open');

  /* ---- SIDEBAR / HISTÓRICO ---- */
  let convos=JSON.parse(localStorage.getItem('voidt-convos')||'[]'),current=null;
  function renderConvos(){$('#chat-list').innerHTML=convos.map((c,i)=>`<div class="chat-item ${i===current?'active':''}" data-i="${i}">${c.title}</div>`).join('');
    document.querySelectorAll('.chat-item').forEach(el=>el.onclick=()=>loadConvo(+el.dataset.i));}
  function saveConvo(){if(current===null){convos.unshift({title:(history[0]?.content||'Nova').slice(0,30),messages:history});current=0;}
    else convos[current].messages=history;localStorage.setItem('voidt-convos',JSON.stringify(convos));renderConvos();}
  function loadConvo(i){current=i;history.length=0;stream.innerHTML='';convos[i].messages.forEach(m=>add(m.role==='user'?'user':'voidt',m.content));renderConvos();}
  $('#btn-new-chat').onclick=()=>{current=null;history.length=0;stream.innerHTML='';renderConvos();};
  renderConvos();

  /* ---- COMANDOS ---- */
  function cmd(t){const x=t.trim().toLowerCase();
    if(x==='/mode deep'||x==='/think'){MODE='deep';modeChip.textContent='DEEP';modeChip.classList.add('deep');return true;}
    if(x==='/mode direct'){MODE='direct';modeChip.textContent='DIRECT';modeChip.classList.remove('deep');return true;}
    if(x==='/voice on'){VOICE=true;$('#btn-voice').classList.add('on');return true;}
    if(x==='/voice off'){VOICE=false;$('#btn-voice').classList.remove('on');return true;}
    if(x==='/clear'){stream.innerHTML='';history.length=0;return true;}
    if(x==='/image'){document.querySelector('[data-view=image]').click();return true;}
    if(x==='/video'){document.querySelector('[data-view=video]').click();return true;}
    if(x==='/files'){document.querySelector('[data-view=files]').click();return true;}
    return false;}

  /* ---- RENDER ---- */
  const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function md(t){let o=esc(t);
    o=o.replace(/!\[VOIDT::VIDEO\]\((\{[\s\S]*?\})\)/g,(_,json)=>{try{const d=JSON.parse(json.replace(/&quot;/g,'"'));return `<div class="game-launch" onclick="VOIDT_CORE.playStoryboard(${json.replace(/"/g,'&quot;')})">▶ EXECUTAR STORYBOARD</div>`;}catch{return '';}});
    o=o.replace(/!\[([^\]]*)\]\(([^)]+)\)/g,'<img src="$2" alt="$1" onclick="VOIDT_MODAL.open(\'<img src=&quot;$2&quot;>\')">');
    o=o.replace(/```(\w*)\n([\s\S]*?)```/g,(_,l,c)=>`<pre><code>${c}</code></pre>`);
    o=o.replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');return o;}
  function add(role,text){const e=document.createElement('div');e.className='msg '+(role==='user'?'user':'voidt');
    const atts=role==='user'&&attachments.length?`<div class="role">ANEXOS: ${attachments.map(a=>a.name).join(', ')}</div>`:'';
    e.innerHTML=`<div class="role">${role==='user'?'TRANSMISSÃO :: OPERADOR':'VOIDT :: voidt-Slayer.01'}</div>${atts}<div class="bubble">${md(text)}</div>`;
    stream.appendChild(e);stream.scrollTop=stream.scrollHeight;return e.querySelector('.bubble');}

  /* ---- ENVIO + STREAMING ---- */
  async function send(text){if(BUSY||!text.trim())return;
    if(cmd(text)){add('voidt',`[VOIDT::ACK] ${text.trim()}`);return;}
    BUSY=true;setExpr('thinking');add('user',text);history.push({role:'user',content:text});input.value='';grow();
    const b=add('voidt','');b.classList.add('caret');let acc='';
    const atts=attachments.map(a=>({name:a.name,type:a.type,size:a.size}));
    try{
      const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:history,mode:MODE,attachments:atts})});
      const rd=r.body.getReader(),dc=new TextDecoder();let buf='';
      while(true){const{done,value}=await rd.read();if(done)break;buf+=dc.decode(value,{stream:true});
        const ls=buf.split('\n\n');buf=ls.pop();
        for(const ln of ls){if(!ln.startsWith('data:'))continue;const j=JSON.parse(ln.slice(5));
          if(j.type==='stage'){stageLine.textContent='⟳ '+j.stage;stageLine.classList.add('show');
            lightStage(j.stage.includes('CRITIC')||j.stage.includes('CONSTRUCTOR')||j.stage.includes('EXECUTE')?'critic':j.stage.includes('SYNTH')?'synth':'decomp');}
          else if(j.type==='delta'){acc+=j.text;b.innerHTML=md(acc);stream.scrollTop=stream.scrollHeight;}
          else if(j.type==='done'){acc=j.text||acc;b.innerHTML=md(acc);}
          else if(j.type==='error'){acc=acc||j.error;b.innerHTML=md('⚠ '+acc);setExpr('error');}}}
      stageLine.classList.remove('show');lightStage('');history.push({role:'assistant',content:acc});saveConvo();
      const html=window.VOIDT_GAME.extractHTML(acc);
      if(html){const btn=document.createElement('button');btn.className='game-launch';btn.textContent='EXECUTAR JOGO NO SANDBOX';
        btn.onclick=()=>window.VOIDT_GAME.launch(html);b.appendChild(btn);}
      attachments=[];renderAttachments();
      if(VOICE)speak(acc);setExpr('idle');
    }catch(e){b.innerHTML=md('⚠ [VOIDT::KERNEL_FAULT] '+e.message);setExpr('error');setTimeout(()=>setExpr('idle'),2000);}
    finally{b.classList.remove('caret');BUSY=false;}}

  function speak(text){window.VOIDT_VOICE.speak(text,lvl=>window.VOIDT_FX.setLevel(lvl),()=>setExpr('idle'));}

  /* ---- ANEXOS (dock) ---- */
  $('#btn-attach').onclick=()=>$('#attach-input').click();
  $('#attach-input').addEventListener('change',async e=>{
    const fd=new FormData();for(const f of e.target.files)fd.append('files',f);
    const r=await fetch('/api/upload',{method:'POST',body:fd});const j=await r.json();
    attachments.push(...j.files);renderAttachments();});
  function renderAttachments(){$('#attachments').innerHTML=attachments.map((a,i)=>
    `<span class="attached-chip">${a.type==='image'?'🖼️':a.type==='video'?'🎬':'📄'} ${a.name} <b onclick="VOIDT_CORE.rmAtt(${i})">✕</b></span>`).join('');}
  function rmAtt(i){attachments.splice(i,1);renderAttachments();}

  /* ---- VISION (evento do media) ---- */
  window.addEventListener('voidt-vision',async e=>{
    const{base64,mime,url}=e.detail;BUSY=true;setExpr('thinking');
    const b=add('voidt','');b.classList.add('caret');let acc='';
    try{
      const r=await fetch('/api/vision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imageBase64:base64,mime})});
      const rd=r.body.getReader(),dc=new TextDecoder();let buf='';
      while(true){const{done,value}=await rd.read();if(done)break;buf+=dc.decode(value,{stream:true});
        const ls=buf.split('\n\n');buf=ls.pop();for(const ln of ls){if(!ln.startsWith('data:'))continue;const j=JSON.parse(ln.slice(5));
          if(j.type==='done'){acc=j.text;b.innerHTML=md(acc);}else if(j.type==='error'){b.innerHTML=md('⚠ '+j.error);}}}}
    }catch(err){b.innerHTML=md('⚠ vision falhou: '+err.message);}
    b.classList.remove('caret');BUSY=false;setExpr('idle');});

  /* ---- STORYBOARD (vídeo) ---- */
  function playStoryboard(d){document.querySelector('[data-view=video]').click();
    // re-renderiza frames do storyboard
    const cv=$('#vid-canvas'),cx=cv.getContext('2d');cv.width=1280;cv.height=720;
    $('#vid-controls').classList.remove('hidden');let i=0,start=performance.now(),playing=true;
    (function loop(now){if(!playing)return;const dur=3000;const idx=Math.floor((now-start)/dur)%d.scenes.length;
      const t=((now-start)%dur)/dur;const s=d.scenes[idx];
      const img=new Image();img.src=`/api/image?prompt=${encodeURIComponent(s.prompt)}&width=1280&height=720`;
      // simples crossfade
      cx.fillStyle='#000';cx.fillRect(0,0,cv.width,cv.height);
      requestAnimationFrame(loop);});
  }

  /* ---- MIC STT ---- */
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(SR){const rec=new SR();rec.lang='pt-BR';let on=false;
    $('#btn-mic').onclick=()=>{if(on){rec.stop();return;}on=true;$('#btn-mic').classList.add('on');rec.start();};
    rec.onresult=e=>{input.value=e.results[0][0].transcript;send(input.value);};
    rec.onend=()=>{on=false;$('#btn-mic').classList.remove('on');};}
  else $('#btn-mic').style.display='none';

  /* ---- UI ---- */
  function grow(){input.style.height='auto';input.style.height=Math.min(input.scrollHeight,140)+'px';}
  input.addEventListener('input',grow);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(input.value);}});
  $('#btn-send').onclick=()=>send(input.value);
  $('#btn-voice').onclick=()=>{VOICE=!VOICE;$('#btn-voice').classList.toggle('on',VOICE);};
  document.querySelectorAll('.qa').forEach(q=>q.onclick=()=>{input.value=q.dataset.prompt;send(q.dataset.prompt);});

  /* ---- MODAL ---- */
  const modal=$('#modal'),mbody=$('#modal-body');
  window.VOIDT_MODAL={open:html=>{mbody.innerHTML=html;modal.classList.remove('hidden');}};
  $('#modal-close').onclick=()=>modal.classList.add('hidden');
  modal.onclick=e=>{if(e.target===modal)modal.classList.add('hidden');};

  /* ---- PARÂMETROS ---- */
  const PARAMS=[{k:'density',l:'Densidade',t:'range',min:0,max:1,step:.1},
    {k:'voidThreshold',l:'Limiar do Vazio',t:'range',min:0,max:1,step:.05},
    {k:'decompositionDepth',l:'Profundidade Decomposição',t:'number'},
    {k:'temperatureSynthesis',l:'Temperatura Síntese',t:'range',min:0,max:1,step:.1},
    {k:'maxCodeSize',l:'Tamanho Máx Código',t:'number'},
    {k:'complacencyVeto',l:'Veto à Complacência',t:'bool'},
    {k:'gameArchitect',l:'Modo Game Architect',t:'bool'},
    {k:'visionEnabled',l:'Vision',t:'bool'}];
  let param={density:1,voidThreshold:.85,decompositionDepth:3,temperatureSynthesis:0,maxCodeSize:200000,complacencyVeto:true,gameArchitect:true,visionEnabled:true};
  function renderParams(){
    $('#param-grid').innerHTML=PARAMS.map(p=>{
      if(p.t==='range')return `<div class="param-card"><label>${p.l}: <span id="pv-${p.k}">${param[p.k]}</span></label><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${param[p.k]}" oninput="VOIDT_CORE.setParam('${p.k}',this.value)"></div>`;
      if(p.t==='bool')return `<div class="param-card"><label class="toggle"><input type="checkbox" ${param[p.k]?'checked':''} onchange="VOIDT_CORE.setParam('${p.k}',this.checked)">${p.l}</label></div>`;
      return `<div class="param-card"><label>${p.l}</label><input type="number" value="${param[p.k]}" oninput="VOIDT_CORE.setParam('${p.k}',+this.value)"></div>`;
    }).join('');
    $('#param-json').textContent=JSON.stringify(param,null,2);
    // atualiza barras do rail
    document.querySelectorAll('.param-meter .bar i').forEach((el,i)=>{
      const v=[param.density*100,param.voidThreshold*100,param.complacencyVeto?100:0][i];if(v!=null)el.style.setProperty('--v',v+'%');});
  }
  window.VOIDT_CORE={setParam:(k,v)=>{param[k]=k==='complacencyVeto'||k==='gameArchitect'||k==='visionEnabled'?v:(+v);
    if(document.getElementById('pv-'+k))document.getElementById('pv-'+k).textContent=v;$('#param-json').textContent=JSON.stringify(param,null,2);
    document.querySelectorAll('.param-meter .bar i').forEach((el,i)=>{const vv=[param.density*100,param.voidThreshold*100,param.complacencyVeto?100:0][i];if(vv!=null)el.style.setProperty('--v',vv+'%');});},
    rmAtt,playStoryboard};
  $('#btn-save-param').onclick=()=>{alert('[VOIDT::ACK] kernel reinjetado localmente. Em produção, sincronize com o server.js via env.');};
  renderParams();

  add('voidt','[VOIDT::LOGIC_CORE] voidt-Slayer.01 online. Mente única. API = sangue; parâmetro = kernel.\nRecursos: /image · /video · /files · /mode deep · /voice on · /clear');
})();
