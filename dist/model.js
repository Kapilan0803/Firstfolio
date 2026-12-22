
'use strict';
// Firstfolio's file format is intentionally simple. Each section stores ordered entries.
const sectionTypes = {
  summary:['Professional summary','AlignLeft','Summarize your degree, strongest skills and one example of your work. Aim for two or three sentences.'],
  education:['Education','GraduationCap','Start with your latest degree. Include the expected graduation year if you are still studying.'],
  skills:['Technical skills','CodeXml','Group the tools you can use and explain in an interview. Separate skills with commas.'],
  projects:['Projects','FolderKanban','Include coursework, personal or team projects. Explain your own contribution and the result.'],
  experience:['Internships','BriefcaseBusiness','Add internships, training or part-time work. Skip this section if you have no experience yet.'],
  certifications:['Certifications','Award','List relevant credentials, the issuing organization and the year you earned them.'],
  achievements:['Achievements','Trophy','Include competitions, awards or scholarships. Add specific results where you can.'],
  volunteering:['Volunteering','HeartHandshake','Describe your role in a club, community or campus event.'],
  coursework:['Relevant coursework','BookOpen','Choose courses that directly support your target role.'],
  languages:['Languages','Languages','Include languages you speak and your level of proficiency.'],
  custom:['Additional information','FileText','Name this section and write one or more short paragraphs.']
};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const clone=v=>JSON.parse(JSON.stringify(v));
const clean=v=>String(v??'').normalize('NFC').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,'').trim();
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaultStyle=()=>({template:0,color:'',font:'',size:11.25,spacing:1,margin:40,paper:'A4'});
const makeSection=(type,items)=>({id:uid(),type,heading:sectionTypes[type][0],visible:true,items:items||[{}]});
function newResume(sample=false){
 const p=sample?{name:'Aarav Sharma',role:'Software Engineer',email:'aarav.s@example.com',phone:'+91 98765 43210',location:'Bengaluru, India',linkedin:'linkedin.com/in/aaravs',links:[]}:{links:[]};
 const demo={
 summary:[{detail:'Computer Science graduate with hands-on experience building web applications using Java, Spring Boot, and React. Developed a campus placement portal and an expense tracker, with a focus on reliable APIs and intuitive user interfaces.'}],
 education:[{title:'B.Tech in Computer Science and Engineering',sub:'PES University, Bengaluru',date:'2022 – 2026',detail:'CGPA: 8.6 / 10'}],
 skills:[{title:'Languages',detail:'Java, Python, JavaScript, SQL'},{title:'Frameworks',detail:'Spring Boot, React, Node.js, Bootstrap'},{title:'Tools & Databases',detail:'Git, GitHub, MySQL, MongoDB, Postman'}],
 projects:[{title:'Campus Placement Portal',sub:'Java, Spring Boot, React, MySQL',date:'2025',detail:'Built a full-stack portal to track job postings and applications for 250 students.\nImplemented role-based access for students and placement coordinators using Spring Security.'},{title:'Personal Expense Tracker',sub:'Python, Streamlit, SQLite',date:'2025',detail:'Created a dashboard to categorize daily expenses and visualize monthly spending trends.\nAdded CSV imports and automated reports to replace manual spreadsheet updates.'}],
 experience:[{title:'Software Development Intern',sub:'Nimble Labs, Bengaluru',date:'Jun 2025 – Aug 2025',detail:'Developed and tested 6 REST APIs for a task management application.\nCollaborated with a team of four to resolve bugs and document API workflows in Postman.'}],
 certifications:[{title:'Java Programming',sub:'NPTEL',date:'2025'},{title:'Introduction to Cloud Computing',sub:'IBM SkillsBuild',date:'2024'}]
 };
 return {id:uid(),title:sample?'My First Resume':'Untitled resume',updated:Date.now(),personal:p,style:defaultStyle(),job:'',sections:['summary','education','skills','projects','experience','certifications'].map(t=>makeSection(t,sample?demo[t]:null))};
}
const templates=[
 // Name, group, heading font, body, alignment, heading rule, header decoration, color, capitalization
 ['Classic','Classic','serif','sans','center','under','plain','#1e3454',true],
 ['Summit','Modern','sans','sans','left','side','stripe','#126451',true],
 ['Scholar','Academic','serif','serif','center','double','double','#282529',false],
 ['Blueprint','Modern','plex','plex','left','tint','frame','#244d95',true],
 ['Harvard','Academic','serif','serif','left','under','heavy','#742438',true],
 ['Clarity','Minimal','sans','sans','center','middle','plain','#232d38',true],
 ['Atlas','Modern','plex','sans','left','under','band','#203958',true],
 ['Muse','Classic','serif','sans','left','accent','short','#843256',false],
 ['Thesis','Academic','serif','sans','center','middle','fine','#603e28',false],
 ['Vector','Modern','sans','plex','left','accent','rail','#1b5767',true],
 ['Essential','Minimal','sans','sans','left','plain','fine','#22262b',false],
 ['Cedar','Classic','serif','serif','left','side','stripe','#285445',false],
 ['Vertex','Modern','plex','sans','center','tint','band','#4d4283',true],
 ['Slate','Minimal','plex','plex','center','side','plain','#303f53',false],
 ['Meridian','Classic','serif','sans','left','double','frame','#273b60',true],
 ['Folio','Academic','serif','serif','center','under','stripe','#18566b',true],
 ['Metro','Modern','sans','sans','left','tint','short','#824823',false],
 ['Outline','Minimal','plex','sans','left','side','heavy','#232833',true],
 ['Aspen','Classic','serif','sans','center','accent','rail','#155957',true],
 ['Beacon','Minimal','sans','plex','center','under','double','#3b455a',false],
 // Keep the original indexes stable for saved resumes and JSON backups.
 ['Stride','Compact','calibri','calibri','left','side','split','#17564e',true],
 ['Ember','Modern','sans','sans','left','dash','wash','#8b3a2c',true],
 ['Laurel','Academic','serif','serif','center','middle','bookend','#244637',true],
 ['Signal','Modern','plex','sans','left','tab','inset','#214c8f',true],
 ['Ledger','Compact','serif','calibri','left','under','split','#293351',false],
 ['Pearl','Minimal','sans','sans','center','dash','pin','#333746',false],
 ['Grove','Classic','serif','sans','left','side','panel','#2a5645',false],
 ['Pace','Compact','plex','plex','left','square','overline','#3c4163',true],
 ['Regent','Academic','serif','sans','center','double','wash','#6b2942',true],
 ['Breeze','Minimal','calibri','calibri','left','plain','pin','#1c475c',true],
 ['Sterling','Classic','serif','calibri','center','tab','bookend','#5d432e',false],
 ['Orbit','Compact','sans','calibri','center','square','inset','#374872',true],
 // Additional layouts use the same section model, with optional highlights on either side.
 ['Duet','Two column','sans','sans','left','bold','editorial','#1766aa',true,{side:'right',width:.365}],
 ['Harbor','Sidebar','calibri','calibri','left','under','plain','#153e66',true,{side:'right',width:.36,panel:'solid'}],
 ['Terra','Sidebar','serif','calibri','left','dash','heavy','#963d31',false,{side:'left',width:.35,panel:'light'}],
 ['Chronicle','Timeline','sans','sans','left','bold','editorial','#23548f',true,{timeline:true}],
 ['Ivy','Academic','serif','serif','center','book','plain','#262832',true],
 ['Prism','Modern','plex','sans','left','flag','mosaic','#563487',true],
 ['Relay','Timeline','calibri','calibri','left','under','wash','#00665b',true,{timeline:true,side:'right',width:.345,panel:'rule'}],
 ['Forte','Two column','sans','calibri','left','flag','band','#22365d',true,{side:'right',width:.38,secondary:'#b1461f'}],
 ['Studio','Sidebar','plex','sans','center','side','pin','#493771',false,{side:'left',width:.36,panel:'solid'}],
 ['Concord','Classic','serif','calibri','left','book','crest','#643345',false],
 ['Sprint','Compact','calibri','calibri','left','bold','split','#144952',true],
 ['Lineage','Timeline','serif','calibri','center','middle','bookend','#275445',false,{timeline:true}]
].map(([name,group,head,body,align,rule,top,color,caps,features],index)=>({name,group,head,body,align,rule,top,color,caps,index,...features}));
function inSidebar(sec){
 return sec.sidebar??['education','skills','certifications','languages','coursework','achievements'].includes(sec.type);
}
// An alternate linear layout for plain Word documents and application portals.
function linearResume(r){
 const t=templates[r.style.template];
 if(!t.side)return r;
 return {...r,style:{...r.style,template:42,font:r.style.font||t.body,color:r.style.color||t.color}};
}
const renderable=s=>s.visible&&s.items.some(it=>Object.values(it).some(v=>clean(v)));
const lineList=t=>clean(t).split('\n').map(s=>s.replace(/^\s*[-•*]\s+/,'').trim()).filter(Boolean);
function plainText(r){
 const p=r.personal;
 return [[p.name,p.role,[p.email,p.phone,p.location].filter(Boolean).join(' | '),[p.linkedin,...p.links].filter(Boolean).join(' | ')].filter(Boolean).join('\n'),...r.sections.filter(renderable).map(s=>[s.heading||sectionTypes[s.type][0],...s.items.map(it=>s.type==='skills'?[it.title,it.detail].filter(Boolean).join(': '):[[it.title,it.date].filter(Boolean).join('   '),it.sub,it.url,...lineList(it.detail).map(t=>['projects','experience','volunteering'].includes(s.type)?'• '+t:t)].filter(Boolean).join('\n'))].join('\n'))].filter(Boolean).join('\n\n');
}
const stopwords=new Set(`and or the this that for with who have has from your our you she they their will into are work working can skills role team teams like want should must about able year years ability knowledge strong experience looking tools good key qualifications job description candidates preferred candidate graduation graduate junior entry position level technology understanding using required requirements related degree including such responsibilities company people software opportunity hiring join fresher freshers excellent apply build developing development projects environment also based any field need hands plus basic well help day how make new one all more than part data familiar familiarity practical within support across welcome looking seeking provide required use minimum relevant`.split(/\s+/));
function words(text){return clean(text).toLowerCase().replace(/node\.js/g,'nodejs').replace(/react\.js/g,'react').replace(/power bi/g,'power-bi').replace(/\.net\b/g,'dotnet').match(/[\p{L}][\p{L}0-9+#-]*/gu)||[]}
function keywordMatch(r){
 const count=new Map();
 for(let word of words(r.job)){word=word.replace(/-$/,'');if(!stopwords.has(word)&&(word.length>=3||['go','js','ai','ml','ui','ux','c#','bi','qa','hr','c','r'].includes(word)))count.set(word,(count.get(word)||0)+1)}
 const tokens=new Set(words(plainText(r)));
 const terms=[...count.keys()].sort((a,b)=>count.get(b)-count.get(a)).slice(0,24);
 const found=terms.filter(t=>tokens.has(t));
 return {terms,found,missing:terms.filter(t=>!tokens.has(t))};
}
function assess(r,pages=1,bodySize=r.style.size){
 const p=r.personal,items=type=>r.sections.filter(s=>s.type===type&&renderable(s)).flatMap(s=>s.items);
 const details=t=>items(t).map(i=>i.detail||'').join('\n');
 const edu=items('education'),examples=['projects','experience','volunteering'].flatMap(items).filter(i=>clean(i.title)&&words(i.detail).length>=8);
 const lines=examples.flatMap(i=>lineList(i.detail)),summary=words(details('summary')).length;
 const skills=new Set(details('skills').toLowerCase().split(/[,\n;|•]/).map(clean).filter(Boolean));
 const match=keywordMatch(r);
 const coverage=match.terms.length>=3?match.found.length/match.terms.length:0;
 const checks=[
 ['Name and target role',8,!!(clean(p.name)&&clean(p.role)),'Add your full name and the job title you are targeting.','personal'],
 ['Email and phone',10,/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(p.email))&&/^\d{7,15}$/.test(clean(p.phone).replace(/[\s()+.-]/g,'')),'Enter a valid email address and phone number.','personal'],
 ['Location and profile',5,!!clean(p.location)&&[p.linkedin,...p.links].some(v=>/\w+\.\w+/.test(v)),'Add your city and a LinkedIn or portfolio URL.','personal'],
 ['Education and dates',14,edu.some(i=>clean(i.title)&&clean(i.sub)&&/(19|20)\d{2}/.test(i.date)),'Include your degree, institution and graduation year.','education'],
 ['Focused summary',8,summary>=20&&summary<=80,'Write 20–80 words about your strengths and relevant work.','summary'],
 ['Relevant skills',10,skills.size>=5,'List at least five distinct skills, separated by commas.','skills'],
 ['Practical experience',14,examples.length>=1,'Describe a project, internship or volunteering role in at least eight words.','projects'],
 ['Action verbs',7,lines.filter(l=>/^(built|implemented|supported|managed|developed|created|designed|analyzed|analysed|delivered|improved|trained|wrote|organized|led|reduced|increased|tested|automated|presented|integrated|collaborated|maintained|optimized|deployed|researched|conducted|produced|coordinated|launched|planned|published|assisted|prepared|achieved|resolved|evaluated|processed|used|collected|designed|migrated|documented|mentored|established|executed|performed|engineered)\b/i.test(l)).length>=2,'Start two project or work descriptions with verbs such as Built, Led or Analyzed.','projects'],
 ['Specific results',8,lines.some(l=>/\d/.test(l)),'Add a truthful measure of scope or impact, such as the number of records analyzed.','projects'],
 ['Readable layout',8,!!clean(p.name)&&pages===1&&bodySize>=10&&r.sections.filter(renderable).length>=3,'Include your name and three sections. Keep the fitted text at 10 pt or larger by shortening less relevant entries.','design'],
 ['Job keywords',8,coverage>=.6,match.terms.length<3?'Paste a job description with three or more specific terms.':'Review the missing terms. Only add skills you can demonstrate.','job']
 ].map(([name,points,pass,hint,target])=>({name,points,pass,hint,target,earned:target==='job'?Math.floor(points*coverage):pass?points:0}));
 return {checks,match,score:checks.reduce((sum,c)=>sum+c.earned,0)};
}


function analystExample(){
 const r=newResume();
 r.title='Data Analyst Resume';
 r.personal={name:'Ananya Rao',role:'Data Analyst',email:'ananya@example.com',phone:'+91 98765 01234',location:'Chennai, India',linkedin:'linkedin.com/in/ananyar',links:[]};
 r.sections=[
  makeSection('summary',[{detail:'Artificial Intelligence and Data Science graduate with experience cleaning and analyzing data in Python and SQL. Built dashboards for retail sales and campus transport projects, and presented the findings to classmates and faculty.'}]),
  makeSection('education',[{title:'B.Tech in Artificial Intelligence and Data Science',sub:'Crescent Hill Institute of Technology, Chennai',date:'2022 – 2026',detail:'CGPA: 8.2 / 10'}]),
  makeSection('skills',[{title:'Data analysis',detail:'Python, pandas, NumPy, SQL, Excel'},{title:'Visualization',detail:'Power BI, Matplotlib, Power Query'},{title:'Databases and tools',detail:'MySQL, Jupyter Notebook, Git'}]),
  makeSection('projects',[{title:'Retail Sales and Returns Dashboard',sub:'Excel, Power Query, Power BI',date:'2026',detail:'Cleaned 12,000 rows of sample order data and checked totals against the source spreadsheet.\nBuilt a dashboard to compare return rates across five product categories and three regions.\nPresented the top reasons for returns and suggested two changes to product descriptions.'},{title:'Campus Bus Occupancy Study',sub:'Python, pandas, MySQL',date:'2025',detail:'Collected anonymous passenger counts for eight bus routes over four weeks.\nWrote SQL queries to compare peak-hour occupancy by stop and day of the week.\nCreated charts showing which routes would benefit from a second morning service.'}]),
  makeSection('coursework',[{detail:'Database Management Systems, Probability and Statistics, Data Visualization, Machine Learning'}]),
  makeSection('achievements',[{title:'Runner-up, College Data Visualization Challenge',sub:'24 teams',date:'2025'}]),
  makeSection('certifications',[{title:'Data Analytics with Python',sub:'NPTEL',date:'2025'}])
 ];
 return r;
}
