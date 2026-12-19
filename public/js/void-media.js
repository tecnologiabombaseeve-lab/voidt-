/* VOIDT :: MEDIA_ENGINE — upload, imagem, vídeo, vision */
(() => {
  const $=s=>document.querySelector(s);

  /* ---- UPLOAD ---- */
  const dz=$('#dropzone'),fi=$('#file-input'),fl=$('#file-list');
  let uploaded=[];
  dz.onclick=()=>fi.click();
  dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('drag');});
  dz.addEventListener('dragleave',()=>dz.classList.remove('drag'));
  dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('drag');uploadFiles(e.dataTransfer.files);});
  fi.addEventListener('change',()=>uploadFiles(fi.files));
  async function uploadFiles(files){
    if(!files.length)return;
    const fd=new FormData();for(const f of files)fd.append('files',f);
    dz.innerHTML='<p>⏳ Transmitendo…</p>';
    try{
      const r=await fetch('/api/upload',{method:'POST',body:fd});const j=await r.json();
      uploaded.push(...j.files);renderFiles();
      dz.innerHTML=`<svg viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg><p>Arraste ou <span class="link">clique</span></p><small>até 100MB</small><input type="file" id="file-input" multiple hidden>`;
      bindDz();
    }catch(e){alert('Falha no upload: '+e.message);}
  }
  function bindDz(){const n=$('#file-input');if(n)n.addEventListener('change',()=>uploadFiles(n.files));}
  function renderFiles(){
    fl.innerHTML=uploaded.map(f=>`<div class="file-row">
      ${f.type==='image'?`<img class="thumb" src="${f.url}">`:`<div class="ficon">${f.type==='video'?'🎬':f.type==='audio'?'🔊':f.name.endsWith('.pdf')?'📕':'📄'}</div>`}
      <div class="fmeta"><div class="fname">${f.name}</div><div class="fsize">${(f.size/1024).toFixed(1)} KB · ${f.type}</div></div>
      <div class="faction">
        <button title="Analisar (vision)" onclick="VOIDT_MEDIA.vision('${f.url}')">👁️</button>
        <button title="Baixar" onclick="window.open('${f.url}')">⬇</button>
        <button title="Remover" onclick="VOIDT_MEDIA.remove('${f.id}')">✕</button>
      </div></div>`).join('');
  }
  async function vision(url){
    const r=await fetch(url);const blob=await r.blob();
    const base64=await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result.split(',')[1]);fr.readAsDataURL(blob);});
    window.dispatchEvent(new CustomEvent('voidt-vision',{detail:{base64,mime:blob.type,url}}));
  }
  async function remove(id){
    await fetch('/api/upload/'+id,{method:'DELETE'});
    uploaded=uploaded.filter(f=>f.id!==id);renderFiles();
  }

  /* ---- IMAGEM ---- */
  $('#btn-gen-image').onclick=async()=>{
    const p=$('#img-prompt').value.trim();if(!p)return;
    const [w,h]=$('#img-ratio').value.split('x');
    const seed=$('#img-seed').value||Math.floor(Math.random()*1e9);
    const style=$('#img-style').value;const model=$('#img-model').value;
    const full=style?`${p}, ${style}`:p;
    const out=$('#img-output');out.innerHTML='<p style="color:var(--titan-dim)">⏳ Sintetizando…</p>';
    const url=`/api/image?prompt=${encodeURIComponent(full)}&width=${w}&height=${h}&seed=${seed}&model=${model}`;
    const img=new Image();img.src=url;
    img.onload=()=>{out.innerHTML='';out.appendChild(img);addToGallery(url);};
    img.onerror=()=>out.innerHTML='<p style="color:var(--danger)">Falha na síntese.</p>';
  };
  function addToGallery(url){
    const g=$('#img-gallery');const img=document.createElement('img');img.src=url;
    img.onclick=()=>window.VOIDT_MODAL.open(`<img src="${url}">`);
    g.prepend(img);
  }

  /* ---- VÍDEO (storyboard procedural animado) ---- */
  $('#btn-gen-video').onclick=async()=>{
    const p=$('#vid-prompt').value.trim();if(!p)return;
    const frames=+$('#vid-frames').value;const dur=+$('#vid-dur').value;
    const [w,h]=$('#vid-ratio').value.split('x');
    const btn=$('#btn-gen-video');btn.disabled=true;btn.textContent='⏳ ROTEIRIZANDO…';
    try{
      const r=await fetch('/api/video/storyboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:p,frames})});
      const sb=await r.json();if(!sb.scenes)throw 0;
      btn.textContent='🖼️ GERANDO FRAMES…';
      const imgs=await Promise.all(sb.scenes.map((s,i)=>{
        const u=`/api/image?prompt=${encodeURIComponent(s.prompt)}&width=${w}&height=${h}&seed=${Math.floor(Math.random()*1e9)}&model=flux`;
        return new Promise(res=>{const im=new Image();im.onload=()=>res({img:im,motion:s.motion||'pan',text:s.text||''});im.onerror=()=>res(null);im.src=u;});
      }));
      const valid=imgs.filter(Boolean);
      btn.textContent='🎬 RENDERIZANDO…';
      playVideo(valid,dur);
    }catch(e){alert('Falha no vídeo: '+e.message);}
    finally{btn.disabled=false;btn.textContent='🎬 RENDERIZAR VÍDEO';}
  };
  let vidAnim=null;
  function playVideo(frames,dur){
    const cv=$('#vid-canvas'),cx=cv.getContext('2d');
    cv.width=1280;cv.height=720;
    const ctl=$('#vid-controls');ctl.classList.remove('hidden');
    let i=0,start=performance.now(),playing=true;
    const total=dur*frames.length;
    function loop(now){
      if(!playing)return;
      const elapsed=now-start;const idx=Math.floor(elapsed/dur)%frames.length;
      const t=(elapsed%dur)/dur;const f=frames[idx];
      cx.clearRect(0,0,cv.width,cv.height);
      // Ken Burns
      const zoom=1+t*0.12;const ox=f.motion==='pan'?t*40-20:0;const oy=f.motion==='zoom'?-t*30:0;
      cx.save();cx.translate(cv.width/2,cv.height/2);cx.scale(zoom,zoom);cx.translate(-cv.width/2+ox,-cv.height/2+oy);
      cx.drawImage(f.img,-40,-40,cv.width+80,cv.height+80);cx.restore();
      // Legenda
      if(f.text){cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(0,cv.height-80,cv.width,80);
        cx.fillStyle='#fff';cx.font='24px Inter';cx.textAlign='center';cx.fillText(f.text,cv.width/2,cv.height-36);}
      $('#vid-bar').style.width=((elapsed%total)/total*100)+'%';
      const s=Math.floor(elapsed/1000);$('#vid-time').textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
      vidAnim=requestAnimationFrame(loop);
    }
    vidAnim=requestAnimationFrame(loop);
    $('#vid-play').onclick=()=>{playing=!playing;if(playing){start=performance.now()-i*dur;loop(performance.now());}else cancelAnimationFrame(vidAnim);};
  }

  window.VOIDT_MEDIA={vision,remove,uploaded:()=>uploaded};
})();
