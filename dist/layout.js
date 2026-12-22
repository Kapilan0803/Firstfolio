
'use strict';
// All measurements are in points. PDF and preview use the same glyph advances.
function glyphFont(c,font){
 const n=c.codePointAt(0),bold=font.endsWith('B')?'B':'';
 return [font,'plex'+bold,'serif'+bold,'sans'+bold].find(f=>fonts[f]?.metrics[n])||null;
}
function runs(text,font){
 let list=[];
 for(const c of text){
  const key=glyphFont(c,font)||'fallback';
  if(list.length&&list.at(-1).font===key)list.at(-1).text+=c;
  else list.push({font:key,text:c});
 }
 return list;
}
function widthOf(t,f,size){
 let w=0;
 for(const ch of t){
  const cp=ch.codePointAt(0),font=fonts[f]?.metrics[cp]?f:glyphFont(ch,f);
  w+=font?fonts[font].metrics[cp][1]:970;
 }
 return w*size/1000;
}
function wrapped(t,f,size,width){
 const lines=[],space=widthOf(' ',f,size);
 let line='',len=0;
 for(const word of clean(t).split(/\s+/).filter(Boolean)){
  const wordSize=widthOf(word,f,size);
  if(line&&len+space+wordSize<=width){line+=' '+word;len+=space+wordSize;continue}
  if(line)lines.push(line);
  if(wordSize<=width){line=word;len=wordSize;continue}
  line='';len=0;
  for(const c of word){
   const dx=widthOf(c,f,size);
   if(len+dx>width&&line){lines.push(line);line='';len=0}
   line+=c;len+=dx;
  }
 }
 if(line)lines.push(line);
 return lines;
}
function linkTo(v){
 const t=clean(v);
 if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t))return 'mailto:'+t;
 if(!/^(?:https?:\/\/)?[a-z0-9-]+(?:\.[\w-]+)+(?:[/?#].*)?$/i.test(t))return '';
 try{const u=new URL(/^https?:/i.test(t)?t:'https://'+t);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}
}
function tint(hex,k=.92){
 return '#'+hex.slice(1).match(/../g).map(h=>Math.round(parseInt(h,16)*(1-k)+255*k).toString(16).padStart(2,'0')).join('');
}
// Measure every visible line from the original style on each edit.
// Removing content restores the user's requested margins and type size.
function layout(r){
 const requested=r.style;
 const compact=templates[requested.template].group==='Compact';
 const minMargin=Math.min(26,requested.margin);
 function attempt(pressure=0,scale=1){
  const s={...requested,
   margin:requested.margin-(requested.margin-minMargin)*pressure,
   spacing:requested.spacing-(requested.spacing-.90)*pressure,
   density:compact ? .48+.52*pressure:pressure,
   scale};
  return compose(r,s);
 }
 // If shrinking whitespace alone suffices, retain the requested body size.
 let d=attempt();
 if(d.fits)return d;
 const tight=attempt(1);
 if(tight.fits){
  let lo=0,hi=1,best=tight;
  for(let i=0;i<5;i++){
   const k=(lo+hi)/2,trial=attempt(k);
   if(trial.fits){hi=k;best=trial}else lo=k;
  }
  return best;
 }
 // Rewrap on a wider virtual sheet as the type gets smaller. Keep physical
 // margins fixed and search for the largest readable size that fits.
 let hi=1,lo=Math.min(.99,Math.max(.001,tight.usable/tight.content*.99));
 let best=attempt(1,lo);
 while(!best.fits){hi=lo;lo/=2;best=attempt(1,lo)}
 for(let i=0;i<9;i++){
  const scale=(lo+hi)/2,trial=attempt(1,scale);
  if(trial.fits){best=trial;lo=scale}else hi=scale;
 }
 // Snap to a quarter point when possible for consistent Word text sizes.
 const rounded=Math.floor(best.bodySize*4)/4;
 if(rounded>=6){
  const cleanSize=attempt(1,rounded/requested.size);
  if(cleanSize.fits)best=cleanSize;
 }
 return best;
}
function compose(r,s){
 const t=templates[s.template],accent=s.color||t.color,body=s.font||t.body,head=s.font||t.head,bold=body+'B';
 const paperW=s.paper==='A4'?595.28:612,paperH=s.paper==='A4'?841.89:792;
 const k=s.scale,W=paperW/k,H=paperH/k,margin=s.margin/k,full=W-2*margin,size=s.size,lh=size*1.34*s.spacing;
 const density=s.density,gap=1-.49*density;
 const fg='#20262e',muted='#37414e',gray='#49505c',paper='#ffffff',page=[],center=t.align==='center';
 let x=margin,w=full,y=margin*.9,section='personal',missing=new Set(),sidebar=false,dark=false;
 const secondary=s.color||t.secondary||accent;
 const ink=c=>dark?(c===fg||c===accent||c===secondary?paper:'#e0ecfa'):c;
 function rect(a,b,c,d,color=accent){page.push({kind:'rect',x:a,y:b,w:c,h:d,color:dark?(color===accent?paper:tint(accent,.47)):color,section})}
 function draw(v,a,b,f=body,z=size,color=fg,link=''){
  for(const part of runs(v,f)){
   if(part.font==='fallback')for(const c of part.text)missing.add(c);
   page.push({kind:'text',text:part.text,x:a,y:b,font:part.font,size:z,color:ink(color),link,section});
   a+=widthOf(part.text,part.font==='fallback'?f:part.font,z);
  }
 }
 function para(value,{font=body,z=size,color=fg,indent=0,bullet=false,link='',middle=false,leading=lh}={}){
  const lines=wrapped(value,font,z,w-indent);
  lines.forEach((line,n)=>{

   if(n===0&&bullet)draw('•',x+3,y+z,body,z,fg);
   draw(line,middle?(W-widthOf(line,font,z))/2:x+indent,y+z,font,z,color,link);
   y+=leading;
  });
 }
 const p=r.personal,band=t.top==='band'||t.top==='inset',hasHeader=[p.name,p.role,p.email,p.phone,p.location,p.linkedin,...p.links].some(clean);
 const nameSize=(t.group==='Minimal'?27:t.group==='Academic'?25:28)-5*density;
 if(hasHeader){
 if(t.top==='crest'){rect(x,y-7,w,.8);rect(x,y-8,45,3);rect(x+w-45,y-8,45,3);y+=4}
 if(t.top==='mosaic'){
  rect(0,0,W,7);rect(0,7,W,6,tint(accent,.7));
  rect(0,0,W*.29,13,tint(accent,.28));rect(W*.29,0,W*.18,13,tint(accent,.53));
  rect(x-11,y+1,3.5,nameSize+size+6);
 }
 if(t.top==='overline'){rect(x,y-7,w,1);rect(x,y-9,w*.2,4);y+=2}
 if(t.top==='bookend'){rect(x,y-8,w,1);rect(x,y-9,w*.19,3);rect(W-x-w*.19,y-9,w*.19,3);y+=2}
 if(t.top==='pin')rect(center?(W-36)/2:x,y-8,36,3);
 if(t.top==='stripe')rect(0,0,W,7);
 if(t.top==='double'||t.top==='frame'){rect(x,y-8,w,1.6);if(t.top==='double')rect(x,y-5,w,.55);y+=4}
 const marker=page.length;
 const name=clean(p.name),role=clean(p.role);
 const split=t.top==='split'&&name&&role&&widthOf(name,head+'B',nameSize)+widthOf(role,body,size+2.2)+16<=w;
 if(split){
  draw(name,x,y+nameSize,head+'B',nameSize,accent);
  draw(role,W-x-widthOf(role,body,size+2.2),y+nameSize,body,size+2.2,accent);
  y+=nameSize*1.23+3;
 }else{
  if(name){para(['heavy','frame','editorial'].includes(t.top)?name.toUpperCase():name,{font:head+'B',z:nameSize,color:band?paper:t.top==='editorial'?fg:accent,middle:center,leading:nameSize*1.23});y+=2*gap}
  if(role){para(role,{font:t.top==='editorial'?bold:body,z:size+2.2,color:band?paper:accent,middle:center,leading:size+6});y+=5*gap}
 }
 const contacts=[p.email,p.phone,p.location,p.linkedin,...p.links].map(clean).filter(Boolean);
 const csize=Math.max(9.2,size-1),sep='   |   ',cs=widthOf(sep,body,csize),chains=[];
 let row=[],len=0;
 for(const v of contacts){
  const label=v.replace(/^https?:\/\/(www\.)?/i,'');
  for(const part of wrapped(label,body,csize,w)){
   const width=widthOf(part,body,csize);
   if(row.length&&len+cs+width>w){chains.push({row,len});row=[];len=0}
   if(row.length)len+=cs;
   row.push({label:part,width,url:linkTo(v)});len+=width;
  }
 }
 if(row.length)chains.push({row,len});
 for(const chain of chains){
  let left=center?(W-chain.len)/2:x;
  chain.row.forEach(({label,width,url},i)=>{
   if(i){draw(sep,left,y+csize,body,csize,band?'#dce7eb':gray);left+=cs}
   draw(label,left,y+csize,body,csize,band?paper:muted,url);left+=width;
  });
  y+=csize+4;
 }
 if(band||['wash','panel'].includes(t.top)){
  const inset=t.top==='inset'||t.top==='panel',left=inset?x-11:0,top=inset?x*.9-10:0;
  y+=11*gap;
  page.splice(marker,0,{kind:'rect',x:left,y:top,w:W-left*2,h:y-top,color:band?accent:tint(accent),section});
  if(t.top==='panel')rect(left,top,3.5,y-top);
  if(t.top==='wash')rect(0,y-1,W,1.2);
 }
 if(t.top==='split'||t.top==='bookend'||t.top==='crest'){y+=5*gap;rect(x,y,w,.8);y+=1}
 if(t.top==='rail')rect(center?x-10:x-12,x*.85,4,y-x*.85);
 if(['fine','heavy','double','frame','short'].includes(t.top)){y+=7*gap;rect(x,y,t.top==='short'?54:w,t.top==='fine'?.65:1.7);if(t.top==='double'){y+=3;rect(x,y,w,.5)}y+=1}
 }
 function heading(label){
  const z=size+(t.rule==='bold'&&!sidebar?2.6:1.1),font=(t.index===0&&!s.font?'sans':head)+'B';
  const lines=wrapped(t.caps?label.toUpperCase():label,font,z,w-16);
  if(t.rule==='tint'){rect(x,y-3,w,lines.length*(z+3)+5,tint(accent));y+=.5}
  if(t.rule==='tab'){
   const labelWidth=Math.max(...lines.map(v=>widthOf(v,font,z)))+16;
   rect(x,y-2,labelWidth,lines.length*(z+3)+3);
   if(w>labelWidth)rect(x+labelWidth,y+lines.length*(z+3),w-labelWidth,.8);
  }
  if(t.rule==='flag'){
   rect(x,y+1.4,4,z-1,secondary);rect(x+5.5,y+1.4,1.4,z-1,tint(secondary,.35));
  }
  if(t.rule==='book'){rect(x,y-2.8,w,.5);y+=.7}
  if(t.rule==='square')rect(x,y+z*.29,z*.58,z*.58);
  if(t.rule==='accent')rect(x,y+1,3,z);
  for(const line of lines){
   const len=widthOf(line,font,z),left=t.rule==='middle'?(W-len)/2:x+(['square','flag'].includes(t.rule)?14:['tint','accent','tab'].includes(t.rule)?8:0);
   if(t.rule==='middle'){const span=(w-len)/2-8;if(span>0){rect(x,y+z*.6,span,.7);rect(W-x-span,y+z*.6,span,.7)}}
   draw(line,left,y+z,font,z,t.rule==='tab'?paper:t.rule==='bold'?fg:accent);
   if(t.rule==='side'&&w-len>14)rect(left+len+10,y+z*.6,w-len-10,.8);
   y+=z+3;
  }
  if(t.rule==='book'){rect(x,y+.5,w,.85);y+=2}
  if(t.rule==='bold'){rect(x,y+.5,w,1.8);y+=2.7}
  if(['under','double'].includes(t.rule)){rect(x,y+1,w,t.rule==='under'?.85:1.3);y+=2;if(t.rule==='double'){rect(x,y+1.5,w,.45);y+=2}}
  if(t.rule==='dash'){rect(x,y+1,w,.45,tint(accent,.65));rect(x,y,33,2);y+=2}
  y+=['tint','tab'].includes(t.rule)?5+3*gap:2+4*gap;
 }
 function renderColumn(sections){
 for(const sec of sections){
  section=sec.id;const type=sec.type;
  y+=page.length?(dual?22:15)*s.spacing*gap:0;

  heading(clean(sec.heading)||sectionTypes[type][0]);
  const timeline=t.timeline&&['education','experience','projects','volunteering','certifications','achievements'].includes(type);
  let lastNode;
  if(timeline){x+=17;w-=17}
  let first=true;
  for(const it of sec.items){
   if(!Object.values(it).some(clean))continue;
   if(!first)y+=(dual?(type==='skills'?6:10):type==='skills'?1.3:type==='certifications'?3:6)*s.spacing*gap;
   first=false;
   if(!first&&dual&&['projects','experience','education'].includes(type)&&!dark)rect(x,y-4*gap,w,.45,tint(accent,.72));
   if(timeline){
    const node=y+size*.63;
    if(lastNode!==undefined)rect(x-13.5,lastNode+3,1,node-lastNode-6,tint(accent,.45));
    rect(x-16.5,node-3.5,7,7);
    rect(x-14.5,node-1.5,3,3,paper);
    lastNode=node;
   }
   if(type==='skills'){
    const label=clean(it.title),val=clean(it.detail),pre=label?label+(val?':  ':''):'',dx=widthOf(pre,bold,size);
    if(sidebar||!pre||dx>w*.5){if(pre)para(pre.trim(),{font:bold});para(val);continue}
    const lines=wrapped(val,body,size,w-dx);
    draw(pre,x,y+size,bold);
    if(!lines.length)y+=lh;
    for(const [i,line] of lines.entries()){draw(line,x+dx,y+size);y+=lh}
    continue;
   }
   const compact=(!sidebar&&(type==='certifications'||type==='achievements'))||density>=.45;
   const title=clean(it.title),date=clean(it.date),sub=clean(it.sub);

   const z=size+.35,ds=size-.25,dw=widthOf(date,body,ds);
   const tail=compact&&title&&sub?'  —  '+sub:'';
   const combined=widthOf(title,bold,z)+widthOf(tail,body,size)+dw;
   const one=combined+(date?12:0)<=w;
   if(one&&(title||date)){
    if(title)draw(title,x,y+z,bold,z,t.rule==='bold'?accent:fg);
    if(tail)draw(tail,x+widthOf(title,bold,z),y+z,body,size);
    if(date)draw(date,x+w-dw,y+z,body,ds,muted);
    y+=lh+.6;
   }else{
    para(title,{font:bold,z,color:t.rule==='bold'?accent:fg});if(date)para(date,{color:muted});
   }
   if(sub&&!(tail&&one))para(sub,{color:muted});
   if(clean(it.url))para(it.url,{color:accent,link:linkTo(it.url),z:size-.4});
   const bullet=['projects','experience','volunteering'].includes(type);
   for(const line of lineList(it.detail))para(line,{indent:bullet?14:0,bullet});
  }
  if(timeline){
   if(lastNode!==undefined&&y>lastNode+9)rect(x-13.5,lastNode+3,1,y-lastNode-5,tint(accent,.52));
   x-=17;w+=17;
  }
 }
 }
 const sections=r.sections.filter(renderable);
 const main=sections.filter(s=>!inSidebar(s)),highlights=sections.filter(inSidebar);
 // A sparse draft uses the full sheet until it has material for both columns.
 const dual=!!(t.side&&main.length&&highlights.length);
 if(dual){
  const start=y+(hasHeader?5*gap:0),gutter=(t.panel?31:23)*gap+6;
  const sideWidth=(full-gutter)*t.width,mainWidth=full-gutter-sideWidth,left=t.side==='left';
  const mainX=left?margin+sideWidth+gutter:margin;
  const sideX=left?margin:margin+mainWidth+gutter;
  const edge=(left?mainX:sideX)-gutter/2;
  if(t.panel==='rule')rect(edge,start+12,.8,Math.max(0,H-start-margin-12),tint(accent,.64));
  if(t.panel==='light'||t.panel==='solid'){
   const boxX=left?0:edge,boxW=left?edge:W-edge;
   rect(boxX,start+4,boxW,Math.max(0,H-start-4-.2),t.panel==='solid'?accent:tint(accent,.91));
   if(t.panel==='light')rect(boxX,start+4,boxW,3);
  }
  // Keep each column together in the PDF content stream for text extraction.
  x=mainX;w=mainWidth;y=start;renderColumn(main);
  const bottom=y;
  x=sideX;w=sideWidth;y=start;sidebar=true;dark=t.panel==='solid';
  renderColumn(highlights);
  y=Math.max(bottom,y);
 }else renderColumn(sections);
 // Transform both text and artwork, including link rectangles, to paper points.
 if(k!==1)for(const el of page){
  el.x*=k;el.y*=k;
  if(el.kind==='text')el.size*=k;
  else{el.w*=k;el.h*=k}
 }
 const content=(y-margin*.9)*k,usable=paperH-s.margin*1.9;
 return {dual,pages:[page],W:paperW,H:paperH,missing:[...missing],fits:content<=usable,content,usable,
  bodySize:size*k,margin:s.margin,spacing:s.spacing,adjusted:k!==1||density>(t.group==='Compact' ? .48:0),
  calibri:body==='calibri'||head==='calibri'};
}
function toSVG(doc,n,mini=false){
 let prev=null,out='';
 for(const el of doc.pages[n]){
  if(el.section!==prev){if(prev!==null)out+='</g>';prev=el.section;out+=`<g data-section="${esc(prev)}">`}
  const coords=`x="${el.x}" y="${el.y}" fill="${el.color}"`;
  if(el.kind==='rect'){out+=`<rect ${coords} width="${el.w}" height="${el.h}"/>`;continue}
  const font=el.font==='fallback'?'sans-serif':'ff'+el.font;
  out+=`<text ${coords} font-family="${font}" font-size="${el.size}" xml:space="preserve">${esc(el.text)}</text>`;
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" class="sheet" role="img" aria-label="Resume page ${n+1}" viewBox="0 0 ${doc.W} ${doc.H}">${out}${prev===null?'':'</g>'}</svg>`;
}
