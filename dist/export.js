
'use strict';
// A small deterministic PDF writer. Embedded TrueType fonts keep the reading order
// and allow the exported text to be selected and extracted without OCR.
const bytes=s=>typeof s==='string'?new TextEncoder().encode(s):s;
function joinBytes(parts){
 const arrays=parts.map(bytes),result=new Uint8Array(arrays.reduce((sum,v)=>sum+v.length,0));let pos=0;
 for(const item of arrays){result.set(item,pos);pos+=item.length}
 return result;
}
function pdfBytes(doc){
 if(doc.missing.length)throw new Error('Choose Word for these characters: '+doc.missing.join(' '));
 const objs=[null],add=data=>{objs.push(data);return objs.length-1},ref=i=>i+' 0 R';
 const objStream=(value,dict='')=>joinBytes([`<< ${dict} /Length ${bytes(value).length} >>\nstream\n`,value,'\nendstream']);
 const n=v=>Number(v.toFixed(4)),rgb=c=>c.slice(1).match(/../g).map(v=>n(parseInt(v,16)/255)).join(' ');
 const hex=c=>c.toString(16).padStart(4,'0');
 const catalog=add(''),root=add(''),used={},refs={};
 for(const line of doc.pages.flat())if(line.kind==='text'){
  if(!used[line.font])used[line.font]=new Set();
  for(const char of line.text)used[line.font].add(char.codePointAt(0));
 }
 for(const [key,chars] of Object.entries(used)){
  const f=fonts[key],set=[...chars].sort((a,b)=>a-b),name=f.name.replace(/[^\w-]/g,'');
  const raw=Uint8Array.from(atob(f.data),v=>v.charCodeAt(0)),file=add(objStream(raw,`/Length1 ${raw.length}`));
  const fd=add(`<< /Type /FontDescriptor /FontName /${name} /Flags ${key.startsWith('serif')?34:32} /FontBBox [${f.bbox.join(' ')}] /ItalicAngle 0 /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight ${f.ascent} /StemV 90 /FontFile2 ${ref(file)} >>`);
  const map=new Uint8Array((set.at(-1)+1)*2),view=new DataView(map.buffer);
  set.forEach(c=>view.setUint16(c*2,f.metrics[c][0]));
  const gid=add(objStream(map)),widths=set.map(c=>c+' ['+f.metrics[c][1]+']').join(' ');
  const cid=add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${ref(fd)} /W [${widths}] /CIDToGIDMap ${ref(gid)} >>`);
  let mapping='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /FFUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
  for(let i=0;i<set.length;i+=80){
   const group=set.slice(i,i+80);
   mapping+=group.length+' beginbfchar\n'+group.map(c=>`<${hex(c)}> <${hex(c)}>`).join('\n')+'\nendbfchar\n';
  }
  const unicode=add(objStream(mapping+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'));
  refs[key]=add(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${ref(cid)}] /ToUnicode ${ref(unicode)} >>`);
 }
 const resources=Object.entries(refs).map(([k,i])=>`/${k} ${ref(i)}`).join(' ');
 const kids=doc.pages.map(page=>{
  let commands='',links=[];
  for(const el of page){
   const bottom=doc.H-el.y;
   commands+=rgb(el.color)+' rg ';
   if(el.kind==='rect'){commands+=`${n(el.x)} ${n(bottom-el.h)} ${n(el.w)} ${n(el.h)} re f\n`;continue}
   const encoded=[...el.text].map(c=>hex(c.codePointAt(0))).join('');
   commands+=`BT /${el.font} ${n(el.size)} Tf 1 0 0 1 ${n(el.x)} ${n(bottom)} Tm <${encoded}> Tj ET\n`;
   if(el.link){
    const url=Array.from(bytes(el.link),b=>b.toString(16).padStart(2,'0')).join('');
    const box=[el.x,bottom-2,el.x+widthOf(el.text,el.font,el.size),bottom+el.size].map(n).join(' ');
    links.push(ref(add(`<< /Type /Annot /Subtype /Link /Rect [${box}] /Border [0 0 0] /A << /S /URI /URI <${url}> >> >>`)));
   }
  }
  const contents=add(objStream(commands));
  return ref(add(`<< /Type /Page /Parent ${ref(root)} /MediaBox [0 0 ${doc.W} ${doc.H}] /Resources << /Font << ${resources} >> >> /Contents ${ref(contents)} /Annots [${links.join(' ')}] >>`));
 });
 objs[root]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
 objs[catalog]=`<< /Type /Catalog /Pages ${ref(root)} >>`;
 const buf=[bytes('%PDF-1.7\n%ÐÔÅØ\n')];let len=buf[0].length,xref='0000000000 65535 f \n';
 for(let i=1;i<objs.length;i++){
  const item=joinBytes([`${i} 0 obj\n`,objs[i],'\nendobj\n']);
  xref+=`${String(len).padStart(10,'0')} 00000 n \n`;buf.push(item);len+=item.length;
 }
 buf.push(`xref\n0 ${objs.length}\n${xref}trailer\n<< /Size ${objs.length} /Root ${ref(catalog)} >>\nstartxref\n${len}\n%%EOF\n`);
 return joinBytes(buf);
}
// Uncompressed ZIP records are sufficient for the small OOXML text files.
function zipBytes(entries){
 const num=(n,len=4)=>Uint8Array.from({length:len},(_,i)=>(n>>>(i*8))&255),short=n=>num(n,2);
 const local=[],central=[];let offset=0;
 for(const [name,v] of Object.entries(entries)){
  const body=bytes(v),file=bytes(name);let crc=-1;
  for(const b of body){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const fields=[short(20),short(0x800),short(0),short(0),short(33),num(~crc),num(body.length),num(body.length),short(file.length),short(0)];
  const block=joinBytes([num(0x04034b50),...fields,file,body]);
  local.push(block);central.push(joinBytes([num(0x02014b50),short(20),...fields,short(0),short(0),short(0),num(0),num(offset),file]));offset+=block.length;
 }
 const dir=joinBytes(central);
 return joinBytes([...local,dir,num(0x06054b50),short(0),short(0),short(local.length),short(local.length),num(dir.length),num(offset),short(0)]);
}

// Keep the Word document editable. Build one ordinary paragraph per measured
// line and give it an exact line height, without tables or floating text boxes.
function docxParagraphs(r,d){
 const t=templates[r.style.template],accent=(r.style.color||t.color).slice(1);
 const lines=[];
 for(const el of d.pages[0]){
  if(el.kind!=='text')continue;
  if(!lines.length||Math.abs(lines.at(-1).y-el.y)>.02)lines.push({y:el.y,items:[]});
  lines.at(-1).items.push(el);
 }
 const contentWidth=d.W-2*d.margin;
 const groups=new Set();
 let out='',prevY=0;
 for(const {y,items} of lines){
  const first=items[0],heading=first.section!=='personal'&&!groups.has(first.section);
  groups.add(first.section);
  const header=first.section==='personal',center=header&&t.align==='center';
  const label=header||heading,font=label&&!r.style.font?t.head:r.style.font||t.body;
  const face=({sans:'Calibri',serif:'Cambria',plex:'Arial',calibri:'Calibri'})[font];
  const ink=label?accent:'20262E';
  const indent=!label&&first.x>d.margin?Math.round((first.x-d.margin)*20):0;
  const entries=items.map((el,i)=>{
   const prev=items[i-1],space=prev&&el.x-prev.x-widthOf(prev.text,prev.font,prev.size)>1.5;
   const str=(space?'   ':'')+el.text;
   const bold=el.font.endsWith('B');
   return {str,bold,size:el.size,f:(font==='plex'?'sans':font==='serif'?'serif':'calibri')+(bold?'B':'')};
  });
  const used=entries.reduce((sum,a)=>sum+widthOf(a.str,a.f,a.size),0);
  // Leave some room for differences between Word's installed fonts.
  const ratio=Math.min(1,(contentWidth-indent/20-4)*(font==='plex' ? .91:.96)/Math.max(1,used));
  const maxSize=Math.max(...entries.map(a=>a.size));
  const height=Math.max(maxSize*1.2, y-prevY);
  prevY=y;
  const leading=Math.floor(height*20);
  const linesBefore=heading?`<w:pBdr><w:bottom w:val="single" w:sz="5" w:space="1" w:color="${accent}"/></w:pBdr>`:'';
  const props=`<w:widowControl w:val="0"/>${linesBefore}<w:spacing w:before="0" w:after="0" w:line="${leading}" w:lineRule="exact"/><w:ind w:left="${indent}"/><w:jc w:val="${center?'center':'left'}"/>`;
  const body=entries.map(({str,bold,size})=>{
   const z=Math.max(2,Math.floor(size*ratio*2+.00001));
   return `<w:r><w:rPr><w:rFonts w:ascii="${face}" w:hAnsi="${face}"/>${bold?'<w:b/>':''}<w:color w:val="${ink}"/><w:sz w:val="${z}"/><w:szCs w:val="${z}"/></w:rPr><w:t xml:space="preserve">${esc(str)}</w:t></w:r>`;
  }).join('');
  out+=`<w:p><w:pPr>${props}</w:pPr>${body}</w:p>`;
 }
 return out;
}

function docxBytes(r,d=layout(r)){
 // Word receives ordinary, sequential paragraphs, including for sidebar designs.
 if(templates[r.style.template].side){r=linearResume(r);d=layout(r)}
 const style=r.style,xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const margin=Math.round(d.margin*20),main=docxParagraphs(r,d);
 const paper=style.paper==='A4'?[11906,16838]:[12240,15840];
 return zipBytes({
  '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels':xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':xml+`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${main}<w:sectPr><w:pgSz w:w="${paper[0]}" w:h="${paper[1]}"/><w:pgMar w:top="0" w:right="${margin}" w:bottom="${Math.round(margin*.45)}" w:left="${margin}"/></w:sectPr></w:body></w:document>`
 });
}
