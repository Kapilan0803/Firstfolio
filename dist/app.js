
'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const icon=(name,cl='')=>`<svg class="icon ${cl}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||''}</svg>`;
const cmd=(act,label,ic,cls='textBtn',attrs='')=>`<button type="button" class="${cls}" data-act="${act}" ${attrs}>${ic?icon(ic):''}${label}</button>`;
const tool=(act,name,label,cls='',disabled=false)=>cmd(act,'',name,'iconBtn '+cls,`title="${esc(label)}" aria-label="${esc(label)}" ${disabled?'disabled':''}`);
const choice=(act,ic,title,desc='')=>cmd(act,`<span>${esc(title)}${desc?`<small>${esc(desc)}</small>`:''}</span>`,ic,'choice');
const key='firstfolio-local-v1';
let db;
try{db=JSON.parse(localStorage.getItem(key))}catch{}
if(!db?.docs?.length){const sample=newResume(true);db={current:sample.id,docs:[sample]}}
let resume=db.docs.find(r=>r.id===db.current)||db.docs[0],view='edit',open='personal',reordering=false,filter='All',full=false,zoom=null;
let report,doc,undo=[],redo=[],lastInput='',lastTime=0,toastTimeout,dragged;
const pane=$('#pane'),panel=$('#panel'),modal=$('#modal'),preview=$('#preview'),downloadMenu=$('#downloadMenu'),mobile=window.matchMedia('(max-width:830px)');
const setText=(s,t)=>{const el=$(s);if(el)el.textContent=t};
const currentTemplate=()=>templates[resume.style.template];
const currentSec=id=>resume.sections.find(s=>s.id===id);
const styleNode=document.createElement('style');
const localFont={calibri:'local("Calibri"),local("Calibri Regular"),',calibriB:'local("Calibri Bold"),local("Calibri-Bold"),'};
styleNode.textContent=Object.entries(fonts).map(([k,f])=>`@font-face{font-family:ff${k};src:${localFont[k]||''}url(data:font/ttf;base64,${f.data}) format('truetype');font-display:swap}`).join('');
document.head.append(styleNode);
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
$('#download').setAttribute('aria-label','Download resume');
function notify(text){
 clearTimeout(toastTimeout);setText('#toast',text);$('#toast').hidden=false;
 toastTimeout=setTimeout(()=>$('#toast').hidden=true,3400);
}
function save(){
 db.current=resume.id;
 try{localStorage.setItem(key,JSON.stringify(db));$('#saveState').innerHTML=icon('CloudCheck')+'Saved locally'}
 catch{$('#saveState').textContent='Unsaved';notify('Browser storage unavailable. Download a backup to keep your changes.')}
}
function header(){
 $('#title').innerHTML=`<span>${esc(resume.title)}</span>${icon('PencilLine')}`;
 $('#history').innerHTML=tool('undo','Undo2','Undo','',!undo.length)+tool('redo','Redo2','Redo','',!redo.length);
 $('#templateButton').innerHTML=icon('LayoutTemplate')+esc(currentTemplate().name)+icon('ChevronDown');
}
function checkpoint(path=''){
 if(!path||path!==lastInput||Date.now()-lastTime>1100){undo.push(clone(resume));if(undo.length>60)undo.shift()}
 lastInput=path;lastTime=Date.now();redo=[];resume.updated=Date.now();
}
function refresh(redraw=true){
 doc=layout(resume);report=assess(resume,doc.pages.length,doc.bodySize);
 header();drawPreview();save();
 if(redraw)renderPanel();else{
  showFit();
  $$('.gauge').forEach(el=>el.outerHTML=gauge());
  if(view==='ats')updateChecks();
 }
}
function change(fn,redraw=true){checkpoint();fn();refresh(redraw)}
function traverse(from,to){
 if(!from.length)return;
 to.push(clone(resume));lastInput='';
 const next=from.pop();db.docs[db.docs.indexOf(resume)]=next;resume=next;
 refresh();
}
function loadResume(r,add=false){
 if(add)db.docs.unshift(r);
 resume=r;open='personal';reordering=false;full=false;zoom=null;undo=[];redo=[];lastInput='';
 view='edit';pane.scrollTop=0;$('#scrollPreview').scrollTop=0;refresh();navigation();
}
function navItem(id,label,ic,cls=''){
 const selected=id==='preview'?full:!full&&view===id;
 return cmd(id,`<span>${label}</span>`,ic,'navBtn '+cls+(selected?' active':''),selected?'aria-current="page"':'');
}
function navigation(){
 document.body.classList.toggle('full',full);
 $('#navigation').innerHTML=navItem('edit','Editor','SquarePen')+navItem('templates','Templates','LayoutTemplate')+navItem('design','Design','Palette')+navItem('ats','ATS check','ScanLine')+navItem('preview','Preview','Eye','navMobile')+'<div class="navSpace"></div>'+navItem('resumes','Resumes','FolderOpen','navBottom')+navItem('help','Help','CircleQuestionMark','navBottom')+navItem('more','More','Ellipsis','navMobile');
 $('#expand').innerHTML=icon(full?'Minimize':'Maximize');
 $('#expand').title=full?'Close full preview':'Full preview';
 $('#expand').setAttribute('aria-label',$('#expand').title);
 fit();
}
function go(id){
 full=id==='preview';reordering=false;
 if(!full){view=id;renderPanel();pane.scrollTop=0}
 navigation();
}
function fit(){
 if(!doc||!preview.clientWidth)return;
 const available=preview.clientWidth,base=doc.W*96/72;
 const width=Math.min(full?835:750,available-(available<580?28:Math.min(110,available*.12)));
 const scale=zoom??width/base;
 preview.style.setProperty('--doc-width',width+'px');
 preview.style.setProperty('--actual',base*scale+'px');
 setText('#zoom',Math.round(scale*100)+'%');
}
function drawPreview(){
 const empty=!doc.pages[0].length;
 $('#sheets').innerHTML=doc.pages.map((p,n)=>`<div class="page">${toSVG(doc,n)}${empty?`<div class="placeholder">${icon('FilePenLine')}<h2>Your resume preview</h2><p>Enter your details in the editor to get started.</p>${cmd('edit','Open editor','','btn')}</div>`:''}</div>`+(doc.pages.length>1?`<div class="pageLabel">Page ${n+1} of ${doc.pages.length}</div>`:'')).join('');
 fit();
}
new ResizeObserver(fit).observe(preview);
mobile.addEventListener('change',()=>{zoom=null;navigation()});
function gauge(){
 return `<span class="gauge" aria-label="${report.score} out of 100"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="35" fill="#f7fffb" stroke="#bce9d8" stroke-width="6"/><circle cx="40" cy="40" r="35" fill="none" stroke="#099a6d" stroke-width="6" pathLength="100" stroke-dasharray="${report.score} 100" stroke-linecap="${report.score?'round':'butt'}"/></svg><b>${report.score}</b></span>`;
}
function scoreCard(detail=false){
 const tag=detail?'div':'button';
 return `<${tag} class="atsCard" ${detail?'':'data-act="ats" title="Open the estimated ATS readiness report"'}>${gauge()}<span class="atsText"><strong>ATS score${detail?'':' '+icon('Info')}</strong><span class="small">${detail?'Target 90 / 100':'View report '+icon('ChevronRight')}</span></span></${tag}>`;
}
const heading=(label,extra='',top=true)=>`<div class="heading ${top?'top':''}"><h1>${label}</h1>${extra}</div>`;
function field(label,path,value='',placeholder='',wide=false,rows=0,type='text'){
 const attrs=`data-bind="${path}" placeholder="${esc(placeholder)}" maxlength="${rows?6000:200}"`;
 return `<label class="field ${wide?'wide':''}">${label}${rows?`<textarea rows="${rows}" ${attrs}>${esc(value)}</textarea>`:`<input type="${type}" value="${esc(value)}" ${attrs}>`}</label>`;
}
function personalForm(){
 const p=resume.personal;
 return `<div class="twoCol">${[['Full name','name','Your full name'],['Job title','role','Target role'],['Email address','email','you@example.com','email'],['Phone number','phone','+91 98765 43210','tel'],['Location','location','City, Country'],['LinkedIn','linkedin','linkedin.com/in/name','url']].map(([label,k,ph,type])=>field(label,'personal.'+k,p[k],ph,false,0,type)).join('')}</div>
 <div class="links">${p.links.map((v,i)=>`<div class="inline linkRow">${field('Portfolio or profile URL','personal.links.'+i,v,'github.com/username',false,0,'url')}${tool('unlink:'+i,'Trash2','Remove link','danger')}</div>`).join('')}
 ${cmd('link','Add link','Plus')}</div>`;
}
function entryForm(sec,si,it,i){
 const pref=`sections.${si}.items.${i}.`,type=sec.type;
 const names={education:'Education',projects:'Project',experience:'Internship',skills:'Skill group',certifications:'Certification',achievements:'Achievement',volunteering:'Activity'};
 const f=(k,label,placeholder,wide=false,rows=0)=>field(label,pref+k,it[k],placeholder,wide,rows);
 let form='';
 if(names[type]){
  form+=`<div class="miniHeader"><span>${names[type]} ${i+1}</span><div class="entryActions">${sec.items.length>1?tool(`itemup:${si}:${i}`,'ChevronUp','Move up','tinyBtn',!i)+tool(`itemdown:${si}:${i}`,'ChevronDown','Move down','tinyBtn',i===sec.items.length-1):''}${tool(`dropitem:${si}:${i}`,'Trash2','Remove entry','tinyBtn danger')}</div></div>`;
 }
 switch(type){
 case 'skills':form+=f('title','Group name','Programming languages',true)+f('detail','Skills','Java, Python, SQL',true,2);break;
 case 'summary':form+=f('detail','Summary','Recent graduate in ...',true,6);break;
 case 'education':form+=f('title','Degree or qualification','B.Tech in Computer Science',true)+f('sub','School or college','College name, city',true)+f('date','Dates','2022 – 2026')+f('detail','Grade or details','CGPA, percentage');break;
 case 'projects':form+=f('title','Project name','Placement portal',true)+f('sub','Tools used','Java, React')+f('date','Dates','2025')+f('url','Project link (optional)','github.com/...',true)+f('detail','Contributions · one bullet per line','Built ...\nTested ...',true,5);break;
 case 'experience':case 'volunteering':form+=f('title','Role','Your role',true)+f('sub','Organization','Name, city')+f('date','Dates','Jun – Aug 2025')+f('detail','Contributions · one bullet per line','Developed ...\nImproved ...',true,5);break;
 case 'certifications':case 'achievements':form+=f('title','Title','Name of credential or award',true)+f('sub','Organization','Issued by')+f('date','Date','2026')+f('url','Link (optional)','https://...',true);break;
 default:form+=f('detail','Details','Add your details here',true,4);
 }
 return `<div class="entry">${form}</div>`;
}
function sectionCard(sec,si){
 const personal=si<0,id=personal?'personal':sec.id,opened=id===open;
 const [label,ic,tip]=personal?['Personal details','UserRound','']:sectionTypes[sec.type];
 const title=sec?.heading||label,hidden=!personal&&!sec.visible;
 if(reordering&&!personal)return `<div class="card drag" draggable="true" data-drag="${si}">${icon('GripVertical')}<span>${esc(title)}</span><div class="entryActions">${tool('up:'+si,'ChevronUp','Move up','',!si)}${tool('down:'+si,'ChevronDown','Move down','',si===resume.sections.length-1)}</div></div>`;
 let inner='';
 if(opened&&!reordering){
  if(personal)inner=personalForm();
  else{
   const multi=!['summary','custom','languages','coursework'].includes(sec.type);
   inner=`${hidden?'<div class="notice">This section is hidden from your resume.</div>':''}<p class="hint">${tip}</p>${currentTemplate().side?`<div class="segment columnChoice" aria-label="Section placement">${cmd('place:'+si+':main','Main column','',!inSidebar(sec)?'on':'',`aria-pressed="${!inSidebar(sec)}"`)}${cmd('place:'+si+':side','Sidebar','',inSidebar(sec)?'on':'',`aria-pressed="${inSidebar(sec)}"`)}</div>`:''}<div style="margin-top:12px">${field('Section title',`sections.${si}.heading`,sec.heading,label,true)}</div>`+sec.items.map((it,i)=>entryForm(sec,si,it,i)).join('')+
    (multi?cmd('additem:'+si,'Add entry','Plus','textBtn extra'):'')+
    `<div class="cardFoot">${cmd('hide:'+si,hidden?'Show section':'Hide section',hidden?'Eye':'EyeOff')}${tool('remove:'+si,'Trash2','Remove section','danger tinyBtn')}</div>`;
  }
 }
 return `<div class="card ${inner?'open':''} ${hidden?'hiddenSec':''}" id="sec-${id}"><button class="cardHead" data-act="open:${id}" aria-expanded="${!!inner}" ${reordering?'disabled':''}><span class="secIcon">${icon(ic)}</span><span class="label">${esc(title)}</span>${hidden?'<span class="tag">Hidden</span>':''}${icon(inner?'ChevronUp':'ChevronDown','end')}</button>${inner?`<div class="cardBody">${inner}</div>`:''}</div>`;
}
function editor(){
 return scoreCard()+'<div class="notice" id="editFit" hidden></div>'+heading('Resume sections',cmd('reorder',reordering?'Done':'Reorder',reordering?'Check':'ArrowUpDown',reordering?'textBtn':'reorder'),false)+
 (reordering?'<p class="intro">Drag a section or use the chevrons to change its position. Personal details stay at the top.</p>':'')+
 `<div class="cards">${reordering?'':sectionCard(null,-1)}${resume.sections.map(sectionCard).join('')}${reordering?'':cmd('addsec','Add section','Plus','sectionAdd')}</div>`;
}
const miniatures=new Map();
const latest=t=>t.index>=32;
const designNames=['Double column','Blue sidebar','Left sidebar','Timeline','Ivy League','Creative','Split timeline','Modern','Dark sidebar','Traditional','Compact','Classic timeline'];
function thumbnail(t){
 if(!miniatures.has(t.index)){
  const example=newResume(true);example.style.template=t.index;
  miniatures.set(t.index,toSVG(layout(example),0,true));
 }
 return miniatures.get(t.index);
}
function gallery(){
 const show=t=>filter==='All'||t.group===filter||(filter==='New'&&latest(t))||(filter==='Two column'&&t.side)||(filter==='Single column'&&!t.side);
 const choices=templates.filter(show).sort((a,b)=>Number(latest(b))-Number(latest(a)));
 const hint=currentTemplate().side?'Move sections between columns in Editor. Download a single-column PDF for application forms.':filter==='New'?'Explore 12 Firstfolio layouts inspired by the Enhancv gallery. Choose one to preview your content.':'Try a new design with your details. Your content and font choice stay in place.';
 return heading('Templates',`<span class="tag">${choices.length===templates.length?'':choices.length+' of '}${templates.length} designs</span>`)+`<p class="intro templateNote">${hint}</p>`+
 `<div class="selectGroup">${['All','New','Two column','Sidebar','Timeline','Single column','Compact','Classic','Modern','Minimal','Academic'].map(v=>cmd('filter:'+v,v,'','chip '+(v===filter?'on':''),`aria-pressed="${v===filter}"`)).join('')}</div><div class="gallery">`+
 choices.map(t=>{
  const selected=t.index===resume.style.template;
  return `<button data-act="template:${t.index}" class="thumb ${selected?'selected':''}" aria-label="${t.name} template" aria-pressed="${selected}"><span class="frame">${thumbnail(t)}${latest(t)?'<span class="newTag">New</span>':''}${selected?`<span class="checked">${icon('Check')}</span>`:''}</span><span class="row">${t.name}<span class="small">${designNames[t.index-32]||t.group}</span></span></button>`;
 }).join('')+'</div>';
}
function design(){
 const s=resume.style,color=s.color||currentTemplate().color;
 const range=(name,k,min,max,step,unit)=>`<label class="field"><span class="row">${name}<output id="out-${k}">${s[k]}${unit}</output></span><input type="range" data-bind="style.${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}" data-unit="${unit}"></label>`;
 const colors=[...new Set([currentTemplate().color,'#202328','#194d77','#146343','#5d397c','#8a3753','#874522','#316164'])];
 return heading('Design',cmd('resetstyle','Reset','RotateCcw'))+`<div class="box fitBox"><h3>${icon('FileText')} One-page fit</h3><strong id="count"></strong><p id="fitDetail" class="hint"></p></div>
 <div class="box"><h3>Typography</h3><label class="field">Font family<select data-bind="style.font">${[['','Template default'],['calibri','Calibri'],['sans','Lato'],['serif','Lora'],['plex','IBM Plex Sans']].map(([v,name])=>`<option value="${v}" ${v===s.font?'selected':''}>${name}</option>`).join('')}</select></label>
 <p class="hint" id="calibriHint" hidden>Word uses Calibri. Preview and print use Calibri when installed, with Carlito as a fallback. Quick PDF embeds Carlito.</p>
 ${range('Body text','size',9,13,.25,' pt')}${range('Line spacing','spacing',.9,1.35,.05,'×')}</div>
 <div class="box"><h3>Accent color</h3><div class="swatches">${colors.map(c=>`<button class="swatch ${c===color?'active':''}" style="--c:${c};background:${c}" data-act="color:${c}" aria-label="Use ${c}" aria-pressed="${c===color}">${c===color?icon('Check'):''}</button>`).join('')}<label class="swatch pick">${icon('Plus')}<input type="color" data-bind="style.color" value="${color}" aria-label="Custom accent color"></label></div><div id="contrast" class="hint">${contrastText(color)}</div></div>
 <div class="box"><h3>Page setup</h3><label class="field">Paper size<span class="segment">${['A4','Letter'].map(p=>cmd('paper:'+p,p,'',s.paper===p?'on':'')).join('')}</span></label>${range('Page margins','margin',26,62,2,' pt')}</div>`;
}
function contrastText(color){
 const [r,g,b]=color.slice(1).match(/../g).map(c=>parseInt(c,16)/255).map(a=>a<=.04?a/12.92:((a+.055)/1.055)**2.4);
 return 1.05/(.05+.2126*r+.7152*g+.0722*b)<4.5?'Low contrast on white. Choose a darker accent for readability.':'Used for your name and section headings.';
}

