(()=>{
 const catalog=[
  ['Backend',/python|fastapi|rest api|pydantic|django|flask|node\.js|backend/i,'M8 6 2 12l6 6m8-12 6 6-6 6M14 3l-4 18'],
  ['AI & retrieval',/prompt|rag\b|embedding|langchain|machine learning|deep learning|llm|pytorch|tensorflow|ollama/i,'M10 2Q10 11 2 12Q10 13 10 22Q11 13 19 12Q11 11 10 2ZM19 2v6m-3-3h6'],
  ['Databases',/sql|schema|mongo|redis|database|sqlite/i,'M3 6a9 4 0 1 0 18 0a9 4 0 1 0-18 0M3 6v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0'],
  ['Frontend',/react|typescript|javascript|css|html|vue|angular|next\.js/i,'M2 4h20v16H2zM2 9h20M6 6.5h.1M9 6.5h.1M9 9v11'],
  ['Tools & deployment',/git|docker|render|vercel|kubernetes|aws|azure|cloud|linux|ci\/cd/i,'M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8M12 22V12m-4 4 4-4 4 4'],
  ['Computer science',/algorithm|data structure|oop|dbms|operating system|network|system design/i,'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3'],
  ['Other skills',/.*/,'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5']
 ];
 const svg=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
 const rosette=`<svg viewBox="-60 -60 120 120" aria-hidden="true" fill="none" stroke="currentColor"><g class="filigree">${Array.from({length:32},(_,i)=>`<ellipse rx="36" ry="16" cx="15" transform="rotate(${i*11.25})" stroke-width=".7"/>`).join('')}</g><circle r="29" fill="#141324" stroke-width="1.3"/><circle r="24" stroke-dasharray="1 3"/><path d="M-14-4 0-11 14-4 0 3zM-9-1v8q9 7 18 0v-8M14-4v11" stroke-linejoin="round" stroke-width="2"/></svg>`;
 const watcher=new IntersectionObserver(entries=>entries.forEach(e=>{
  e.target.classList.toggle('in-view',e.isIntersecting);
  if(e.isIntersecting)e.target.classList.add('revealed');
 }),{threshold:.05});
 function fill(){
  const root=$('#expertise'),{skills,certificates}=record.profile;
  watcher.disconnect();
  const groups=catalog.map(()=>[]);
  for(const item of skills.split(/[·•,;\n]/).map(s=>s.trim()).filter(Boolean)){
   groups[catalog.findIndex(([,pattern])=>pattern.test(item))].push(item);
  }
  const cards=groups.map((items,i)=>items.length?`<div class="tile" style="--slot:${i%3};--tone:${[260,176,214,329,37,154,245][i]}"><h4>${svg(catalog[i][2])}${catalog[i][0]}</h4>${tags(items)}</div>`:'').join('');
  const certs=certificates.split('\n').map(t=>t.trim()).filter(Boolean).map((t,i)=>{
   const parts=t.split(/\s+•\s+/),issuer=parts.length>1?parts.shift():'';
   const title=parts.join(' • '),bits=title.split(' — '),kind=bits.length>1?bits.shift():'';
   return `<div class="tile credential" style="--slot:${i%2};--tone:${i%2?176:260}">${rosette}<div>${issuer?'<small>'+esc(issuer)+'</small>':''}<h4>${esc(bits.join(' — '))}</h4>${kind?'<p>'+esc(kind)+'</p>':''}</div></div>`;
  }).join('');
  root.innerHTML=(cards?'<section id="skills"><h3>Technical skills<span>.</span></h3><div class="tiles">'+cards+'</div></section>':'')+(certs?'<section id="certifications"><h3>Certifications<span>.</span></h3><div class="tiles">'+certs+'</div></section>':'');
  root.querySelectorAll('.tile').forEach(el=>{
   watcher.observe(el);
   el.onpointermove=e=>{
    if(motion.matches||!playing||e.pointerType!=='mouse')return;
    const r=el.getBoundingClientRect();
    el.style.setProperty('--x',(e.clientX-r.left)+'px');el.style.setProperty('--y',(e.clientY-r.top)+'px');
   };
  });
  if(["#skills","#certifications","#contact"].includes(location.hash))$(location.hash)?.scrollIntoView({behavior:'instant'});
 }
 document.addEventListener('portfolio-ready',fill);if(record)fill();
})();
