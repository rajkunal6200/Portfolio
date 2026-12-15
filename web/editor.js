const studio=$('#studio'),fields=$('#fields'),feedback=$('#feedback');
let draft,tabKey,dirty=false,pass='',saving=false,uploads=0;
const groups={
 profile:['Profile','name','role','status','intro','photo','resume','email','github','linkedin'],
 projects:['Projects','name','type','summary','stack','detail','demo','repo','art','image'],
 jobs:['Experience','title','company','dates','stack','description','detail'],
 about:['About & skills','bio','location','college','degree','years','skills','certificates','achievements']
};
const labels={photo:'Profile photo',resume:'Resume PDF',github:'GitHub',linkedin:'LinkedIn',role:'Headline',status:'Availability',intro:'Introduction',art:'Animation',image:'Custom cover (overrides animation)',stack:'Tech stack, comma separated',detail:'Additional details',repo:'GitHub repository',demo:'Live demo',type:'Category',years:'Study dates',skills:'Skills, one group per line',certificates:'Certificates, one per line'};
function button(label,fn){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;
}
function changed(){dirty=true;feedback.textContent='Unsaved changes'}
function headers(){return {'X-Portfolio-Edit':'1',...(pass?{Authorization:'Bearer '+pass}:{})}}
async function request(path,opts){
 const r=await fetch(path,opts);
 if(!r.ok)throw Error(({401:'Check your admin key.',403:'Owner access required.',409:'Another edit was saved. Export this draft, then reload.',413:'File or portfolio too large.',400:'Check the file format and form values.'})[r.status]||'Could not save. Please retry.');
 return r.json();
}
function editorField(parent,obj,key){
 const label=document.createElement('label');label.textContent=labels[key]||key[0].toUpperCase()+key.slice(1);
 const multi=['summary','description','intro','detail','bio','achievements','skills','certificates'].includes(key);
 const input=document.createElement(key==='art'?'select':multi?'textarea':'input');
 if(key==='art') ['Voice','Transcription','Translation'].forEach((v,i)=>input.add(new Option(v,i)));
 const asset=['resume','photo','image'].includes(key);
 if(['demo','repo','linkedin','github'].includes(key))input.type='url';
 if(key==='email')input.type='email';
 if(asset||input.type==='url'){input.placeholder='https://…';input.pattern=asset?'(https://.+|/media/.+)':'https://.+'}
 input.value=key==='stack'?obj.stack.join(', '):obj[key]||'';
 input.required=['name','role','email','title','company','summary'].includes(key);
 input.maxLength=multi?8000:600;
 input.oninput=()=>{obj[key]=key==='stack'?input.value.split(',').map(v=>v.trim()).filter(Boolean):input.value.trim();changed()};
 label.append(input);parent.append(label);
 if(asset){
  const file=document.createElement('input');file.type='file';file.accept=key==='resume'?'application/pdf':'image/jpeg,image/png,image/webp';file.setAttribute('aria-label','Upload '+labels[key]);
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   if(!(key==='resume'?f.type==='application/pdf':['image/png','image/jpeg','image/webp'].includes(f.type))){feedback.textContent='Choose a supported file.';return}
   if(f.size>5*1024*1024){feedback.textContent='Maximum file size is 5 MB.';return}
   uploads++;$('#save').disabled=true;feedback.textContent='Uploading…';
   try{
    const data=await request('/api/media',{method:'POST',headers:headers(),body:f});
    input.value=obj[key]=data.url;changed();
   }catch(e){feedback.textContent=e.message}
   finally{uploads--;$('#save').disabled=!!uploads}
  };
  parent.append(file);
 }
}
function showTab(key){
 tabKey=key;fields.replaceChildren();$('#tabs').replaceChildren();
 for(const [k,[name]] of Object.entries(groups)){
  const b=button(name,()=>showTab(k));b.setAttribute('aria-pressed',String(k===key));$('#tabs').append(b);
 }
 const list=draft[key],many=Array.isArray(list),keys=groups[key].slice(1);
 if(many)fields.append(button(key==='jobs'?'+ Add experience':'+ Add project',()=>{
  const entry=Object.fromEntries(keys.map(k=>[k,k==='stack'?[]:k==='art'?'0':'']));
  list.unshift(entry);changed();showTab(key);fields.querySelector('input').focus();
 }));
 (many?list:[draft.profile]).forEach((obj,i)=>{
  const box=document.createElement(many?'details':'div');box.className='editbox';
  if(many){
   box.open=i===0;
   const head=document.createElement('summary');head.textContent=obj.name||obj.title||'New entry';box.append(head);
   const controls=document.createElement('div');controls.className='row';
   for(const [label,d] of [['Move up',-1],['Move down',1]])if(list[i+d])controls.append(button(label,()=>{[list[i],list[i+d]]=[list[i+d],obj];changed();showTab(key)}));
   controls.append(button('Remove',()=>{if(confirm('Remove this entry from the draft?')){list.splice(i,1);changed();showTab(key)}}));box.append(controls);
  }
  keys.forEach(k=>editorField(box,obj,k));fields.append(box);
 });
 fields.scrollTop=0;
}
function begin(){
 $('#analytics').hidden=false;draft=structuredClone(record);dirty=false;feedback.textContent='';showTab('profile');
 $('#tabs').hidden=false;$('#changes').hidden=false;$('#unlock')?.remove();
}
$('#edit').onclick=()=>{
 if(!server||studio.open||(!owner&&!(localLogin&&location.hash==='#edit')))return;
 studio.showModal();
 if(owner){begin();return}
 $('#tabs').hidden=true;$('#changes').hidden=true;
 if($('#unlock'))return;
 const f=document.createElement('form');f.id='unlock';
 f.innerHTML='<label>Admin key<input type="password" required autocomplete="current-password"></label><button>Unlock editor</button><p role="alert"></p>';
 f.onsubmit=async e=>{e.preventDefault();pass=f.querySelector('input').value;try{const r=await request('/api/portfolio',{headers:headers()});if(!r.owner)throw Error('Check your admin key.');if(studio.open&&pass)begin()}catch(e){pass='';f.querySelector('p').textContent=e.message}};
 studio.append(f);
};
function dismiss(){if(!uploads&&!saving&&(!dirty||confirm('Discard unsaved changes?'))){dirty=false;pass='';studio.close()}}
studio.querySelector('.close').onclick=dismiss;
studio.oncancel=e=>{e.preventDefault();dismiss()};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
$('#backup').onclick=()=>{
 const a=document.createElement('a');a.download='portfolio.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('#changes').noValidate=true;
$('#changes').onsubmit=async e=>{
 e.preventDefault();if(saving||uploads)return;
 const initialTab=tabKey;
 for(const key of [tabKey,...Object.keys(groups).filter(k=>k!==tabKey)]){
  if(tabKey!==key)showTab(key);
  const bad=fields.querySelector(':invalid');
  if(bad){const box=bad.closest('details');if(box)box.open=true;bad.reportValidity();feedback.textContent='Check highlighted field.';return}
 }
 showTab(initialTab);saving=true;studio.inert=true;feedback.textContent='Saving…';
 try{
  const result=await request('/api/portfolio',{method:'PUT',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify({revision,content:draft})});
  record=draft;revision=result.revision;dirty=false;pass='';render();studio.close();
  $('#resetChat').click();$('#toast').textContent='Changes saved';$('#toast').hidden=false;setTimeout(()=>$('#toast').hidden=true,2800);
 }catch(e){feedback.textContent=e.message}
 finally{saving=false;studio.inert=false}
};
window.addEventListener('hashchange',()=>{
 if(location.hash==='#edit'&&(owner||localLogin)&&!studio.open)$('#edit').click();
});
studio.addEventListener('close',()=>{$('#analytics').hidden=true;$('#unlock')?.remove();fields.replaceChildren();draft=null;pass='';if(location.hash==='#edit')history.replaceState(null,'',location.pathname+location.search)});
