(()=>{
const lab=$('#lab'),stage=$('#stage');
let cleanup=()=>{};
function clear(){cleanup();cleanup=()=>{};stage.replaceChildren()}
function open(title){
 clear();$('#lab b').textContent=title;if(!lab.open)lab.showModal();
 stage.scrollTop=0;
}
$('#lab .close').onclick=()=>lab.close();
lab.onclose=()=>{if(!lab.open)clear()};
const submit=(kind,data)=>fetch('/api/'+kind,{method:'POST',headers:{'Content-Type':'application/json','X-Portfolio-Action':'1'},body:JSON.stringify(data),keepalive:true});
function track(event,label=''){submit('count',{event,label}).catch(()=>{})}
try{if(!sessionStorage.getItem('portfolioVisit')){sessionStorage.setItem('portfolioVisit','1');track('visit')}}catch{}
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;
 if(a.matches('[download]')||a.getAttribute('href')===(record?.profile.resume||'Kunal_Raj_Resume.pdf'))track('resume');
 const card=a.closest('article');if(card)track('project',card.querySelector('h3').textContent);
});
$('#analytics').onclick=async()=>{
 open('Insights & inbox');stage.textContent='Loading…';
 try{
  const data=await request('/api/dashboard',{headers:headers()});
  if(!lab.open||!studio.open)return;
  const count=k=>data.counts.filter(x=>x.event===k).reduce((n,x)=>n+x.total,0);
  stage.innerHTML='<div class="stats">'+[['visit','Tab visits'],['resume','Resume clicks'],['project','Project clicks']].map(([k,t])=>'<div><strong>'+count(k)+'</strong>'+t+'</div>').join('')+'</div><p>Visits count once per tab session. Project clicks include previews, demo links and repositories.</p>'+data.counts.filter(x=>x.event==='project').map(x=>'<p>'+esc(x.label)+' · '+x.total+'</p>').join('')+'<h3>Inbox</h3>'+(data.messages.map(m=>`<div class="sample"><b>${esc(m.name)}</b> · ${esc(m.sent)} UTC<br><a href="mailto:${esc(encodeURIComponent(m.email))}">${esc(m.email)}</a><p>${esc(m.message)}</p></div>`).join('')||'No messages yet.');
 }catch{stage.textContent='Unable to load private data. Sign in again.'}
};
const blueprints=[
 [['Call','A customer asks about an order.'],['LiveKit','Carries the voice conversation.'],['FastAPI','Checks company and role permissions.'],['PostgreSQL','Stores orders and call records. pgvector supports knowledge search.']],
 [['Audio','Microphone, tab or screen audio enters a 16 kHz stream.'],['WebSocket','Sends audio frames to the transcription pipeline.'],['WhisperLive','Produces timestamped text.'],['PostgreSQL','Keeps searchable transcripts.'],['Ollama','Answers questions and summarizes notes.']],
 [['Input','Text, speech or text extracted from an image.'],['FastAPI','Prepares the prompt with session context.'],['Gemini','Generates the translation.'],['Output','Displays structured text or reads it aloud.']]
];
function flow(p,id,box){
 const route=document.createElement('div'),caption=document.createElement('p');
 route.className='route';box.append(route,caption);
 const steps=blueprints[id]||p.stack.map(s=>[s,s+' is listed in this project’s stack.']);
 steps.forEach(([name,desc],i)=>{
  const b=button(name,()=>{route.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));caption.textContent=desc});
  if(i)route.append(document.createElement('i'));route.append(b);if(!i)b.click();
 });
 if(!steps.length)caption.textContent=p.detail||p.summary;
}
function preview(p,id){
 track('project',p.name);open(p.name);
 stage.innerHTML=`<div class="row"></div><div id="sandbox"></div><div class="links">${link(p.demo,'Live demo')}${link(p.repo,'GitHub')}</div>`;
 const row=stage.querySelector('.row'),box=$('#sandbox');
 const views=id<0?['Project','Stack']:['Try sample','Architecture'];
 views.forEach((label,i)=>{
  const key=button(label,()=>{
   cleanup();cleanup=()=>{};box.replaceChildren();
   row.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===key)));
   if(i)return flow(p,id,box);
   if(id<0){box.innerHTML=paragraphs(p.summary)+tags(p.stack)+paragraphs(p.detail);return}
   if(id===0){
    box.innerHTML='<div class="sample"><small>Sample call · Fictional order</small><p>Agent · How can I help with order #1042?</p><div class="conversation" aria-live="polite"></div></div><div class="row"></div>';
    let audio=false;const synth=window.speechSynthesis;
    for(const [q,a] of [['Where is my order?','Order #1042 has shipped. Delivery is expected tomorrow.'],['Can I change the address?','This order is already in transit. I can flag the request for a support agent.'],['Arrange a callback','In this sample, a callback is scheduled for 4 PM. No real call will be placed.']]){
     box.lastChild.append(button(q,()=>{
      box.querySelector('.conversation').innerHTML='<div class="mine">'+q+'</div><p>Agent · '+a+'</p>';
      if(audio){synth.cancel();synth.speak(new SpeechSynthesisUtterance(a))}
     }));
    }
    if(synth){const sound=button('Voice off',()=>{audio=!audio;sound.textContent=audio?'Voice on':'Voice off';if(!audio)synth.cancel()});box.lastChild.prepend(sound);cleanup=()=>{if(audio)synth.cancel()}}
   }else if(id===1){
    box.innerHTML='<div class="sample"><small>Meeting simulation</small><p aria-live="polite">Play a sample meeting to see the transcript.</p></div>';
    const lines=['00:00  Maya · The dashboard is ready for review.','00:04  Sam · I’ll test the API by Thursday.','00:08  Maya · Let’s release on Friday after QA.'];
    const text=box.querySelector('p');let timer;
    const play=button('Play transcript',()=>{
     clearInterval(timer);text.textContent='';let i=0;play.textContent='Replay';
     function next(){text.textContent+=lines[i++]+'\n';if(i===lines.length)clearInterval(timer)}
     timer=setInterval(next,1450);next();
    });
    box.append(play,button('Show summary',()=>{clearInterval(timer);text.textContent='Dashboard ready for review. Sam will test the API by Thursday. Friday’s release depends on QA.'}));cleanup=()=>clearInterval(timer);
   }else{
    const phrases={'Hello':['नमस्ते','こんにちは','Hola'],'Thank you':['धन्यवाद','ありがとう','Gracias'],'How are you?':['आप कैसे हैं?','お元気ですか？','¿Cómo estás?'],'Good morning':['सुप्रभात','おはようございます','Buenos días']};
    box.innerHTML='<div class="sample"><label>English phrase<input list="phrases" maxlength="400" value="Hello"></label><datalist id="phrases">'+Object.keys(phrases).map(x=>'<option>'+x+'</option>').join('')+'</datalist><label>Translate to<select><option value="hi">Hindi</option><option value="ja">Japanese</option><option value="es">Spanish</option></select></label><button>Translate</button><output aria-live="polite"></output></div>';
    const input=box.querySelector('input'),select=box.querySelector('select'),out=box.querySelector('output');
    async function translate(){
     const text=input.value.trim(),match=Object.keys(phrases).find(s=>s.toLowerCase()===text.toLowerCase());
     if(match){out.textContent=phrases[match][select.selectedIndex]+' · Sample translation';return}
     const opts={sourceLanguage:'en',targetLanguage:select.value};
     try{
      if(!text||!window.Translator||await Translator.availability(opts)!=='available')throw Error();
      const tr=await Translator.create(opts);out.textContent=await tr.translate(text);tr.destroy();
     }catch{out.textContent='Try Hello, Good morning, Thank you or How are you? Open the live demo for unrestricted translation.'}
    }
    select.onchange=translate;input.oninput=()=>out.textContent='';box.querySelector('button').onclick=translate;translate();
   }
  });
  row.append(key);if(!i)key.click();
 });
}
function palette(){
 if(!record||document.querySelector('dialog[open]'))return;
 open('Quick navigation');stage.innerHTML='<input aria-label="Find a section or project" placeholder="Find a section or project…"><div class="options"></div>';
 const input=stage.firstChild,items=[...document.querySelectorAll('nav a:not([hidden]),header .pill')].map(a=>[a.textContent.trim(),()=>a.click()]);
 items.push(['Home',()=>$('.logo').click()],['Ask AI',()=>$('#ask').click()],['Download resume',()=>$('.actions [download]').click()],...record.projects.map((p,i)=>[p.name,()=>document.querySelectorAll('.try')[i].click()]));
 input.oninput=()=>{
  const choices=items.filter(([name])=>name.toLowerCase().includes(input.value.toLowerCase()));
  stage.lastChild.replaceChildren(...choices.map(([name,fn])=>button(name,()=>{lab.close();setTimeout(fn,50)})));
  if(!choices.length)stage.lastChild.textContent='No matches.';
 };
 input.oninput();input.focus();
 stage.onkeydown=e=>{
  if(!input.isConnected)return;
  const nodes=[input,...stage.querySelectorAll('button')];
  if(e.key==='Enter'&&e.target===input){e.preventDefault();nodes[1]?.click()}
  if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();nodes[(nodes.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+nodes.length)%nodes.length].focus()}
 };
}
$('#finder').onclick=palette;
window.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();palette()}});
for(const b of document.querySelectorAll('.actions .pill,#finder,#ask')){
 b.onpointermove=e=>{
  if(e.pointerType!=='mouse'||motion.matches||!playing)return;
  const r=b.getBoundingClientRect();b.style.translate=((e.clientX-r.left-r.width/2)*.12)+'px '+((e.clientY-r.top-r.height/2)*.18)+'px';
 };
 b.onpointerleave=()=>b.style.translate='';
}
let resizeOrbit;
function stackOrbit(){
 resizeOrbit?.disconnect();
 const tech=$('#tech'),projects=record.projects;
 const skills=[...new Set(projects.flatMap(p=>p.stack))].sort((a,b)=>Number(['Python','FastAPI','React'].includes(b))-Number(['Python','FastAPI','React'].includes(a))).slice(0,8);
 tech.hidden=!skills.length;
 if(!skills.length)return;
 tech.innerHTML='<div id="orbit"><b></b></div><div><small>Explore the stack</small><h3></h3><p></p><div class="stack"></div></div>';
 const orbit=$('#orbit');
 skills.forEach((s,i)=>{
  const b=button('',()=>{
   orbit.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   const matches=projects.filter(x=>x.stack.includes(s));
   orbit.querySelector('b').textContent=s;tech.querySelector('h3').textContent=s+' in action';
   tech.querySelector('p').textContent='Used in '+matches.length+(matches.length===1?' project.':' projects.')+' Select a project to explore it.';
   tech.querySelector('.stack').replaceChildren(...matches.map(p=>button(p.name,()=>document.querySelectorAll('.try')[projects.indexOf(p)].click())));
  });
  b.title=s;b.setAttribute('aria-label',s);b.style.setProperty('--start',i*360/skills.length+'deg');
  const logo=[...document.querySelectorAll('.satellite')].find(x=>x.textContent.trim()===s);
  if(logo){const icon=logo.querySelector('svg').cloneNode(true);icon.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));b.append(icon)}
  else b.textContent=({PostgreSQL:'PG',TypeScript:'TS',Docker:'DK',LiveKit:'LK',pgvector:'vec',FastEmbed:'FE'})[s]||s.slice(0,2);
  orbit.append(b);if(i===0)b.click();
 });
 resizeOrbit=new ResizeObserver(()=>orbit.style.setProperty('--radius',orbit.clientWidth/2+'px'));resizeOrbit.observe(orbit);
}
async function githubActivity(){
 const host=$('#activity'),url=record.profile.github,match=url.match(/^https:\/\/github\.com\/([\w-]+)\/?$/i);
 host.hidden=!match;if(!match)return;
 host.innerHTML='<h3>GitHub activity</h3><p>Loading public activity…</p>'+link(url,'View GitHub');
 const api='https://api.github.com/users/'+match[1];
 const get=async path=>{const r=await fetch(api+path,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();return r.json()};
 try{
  const [user,events]=await Promise.all([get(''),get('/events/public?per_page=100')]);
  if(!host.isConnected)return;
  const bins=Array(28).fill(0);
  const day=t=>Math.floor(t/86400000);
  for(const e of events){const index=27-day(Date.now())+day(Date.parse(e.created_at));if(index>=0&&index<28)bins[index]++}
  const title=host.firstChild;
  host.replaceChildren(title);
  host.insertAdjacentHTML('beforeend','<div class="stats"><div><strong>'+Number(user.public_repos)+'</strong>Public repositories</div><div><strong>'+Number(user.followers)+'</strong>Followers</div><div><strong>'+bins.reduce((n,x)=>n+x,0)+'</strong>Recent public events</div></div>');
 }catch{host.querySelector('p').textContent='Live stats are unavailable. Open GitHub to see the latest contributions.'}
}
function enhance(){
 document.querySelectorAll('#cards article').forEach((card,i)=>{
  if(card.querySelector('.try'))return;
  const p=record.projects[i];
  const id=['ai-voice-agents-crm-erp','meet_mind_ai','polygot'].findIndex(s=>p.repo.toLowerCase().endsWith('/'+s));
  const launch=button(id<0?'Explore project':'Interactive preview',()=>preview(p,id));launch.className='try';
  card.querySelector('.stack').after(launch);
  const art=card.firstElementChild,wrap=button('',()=>launch.click());wrap.className='preview-art';wrap.setAttribute('aria-label','Preview '+p.name);
  art.before(wrap);wrap.append(art);const tip=document.createElement('span');tip.textContent=['Order #1042 · Shipped, arriving tomorrow','00:04  Sam · I’ll test the API by Thursday.','Hello  ·  नमस्ते  ·  こんにちは  ·  Hola'][id]||'View project';wrap.append(tip);
 });
 $('#tech')?.remove();$('#activity')?.remove();
 $('#expertise').insertAdjacentHTML('beforebegin','<div class="lab-block" id="tech"></div><div class="lab-block" id="activity"></div>');
 stackOrbit();githubActivity();
}
let first=true;
function refresh(){
 enhance();
 if(first&&['#contact','#work','#about','#experience'].includes(location.hash))$(location.hash).scrollIntoView({behavior:'instant'});
 first=false;
}
document.addEventListener('portfolio-ready',refresh);if(record)refresh();
})();
