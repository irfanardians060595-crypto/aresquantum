(() => {
  'use strict';

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  const finePointer = window.matchMedia?.('(pointer: fine)').matches || false;

  // One-field Intro: keep the full-screen intro from revealing a blank page below it.
  const intro = document.getElementById('intro-screen');
  if (intro && document.body.classList.contains('intro-pending')) {
    document.documentElement.classList.add('intro-active');
    const syncIntroLock = () => {
      const active = document.body.classList.contains('intro-pending') && document.getElementById('intro-screen');
      document.documentElement.classList.toggle('intro-active', !!active);
    };
    new MutationObserver(syncIntroLock).observe(document.body, { attributes:true, attributeFilter:['class'], childList:true });
    const preventIntroWheel = event => {
      if (document.body.classList.contains('intro-pending')) event.preventDefault();
    };
    window.addEventListener('wheel', preventIntroWheel, { passive:false });
    window.addEventListener('touchmove', preventIntroWheel, { passive:false });
  }

  // Contract address is deliberately isolated from layout markup.
  const tokenConfig = window.ARES_TOKEN_CONFIG || {};
  const contractAddress = String(tokenConfig.contractAddress || '').trim();
  const contractValue = document.getElementById('intro-contract-value');
  const copyButton = document.getElementById('copy-contract');
  if (contractValue) {
    contractValue.textContent = contractAddress
      ? `CA: ${contractAddress}`
      : (tokenConfig.displayLabel || 'CA: COMING SOON');
    contractValue.title = contractAddress || 'Contract address has not been announced.';
    if (contractAddress && copyButton) {
      copyButton.hidden = false;
      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(contractAddress);
          copyButton.textContent = 'COPIED';
          window.setTimeout(() => { copyButton.textContent = 'COPY CA'; }, 1400);
        } catch {
          copyButton.textContent = 'COPY UNAVAILABLE';
        }
      });
    }
  }

  // Shared motion helper: start a single canvas loop and pause it when the tab is hidden.
  function startCanvasLoop(draw) {
    let raf = 0;
    let running = !document.hidden;
    const frame = () => {
      if (!running || document.hidden) { raf = 0; return; }
      draw();
      if (!reduceMotion) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running && !raf && !document.hidden) {
        if (reduceMotion) draw();
        else raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
      else { running = true; start(); }
    });
    if (reduceMotion) draw(); else start();
    return { start, stop };
  }

  // A layered energy field behind Ares: flowing filaments, entangled links and traveling packets.
  function setupAresEnergyField() {
    const canvas = document.getElementById('ares-energy-field');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const host = canvas.parentElement;
    let width = 0, height = 0, dpr = 1, frame = 0;
    const pointer = { x:-1000, y:-1000, active:false };
    const particles = Array.from({ length: 132 }, (_, index) => ({
      angle: Math.random() * Math.PI * 2,
      radius: .12 + Math.random() * .39,
      speed: (.0012 + Math.random() * .0032) * (index % 2 ? 1 : -1),
      size: .45 + Math.random() * 1.65,
      phase: Math.random() * Math.PI * 2,
      lane: index % 4
    }));
    const colors = ['#8aa0a7', '#b6a9c5', '#88bdb8', '#c2cbd0'];

    function resize() {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    new ResizeObserver(resize).observe(host);
    resize();
    host.addEventListener('pointermove', event => {
      const r = host.getBoundingClientRect();
      pointer.x = event.clientX - r.left; pointer.y = event.clientY - r.top; pointer.active = true;
    }, { passive:true });
    host.addEventListener('pointerleave', () => { pointer.active = false; }, { passive:true });

    const draw = () => {
      frame += reduceMotion ? 0 : 1;
      ctx.clearRect(0,0,width,height);
      const cx = width * .5, cy = height * .51;
      const scale = Math.min(width,height);
      const px = pointer.active ? pointer.x : cx;
      const py = pointer.active ? pointer.y : cy;

      // Broad, slow volumetric bloom.
      const bloom = ctx.createRadialGradient(cx,cy,scale*.04,cx,cy,scale*.54);
      bloom.addColorStop(0,'rgba(188,204,208,.16)');
      bloom.addColorStop(.42,'rgba(180,173,196,.075)');
      bloom.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=bloom;ctx.fillRect(0,0,width,height);

      // Flowing ribbon field, deliberately irregular rather than simple rotating rings.
      for (let lane=0; lane<7; lane++) {
        const phase = frame*.009*(lane%2 ? -1 : 1) + lane*.91;
        const y0 = cy + Math.sin(phase*.65)*scale*.09;
        const x0 = cx - scale*(.48 - lane*.018);
        const x1 = cx + scale*(.48 - lane*.018);
        const amp = scale*(.075 + (lane%3)*.035);
        ctx.beginPath();
        ctx.moveTo(x0,y0);
        ctx.bezierCurveTo(cx-scale*.31,y0+Math.sin(phase+1.1)*amp,
          cx-scale*.18,cy+Math.cos(phase*.8+lane)*amp*1.25,
          cx,cy+Math.sin(phase*1.1+lane*.4)*amp*.45);
        ctx.bezierCurveTo(cx+scale*.19,cy+Math.sin(phase+2.4)*amp*1.1,
          cx+scale*.31,y0+Math.cos(phase*.7+lane)*amp,
          x1,y0+Math.sin(phase+3)*amp*.55);
        const grad=ctx.createLinearGradient(x0,y0,x1,y0);
        grad.addColorStop(0,'rgba(151,168,173,0)');
        grad.addColorStop(.28,lane%2?'rgba(147,154,181,.16)':'rgba(127,181,178,.17)');
        grad.addColorStop(.52,'rgba(255,255,255,.5)');
        grad.addColorStop(.76,lane%2?'rgba(151,174,183,.15)':'rgba(188,159,187,.14)');
        grad.addColorStop(1,'rgba(151,168,173,0)');
        ctx.strokeStyle=grad;ctx.lineWidth=lane===3?1.8:1;ctx.stroke();
      }

      // Multiple tilted energy channels around the statue.
      for (let band=0; band<5; band++) {
        ctx.save();ctx.translate(cx,cy);ctx.rotate((band-2)*.34 + Math.sin(frame*.003+band)*.08);
        ctx.beginPath();
        ctx.ellipse(0,0,scale*(.20+band*.055),scale*(.10+band*.025),0,0,Math.PI*2);
        ctx.strokeStyle=band%2?'rgba(141,172,179,.20)':'rgba(171,157,184,.18)';
        ctx.lineWidth=1;ctx.setLineDash(band%2?[2,8]:[12,14]);ctx.lineDashOffset=-frame*(.3+band*.05);ctx.stroke();ctx.restore();
      }

      // Signal motes in an evolving, connected field.
      const points=[];
      particles.forEach((p,index)=>{
        const angle=p.angle+frame*p.speed;
        const rx=scale*p.radius*(p.lane%2?1.12:.9);
        const ry=scale*p.radius*(p.lane%2?.42:.62);
        let x=cx+Math.cos(angle)*rx;
        let y=cy+Math.sin(angle)*ry + Math.sin(frame*.012+p.phase)*8;
        if(pointer.active){
          const dx=x-px,dy=y-py,dist=Math.hypot(dx,dy);
          if(dist<95){const force=(95-dist)/95*.13;x+=dx/(dist||1)*force*18;y+=dy/(dist||1)*force*18;}
        }
        points.push({x,y,index});
      });
      const threshold=Math.max(54,scale*.11);
      for(let i=0;i<points.length;i++){
        let linked=0;
        for(let j=i+1;j<points.length && linked<2;j++){
          const a=points[i],b=points[j],dist=Math.hypot(a.x-b.x,a.y-b.y);
          if(dist<threshold){
            const alpha=(1-dist/threshold)*.18;
            ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
            ctx.strokeStyle=`rgba(133,163,170,${alpha})`;ctx.lineWidth=.65;ctx.stroke();linked++;
          }
        }
      }
      points.forEach((p,index)=>{
        const pulse=.5+.5*Math.sin(frame*.028+p.index);
        const radius=7+pulse*5;
        const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);
        glow.addColorStop(0,colors[index%colors.length]+'aa');
        glow.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=colors[index%colors.length];ctx.globalAlpha=.35+pulse*.5;
        ctx.beginPath();ctx.arc(p.x,p.y,.7+(index%3)*.32,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      });

      // Traveling energy packets on three curving paths.
      for(let s=0;s<9;s++){
        const t=(frame*.003+s/9)%1;
        const x=width*(.08+t*.84);
        const y=cy+Math.sin(t*Math.PI*2+s*.77)*scale*(.10+(s%3)*.045);
        const r=ctx.createRadialGradient(x,y,0,x,y,17);
        r.addColorStop(0,'rgba(244,251,251,.9)');
        r.addColorStop(.18,'rgba(145,192,194,.44)');
        r.addColorStop(1,'rgba(145,192,194,0)');
        ctx.fillStyle=r;ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill();
      }
    };
    const loop = startCanvasLoop(draw);
    if (reduceMotion) loop.stop();
  }

  // Cursor: native pointer remains intact, with a quantum reticle, ribbon, streaks and field ripples.
  function setupQuantumCursor() {
    const canvas = document.getElementById('cursor-field');
    if (!canvas || !finePointer || reduceMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width=0,height=0,dpr=1,raf=0,frame=0;
    let pointer={x:-100,y:-100,visible:false,interactive:false,form:false};
    const trail=[],ripples=[];
    function resize(){
      width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      canvas.style.width=width+'px';canvas.style.height=height+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    resize();addEventListener('resize',resize,{passive:true});
    addEventListener('pointermove',event=>{
      const target=event.target;
      pointer={x:event.clientX,y:event.clientY,visible:true,
        interactive:!!target.closest('a,button,[role="button"],.discipline-node,.nav-item'),
        form:!!target.closest('input,textarea,select,[contenteditable="true"]')};
      trail.push({x:event.clientX,y:event.clientY,life:1,size:.8+Math.random()*2.2,hue:Math.random()});
      if(trail.length>78)trail.shift();
      if(!raf)raf=requestAnimationFrame(draw);
    },{passive:true});
    addEventListener('pointerdown',event=>{
      ripples.push({x:event.clientX,y:event.clientY,r:3,life:1});
      if(ripples.length>7)ripples.shift();
      if(!raf)raf=requestAnimationFrame(draw);
    },{passive:true});
    addEventListener('pointerleave',()=>{pointer.visible=false;},{passive:true});
    function draw(){
      raf=0;frame++;ctx.clearRect(0,0,width,height);
      // Fade and draw a curved luminous ribbon through the recent pointer path.
      for(let i=trail.length-1;i>=0;i--){trail[i].life*=.965;if(trail[i].life<.025)trail.splice(i,1);}
      if(trail.length>2){
        ctx.beginPath();ctx.moveTo(trail[0].x,trail[0].y);
        for(let i=1;i<trail.length-1;i++){const midX=(trail[i].x+trail[i+1].x)/2,midY=(trail[i].y+trail[i+1].y)/2;ctx.quadraticCurveTo(trail[i].x,trail[i].y,midX,midY);}
        const ribbon=ctx.createLinearGradient(trail[0].x,trail[0].y,pointer.x,pointer.y);
        ribbon.addColorStop(0,'rgba(131,159,166,0)');
        ribbon.addColorStop(.52,'rgba(132,172,181,.18)');
        ribbon.addColorStop(1,'rgba(232,242,242,.5)');
        ctx.strokeStyle=ribbon;ctx.lineWidth=3.2;ctx.lineCap='round';ctx.stroke();
      }
      trail.forEach((p,i)=>{
        const alpha=p.life*(.12+p.hue*.24);
        const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,7+p.size*2);
        g.addColorStop(0,`rgba(211,229,231,${alpha+.12})`);
        g.addColorStop(.35,`rgba(131,171,180,${alpha})`);
        g.addColorStop(1,'rgba(131,171,180,0)');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,7+p.size*2,0,Math.PI*2);ctx.fill();
      });
      ripples.forEach(r=>{
        r.r+=2.1;r.life*=.955;
        ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,Math.PI*2);
        ctx.strokeStyle=`rgba(137,177,185,${r.life*.42})`;ctx.lineWidth=1.1;ctx.stroke();
        ctx.beginPath();ctx.arc(r.x,r.y,r.r*.72,0,Math.PI*2);
        ctx.strokeStyle=`rgba(195,211,213,${r.life*.22})`;ctx.lineWidth=.7;ctx.stroke();
      });
      for(let i=ripples.length-1;i>=0;i--)if(ripples[i].life<.04)ripples.splice(i,1);

      if(pointer.visible && !pointer.form){
        const {x,y}=pointer;const pulse=1+Math.sin(frame*.12)*.045;
        const radius=(pointer.interactive?21:16)*pulse;
        // Soft gravitational lens around the current point.
        const lens=ctx.createRadialGradient(x,y,0,x,y,46);
        lens.addColorStop(0,'rgba(165,193,198,.12)');lens.addColorStop(.46,'rgba(149,180,186,.055)');lens.addColorStop(1,'rgba(149,180,186,0)');
        ctx.fillStyle=lens;ctx.beginPath();ctx.arc(x,y,46,0,Math.PI*2);ctx.fill();
        // Split reticle and rotating arcs.
        ctx.save();ctx.translate(x,y);ctx.rotate(frame*.009);
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
        ctx.strokeStyle=pointer.interactive?'rgba(114,164,173,.8)':'rgba(119,150,158,.62)';ctx.lineWidth=1.15;ctx.stroke();
        for(let k=0;k<4;k++){
          ctx.save();ctx.rotate(k*Math.PI/2);
          ctx.beginPath();ctx.moveTo(0,-radius-5);ctx.lineTo(0,-radius+2);
          ctx.strokeStyle='rgba(102,143,151,.85)';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
        }
        ctx.beginPath();ctx.arc(0,0,radius+7,.25,1.1);ctx.strokeStyle='rgba(188,169,200,.55)';ctx.lineWidth=1;ctx.stroke();
        ctx.beginPath();ctx.arc(0,0,radius+7,3.35,4.2);ctx.strokeStyle='rgba(138,190,188,.62)';ctx.lineWidth=1;ctx.stroke();
        ctx.restore();
        ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fillStyle='rgba(54,77,83,.86)';ctx.fill();
      }
      if(trail.length||ripples.length||pointer.visible)raf=requestAnimationFrame(draw);
    }
  }

  // Add local pointer coordinates for spotlight hover; magnetic movement is intentionally subtle.
  function setupHoverMotion() {
    const hoverSelector='.panel,.metric-card,.discipline-node,.watch-row,.repo-row,.benchmark-card,.research-card,.registry-row,.developer-chip,tbody tr';
    const magneticSelector='.btn,.nav-item,.intro-enter,.text-link';
    const seenHover=new WeakSet(), seenMagnetic=new WeakSet();
    function scan(root=document) {
      if (root.nodeType!==1 && root!==document) return;
      if (root.matches?.(hoverSelector)) { root.classList.add('quantum-hover-target'); seenHover.add(root); }
      if (root.matches?.(magneticSelector)) { root.classList.add('magnetic-target'); seenMagnetic.add(root); }
      root.querySelectorAll?.(hoverSelector).forEach(el=>{el.classList.add('quantum-hover-target');seenHover.add(el);});
      root.querySelectorAll?.(magneticSelector).forEach(el=>{el.classList.add('magnetic-target');seenMagnetic.add(el);});
    }
    scan();
    const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>scan(node))));
    observer.observe(document.body,{childList:true,subtree:true});

    document.addEventListener('pointermove',event=>{
      const target=event.target;
      const card=target.closest?.(hoverSelector);
      if(card){
        const r=card.getBoundingClientRect();
        card.style.setProperty('--hover-x',`${event.clientX-r.left}px`);
        card.style.setProperty('--hover-y',`${event.clientY-r.top}px`);
      }
      const magnetic=target.closest?.(magneticSelector);
      if(magnetic && finePointer){
        const r=magnetic.getBoundingClientRect(),dx=event.clientX-(r.left+r.width/2),dy=event.clientY-(r.top+r.height/2);
        magnetic.style.setProperty('--mag-x',`${Math.max(-4,Math.min(4,dx*.08))}px`);
        magnetic.style.setProperty('--mag-y',`${Math.max(-3,Math.min(3,dy*.08))}px`);
      }
    },{passive:true});
    document.addEventListener('pointerout',event=>{
      const from=event.target;
      const to=event.relatedTarget;
      const magnetic=from.closest?.(magneticSelector);
      if(magnetic && (!to || !magnetic.contains(to))){
        magnetic.style.removeProperty('--mag-x');magnetic.style.removeProperty('--mag-y');
      }
    },{passive:true});
  }

  setupAresEnergyField();
  setupQuantumCursor();
  setupHoverMotion();
})();
