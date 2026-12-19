/* VOIDT :: SANDBOX_ENGINE */
(() => {
  const sb=document.getElementById('game-sandbox'),fr=document.getElementById('sandbox-frame');
  function extractHTML(t){const m=t.match(/```html\s*([\s\S]*?)```/i);return m?m[1].trim():null;}
  function launch(html){if(!html)return false;const b=new Blob([html],{type:'text/html'});fr.src=URL.createObjectURL(b);sb.classList.remove('hidden');return true;}
  function close(){sb.classList.add('hidden');fr.src='about:blank';}
  document.getElementById('sandbox-close').onclick=close;
  document.getElementById('sandbox-reload').onclick=()=>{const s=fr.src;fr.src='';fr.src=s;};
  document.getElementById('sandbox-full').onclick=()=>{if(!document.fullscreenElement)sb.requestFullscreen?.();else document.exitFullscreen?.();};
  window.VOIDT_GAME={extractHTML,launch,close};
})();
