
'use strict';
// Local file readers. The only dynamic script paths point to our bundled PDF.js.
const ResumeReader=(()=>{
 const maxFile=10*1024*1024,maxText=60000,maxXml=12*1024*1024;
 const utf8=new TextDecoder('utf-8');
 function fail(message){throw new Error(message)}
 function checkText(s){
  const text=s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').trim();
  if(!text||!/[a-z\p{L}0-9]/iu.test(text))fail('No readable text found. For a scanned resume, copy the text using OCR and paste it here.');
  if(text.length>maxText||text.split('\n').length>1500)fail('This document is too long. Paste the relevant sections, up to 60,000 characters and 1,500 lines.');
  if(text.includes('\u0000'))fail('This file contains binary data. Select a PDF, DOCX or plain text file.');
  return text;
 }
 function decode(b){
  if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b);
  if(b[0]===254&&b[1]===255)return new TextDecoder('utf-16be').decode(b);
  return utf8.decode(b);
 }
 // Only expand the document's text XML. Never unpack named paths onto disk.
 async function wordEntries(b){
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
  const bad=()=>fail('This is not a readable DOCX file. Try saving it as a new Word document or paste the text.');
  let end=b.length-22;
  for(;end>=Math.max(0,b.length-65557);end--)if(u32(end)===0x06054b50&&end+22+u16(end+20)===b.length)break;
  if(end<0||end<b.length-65557||u16(end+10)>4096||u32(end+16)>=end)bad();
  const entries=new Map();
  let off=u32(end+16),total=0;
  for(let j=0;j<u16(end+10);j++){
   if(off+46>end||u32(off)!==0x02014b50)bad();
   const name=utf8.decode(b.subarray(off+46,off+46+u16(off+28)));
   if(/^word\/(?:document|header\d+|footer\d+)\.xml$/.test(name)||name==='word/_rels/document.xml.rels'){
    const pos=u32(off+42),size=u32(off+24),len=u32(off+20),mode=u16(off+10);
    if(u16(off+8)&1)fail('This file is password-protected. Use an unlocked copy or paste the text.');
    if(pos+30>off||u32(pos)!==0x04034b50||![0,8].includes(mode)||entries.has(name))bad();
    const start=pos+30+u16(pos+26)+u16(pos+28);
    if(start+len>off||(total+=size)>maxXml)bad();
    const part=b.subarray(start,start+len);
    let data=part;
    if(mode===8){
     if(typeof DecompressionStream==='undefined')fail('This browser cannot open compressed Word files. Use a current browser or paste your text.');
     const stream=new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
     const reader=stream.getReader();data=new Uint8Array(size);let n=0;
     while(true){
      const {value,done}=await reader.read();if(done)break;
      if(n+value.length>size){await reader.cancel();bad()}
      data.set(value,n);n+=value.length;
     }
     if(n!==size)bad();
    }
    if(data.byteLength!==size)bad();
    const xml=decode(data);
    if(/<!DOCTYPE|<!ENTITY/i.test(xml))bad();
    entries.set(name,xml);
   }
   off+=46+u16(off+28)+u16(off+30)+u16(off+32);
  }
  if(!entries.has('word/document.xml'))bad();
  return entries;
 }
 function xmlDoc(text){
  const dom=new DOMParser().parseFromString(text,'application/xml');
  if(dom.querySelector('parsererror'))fail('The Word document contains invalid text. Save a fresh DOCX or paste your text.');
  return dom;
 }
 function wordText(parts){
  const links=new Map(),rel=parts.get('word/_rels/document.xml.rels');
  if(rel)for(const n of xmlDoc(rel).getElementsByTagNameNS('*','Relationship')){
   if(/\/hyperlink$/.test(n.getAttribute('Type')||'')&&/^https?:\/\//i.test(n.getAttribute('Target')))links.set(n.getAttribute('Id'),n.getAttribute('Target'));
  }
  const attr=(el,key)=>Array.from(el.attributes||[]).find(a=>a.localName===key)?.value;
  function collect(el){
   switch(el.localName){
    case 'del':case 'moveFrom':case 'instrText':case 'pPr':case 'rPr':case 'drawing':case 'object':return '';
    case 't':return el.textContent;
    case 'tab':return '   ';
    case 'br':case 'cr':return '\n';
    case 'hyperlink':{
     const label=Array.from(el.children).map(collect).join(''),url=links.get(attr(el,'id'));
     return url&&/^(github|linkedin|website|portfolio|link|demo)$/i.test(label.trim())?url:label;
    }
    default:return Array.from(el.children).map(collect).join('');
   }
  }
  const blocks=[];
  for(const [file,xml] of parts){
   if(file.endsWith('.rels'))continue;
   const lines=[];
   for(const par of xmlDoc(xml).getElementsByTagNameNS('*','p')){
    if(par.parentElement?.closest('del'))continue;
    const val=collect(par).replace(/\u00a0/g,' ').trim();
    if(!val)continue;
    const bullet=par.getElementsByTagNameNS('*','numPr').length&&!/^[•●*-]/.test(val);
    lines.push((bullet?'• ':'')+val);
   }
   blocks.push({order:file.includes('header')?0:file.includes('footer')?2:1,lines});
  }
  return blocks.sort((a,b)=>a.order-b.order).map(b=>b.lines.join('\n')).filter(Boolean).join('\n');
 }
 let pdfLoad;
 const script=name=>new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src='vendor/'+name+'.js';el.onload=resolve;el.onerror=()=>reject(new Error('The PDF reader could not load. Reopen the builder or paste the text.'));document.head.append(el);
 });
 async function loadPdf(){
  if(!pdfLoad)pdfLoad=(async()=>{
   if(location.protocol==='file:')await script('pdf.worker');
   await script('pdf');
   if(!globalThis.pdfjsLib)fail('The PDF reader needs a newer browser. You can also paste text.');
   pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.js',document.baseURI).href;
   return pdfjsLib;
  })().catch(error=>{pdfLoad=null;throw error});
  return pdfLoad;
 }
 // Recognize a persistent gutter below the page header. Two independent runs
 // of section headings and multiple aligned lines distinguish it from dates.
 function separateColumns(rows,width){
  if(!width||rows.length<5||typeof ResumeImport==='undefined')return null;
  const anchors=new Map();
  for(const row of rows)for(const part of row.parts){
   if(part.x<width*.23||part.x>width*.79||!/[a-z]/i.test(part.str))continue;
   const bin=Math.round(part.x/3);
   anchors.set(bin,(anchors.get(bin)||0)+1);
  }
  const candidates=Array.from(anchors).filter(x=>x[1]>=3).sort((a,b)=>b[1]-a[1]).slice(0,6);
  for(const [bin] of candidates){
   const edge=bin*3-5;
   const group=rows.map(r=>{
    const a=r.parts.filter(p=>p.x<edge),b=r.parts.filter(p=>p.x>=edge);
    const isHeading=arr=>arr.some(p=>ResumeImport.isHeading(p.str));
    return {a,b,left:isHeading(a),right:isHeading(b),cut:a.some(p=>p.x+p.width>edge+2)};
   });
   const right=group.findIndex(g=>g.right&&!g.cut);
   if(right<0)continue;
   let start=right;
   for(let i=right-1;i>=Math.max(0,right-8);i--){
    if(group[i].cut)break;
    if(group[i].left){start=i;break}
   }
   const body=group.slice(start);
   if(!body.some(g=>g.left)||body.filter(g=>g.a.length).length<2||body.filter(g=>g.b.length).length<2)continue;
   if(body.filter(g=>g.cut).length>Math.floor(body.length*.04))continue;
   const column=key=>body.map(g=>({parts:g[key]})).filter(row=>row.parts.length);
   return [...rows.slice(0,start),...column('a'),...column('b')];
  }
  return null;
 }
 function pdfLines(items,width=0,stats={}){
  const list=items.filter(i=>i.str?.trim()).map(i=>({
   x:i.transform[4],y:i.transform[5],width:i.width,h:Math.max(3,Math.abs(i.height||i.transform[3])),str:i.str
  })).sort((a,b)=>b.y-a.y||a.x-b.x);
  const rows=[];
  for(const part of list){
   let row=rows.at(-1);
   if(!row||Math.abs(row.y-part.y)>Math.max(1.8,Math.min(row.h,part.h)*.29)){
    row={y:part.y,h:part.h,parts:[]};rows.push(row);
   }
   row.parts.push(part);
  }
  const split=separateColumns(rows,width);
  if(split)stats.columns=true;
  return (split||rows).map(row=>{
   let line='',end=null;
   for(const p of row.parts.sort((a,b)=>a.x-b.x)){
    const gap=p.x-end;
    if(end!==null&&gap>p.h*.8)line=line.trimEnd()+'   ';
    else if(end!==null&&gap>p.h*.115&&!/\s$/.test(line)&&!/^\s/.test(p.str))line+=' ';
    line+=p.str;end=p.x+p.width;
   }
   return line.trim();
  }).join('\n');
 }
 async function pdfText(b,api){
  const task=api.getDocument({data:b,isEvalSupported:false,disableFontFace:true,useSystemFonts:true,useWorkerFetch:false,useWasm:false,enableXfa:false,verbosity:0});
  try{
   const pdf=await task.promise;
   if(pdf.numPages>15)fail('Select a resume of up to 15 pages, or paste just the sections you want.');
   const pages=[],stats={};let missing=0;
   for(let i=1;i<=pdf.numPages;i++){
    const page=await pdf.getPage(i),data=await page.getTextContent();
    const lines=pdfLines(data.items,page.view[2]-page.view[0],stats);if(!lines)missing++;
    pages.push(lines);page.cleanup();
   }
   return {text:pages.join('\n\n'),warning:missing?`${missing} page${missing===1?' has':'s have'} no selectable text. Paste any missing details before continuing.`:stats.columns?'Two columns detected. Check the reading order and any wrapped lines in Edit source text.':''};
  }catch(e){
   if(e.name==='PasswordException')fail('This PDF is locked. Choose an unlocked copy or paste its text.');
   if(e.message?.startsWith('Select a resume'))throw e;
   fail('The PDF could not be read. Try saving a new PDF or paste the text instead.');
  }finally{await task.destroy()}
 }
 async function read(file){
  if(!file.size)fail('The file is empty. Choose another resume or paste its text.');
  if(file.size>maxFile)fail('Choose a file up to 10 MB, or paste the relevant text.');
  const ext=file.name.split('.').pop().toLowerCase();
  if(!['pdf','docx','txt'].includes(ext))fail('Choose a PDF, DOCX or TXT file. For older .doc files, save as DOCX or paste the text.');
  const b=new Uint8Array(await file.arrayBuffer());
  let result;
  if(ext==='pdf')result=await pdfText(b,await loadPdf());
  if(ext==='txt')result={text:decode(b)};
  if(ext==='docx'){
   try{result={text:wordText(await wordEntries(b))}}
   catch(e){fail(/^(This|The Word)/.test(e.message)?e.message:'The DOCX could not be read. Try an unlocked Word file or paste the text.')}
  }
  return {...result,text:checkText(result.text)};
 }
 return {read,wordEntries,wordText,pdfText,pdfLines,checkText};
})();
