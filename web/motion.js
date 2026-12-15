const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const {sin,cos,PI}=Math, tau=PI*2, names=['Portrait','Flux','Orbit','Pulse'];
const pause=document.querySelector('#pause'),motion=matchMedia('(prefers-reduced-motion: reduce)');
let shape=0,playing=!motion.matches,t=0,last=0,rx=0,ry=0,xGoal=0,yGoal=0,inView=true;
const dust=Array.from({length:1250},()=>[Math.random(),Math.random(),Math.random()]);
const colors=['#5633bd','#7542f7','#8652ff','#986cff','#bc94ff','#d3c0ff','#f3e8ff','#ffffff'];
const rand=()=>Math.random()-.5;
function build(mode){
 const points=[];
 for(let j=0;j<102;j++){
  const angle=tau*j/102,rad=.30+.073*cos(angle*5)+rand()*.03;
  for(let i=0;i<440;i++){
   const a=tau*(i+rand()*.5)/440,b=angle+a*2;
   let x,y,z,noise=j%6===0?.17:.008;
   if(mode===0){
    const r=.95+.06*cos(7*a+angle)+.16*sin(angle*2+a*3)+rand()*.045;
    x=r*cos(a);y=r*sin(a);z=.09*cos(4*a+angle);
   }else if(mode===1){
    const r=.62+.28*cos(3*a),u=2*a,v=.36*sin(3*a);
    const slope=-.84*sin(3*a)/(2*r),len=Math.hypot(1,slope);
    const w=rad*cos(b)+rand()*noise;
    x=r*cos(u)+w*(cos(u)+slope*sin(u))/len;
    y=r*sin(u)+w*(sin(u)-slope*cos(u))/len;
    z=v+rad*sin(b)+rand()*noise;
   }else if(mode===2){
    const u=a+j%3*2.094,v=.21*sin(b),r=.84+.14*cos(b);
    x=r*cos(a)*cos(u-a)-v*sin(u-a);y=r*cos(a)*sin(u-a)+v*cos(u-a);z=.9*sin(a);
   }else{
    const h=PI*(j/102-.5),r=.84+.14*sin(7*h+4*a);
    x=r*cos(h)*cos(a);y=r*cos(h)*sin(a);z=r*sin(h);
   }
   points.push([x,y,z,Math.random(),cos(angle*4+a*3)]);
  }
 }
 return points;
}
let cloud=build(0);
function draw(){
 const W=canvas.width,H=canvas.height,D=Math.min(W,H),s=D*(shape===0?.357:shape===1?.307:.36);
 const ax=shape===0?.14: .43+rx+.24*sin(t*.53),ay=shape===0?.1:-.32+ry+.32*sin(t*.45),az=-.44+t*.19;
 const A=cos(ax),B=sin(ax),C=cos(ay),E=sin(ay),F=cos(az),G=sin(az);
 ctx.clearRect(0,0,W,H);
 ctx.fillStyle='#d0baff';
 for(const [u,v,q] of dust){
  const r=q*q*D*.0019+.45;
  ctx.globalAlpha=(.3+.22*sin(q*100+t))*Math.sin(PI*u)*Math.sin(PI*v);
  ctx.fillRect(u*W+sin(t*.4+v*22)*12,v*H,r,r);
 }
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<cloud.length;i++){
  const [x,y,z,q,l]=cloud[i],a=x*C+z*E,b=z*C-x*E,c=y*A-b*B,d=y*B+b*A;
  const f=s*(1+.16*d+.035*sin(t*1.6+l*2)),X=W/2+(a*F-c*G)*f,Y=H/2+(a*G+c*F)*f;
  const bright=Math.min(7,Math.max(0,Math.floor(2.4+2.5*d+1.4*l+q*2)));
  ctx.fillStyle=colors[bright];
  ctx.globalAlpha=.39+.45*q;
  const r=Math.max(.85,D*(.00085+.0014*q+.00045*d));
  ctx.fillRect(X,Y,r,r);
  if(q>.91){ctx.globalAlpha=.055;ctx.fillRect(X-r,Y-r,r*3,r*3)}
 }
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
function resize(){
 const scale=Math.min(2,devicePixelRatio);
 canvas.width=canvas.clientWidth*scale;canvas.height=canvas.clientHeight*scale;draw();
}
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([entry])=>inView=entry.isIntersecting).observe(canvas);
canvas.onpointermove=e=>{xGoal=(e.offsetY/canvas.clientHeight-.5)*1.6;yGoal=(e.offsetX/canvas.clientWidth-.5)*1.6};
canvas.onpointerleave=()=>xGoal=yGoal=0;
function change(n){
 shape=(shape+n+4)%4;
 document.querySelector('.scene').hidden=shape!==0;
 canvas.classList.toggle('sculpture',shape!==0);cloud=build(shape);draw();
 document.querySelector('#label').textContent='0'+(shape+1)+' / '+names[shape];
 if(playing)canvas.animate([{opacity:.35,scale:'.87'},{opacity:1,scale:'1'}],{duration:520,easing:'ease-out'});
}
document.querySelector('#prev').onclick=()=>change(-1);
document.querySelector('#next').onclick=()=>change(1);
function setPlay(on){
 playing=on;
 document.body.classList.toggle('paused',!on);pause.textContent=on?'II':'▶';pause.setAttribute('aria-label',on?'Pause motion':'Play motion');
 document.querySelector('.status i').style.animationPlayState=on?'running':'paused';
}
setPlay(playing);pause.onclick=()=>setPlay(!playing);motion.onchange=()=>setPlay(!motion.matches);
function tick(now){
 if(playing&&inView&&now-last>30){
  t+=Math.min(now-last,75)/1000;last=now;rx+=(xGoal-rx)*.08;ry+=(yGoal-ry)*.08;draw();
 }
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
