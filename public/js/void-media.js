/* VOIDT :: VOICE_ENGINE — graves + reverb + STT */
(() => {
  let actx, bass, conv, analyser;
  function impulse(c,d=2.4,dc=2.6){const r=c.sampleRate,l=r*d,b=c.createBuffer(2,l,r);
    for(let ch=0;ch<2;ch++){const dd=b.getChannelData(ch);for(let i=0;i<l;i++)dd[i]=(Math.random()*2-1)*Math.pow(1-i/l,dc);}return b;}
  function ensure(){if(actx)return;actx=new(window.AudioContext||window.webkitAudioContext)();
    bass=actx.createBiquadFilter();bass.type='lowshelf';bass.frequency.value=110;bass.gain.value=9;
    conv=actx.createConvolver();conv.buffer=impulse(actx);
    analyser=actx.createAnalyser();analyser.fftSize=256;}
  window.VOIDT_VOICE = {
    async speak(text,onLevel,onEnd){ensure();
      try{
        const r=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});
        if(!r.ok)throw 0;
        const ab=await r.arrayBuffer(),au=await actx.decodeAudioData(ab);
        const src=actx.createBufferSource();src.buffer=au;
        const dry=actx.createGain(),wet=actx.createGain();dry.gain.value=.85;wet.gain.value=.3;
        src.connect(bass);bass.connect(dry).connect(analyser).connect(actx.destination);
        bass.connect(conv).connect(wet).connect(actx.destination);
        src.start();
        const data=new Uint8Array(analyser.frequencyBinCount);
        const vv=document.getElementById('voice-viz'),vc=vv.getContext('2d');
        vv.width=vv.clientWidth*devicePixelRatio;vv.height=vv.clientHeight*devicePixelRatio;
        (function loop(){analyser.getByteFrequencyData(data);let avg=0;for(const v of data)avg+=v;avg/=data.length*255;
          onLevel?.(avg);window.VOIDT_FX.setLevel(avg);
          vc.clearRect(0,0,vv.width,vv.height);vc.fillStyle='#5fe3ff';
          const n=64,bw=vv.width/n;for(let i=0;i<n;i++){const h=(data[i]/255)*vv.height;vc.fillRect(i*bw,vv.height-h,bw-2,h);}
          if(src.playing)requestAnimationFrame(loop);})();
        src.onended=()=>{onLevel?.(0);window.VOIDT_FX.setLevel(0);onEnd?.();};
      }catch{const u=new SpeechSynthesisUtterance(text.replace(/```[\s\S]*?```/g,'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').slice(0,1200));
        u.lang='pt-BR';u.pitch=.6;u.rate=.92;u.onend=()=>onEnd?.();speechSynthesis.speak(u);}},
    getMic(){return window.SpeechRecognition||window.webkitSpeechRecognition;}
  };
})();
