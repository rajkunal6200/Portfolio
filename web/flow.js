// Draw only visible ribbons. Native scrolling drives both phase and travel.
(()=>{
 const waves=[...document.querySelectorAll('.chapter')].map((section,index)=>{
  const ribbon=document.createElement('canvas');
  ribbon.className='ribbon';ribbon.setAttribute('aria-hidden','true');
  section.prepend(ribbon);
  return {section,ribbon,index,ctx:ribbon.getContext('2d')};
 });
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const rail=document.createElement('div');
 rail.setAttribute('aria-hidden','true');rail.className='flow-rail';
 rail.innerHTML='<div></div><i></i>';document.body.append(rail);
 const clamp=n=>Math.min(1,Math.max(0,n));
 const tau=2*Math.PI;
 function paint({ribbon,ctx,index},p){
  const w=ribbon.clientWidth,h=ribbon.clientHeight,dpr=Math.min(devicePixelRatio,2);
  if(!w||!h)return;
  if(ribbon.width!==Math.round(w*dpr)||ribbon.height!==Math.round(h*dpr)){
   ribbon.width=Math.round(w*dpr);ribbon.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const phase=p*4.5+index*1.65;
  const gradient=ctx.createLinearGradient(0,0,w,0);
  const palette=[['#8253ff','#d4bfff','#6cf4ef'],['#39dece','#95b6ff','#c878ff'],['#bd6bff','#ffc1e9','#9283ff'],['#97a0ff','#b58fff','#73eee6']][index%4];
  palette.forEach((c,i)=>gradient.addColorStop(i/2,c));
  const curve=(u,v)=>{
   const m=Math.sin(u*Math.PI);
   return h*(.5+m*(.24*Math.sin(u*tau*1.48-phase+v*1.34)+.11*Math.sin(u*tau*2.45+phase*.7-v)+.065*v));
  };
  ctx.globalCompositeOperation='lighter';ctx.strokeStyle=gradient;
  const segments=Math.max(90,Math.ceil(w/5));
  for(let j=-16;j<=16;j++){
   const v=j/16;
   ctx.lineWidth=j===0?1.7:.85;ctx.globalAlpha=j===0?.82:.13+.23*(1-Math.abs(v));
   ctx.beginPath();
   for(let k=0;k<=segments;k++){
    const u=k/segments;ctx.lineTo(w*u,curve(u,v));
   }
   ctx.stroke();
  }
  const reverse=index%2;
  const progress=.08+.84*clamp((p-.05)/.9);
  for(let k=0;k<46;k++){
   const u=reverse?1-progress+k*.004:progress-k*.004;
   if(u<0||u>1)continue;
   const x=w*u,y=curve(u,0);
   if(k===0){
    const glow=ctx.createRadialGradient(x,y,0,x,y,29);
    glow.addColorStop(0,'#e8e4ff');glow.addColorStop(.2,'#9d78ff99');glow.addColorStop(1,'#7b4eff00');
    ctx.globalAlpha=1;ctx.fillStyle=glow;ctx.fillRect(x-30,y-30,60,60);
   }
   ctx.fillStyle='#fff';ctx.globalAlpha=(1-k/46)**2;
   ctx.beginPath();ctx.arc(x,y,k===0?3.5:1.45,0,tau);ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 }
 let frame=0,scroll=window.scrollY;
 function update(){
  frame=0;
  const stopped=reduce.matches||document.body.classList.contains('paused');
  const delta=window.scrollY-scroll;
  scroll=Math.abs(delta)<.45||stopped?window.scrollY:scroll+delta*.18;
  const vh=window.innerHeight;
  const boxes=waves.filter(w=>!w.section.hidden).map(w=>({wave:w,box:w.ribbon.getBoundingClientRect()}));
  for(const {wave,box} of boxes){
   if(box.bottom<=0||box.top>=vh||!box.height)continue;
   const p=clamp(1-(box.top+box.height/2+window.scrollY-scroll)/vh);
   paint(wave,stopped?.55:p);
  }
  if(!stopped&&boxes.length){
   const start=boxes[0].box.top+boxes[0].box.height/2;
   const y=Math.min(vh*.48,Math.max(start,vh*.48-(window.scrollY-scroll)*.12));
   rail.style.opacity=String(clamp((vh-start)/180));
   rail.style.top=Math.max(0,start)+'px';
   rail.style.height=Math.max(0,y-Math.max(0,start))+'px';
  }
  if(!stopped&&Math.abs(window.scrollY-scroll)>.45)queue();
 }
 function queue(){if(!frame)frame=requestAnimationFrame(update)}
 window.addEventListener('scroll',queue,{passive:true});
 window.addEventListener('resize',queue);
 reduce.addEventListener('change',queue);
 new MutationObserver(queue).observe(document.body,{attributes:true,attributeFilter:['class']});
 const observer=new ResizeObserver(queue);
 waves.forEach(w=>observer.observe(w.section));queue();
})();
