(() => {
  const canvas = document.getElementById('quantum-background');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1, particles = [], frame = 0;
  const countFor = () => Math.min(150, Math.max(72, Math.round((w * h) / 10500)));
  const resize = () => {
    w = window.innerWidth; h = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; ctx.setTransform(dpr,0,0,dpr,0,0);
    particles = Array.from({length:countFor()},(_,i)=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.22,vy:(Math.random()-.5)*.22,r:Math.random()*1.8+.45,phase:Math.random()*Math.PI*2,orbit:Math.random()<.22,seed:i}));
  };
  const draw = () => {
    ctx.clearRect(0,0,w,h);
    const dark = document.documentElement.dataset.theme === 'silver-night';
    const line = dark ? '95,107,117' : '104,116,126';
    const dot = dark ? '170,181,190' : '104,114,122';
    // faint large-scale orbital paths
    for(let i=0;i<7;i++){
      const cx=w*(.08+((i*37)%83)/100), cy=h*(.12+((i*53)%76)/100);
      const rx=75+(i%3)*48, ry=20+(i%4)*17;
      ctx.save();ctx.translate(cx,cy);ctx.rotate((i%2?1:-1)*(.35+i*.11));
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.strokeStyle=`rgba(${line},${dark?.11:.13})`;ctx.lineWidth=1;ctx.stroke();
      ctx.restore();
    }
    for(let i=0;i<particles.length;i++){
      const p=particles[i];
      if(!reduced){p.x+=p.vx;p.y+=p.vy;if(p.x<-8)p.x=w+8;if(p.x>w+8)p.x=-8;if(p.y<-8)p.y=h+8;if(p.y>h+8)p.y=-8;}
      const pulse=.65+.35*Math.sin(frame*.012+p.phase);
      if(p.orbit){ctx.beginPath();ctx.ellipse(p.x,p.y,9+Math.sin(frame*.01+p.phase)*2,3.5,frame*.002+p.phase,0,Math.PI*2);ctx.strokeStyle=`rgba(${dot},${.18*pulse})`;ctx.stroke();}
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*pulse,0,Math.PI*2);ctx.fillStyle=`rgba(${dot},${(dark?.55:.42)*pulse})`;ctx.fill();
      for(let j=i+1;j<particles.length;j++){
        const q=particles[j], dx=p.x-q.x,dy=p.y-q.y,dist=Math.hypot(dx,dy);
        if(dist<105){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=`rgba(${line},${(1-dist/105)*(dark?.12:.105)})`;ctx.lineWidth=.65;ctx.stroke();}
      }
    }
    // a few slow-moving quantum wave rings
    for(let i=0;i<4;i++){
      const x=w*(.16+i*.23), y=h*(.22+(i%2)*.55), radius=18+((frame*.22+i*47)%72);
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.strokeStyle=`rgba(${line},${.055*(1-radius/100)})`;ctx.lineWidth=1;ctx.stroke();
    }
    frame++;
    if(!reduced) requestAnimationFrame(draw);
  };
  resize(); draw();
  window.addEventListener('resize',resize,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!reduced)draw();});
})();