function fittedSize(){
 return Number(doc.bodySize.toFixed(2))+' pt';
}
function showFit(){
 const button=$('#fitStatus'),warn=$('#fitWarning'),small=doc.bodySize<10;
 button.classList.toggle('smallText',small);
 button.innerHTML=icon(small?'CircleAlert':'CircleCheck')+`<span>1 page</span><span class="fitSize">· ${fittedSize()}</span>`;
 const reason=small?`Text is ${fittedSize()}. Shorten an entry or hide a less relevant section for easier reading.`:'';
 warn.hidden=!small;warn.textContent=reason;
 const inline=$('#editFit');
 if(inline){inline.hidden=!small;inline.textContent=reason}
 $('#paperStyle').textContent=`@page{size:${resume.style.paper==='Letter'?'letter':'A4'} portrait;margin:0}`;
}
function pageCount(){
 const s=resume.style;
 setText('#count',`1 page · ${s.paper} · ${fittedSize()} body text`);
 setText('#fitDetail',doc.bodySize<10?'The text is small. Remove less relevant details to make it larger.':doc.adjusted?`Spacing and margins adjusted to fit. Your original settings return when space allows.`:'Your content fits at your chosen size. Spacing and type size will adjust as you add details.');
 $('#calibriHint').hidden=!doc.calibri;
}
function preparePrint(){
 $('#printPage').innerHTML=toSVG(doc,0);
}
window.addEventListener('beforeprint',preparePrint);
window.addEventListener('afterprint',()=>$('#printPage').replaceChildren());
async function printResume(){
 if(!doc.pages[0].length){notify('Add your details before printing.');return}
 preparePrint();
 if(doc.calibri)await Promise.allSettled(['ffcalibri','ffcalibriB'].map(f=>document.fonts.load('12pt '+f)));
 await document.fonts.ready;
 window.print();
}

