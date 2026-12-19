(() => {
  const cv = document.getElementById('core-canvas'), cx = cv.getContext('2d');
  let W,H,t=0,state='idle',energy=.2,parts=[],audioLevel=0;
  function resize(){W=cv.width=innerWidth*devicePixelRatio;H=cv.height=innerHeight*devicePixelRatio;
    parts=Array.from({length:140},()=>({a:Math.random()*6.28,r:90+Math.random()*320,s:.0006+Math.random()*.003,z:Math.random()}));}
  addEventListener('resize',resize);resize();
  const P={idle:['#0a1a22','#5fe3ff'],thinking:['#1c0e33','#b388ff'],speaking:['#0a1a22','#5fe3ff'],error:['#2c0a14','#ff5470']};
  function draw(){t++;
    const tgt=state==='idle'?.22:state==='error'?.95:.7;energy+=(tgt-energy)*.04;
    const [bg,fg]=P[state];cx.clearRect(0,0,W,H);
    const g=cx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)/1.5);
    g.addColorStop(0,bg);g.addColorStop(1,'#03050a');cx.fillStyle=g;cx.fillRect(0,0,W,H);
    const cxp=W/2,cyp=H/2;
    for(let i=4;i>=1;i--){const r=(50*i+Math.sin(t*.02+i)*12*energy)*devicePixelRatio;
      cx.beginPath();cx.arc(cxp,cyp,r,0,6.28);cx.strokeStyle=fg;cx.globalAlpha=(.1+energy*.12)/i;
      cx.lineWidth=1.2*devicePixelRatio;cx.stroke();}
    const sp=state==='thinking'?2.8:state==='error'?4.2:1;
    for(const p of parts){p.a+=p.s*sp;const w=Math.sin(t*.01+p.z*9)*16*energy*devicePixelRatio;
      const x=cxp+Math.cos(p.a)*(p.r*devicePixelRatio+w),y=cyp+Math.sin(p.a)*(p.r*.5*devicePixelRatio+w);
      cx.beginPath();cx.arc(x,y,(.6+p.z*1.8)*devicePixelRatio,0,6.28);cx.fillStyle=fg;
      cx.globalAlpha=.12+p.z*.5*energy;cx.fill();}
    if(state==='speaking'){cx.beginPath();
      for(let a=0;a<=6.28;a+=.04){const amp=(40+Math.sin(a*7+t*.15)*14+Math.sin(a*13-t*.1)*8+audioLevel*50)*devicePixelRatio;
        const x=cxp+Math.cos(a)*amp,y=cyp+Math.sin(a)*amp;a===0?cx.moveTo(x,y):cx.lineTo(x,y);}
      cx.closePath();cx.strokeStyle=fg;cx.globalAlpha=.55;cx.lineWidth=1.6*devicePixelRatio;cx.stroke();}
    if(state==='error'&&Math.random()<.14){cx.fillStyle='rgba(255,84,112,.08)';cx.fillRect(0,Math.random()*H,W,4*devicePixelRatio);}
    cx.globalAlpha=1;requestAnimationFrame(draw);}
  draw();
  window.VOIDT_FX={setState:s=>state=s,setLevel:v=>audioLevel=v};
})();
