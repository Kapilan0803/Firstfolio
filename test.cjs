
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const folder=fs.existsSync(path.join(__dirname,'dist','model.js'))?path.join(__dirname,'dist'):__dirname;
const code=['fonts','model','layout','export','read-resume','import-model'].map(name=>fs.readFileSync(path.join(folder,name+'.js'),'utf8')).join('\n');
const lib=vm.runInNewContext(code+'\n;({templates,newResume,analystExample,layout,assess,plainText,pdfBytes,docxBytes,widthOf,ResumeImport,ResumeReader,linearResume})',{URL,TextEncoder,TextDecoder,atob,Blob,DecompressionStream});
const testsDir=process.argv[2];
if(testsDir)fs.mkdirSync(testsDir,{recursive:true});
const {templates,newResume,analystExample,layout,assess,plainText,pdfBytes,docxBytes,widthOf}=lib;
assert.equal(templates.length,44);
assert.equal(assess(newResume()).score,0);
assert.equal(assess(analystExample()).score,92);
const checkBounds=doc=>{
 for(const page of doc.pages){
  for(const el of page){
   const width=el.kind==='text'?widthOf(el.text,el.font,el.size):el.w;
   assert(el.x>=0&&el.x+width<=doc.W+.1,`Horizontal overflow near ${el.text}`);
   assert(el.y>=0&&(el.y+(el.h||0))<doc.H,`Vertical overflow near ${el.text}`);
  }
 }
};
for(const [name,r] of Object.entries({developer:newResume(true),analyst:analystExample()})){
 for(const t of templates){
  r.style.template=t.index;
  const d=layout(r);
  assert.equal(d.pages.length,1,t.name);
  assert(d.fits&&d.bodySize>=10);
  assert.equal(d.pages[0].filter(el=>el.kind==='text'&&el.text===r.personal.email).length,1);
  assert.equal(d.missing.length,0);
  assert.equal(assess(r,d.pages.length).score,92);
  checkBounds(d);
  const pdf=pdfBytes(d),word=docxBytes(r);
  assert.equal(Buffer.from(pdf.slice(0,5)).toString(),'%PDF-');
  assert.equal(Buffer.from(word.slice(0,2)).toString(),'PK');
  if(testsDir){
   const base=path.join(testsDir,name+'-'+t.index);
   fs.writeFileSync(base+'.pdf',pdf);fs.writeFileSync(base+'.docx',word);
  }
 }
}
const r=newResume(true);
r.job='Java Python SQL TypeScript Kubernetes';
assert.equal(assess(r).score,96);
r.job='Java Python SQL';
assert.equal(assess(r).score,100);
r.sections.find(s=>s.type==='education').visible=false;
assert(!plainText(r).includes('PES University'));
assert.equal(assess(r).score,86);
r.sections.find(s=>s.type==='projects').items[0].detail='Implemented a report handling 2,000 rows of test data.\n'.repeat(100)+'End of long project';
r.personal.name='A. Müller';
r.personal.links=['https://example.com/'+'longpath'.repeat(22)];
r.style.size=13;r.style.margin=62;r.style.spacing=1.35;
for(const t of templates){
 r.style.template=t.index;
 for(const paper of ['A4','Letter']){
  r.style.paper=paper;
  let d=layout(r);
  checkBounds(d);assert.equal(d.pages.length,1);
  assert(d.fits&&d.adjusted&&d.bodySize<10);
  assert.equal(d.pages.flat().filter(el=>el.text?.startsWith('Implemented a report')).length,100);
  assert.equal(assess(r,1,d.bodySize).checks.find(c=>c.target==='design').pass,false);
  assert(d.pages.some(pg=>pg.some(el=>el.text==='End of long project')));
  if(testsDir&&t.index===0&&paper==='A4'){
   fs.writeFileSync(path.join(testsDir,'long.pdf'),pdfBytes(d));
   fs.writeFileSync(path.join(testsDir,'long.docx'),docxBytes(r,d));
  }
 }
}
const c=analystExample();
c.style.font='calibri';
const added=c.sections.find(s=>s.type==='projects');
added.items.push({...added.items[0],title:'Inventory analysis'});
added.items.push({...added.items[1],title:'Business intelligence report'});
for(const t of templates){
 c.style.template=t.index;
 for(const paper of ['A4','Letter']){
  c.style.paper=paper;
  const snapshot=JSON.stringify(c),d=layout(c);
  assert.equal(snapshot,JSON.stringify(c),'Auto-fit mutated user data');
  assert(d.fits&&d.pages.length===1&&d.calibri);
  assert(d.pages[0].filter(el=>el.kind==='text').every(el=>el.font.startsWith('calibri')));
  assert(d.pages[0].some(el=>el.text?.includes('Business intelligence report')));
  checkBounds(d);
  if(testsDir&&paper==='Letter'){
   fs.writeFileSync(path.join(testsDir,'fitted-'+t.index+'.docx'),docxBytes(c,d));
   fs.writeFileSync(path.join(testsDir,'fitted-'+t.index+'.pdf'),pdfBytes(d));
  }
 }
}
added.items.splice(2);
assert.equal(layout(c).bodySize,c.style.size);
r.personal.name='தமிழ்';
assert(layout(r).missing.length>0);
assert.throws(()=>pdfBytes(layout(r)));
assert(docxBytes(r).length>0);
console.log('Passed both examples in all 44 templates, ATS scoring, hidden sections, Calibri selection, one-page fitting and glyph checks.');

