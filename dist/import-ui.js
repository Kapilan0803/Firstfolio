
'use strict';
// A separate modal keeps staging data out of saved drafts until the user confirms.
const OldResume=(()=>{
 const win=document.querySelector('#resumeImport');
 const find=s=>win.querySelector(s);
 const all=s=>Array.from(win.querySelectorAll(s));
 let stage=null,serial=0;
 const controls=[['name','Full name'],['role','Job title'],['email','Email address'],['phone','Phone number'],['location','Location'],['linkedin','LinkedIn']];
 const action=(id,label,css='btn',glyph='')=>`<button type="button" class="${css}" data-import="${id}">${glyph?icon(glyph):''}${label}</button>`;
 function shell(title,body,footer){
  win.innerHTML=`<div class="importHead"><div class="inline"><span class="secIcon">${icon('FileUp')}</span><h2 id="importTitle">${title}</h2></div>${action('cancel','<span class="srOnly">Close</span>','iconBtn','X')}</div>
  <div class="importBody">${body}</div>
  <div class="importFoot"><div class="importError" role="alert" hidden></div><div class="row">${footer}</div></div>`;
  if(!win.open)win.showModal();
  win.scrollTop=0;
 }
 function error(text){
  const el=find('.importError');el.textContent=text;el.hidden=!text;
 }
 function start(paste=false,value=''){
  serial++;stage=null;
  win.classList.remove('review');
  shell('Import old resume',`<p class="importLead">Bring your details into the current template. Review the text and choose which sections to keep.</p>
  <div class="segment method">${action('upload','Upload file',paste?'':'on','FileUp')}${action('paste','Paste text',paste?'on':'','ClipboardPaste')}</div>
  <div id="uploadPane" ${paste?'hidden':''}>
  <input type="file" id="oldResumeFile" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden>
  <button type="button" class="dropZone" data-import="browse"><span class="fileCircle">${icon('Files')}</span>
   <strong>Drop your resume here</strong><span class="hint">PDF, DOCX or TXT · up to 10 MB</span>
   <span class="btn green">Choose file</span></button>
  <p class="hint importHelp">Use a PDF with selectable text. For a scan, paste the text from an OCR tool.</p></div>
  <label class="field" id="pastePane" ${paste?'':'hidden'}>Resume text<textarea id="pasteResume" rows="10" placeholder="Paste your name, contact details and resume sections here…">${esc(value)}</textarea><span class="hint">Put each section heading on its own line for better results.</span></label>
  <div role="status" class="reading" hidden></div>`,
  `${action('cancel','Cancel','textBtn')}<span class="privateNote" ${paste?'hidden':''}>${icon('Lock')} Read on your device</span><span class="parseAction" ${paste?'':'hidden'}>${action('parse','Review details','btn green')}</span>`);
  if(paste)find('#pasteResume').focus();else find('.dropZone').focus();
 }
 async function load(file){
  if(!file)return;
  const current=++serial;
  error('');
  const status=find('.reading');status.hidden=false;status.textContent='Reading '+file.name+'…';
  find('.dropZone').disabled=true;
  try{
   const {text,warning}=await ResumeReader.read(file);
   if(current!==serial||!win.open)return;
   review(text,file.name,warning);
  }catch(e){
   if(current!==serial||!win.open)return;
   status.hidden=true;find('.dropZone').disabled=false;
   error(e.message||'Unable to read this file. Try pasting your resume.');
  }
 }
 const checked=(name,caption)=>`<label class="pickLine"><input type="checkbox" name="${name}" checked><span>${esc(caption)}</span></label>`;
 function review(raw,file='Pasted text',warning='',mode='create'){
  const text=ResumeReader.checkText(raw);
  const {personal,blocks}=ResumeImport.parse(text);
  if(blocks.length>70)throw new Error('Too many sections were detected. Paste just the resume sections you need.');
  stage={text,file,warning,mode};
  win.classList.add('review');
  const source=`<div class="sourceName">${icon('FileText')}<span>${esc(file)}</span>${action('editRaw','Edit source text','textBtn')}</div>`;
  const sections=blocks.map((b,i)=>{
   const options=Object.entries(sectionTypes).map(([key,[label]])=>`<option value="${key}" ${key===b.type?'selected':''}>${key==='custom'?'Custom section':key==='experience'?'Work or internship':label}</option>`).join('');
   return `<div class="reviewGroup" data-block="${i}">
   <div class="reviewCap">${checked('keep'+i,b.heading)}<button type="button" data-import="expand" aria-expanded="false" aria-label="Review ${esc(b.heading)}">${icon('ChevronDown')}</button></div>
   <div class="groupFields" hidden>
    <div class="twoCol"><label class="field">Section title<input name="heading" maxlength="120" value="${esc(b.heading)}"></label>
    <label class="field">Import as<select name="type">${options}</select></label></div>
    <label class="field">Section content<textarea name="lines" rows="${Math.min(8,Math.max(3,b.lines.length+1))}">${esc(b.lines.join('\n'))}</textarea></label>
   </div><p class="blockSnippet">${esc(b.lines.join(' '))}</p></div>`;
  }).join('');
  const details=`<div class="reviewGroup">
   <div class="reviewCap">${checked('contact','Personal details')}<button type="button" data-import="expand" aria-expanded="true" aria-label="Review personal details">${icon('ChevronUp')}</button></div>
   <div class="groupFields"><div class="twoCol">${controls.map(([k,title])=>`<label class="field">${title}<input name="${k}" value="${esc(personal[k])}" placeholder="Not detected"></label>`).join('')}</div>
   <label class="field">Additional links<input name="links" placeholder="GitHub or portfolio, separated by commas" value="${esc(personal.links.join(', '))}"></label></div></div>`;
  shell('Review imported details',`${source}${warning?`<div class="notice">${esc(warning)}</div>`:''}
   <div class="segment importMode">${action('create','Start fresh',mode==='create'?'on':'')}${action('update','Update current resume',mode==='update'?'on':'')}</div>
   <p class="hint" id="mergeHelp"></p>
   <div class="reviewLabel"><h3>Choose what to import</h3>${action('toggle','Deselect all','textBtn')}</div>
   ${!blocks.length||blocks.length===1&&blocks[0].type==='summary'?'<p class="notice">Few section headings were detected. Use Edit source text to add headings such as Education, Skills and Projects on separate lines.</p>':''}
   <div class="reviewGroups">${details}${sections}</div>`,
   `${action('back','Choose another','textBtn')}${action('confirm','Create editable copy','btn green')}`);
  updateMode(mode);find('[data-import="confirm"]').focus({preventScroll:true});
 }
 function updateMode(mode){
  stage.mode=mode;
  for(const node of all('.importMode button')){
   const active=node.dataset.import===mode;node.classList.toggle('on',active);node.setAttribute('aria-pressed',active);
  }
  find('#mergeHelp').textContent=mode==='create'
   ?`Create a new draft with the ${currentTemplate().name} template and the selected content. Your current draft stays unchanged.`
   :`Update a copy of “${resume.title}”. Checked sections replace matching sections. Unchecked sections and missing contact fields stay as they are. Check for leftover example text.`;
  find('[data-import="confirm"]').textContent=mode==='create'?'Create editable copy':'Save updated copy';
 }
 function updateSelection(){
  const selected=all('input[type=checkbox]:checked').length,total=all('input[type=checkbox]').length;
  find('[data-import="toggle"]').textContent=selected===total?'Deselect all':'Select all';
  find('[data-import="confirm"]').disabled=!selected;
  for(const block of all('.reviewGroup'))block.classList.toggle('omitted',!block.querySelector('input[type=checkbox]').checked);
 }
 function apply(){
  const p={links:[]};
  if(find('[name=contact]').checked){
   for(const [key] of controls)p[key]=clean(find(`[name="${key}"]`).value);
   p.links=find('[name=links]').value.split(/[\n,]+/).map(clean).filter(Boolean);
  }
  const sections=[];
  for(const block of all('[data-block]')){
   if(!block.querySelector('input[type=checkbox]').checked)continue;
   const type=block.querySelector('[name=type]').value,heading=clean(block.querySelector('[name=heading]').value);
   const lines=block.querySelector('[name=lines]').value.split('\n').map(clean).filter(Boolean);
   if(!lines.length)continue;
   sections.push(ResumeImport.mapSection({type,heading,lines}));
  }
  if(!sections.length&&!p.links.length&&!controls.some(([key])=>p[key]))return error('Select at least one section or enter your personal details.');
  const next=ResumeImport.merge(resume,p,sections,stage.mode);
  const update=stage.mode==='update';
  win.close();loadResume(next,true);
  notify(update?'Updated copy saved. Review the imported sections.':'Resume imported. Check each section before downloading.');
 }
 win.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-import]');if(!trigger)return;
  const act=trigger.dataset.import;
  switch(act){
   case 'cancel':win.close();break;
   case 'browse':find('#oldResumeFile').click();break;
   case 'upload':case 'paste':{
    serial++;const paste=act==='paste';
    error('');find('#pastePane').hidden=!paste;find('#uploadPane').hidden=paste;
    find('.privateNote').hidden=paste;find('.parseAction').hidden=!paste;
    find('.reading').hidden=true;find('.dropZone').disabled=false;
    for(const el of all('.method button'))el.classList.toggle('on',el===trigger);
    if(paste)find('#pasteResume').focus();else find('.dropZone').focus();break;
   }
   case 'parse':try{
    const text=find('#pasteResume').value;
    if(!text.trim())return error('Paste your resume text first.');
    review(text);
   }catch(e){error(e.message)}break;
   case 'back':start();break;
   case 'editRaw':start(true,stage.text);break;
   case 'create':case 'update':updateMode(act);break;
   case 'confirm':apply();break;
   case 'expand':{
    const group=trigger.closest('.reviewGroup'),fields=group.querySelector('.groupFields'),snippet=group.querySelector('.blockSnippet');
    fields.hidden=!fields.hidden;if(snippet)snippet.hidden=!fields.hidden;
    trigger.setAttribute('aria-expanded',String(!fields.hidden));trigger.innerHTML=icon(fields.hidden?'ChevronDown':'ChevronUp');break;
   }
   case 'toggle':{
    const boxes=all('input[type=checkbox]'),allChecked=boxes.every(b=>b.checked);
    boxes.forEach(b=>b.checked=!allChecked);updateSelection();break;
   }
  }
 });
 win.addEventListener('change',e=>{
  if(e.target.id==='oldResumeFile'){const file=e.target.files[0];e.target.value='';load(file)}
  if(e.target.type==='checkbox')updateSelection();
 });
 win.addEventListener('input',e=>{
  if(e.target.name==='lines')e.target.closest('.reviewGroup').querySelector('.blockSnippet').textContent=e.target.value;
  if(e.target.name==='heading')e.target.closest('.reviewGroup').querySelector('.pickLine span').textContent=e.target.value;
 });
 for(const name of ['dragenter','dragover','dragleave','drop'])win.addEventListener(name,e=>{
  e.preventDefault();
  const zone=find('.dropZone');if(!zone||find('#uploadPane').hidden||zone.disabled)return;
  zone.classList.toggle('dragging',name==='dragover'||name==='dragenter');
  if(name==='drop')load(e.dataTransfer.files[0]);
 });
 win.addEventListener('close',()=>{serial++;stage=null;win.replaceChildren()});
 return {start};
})();