function atsPanel(){
 return heading('ATS check')+scoreCard(true)+`<p class="intro" style="margin:16px 0">This is a local readiness estimate. Employers use different screening systems, so a 90+ score here cannot guarantee a match or an interview.</p>${doc.dual?'<p class="notice">Some readers mix up columns. Choose Single-column PDF from Download to keep sections in editor order.</p>':''}
 <div class="box"><h3>Match a job description</h3>${field('Job description','job',resume.job,'Paste the skills and requirements from the job posting…',true,5)}
 <div id="keywords"></div></div><div class="box" id="checks"></div>`;
}
function updateChecks(){
 const m=report.match,score=report.checks.filter(c=>c.pass).length;
 $('#keywords').innerHTML=m.terms.length?`<div class="row" style="margin-top:12px"><h3 style="margin:0">${m.found.length} of ${m.terms.length} terms matched</h3>${cmd('clearjob','Clear')}</div><div class="matchTerms">${[...m.found,...m.missing].map(w=>`<span class="term ${m.found.includes(w)?'good':''}">${m.found.includes(w)?'✓ ':''}${esc(w)}</span>`).join('')}</div>
 <p class="hint extra">Green terms appear in your resume. Add missing terms only when they describe your actual skills. The keyword score is proportional to matches across up to 24 terms, rounded down. Matching 60% passes this check.</p>`:
 '<p class="hint extra">Use at least three specific terms. Job matching contributes 8 points. The other checks contribute 92.</p>';
 $('#checks').innerHTML=`<h3>Checklist · ${score} of ${report.checks.length} passed</h3>`+[...report.checks].sort((a,b)=>a.pass-b.pass).map(c=>`<div class="checkItem ${c.pass?'':'issue'}">${icon(c.pass?'CircleCheck':'CircleAlert')}<div class="flex"><div class="row"><b>${c.name}</b><small>${c.earned}/${c.points}</small></div>${!c.pass?`<p class="hint">${c.hint}</p>`+cmd('fix:'+c.target,c.target==='job'?'Add job description':'Review',''):""}</div></div>`).join('');
}
function resumeList(){
 return heading('My resumes',cmd('new','New resume','Plus'))+`<p class="intro">These drafts are saved in this browser. Download an editable backup before clearing site data or changing devices.</p>`+
 db.docs.map(r=>`<div class="docRow ${r===resume?'active':''}"><button class="flex" data-act="load:${r.id}"><span>${esc(r.title)}<span class="small">${esc(r.personal.name||'Blank resume')} · ${templates[r.style.template].name}</span></span></button>${tool('backup:'+r.id,'FileDown','Download backup')}${tool('duplicate:'+r.id,'Copy','Duplicate')}${tool('delete:'+r.id,'Trash2','Delete','danger')}</div>`).join('')+'<div class="inline importActions">'+cmd('old','Import old resume','FileUp','btn green')+cmd('import','Import backup','FileJson','btn')+'</div>';
}
function renderPanel(){
 panel.innerHTML=({edit:editor,templates:gallery,design,ats:atsPanel,resumes:resumeList})[view]();
 if(view==='ats')updateChecks();
 if(view==='design')pageCount();
 showFit();
}


