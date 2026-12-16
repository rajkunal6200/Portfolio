const menu=document.querySelector('#menu'),nav=document.querySelector('nav');
menu.onclick=()=>menu.setAttribute('aria-expanded',nav.classList.toggle('open'));
nav.onclick=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')};
function visual(i){
 const bars=Array.from({length:19},(_,j)=>`<i style="height:${10+68*Math.sin(j*.175)**2}%;animation-delay:-${j*.38}s;animation-duration:${.48+j%5*.12}s"></i>`).join('');
 const wave='<div class="wave">'+bars+'</div>';
 const messages='<div class="typing"><i></i><i></i><i></i></div>';
 const effects=[wave+wave,'<div class="scan"></div>',messages+messages];
 const labels=['Studio microphone with pulsing sound waves','Audio notes with a transcription scanner','Translation bubbles with typing indicators'];
 return `<div role="img" aria-label="${labels[i%3]}" class="project-art art-${i%3}">${effects[i%3]}</div>`;
}
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=u=>/^https:\/\/[^\s]+$/i.test(u)||/^\/media\/[a-f0-9-]+\.(webp|png|jpg|pdf)$/.test(u)?esc(u):'';
const link=(u,label)=>safe(u)?`<a href="${safe(u)}" target="_blank" rel="noopener noreferrer">${esc(label)} <svg aria-hidden="true"><use href="#arr"/></svg></a>`:'';
const tags=a=>'<div class="stack">'+a.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>';
const paragraphs=t=>t.split('\n').filter(Boolean).map(v=>'<p>'+esc(v)+'</p>').join('');
let record,revision=0,owner=false,server=false,localLogin=false;
const originalPhoto=$('.photo').innerHTML;
function render(){
 const {profile:p,projects,jobs}=record;
 document.title=p.name+' — '+p.role;
 $('meta[name=description]').content=p.intro;
 $('.logo').setAttribute('aria-label',p.name+' home');
 $('.intro h1').innerHTML=esc(p.name)+'<span>.</span>';
 $('.intro h2').textContent=p.role;
 $('.intro p').textContent=p.intro;
 $('.status').innerHTML='<i></i>'+esc(p.status);
 $('.status').hidden=!p.status;
 $('.actions [download]').href=safe(p.resume)?p.resume:'Kunal_Raj_Resume.pdf';
 $('.photo').innerHTML=safe(p.photo)?`<img alt="${esc(p.name)}" src="${safe(p.photo)}">`:originalPhoto;
 $('#cards').innerHTML=projects.map(p=>`<article>${safe(p.image)?`<img class="custom-cover" src="${safe(p.image)}" alt="${esc(p.name)}" loading="lazy">`:visual(Number(p.art)||0)}<div class="copy"><small>${esc(p.type)}</small><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p>${tags(p.stack)}${p.detail?`<details><summary>How I built it</summary>${paragraphs(p.detail)}</details>`:''}<div class="links">${link(p.demo,'Live demo')}${link(p.repo,'GitHub')}</div></div></article>`).join('');
 $('#experience').querySelectorAll('.split').forEach(n=>n.remove());
 jobs.forEach(j=>$('#experience').insertAdjacentHTML('beforeend',`<div class="split"><div><h3>${esc(j.title)}</h3>${esc(j.company)}<p>${esc(j.dates)}</p>${tags(j.stack)}</div><div>${esc(j.description)}${paragraphs(j.detail)}</div></div>`));
 for(const [id,items] of [['experience',jobs],['work',projects]]){
  $('#'+id).hidden=!items.length;
  $('nav [href="#'+id+'"]').hidden=!items.length;
 }
 $('.actions a').hidden=!projects.length;
 $('.scroll').href=projects.length?'#work':'#about';
 $('#about .split').innerHTML=`<div><h3>${esc(p.location)}</h3>${esc(p.college)}<p>${esc(p.degree)}<br>${esc(p.years)}</p></div><div>${esc(p.bio)}${paragraphs(p.achievements)}</div>`;
 $('footer>a').textContent=p.email;$('footer>a').href='mailto:'+p.email;
 $('footer .links').innerHTML=link(p.github,'GitHub')+link(p.linkedin,'LinkedIn')+'<a href="#top">Back to top ↑</a>';
 $('#ask').disabled=false;document.dispatchEvent(new Event('portfolio-ready'));
}
async function initialize(){
 try{
  const res=await fetch('/api/portfolio',{cache:'no-store'});
  if(!res.ok)throw Error();
  const data=await res.json();
  record=data.content;revision=data.revision;owner=data.owner===true;server=true;
  localLogin=data.local===true;
  // The normal portfolio never displays an edit control, even to its owner.
  // Keep the hidden #edit trigger only for verified owners or local admin login.
  if(!owner&&!localLogin) $('#edit').remove();
 }catch{
  record=await (await fetch('portfolio.json')).json();
  $('#toast').textContent='Showing the original portfolio. Reload to reconnect to saved changes.';
  $('#toast').hidden=false;
 }
 render();
 if(location.hash==='#edit'&&(owner||localLogin))$('#edit').click();
}
$('#ask').disabled=true;
initialize();
