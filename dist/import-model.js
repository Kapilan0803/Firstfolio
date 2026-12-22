
'use strict';
// Recognize common headings but keep unfamiliar material in editable text fields.
const ResumeImport=(()=>{
 const aliases={
  summary:'summary|professional summary|career summary|profile summary|executive summary|objective|career objective|career objectives|professional objective|personal profile|professional profile|about|about me|profile|introduction|personal summary|summary of qualifications',
  education:'education|educational background|educational details|education details|academic details|academic background|academic qualifications|academic qualification|academic history|education and qualifications|educational qualification|educational qualifications|academics|qualifications|academic credentials',
  skills:'skills|technical skills|technical expertise|skill set|skillset|technical skill set|technical competencies|technical proficiencies|soft skills|key skills|professional skills|core skills|core competencies|tools and technologies|technologies|programming skills|computer skills|relevant skills|areas of expertise|skills and tools',
  projects:'project|projects|academic project|academic projects|personal projects|key projects|major projects|selected projects|project details|project experience|relevant projects|college projects|technical projects|project work|portfolio projects|independent projects',
  experience:'experience|employment|employment history|work history|professional experience|work experience|industry experience|internship|internships|internship experience|internship details|relevant experience|practical experience|internships and training|training and internships|training|industrial training',
  certifications:'certificates|certifications|professional certifications|certification|courses and certifications|licenses and certifications|certifications and courses|certifications and training|training and certifications',
  achievements:'awards|achievements|awards and honors|honors and awards|honours and awards|accomplishments|awards and achievements|achievements and awards|academic achievements',
  volunteering:'volunteering|volunteer work|volunteer experience|voluntary work|leadership|leadership experience|community service|positions of responsibility',
  coursework:'coursework|relevant coursework|relevant courses|courses|key courses|academic coursework',
  languages:'languages|languages known|known languages|spoken languages|language proficiency',
  custom:'interests|hobbies|publications|research|declaration|personal details|additional information|interests and hobbies|hobbies and interests|extracurricular activities|extra curricular activities|responsibilities|strengths|references|activities|seminars|workshops|areas of interest|area of interest|co curricular activities|personal information',
  contact:'contact information|contact details|contact|personal contact'
 };
 const headings=new Map(Object.entries(aliases).flatMap(([type,values])=>values.split('|').map(label=>[label,type])));
 const standard=s=>s.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
 const strip=s=>s.replace(/^\s*(?:[•●▪◦‣◆➢✔✓・\uF0B7\uF0A7]+|[-*–]\s+|\d{1,2}[.)]\s+)\s*/u,'').trim();
 const bullet=v=>strip(v)!==v.trim();
 const dateEnd=/(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[ .,/–-]*|(?:0?[1-9]|1[0-2])[/-])?(?:19|20)\d{2}(?:\s*(?:[-–—]|to)\s*(?:(?:[a-z]{3,9}[ .,/–-]*|(?:0?[1-9]|1[0-2])[/-])?(?:19|20)\d{2}|present|current|ongoing|now))?$/i;
 function splitDate(v){
  const text=v.trim(),plain=text.replace(/[)\]]$/,'');
  const m=dateEnd.exec(plain);
  if(!m||(m.index>0&&!/[\s(\[|,–—-]/.test(plain[m.index-1])))return {text,date:''};
  return {text:plain.slice(0,m.index).replace(/[\s(\[|,–—-]+$/,'').trim(),date:m[0]};
 }
 const titleCase=s=>s===s.toUpperCase()?s.toLowerCase().replace(/(^|[ /-])\w/g,v=>v.toUpperCase()):s;
 function partition(text){
  const intro=[],blocks=[];let now=null;
  for(let line of text.split('\n')){
   line=line.trim().replace(/\t/g,'   ').replace(/[\u200b\ufeff]/g,'');
   if(!line||/^(?:[-=_─]{3,}|page \d+(?: of \d+)?)$/i.test(line))continue;
   const split=line.match(/^(.{1,52}?)\s*[:：]\s*(.*)$/);
   const label=(split?split[1]:line).replace(/^[#\s]+|[#\s:：]+$/g,'');
   const key=standard(label);
   let type=headings.get(key);
   if(type==='languages'&&now?.type==='skills'&&split)type=null;
   if(type==='custom'&&/^personal (details|information)$/.test(key)&&!blocks.length)type='contact';
   if(type==='contact'){now=null;if(split?.[2])intro.push(split[2]);continue}
   if(type&&label.length<60){
    now={type,heading:titleCase(label),lines:[]};blocks.push(now);
    if(split?.[2])now.lines.push(split[2]);continue;
   }
   (now?now.lines:intro).push(line);
  }
  return {intro,blocks:blocks.filter(b=>b.lines.length)};
 }
 const isRole=v=>/\b(?:engineer|developer|analyst|designer|programmer|student|intern|scientist|graduate|fresher|accountant|manager|consultant|specialist|executive|associate|administrator|tester|architect|trainee|professional|researcher|coordinator)\b/i.test(v)&&v.length<72;
 const degree=v=>/^(?:b\.?\s?(?:tech|sc|e|a|com|ca|ba)|m\.?\s?(?:tech|sc|e|a|com|ca|ba)|ph\.?d|bachelor|master|diploma|hsc|sslc|class (?:10|12|x)|(?:10|12)th|high school|senior secondary)\b/i.test(v);
 function contacts(input){
  const personal={links:[]},extra=[];
  function add(k,val){
   val=val.trim();if(!val)return;
   if(!personal[k])personal[k]=val;else if(personal[k]!==val)extra.push(val);
  }
  for(const raw of input){
   if(/^(?:curriculum vitae|résumé|resume|cv|bio[- ]?data)$/i.test(raw))continue;
   let row=raw.replace(/[\uE000-\uF8FF📍📧📞☎✉🔗]/gu,' ');
   const label=row.match(/^(?:(?:full|candidate)\s+)?(name|location|city|address|job title|designation|role|position)\s*[:\-]\s*([^|]+)/i);
   if(label){
    const k=label[1].toLowerCase();
    add(k==='name'?'name':['location','city','address'].includes(k)?'location':'role',label[2]);row=row.slice(label[0].length);
   }
   const wasContact=/@|linkedin|github|https?:|phone|mobile|\+?\d[\d ()-]{7,}\d/i.test(row);
   row=row.replace(/(?:mailto:)?([\w.+-]+@[\w.-]+\.[a-z]{2,})/gi,(_,email)=>{add('email',email);return ' | '});
   row=row.replace(/(?:https?:\/\/|www\.|(?:[a-z]{2}\.)?linkedin\.com\/|github\.com\/|gitlab\.com\/|behance\.net\/)[^\s|•,;]+/gi,match=>{
    const url=match.replace(/[.)]+$/,'');
    if(/linkedin\.com\//i.test(url))add('linkedin',url);else if(!personal.links.includes(url))personal.links.push(url);
    return ' | ';
   });
   row=row.replace(/(?:\+?\d|\(\d)[\d ().-]{6,22}\d/g,match=>{
    const digits=match.replace(/\D/g,'').length;
    if(digits<9||digits>15||/^\d{4} *- *\d{4}$/.test(match))return match;
    add('phone',match);return ' | ';
   });
   for(let piece of row.split(/\s*[|•·;]\s*|\s{3,}/g)){
    piece=piece.replace(/^(?:email(?: address| id)?|e-mail|tel(?:ephone)?|mob(?:ile)?|phone(?: number)?|contact(?: no)?|linkedin|github|portfolio|website)\s*[:.\-]?\s*$/i,'').replace(/^[,:\s–—-]+|[,\s–—-]+$/g,'');
    if(!piece)continue;
    if(isRole(piece)&&!personal.role){add('role',piece);continue}
    if(!personal.name&&piece.length<=64&&piece.split(/\s+/).length<=7&&/^[\p{L}\p{M}.,’' -]+$/u.test(piece)&&!piece.includes(',')&&!degree(piece)){
     add('name',piece);continue;
    }
    if(!personal.location&&piece.length<=75&&!degree(piece)&&(wasContact||/,|\b(?:india|remote|chennai|bengaluru|bangalore|karur|hyderabad|mumbai|pune|delhi|tamil nadu)\b/i.test(piece))){add('location',piece);continue}
    extra.push(piece);
   }
  }
  return {personal,extra};
 }
 function education(lines){
  const result=[];let current;
  for(const raw of lines){
   const {text,date}=splitDate(strip(raw));
   if(current?.title&&degree(text)&&!degree(current.title)&&/university|college|school|institute/i.test(current.title)&&!current.sub){
    current.sub=current.title;current.title=text;if(date)current.date=date;continue;
   }
   if(current?.title&&degree(current.title)&&!current.date&&!current.sub&&text&&!degree(text)&&!/(university|college|school|institute|cgpa|grade|gpa|marks|score)/i.test(text)&&/^(?:and |of |in |& |engineering|science|technology|systems|applications|management|data )/i.test(text)){
    current.title+=' '+text;if(date)current.date=date;continue;
   }
   if(!current||(degree(text)&&current.title)||date&&text&&current.date&&current.sub){
    current={};result.push(current);
   }
   if(date&&!current.date)current.date=date;
   else if(date)current.detail=[current.detail,date].filter(Boolean).join(' ');
   if(!text)continue;
   const [a,...rest]=text.split(/\s+(?:—|\|)\s+|\s{3,}/);
   if(!current.title){current.title=a;if(rest.length)current.sub=rest.join(' · ')}
   else if(!current.sub&&!/^(?:cgpa|grade|gpa|score|percentage|marks|percentage obtained)\b/i.test(text))current.sub=text;
   else if(current.sub&&/\b(?:of|and|for|the|in|&)$/i.test(current.sub)&&!/^cgpa|^grade/i.test(text))current.sub+=' '+text;
   else current.detail=[current.detail,text].filter(Boolean).join(' · ');
  }
  return result;
 }
 function experience(lines){
  const result=[];let item;
  const action=/^(built|created|developed|wrote|led|implemented|worked|designed|tested|cleaned|collected|delivered|analy[sz]ed|collaborated|used|presented|assisted|added|supported|automated|improved|conducted|managed|contributed|integrated|deployed)\b/i;
  for(const raw of lines){
   const v=strip(raw);if(!v)continue;
   const {date,text}=splitDate(v);
   const starts=/^(?:project\s*)?\d+[.)]\s+|^project(?: name| title)?\s*(?:#?\d+)?\s*:/i.test(raw);
   const detail=bullet(raw)||action.test(v);
   if(item&&/^https?:\/\/\S+$|^github\.com\/\S+$/i.test(v)&&!item.url){item.url=v;continue}
   if(item&&date&&!text&&!item.date){item.date=date;continue}
   const isNew=!item||starts||(!detail&&text&&!/^tech(?:nologies| stack)?[: ]|^tools[: ]/i.test(v)&&(
    (!!date&&!!item.date)|| (!!item.detail&&v.length<85&&!/[.!?,;]$/.test(text)&&/^[\p{Lu}\d]/u.test(text))
   ));
   if(isNew){
    const [title,...rest]=text.split(/\s+(?:—|\|)\s+|\s{3,}/);
    item={title:title||'',date,sub:rest.join(' · '),detail:''};result.push(item);continue;
   }
   if(!item.sub&&!item.detail&&!detail&&v.length<=140&&!/[.!]$/.test(v)){
    const useDate=date&&!item.date;
    item.sub=useDate?text:v;if(useDate)item.date=date;continue;
   }
   item.detail+=item.detail?(detail?'\n':' ')+v:v;
  }
  return result;
 }
 function otherItems(lines){
  const result=[];
  for(const [i,line] of lines.entries()){
   const v=strip(line),{text,date}=splitDate(v);
   const prev=result.at(-1);
   if(prev&&/^https?:\/\//i.test(v)&&!prev.url){prev.url=v;continue}
   if(prev&&!text&&date&&!prev.date){prev.date=date;continue}
   if(prev&&!date&&!bullet(line)){
    const next=splitDate(lines[i+1]||'');
    if(prev.date&&!prev.sub&&!(next.date&&!next.text)){prev.sub=text;continue}
    if(!prev.date&&next.date&&!next.text){prev.title+=' '+text;continue}
   }
   const [title,...tail]=text.split(/\s+(?:—|–|-|\|)\s+|\s{3,}/);
   result.push({title,sub:tail.join(' · '),date});
  }
  return result;
 }
 function mapSection({type,heading,lines}){
  let items;
  if(type==='skills'){
   items=[];
   for(const line of lines){
    const pair=strip(line).match(/^([^:：]{1,55})[:：]\s*(.*)$/);
    if(pair)items.push({title:pair[1],detail:pair[2]});
    else if(items.length){const prev=items.at(-1);prev.detail+=(prev.detail?(/,$/.test(prev.detail)?' ':', '):'')+strip(line)}
    else items.push({detail:strip(line)});
   }
  }else if(type==='education')items=education(lines);
  else if(['projects','experience','volunteering'].includes(type))items=experience(lines);
  else if(['certifications','achievements'].includes(type))items=otherItems(lines);
  else items=[{detail:lines.join(type==='summary'?' ':'\n')}];
  const sec=makeSection(type,items);
  sec.heading=heading||sec.heading;
  return sec;
 }
 function parse(raw){
  const {intro,blocks}=partition(raw),{personal,extra}=contacts(intro);
  if(extra.length){
   const type=blocks.some(b=>b.type==='summary')?'custom':'summary';
   blocks.unshift({type,heading:type==='custom'?'Additional details':'Professional summary',lines:extra});
  }
  return {personal,blocks};
 }
 function merge(base,p,sections,mode){
  // Work strictly on a new object so cancelling or importing cannot alter the source draft.
  const update=mode==='update',r=update?clone(base):newResume();
  r.id=uid();r.updated=Date.now();r.style=clone(base.style);
  if(!update){r.personal={links:[]};r.sections=[]}
  for(const [key,value] of Object.entries(p)){
   if(key==='links'){if(value.length)r.personal.links=[...value]}
   else if(clean(value))r.personal[key]=clean(value);
  }
  const signature=s=>s.type==='custom'?s.type+':'+standard(s.heading):s.type;
  const used=new Set();
  for(const sec of sections){
   const index=r.sections.findIndex(s=>!used.has(s.id)&&signature(s)===signature(sec));
   if(index<0)r.sections.push(sec);else{
    if(typeof r.sections[index].sidebar==='boolean')sec.sidebar=r.sections[index].sidebar;
    r.sections[index]=sec;
   }
   used.add(sec.id);
  }
  if(!update)for(const type of ['summary','education','skills','projects','experience','certifications']){
   if(!r.sections.some(s=>s.type===type))r.sections.push(makeSection(type));
  }
  r.title=(update?base.title+' · Updated':(r.personal.name||'Imported')+' resume').slice(0,80);
  return r;
 }
 return {parse,mapSection,merge,isHeading:v=>v.length<60&&headings.has(standard(v))};
})();