function dialog(title,body){
 modal.innerHTML=`<div class="dialogHead"><h2 id="dialogTitle">${esc(title)}</h2>${tool('close','X','Close')}</div>`+body;
 if(!modal.open)modal.showModal();
}
function help(){
 dialog('Using Firstfolio',`<div class="helpBlock"><strong>Start with your own details</strong>Both example resumes use fictional details. Choose New resume to start fresh, or replace every example before applying.</div>
 <div class="helpBlock"><strong>Use an old resume</strong>Choose Import resume and upload a PDF, DOCX or TXT file, or paste the text. Review the detected details. Start fresh or update selected sections in a copy of this draft. Your file stays on this device.</div>
 <div class="helpBlock"><strong>Build a resume without work experience</strong>Use college projects, volunteering, coursework or activities. Select a section on the page to edit it. Empty sections stay out of your exports.</div>
 <div class="helpBlock"><strong>Try a new layout</strong>Open Templates and choose New. With two columns, open a section in Editor to move it between the sidebar and main column. If either column is empty, the other expands across the page. For a job portal, try the single-column PDF option.</div>
 <div class="helpBlock"><strong>Keep it on one page</strong>Spacing and font size adjust automatically. If the text falls below 10 pt, shorten a long entry or hide a section. Select Calibri under Design.</div>
 <div class="helpBlock"><strong>Check your application</strong>Paste a job description into ATS check for a local keyword comparison. Review the content yourself before submitting.</div>
 <div class="helpBlock"><strong>Keep a copy</strong>Drafts stay in this browser. Export a backup from Resumes to continue on another device. A Word file uses a simplified layout.</div>
 ${location.protocol==='file:'?'':`<div class="helpBlock"><strong>Run the project on your computer</strong>Extract the ZIP and open index.html in your browser. The ZIP includes both fictional examples. Your drafts stay in this browser.</div>
 <a class="textBtn" href="Firstfolio-Source.zip" download>Download project ZIP</a>`} `);
}
function newDialog(){
 dialog('New resume','<p class="intro">Your current resume will stay in My resumes.</p><div class="choices">'+choice('old','FileUp','Import old resume','Upload PDF, DOCX or TXT, or paste your resume.')+choice('blank','FilePlus2','Start blank','Fill in your own details from scratch.')+choice('sample','FileText','Software engineer example','Projects, skills and a summer internship.')+choice('analyst','ChartNoAxesColumn','Data analyst example','College projects and coursework without an internship.')+choice('duplicate:'+resume.id,'Copy','Copy current resume','Make a version for another role.')+choice('import','FileUp','Import backup','Restore a Firstfolio JSON file.')+'</div>');
}
function confirmBox(label,description,act,text='Remove'){
 dialog(label,`<p class="intro">${esc(description)}</p><div class="dialogActions">${cmd('close','Cancel','','btn')}${cmd(act,text,'','btn danger')}</div>`);
}
function downloadFile(data,type,filename){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function filename(name){return clean(name).replace(/[^\p{L}\p{N}._-]+/gu,'-').slice(0,85)||'resume'}
function backup(r){downloadFile(JSON.stringify({format:'firstfolio-1',resume:r},null,2),'application/json',filename(r.title)+'.json')}
function exportResume(type){
 if(!doc.pages[0].length){notify('Add your details before downloading.');return}
 const linear=type==='linear',pdf=linear?layout(linearResume(resume)):doc;
 const name=filename(resume.personal.name||resume.title)+(linear?'-Single-Column.pdf':'-Resume.'+type);
 if((type==='pdf'||linear)&&pdf.missing.length){
  dialog('Some characters need another font',`<p class="intro">The PDF fonts cannot display ${esc(pdf.missing.slice(0,10).join(' '))}. Choose Word or plain text to keep these characters, or edit the text before exporting a PDF.</p><div class="choices">${choice('export:docx','FileText','Word document')+choice('export:txt','FileType','Plain text')}</div>`);return;
 }
 try{
  if(type==='pdf'||linear)downloadFile(pdfBytes(pdf),'application/pdf',name);
  if(type==='docx')downloadFile(docxBytes(resume,doc),'application/vnd.openxmlformats-officedocument.wordprocessingml.document',name);
  if(type==='txt')downloadFile(plainText(resume),'text/plain;charset=utf-8',name);
  notify(linear?'Your single-column PDF is ready.':'Your '+type.toUpperCase()+' file is ready.');
 }catch(e){console.error(e);notify('Unable to export this file. Try the plain text format.')}
}
function showDownloads(show){
 downloadMenu.hidden=!show;$('#download').setAttribute('aria-expanded',String(show));
 if(show)downloadMenu.innerHTML=(doc.bodySize<10?`<p class="notice">Your text fits at ${fittedSize()}. Shorten the resume for a larger font.</p>`:'')+
 (doc.calibri?choice('print','FileDown','Print or save as PDF','Uses Calibri when installed on this device'):'')+
 choice('export:pdf','FileDown',doc.calibri?'Quick PDF':'PDF document',doc.calibri?'1 page · Carlito embedded':'1 page · selectable text')+
 (currentTemplate().side?choice('export:linear','FileText','Single-column PDF','Simpler reading order for application forms'):'')+
 choice('export:docx','FileText','Word document',currentTemplate().side?'Editable DOCX · single column':doc.calibri?'Editable DOCX · Calibri':'Editable DOCX · simplified formatting')+choice('export:txt','FileType','Plain text','Review the resume in reading order')+choice('backup:'+resume.id,'FileJson','Editable backup','Use this JSON file to restore a draft');
}
function move(arr,i,j){if(i>=0&&j>=0&&i<arr.length&&j<arr.length)arr.splice(j,0,arr.splice(i,1)[0])}
function focusSection(id){
 open=id;go('edit');scrollSection(id);
}
function scrollSection(id){
 const card=document.getElementById('sec-'+id);
 if(!card)return;
 const a=card.getBoundingClientRect(),b=pane.getBoundingClientRect();
 if(a.bottom>b.bottom||a.top<b.top)pane.scrollTop+=a.top-b.top-18;
}
function addSection(t){
 const s=makeSection(t);
 view='edit';reordering=false;full=false;
 change(()=>{resume.sections.push(s);open=s.id});navigation();scrollSection(s.id);
}
function fix(target){
 if(target==='job'){const field=$('[data-bind="job"]');field.focus();field.scrollIntoView({block:'center'});return}
 if(target==='design')return go('design');
 if(target==='personal')return focusSection('personal');
 const sec=resume.sections.find(s=>s.type===target);
 if(!sec)addSection(target);else focusSection(sec.id);
}
function handle(action){
 const [act,v,u]=action.split(':'),i=Number(v),j=Number(u),sec=resume.sections[i],found=db.docs.find(r=>r.id===v);
 if(act!=='downloads')showDownloads(false);
 if(modal.open&&act!=='renameSave')modal.close();
 switch(act){
 case 'edit':case 'templates':case 'design':case 'ats':case 'resumes':case 'preview':go(act);break;
 case 'more':dialog('More',`<div class="choices">${choice('old','FileUp','Import old resume')}${choice('new','Plus','New resume')}${choice('resumes','FolderOpen','My resumes')}${choice('help','CircleQuestionMark','Help and project files')}</div>`);break;
 case 'old':OldResume.start();break;
 case 'new':newDialog();break;
 case 'help':help();break;
 case 'analyst':loadResume(analystExample(),true);break;
 case 'blank':case 'sample':loadResume(newResume(act==='sample'),true);break;
 case 'load':if(found)loadResume(found);break;
 case 'duplicate':if(found){const copy=clone(found);copy.id=uid();copy.updated=Date.now();copy.title=copy.title.slice(0,69)+' (copy)';loadResume(copy,true)}break;
 case 'delete':if(found)confirmBox('Delete resume?',`“${found.title}” will be removed from this browser. This cannot be undone.`,'confirmdelete:'+v,'Delete');break;
 case 'confirmdelete':
  if(!found)break;
  db.docs=db.docs.filter(r=>r!==found);
  if(!db.docs.length)db.docs=[newResume()];
  if(found===resume)loadResume(db.docs[0]);
  save();go('resumes');break;
 case 'undo':traverse(undo,redo);break;
 case 'redo':traverse(redo,undo);break;
 case 'rename':
  dialog('Rename resume',`<form id="renameForm"><label class="field">Resume name<input value="${esc(resume.title)}" required id="newTitle" maxlength="80"></label><div class="dialogActions">${cmd('close','Cancel','','btn')}<button type="submit" class="btn green">Save name</button></div></form>`);
  $('#newTitle').select();break;
 case 'open':open=open===v?'':v;renderPanel();if(open)scrollSection(open);break;
 case 'reorder':reordering=!reordering;renderPanel();break;
 case 'up':case 'down':change(()=>move(resume.sections,i,act==='up'?i-1:i+1));break;
 case 'link':change(()=>resume.personal.links.push(''));$$('.linkRow input').at(-1)?.focus();break;
 case 'unlink':change(()=>resume.personal.links.splice(i,1));break;
 case 'itemup':case 'itemdown':change(()=>move(sec.items,j,act==='itemup'?j-1:j+1));break;
 case 'dropitem':change(()=>sec.items.splice(j,1));notify('Entry removed. Use Undo to restore it.');break;
 case 'additem':change(()=>sec.items.push({}));$$('.entry').at(-1)?.querySelector('input,textarea')?.focus();break;
 case 'place':change(()=>sec.sidebar=u==='side');break;
 case 'hide':change(()=>sec.visible=!sec.visible);break;
 case 'addsec':dialog('Add a section',`<div class="choices split">${Object.entries(sectionTypes).map(([k,[label,ic]])=>choice('insert:'+k,ic,label)).join('')}</div>`);break;
 case 'insert':addSection(v);break;
 case 'remove':confirmBox('Remove section?',`Remove “${sec.heading}” and its entries? You can also hide the section to keep it for later.`,'confirmremove:'+v);break;
 case 'confirmremove':change(()=>{resume.sections.splice(i,1);open=''});break;
 case 'filter':filter=v;renderPanel();break;
 case 'template':change(()=>{Object.assign(resume.style,{template:i,color:''})});notify(currentTemplate().name+' template selected');break;
 case 'resetstyle':change(()=>resume.style={...defaultStyle(),template:resume.style.template});break;
 case 'paper':change(()=>resume.style.paper=v);break;
 case 'color':change(()=>resume.style.color=v);break;
 case 'clearjob':change(()=>resume.job='');break;
 case 'fix':fix(v);break;
 case 'fit':zoom=null;fit();break;
 case 'bigger':case 'smaller':{
  const scale=zoom??parseFloat(preview.style.getPropertyValue('--actual'))/(doc.W*96/72);
  zoom=Math.max(.3,Math.min(1.75,Math.round((scale+(act==='bigger'?.1:-.1))*100)/100));
  fit();break;
 }
 case 'expand':zoom=null;full=!full;navigation();break;
 case 'downloads':showDownloads(downloadMenu.hidden);break;
 case 'export':exportResume(v);break;
 case 'print':printResume();break;
 case 'backup':if(found)backup(found);break;
 case 'import':$('#file').click();break;
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-act]');
 if(button&&!button.disabled){handle(button.dataset.act);return}
 if(!e.target.closest('.anchor'))showDownloads(false);
 if(e.target===modal){const box=modal.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close()}
 const part=e.target.closest('.page [data-section]');
 if(part&&window.getSelection().isCollapsed)focusSection(part.dataset.section);
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='renameForm'){const title=clean($('#newTitle').value);if(!title)return;modal.close();change(()=>resume.title=title)}
});
document.addEventListener('keydown',e=>{
 if(modal.open||$('#resumeImport').open)return;
 if(e.key==='Escape'){if(!downloadMenu.hidden)showDownloads(false);else if(full)handle('expand');else if(reordering)handle('reorder')}
 if(e.target.matches('input,textarea,select'))return;
 if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();handle(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo')}
});
panel.addEventListener('input',e=>{
 const target=e.target,path=target.dataset.bind;if(!path)return;
 checkpoint(path);
 const parts=path.split('.'),prop=parts.pop(),obj=parts.reduce((o,k)=>o[k],resume);
 obj[prop]=target.type==='range'?Number(target.value):target.value;
 if(prop==='heading')target.closest('.card').querySelector('.label').textContent=obj[prop]||sectionTypes[obj.type][0];
 if(target.type==='range')setText('#out-'+prop,target.value+target.dataset.unit);
 if(target.type==='color'){setText('#contrast',contrastText(target.value));$$('.swatch.active').forEach(el=>{el.classList.remove('active');el.innerHTML=''})}
 refresh(false);if(view==='design')pageCount();
});
panel.addEventListener('change',e=>{if(e.target.type==='color')renderPanel()});
panel.addEventListener('dragstart',e=>{const row=e.target.closest('[data-drag]');if(row){dragged=Number(row.dataset.drag);e.dataTransfer.setData('text/plain',String(dragged));e.dataTransfer.effectAllowed='move'}});
panel.addEventListener('dragover',e=>{const row=e.target.closest('[data-drag]');if(row&&dragged!==undefined){e.preventDefault();row.classList.add('over')}});
panel.addEventListener('dragleave',e=>e.target.closest('[data-drag]')?.classList.remove('over'));
panel.addEventListener('dragend',()=>{dragged=undefined;$$('.over').forEach(n=>n.classList.remove('over'))});
panel.addEventListener('drop',e=>{
 const row=e.target.closest('[data-drag]');if(!row||dragged===undefined)return;
 e.preventDefault();change(()=>move(resume.sections,dragged,Number(row.dataset.drag)));dragged=undefined;
});
// Only import known fields. Never copy IDs, markup, or arbitrary style values into the editor.
function restore(data){
 if(data?.format!=='firstfolio-1'||!data.resume?.personal||!Array.isArray(data.resume.sections))throw Error();
 const src=data.resume,out=newResume(),s=src.style||{},str=(x,max=200)=>typeof x==='string'?x.slice(0,max):'';
 out.title=str(src.title,80)||'Imported resume';out.job=str(src.job,6000);
 for(const k of ['name','email','phone','role','location','linkedin'])out.personal[k]=str(src.personal[k]);
 out.personal.links=Array.isArray(src.personal.links)?src.personal.links.slice(0,40).map(x=>str(x)):[];
 for(const [k,min,max] of [['size',9,13],['spacing',.9,1.35],['margin',26,62],['template',0,templates.length-1]]){
  if(typeof s[k]==='number'&&s[k]>=min&&s[k]<=max&&(k!=='template'||Number.isInteger(s[k])))out.style[k]=s[k];
 }
 if(/^#[0-9a-f]{6}$/i.test(str(s.color)))out.style.color=str(s.color);
 if(['sans','serif','plex','calibri'].includes(s.font))out.style.font=s.font;
 if(s.paper==='Letter')out.style.paper=s.paper;
 out.sections=src.sections.slice(0,80).map(x=>{
  if(!Object.hasOwn(sectionTypes,x.type)||!Array.isArray(x.items))throw Error();
  const sec=makeSection(x.type,[]);sec.heading=str(x.heading)||sec.heading;sec.visible=x.visible!==false;
  if(typeof x.sidebar==='boolean')sec.sidebar=x.sidebar;
  sec.items=x.items.slice(0,100).map(it=>Object.fromEntries(['title','sub','date','url','detail'].map(k=>[k,str(it[k],k==='detail'?6000:200)])));
  return sec;
 });
 return out;
}
$('#file').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>2000000)throw Error();
  const r=restore(JSON.parse(await file.text()));loadResume(r,true);notify('Backup imported as a new resume.');
 }catch{notify('Choose a valid Firstfolio JSON backup under 2 MB.')}
 e.target.value='';
});
refresh();navigation();
