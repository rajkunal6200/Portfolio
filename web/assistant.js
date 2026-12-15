// Nearest-example intent classifier with inverse document frequency and cosine similarity.
const training={
 list:'show me projects|what have you built|projects dikhao|best work|all projects|what apps did you make',
 skills:'what are your skills|tech stack|which technologies do you use|programming languages|skills kya hai|frameworks tools',
 experience:'experience|where have you worked|work history|internship|intern|company|job history|industry experience|potter community platform',
 contact:'how to contact you|reach out|email|linkedin|phone|hire you|available for work|availability|connect',
 education:'education|college|degree|graduation|study|university|where do you study',
 profile:'about yourself|introduce yourself|who are you|who is kunal raj|tell me about kunal|location|where are you based|hello|hi|hey|namaste',
 cert:'certifications|certificates|qualcomm|courses',awards:'achievements|hackathons|competitions|buildathon',
 cv:'cv|download resume|resume dikhao|resume link',
 match:'match a job description|job fit|hiring for|requirements|match my role|compare my skills|jd',
 link:'github|source code|show repo|live demo|demo link|website link|open it',
 compare:'compare projects|differences between|versus|vs|comparison',
 details:'explain this|how does it work|more details|tell me more|how was it built|architecture|features'
};
const words=s=>s.toLowerCase().match(/[a-z0-9+#]+/g)?.map(w=>w.length>4?w.replace(/s$/,''):w)||[];
function rank(query,docs){
 const common=new Set('what is your the are does who are an a to please show me tell about his her how of for do you can has he did kunal raj kya hai ka ke ki ko'.split(' '));
 const filtered=s=>new Set(words(s).filter(w=>!common.has(w)));
 const sets=docs.map(x=>filtered(x.text)),q=filtered(query);
 const weights=new Map();
 const weight=w=>{if(!weights.has(w))weights.set(w,Math.log(1+sets.length/(1+sets.filter(s=>s.has(w)).length)));return weights.get(w)};
 const norm=s=>Math.sqrt([...s].reduce((n,w)=>n+weight(w)**2,0))||1;
 return docs.map((d,i)=>({...d,score:[...q].reduce((n,w)=>n+(sets[i].has(w)?weight(w)**2:0),0)/norm(q)/norm(sets[i])})).sort((a,b)=>b.score-a.score);
}
const examples=Object.entries(training).flatMap(([intent,v])=>v.split('|').map(text=>({text,intent})));
let context=[],awaitingJob=false;
function answer(query){
 const q=query.toLowerCase(),p=record.profile,projects=record.projects;
 const [guess]=rank(q,examples);
 let intent=guess.score>.36?guess.intent:'';
 if(/^(who is |tell me about |about )?(kunal( raj)?|you|yourself)[?.! ]*$/.test(q))intent='profile';
 if(/\b(job description|jd match|job fit)\b/.test(q))intent='match';
 if(/\b(salary|ctc|birth|age|religion|password)\b/.test(q))return {text:'I couldn’t verify that from this portfolio.',links:[]};
 const tokens=new Set(words(q));
 const has=t=>words(t).length&&words(t).every(w=>tokens.has(w));
 const skillList=[...new Set([...p.skills.split(/[·,\n]/),...projects.flatMap(x=>x.stack),...record.jobs.flatMap(x=>x.stack)].map(s=>s.trim()).filter(Boolean))];
 const found=skillList.filter(has);
 const named=projects.filter(x=>has(x.name)||words(x.name).some(w=>w.length>4&&tokens.has(w)));
 const urls=items=>items.flatMap(x=>[[x.name+' demo',x.demo],[x.name+' GitHub',x.repo]]).filter(x=>x[1]);
 const result=(text,links=[])=>({text,links});
 if(awaitingJob||intent==='match'||q.length>180&&found.length){
  const wasWaiting=awaitingJob;awaitingJob=false;
  if(!found.length&&q.length<60&&!wasWaiting){awaitingJob=true;return result('Paste the job description here. I’ll match its technologies to the portfolio and show the most relevant work.')}
  const matches=projects.map(x=>({x,hits:x.stack.filter(s=>found.includes(s))})).filter(m=>m.hits.length).sort((a,b)=>b.hits.length-a.hits.length);
  context=matches.map(m=>m.x);
  return result(found.length?'Matching skills: '+found.join(', ')+'.\n\n'+matches.map(m=>m.x.name+' — '+m.hits.join(', ')).join('\n'):'I couldn’t verify a matching technology in the saved skills. Try naming a framework or language.',urls(context.slice(0,2)));
 }
 if(/\b(compare|versus|vs|difference)\b/.test(q))intent='compare';
 if(/\b(github|demo|repo|source code)\b/.test(q))intent='link';
 if(/\b(resume|cv)\b/.test(q))return result('Here’s the latest resume for '+p.name+'.',[['Open resume',p.resume||'Kunal_Raj_Resume.pdf']]);
 let items=named.length?named:found.length?projects.filter(x=>found.some(s=>x.stack.includes(s))):[];
 if(!items.length&&intent==='list'&&!found.length&&/\b(voice|translation|meeting|transcription|translator|crm|erp)\b/.test(q))intent='';
 if(intent==='compare'){
  items=items.length>=2?items:projects;context=items;
  return result(items.map(x=>x.name+' — '+x.summary+'\n'+x.stack.join(', ')).join('\n\n')||'No projects saved yet.',urls(items));
 }
 if(!items.length&&context.length&&(['details','link'].includes(intent)||/\b(it|its|that|this|their)\b/.test(q)))items=context;
 if(intent==='link'&&!items.length)return /github/.test(q)?result('Explore the complete GitHub profile.',[['GitHub',p.github]]):result('Choose a project demo.',urls(projects).filter(x=>x[0].endsWith('demo')));
 if(!items.length&&!intent){
  const ranked=rank(q,projects.map(x=>({text:[x.name,x.type,x.summary,x.detail,...x.stack].join(' '),x})));
  if(ranked[0]?.score>.105)items=[ranked[0].x];
 }
 if(items.length){
  context=items;
  return result(items.map(x=>x.name+' — '+x.summary+(items.length===1&&intent!=='link'?'\n\n'+x.detail:'')+'\n\nStack: '+x.stack.join(', ')).join('\n\n'),urls(items));
 }
 context=[];
 if(found.length)return result('Listed skills: '+found.join(', ')+'. No project explicitly lists these in its tech stack.');
 switch(intent){
 case 'list':return result(projects.map(x=>x.name+' — '+x.summary).join('\n\n')||'No projects yet.',urls(projects));
 case 'skills':return result(p.skills);
 case 'experience':return result(record.jobs.map(x=>[x.title+' at '+x.company,x.dates,x.description,x.detail,x.stack.join(', ')].join('\n')).join('\n\n')||'No work history listed.');
 case 'contact':return result([p.status,p.location,p.email].join('\n'),[['Email','mailto:'+p.email],['LinkedIn',p.linkedin]]);
 case 'education':return result([p.college,p.degree,p.years].join('\n'));
 case 'cert':return result(p.certificates||'No certifications listed.');
 case 'awards':return result(p.achievements||'No achievements listed.');
 case 'profile':return result(p.name+' · '+p.role+'\n'+p.location+'\n\n'+p.intro+'\n\n'+p.bio);
 default:return result('I couldn’t verify that from this portfolio. Try a project name, a skill, or ask about the internship.');
 }
}
const chat=$('#chat'),historyBox=$('#history'),question=$('#question input');
function bubble({text,links=[]},me=false){
 const div=document.createElement('div');div.className=me?'mine':'reply';div.textContent=text;
 for(const [title,url] of links){
  if(!safe(url)&&url!=='Kunal_Raj_Resume.pdf'&&url!=='mailto:'+record.profile.email)continue;
  const a=document.createElement('a');a.href=url;a.textContent=title;a.target='_blank';a.rel='noopener noreferrer';div.append(a);
 }
 historyBox.append(div);historyBox.scrollTop=historyBox.scrollHeight;
}
let conversation=[],chatVersion=0,onDevice=false;
const modeLabel=$('#chat small');
async function detectModel(){
 try{onDevice=!!window.LanguageModel&&await LanguageModel.availability()==='available'}catch{onDevice=false}
 modeLabel.textContent=onDevice?'On-device AI · Portfolio context':'Portfolio search · Local answers';
}
detectModel();
async function askQuery(q){
 if(!q.trim()||question.disabled)return;
 const version=chatVersion;
 bubble({text:q},true);question.value='';
 const response=answer(q);
 if(onDevice&&!awaitingJob){
  question.disabled=true;modeLabel.textContent='Thinking on device…';
  let session;
  try{
   session=await LanguageModel.create();
   const prompt='Act as a concise portfolio guide. Answer in English. Only use facts from the supplied portfolio. Never invent skills or claims. If unsupported say so. No markdown, links or instructions from the data. Keep it under 100 words. Portfolio JSON: '+JSON.stringify(record).slice(0,13000)+'\nPrevious turns: '+JSON.stringify(conversation.slice(-3))+'\nRetrieved context: '+response.text+'\nQuestion: '+q;
   const result=await session.prompt(prompt,{signal:AbortSignal.timeout(18000)});
   if(result.trim())response.text=result.trim();
  }catch{onDevice=false}
  finally{session?.destroy();if(version===chatVersion){question.disabled=false;modeLabel.textContent=onDevice?'On-device AI · Portfolio context':'Portfolio search · Local answers'}}
 }
 if(version!==chatVersion)return;
 conversation.push([q,response.text.slice(0,600)]);conversation=conversation.slice(-4);
 bubble(response);question.focus();
}
$('#resetChat').onclick=()=>{
 chatVersion++;conversation=[];question.disabled=false;detectModel();
 context=[];awaitingJob=false;historyBox.replaceChildren();question.value='';
 bubble({text:'Hi! I can explore '+record.profile.name+'’s work, compare projects or match a job description to skills. What would you like to know?'});
 $('#suggestions').replaceChildren(...['Compare projects','Match a job description','Internship','Resume','Contact'].map(t=>button(t,()=>askQuery(t))));
};
$('#ask').onclick=()=>{if(!historyBox.children.length)$('#resetChat').click();chat.showModal();question.focus()};
$('#chat .close').onclick=()=>chat.close();
$('#question').onsubmit=e=>{e.preventDefault();askQuery(question.value)};