const {ResumeReader,ResumeImport,linearResume}=lib;
assert.equal(templates.filter(t=>t.side).length,6);
const baseline=analystExample();
baseline.style.font='calibri';
baseline.style.template=33;baseline.job='Data analyst';
const original=JSON.stringify(baseline);
const old=newResume(true);
const staged=ResumeImport.parse(plainText(old));
assert.equal(staged.personal.email,old.personal.email);
assert.equal(staged.personal.phone,old.personal.phone);
const sections=staged.blocks.map(ResumeImport.mapSection);
assert.equal(sections.find(s=>s.type==='projects').items.length,2);
assert.equal(sections.find(s=>s.type==='education').items[0].date,'2022 – 2026');
const chosen=sections.filter(s=>s.type!=='skills');
const copy=ResumeImport.merge(baseline,staged.personal,chosen,'update');
assert.notEqual(baseline.id,copy.id);
assert.equal(copy.style.template,33);
assert.equal(copy.job,baseline.job);
assert.equal(copy.style.font,'calibri');
assert.equal(copy.personal.name,old.personal.name);
assert(plainText(copy).includes('pandas')&&plainText(copy).includes('Campus Placement Portal'));
const fresh=ResumeImport.merge(baseline,staged.personal,chosen,'create');
assert(!plainText(fresh).includes('pandas'));
assert.equal(fresh.job,'');
assert.equal(JSON.stringify(baseline),original);
assert.throws(()=>ResumeReader.checkText('\u0000Hi'));
assert.throws(()=>ResumeReader.checkText(' '));
assert.throws(()=>ResumeReader.checkText('a'.repeat(60001)));
const chunk=(x,y,str)=>({str,transform:[1,0,0,1,x,y],height:10,width:str.length*5});
const combined=[chunk(40,790,'Asha Singh'),chunk(40,755,'PROJECTS'),chunk(355,755,'SKILLS'),chunk(40,737,'Bus Dashboard'),chunk(355,735,'Python, SQL'),chunk(40,720,'Built a chart.'),chunk(355,717,'Excel')];
assert.equal(ResumeReader.pdfLines(combined,595),'Asha Singh\nPROJECTS\nBus Dashboard\nBuilt a chart.\nSKILLS\nPython, SQL\nExcel');
for(const t of templates.filter(t=>t.side)){
 const example=analystExample();example.style.template=t.index;
 const before=JSON.stringify(example);
 const d=layout(example);
 assert(d.dual&&d.fits);
 const xFor=(type,doc)=>doc.pages[0].find(el=>el.kind==='text'&&el.section===example.sections.find(s=>s.type===type).id).x;
 assert(Math.abs(xFor('skills',d)-xFor('projects',d))>100);
 const other=linearResume(example),linear=layout(other);
 assert(!linear.dual&&linear.fits&&linear.pages.length===1);
 assert.equal(plainText(other),plainText(example));
 assert.equal(JSON.stringify(example),before);
 example.sections.find(s=>s.type==='skills').sidebar=false;
 const moved=layout(example);
 assert(Math.abs(xFor('skills',moved)-xFor('projects',moved))<2);
}
(async()=>{
 const entries=await ResumeReader.wordEntries(docxBytes(baseline));
 assert(entries.get('word/document.xml').includes('Ananya Rao'));
 const text=await ResumeReader.read({size:10,name:'test.txt',arrayBuffer:async()=>new TextEncoder().encode('Asha Singh')});
 assert.equal(text.text,'Asha Singh');
 await assert.rejects(ResumeReader.read({name:'old.doc',size:12}),/DOCX/);
 await assert.rejects(ResumeReader.read({name:'huge.pdf',size:11*1024*1024}),/10 MB/);
 await assert.rejects(ResumeReader.wordEntries(new Uint8Array(30)),/DOCX/);
 console.log('Passed import, selective merge, column reading order and single-column export checks.');
})().catch(error=>{console.error(error);process.exitCode=1});
