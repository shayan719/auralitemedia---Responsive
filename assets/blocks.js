// The body field stays the canonical value so existing posts, imports and uploads round-trip.
function attachContentEditor(source){
 const form=source.form,required=source.required;
 const root=document.createElement('section');root.className='block-editor';root.setAttribute('aria-label','Content editor');
 source.closest('label').after(root);
 const tools=document.createElement('div');tools.className='block-tools';
 const list=document.createElement('div');list.className='block-list';
 root.append(tools,list);
 const sourceBar=source.nextElementSibling;
 const fileInput=form.querySelector('.picture');
 let rows=[],rawMode=false;
 function button(parent,text,fn){
  const el=document.createElement('button');el.type='button';el.textContent=text;el.onclick=fn;parent.append(el);return el;
 }
 function parse(text){
  const cta=text.match(/^!cta \[([^\]\n]*)\]\(([^\n]*)\)$/);
  if(cta)return {kind:'CTA button',value:cta[1],path:cta[2]};
  const h=text.match(/^(#{1,6}) ([^\n]+)$/);
  if(h)return {kind:'Heading '+h[1].length,value:h[2]};
  const pic=text.match(/^!\[([^\]\n]*)\]\((\/media\/[a-f0-9-]+\.(?:png|jpg|gif|webp|ico))\)$/);
  if(pic)return {kind:'Picture',value:pic[1],path:pic[2]};
  return {kind:'Paragraph',value:text};
 }
 function serialize(row){
  if(row.kind==='CTA button')return '!cta ['+row.value.replace(/[\]\n]/g,' ')+']('+row.path+')';
  if(row.kind==='Picture')return '!['+row.value.replace(/[\]\n]/g,' ')+']('+row.path+')';
  if(row.kind.startsWith('Heading'))return row.value.trim()?'#'.repeat(Number(row.kind.slice(-1)))+' '+row.value.replace(/\n/g,' '):'';
  return row.value;
 }
 function write(){source.value=rows.map(serialize).filter(Boolean).join('\n\n');}
 function load(){rows=source.value.split(/\n\s*\n/).filter(Boolean).map(parse);render();}
 function render(focus){
  list.replaceChildren();
  for(const [i,row] of rows.entries()){
   const card=document.createElement('section');card.className='content-block';
   const label=document.createElement('label');label.textContent=row.kind==='Picture'?'Picture description':row.kind;
   const input=document.createElement(row.kind==='Paragraph'?'textarea':'input');input.value=row.value;if(input.tagName==='TEXTAREA')input.rows=3;
   input.oninput=()=>{row.value=input.value;write();};label.append(input);
   if(row.kind==='Picture'){const img=document.createElement('img');img.src=row.path;img.alt='';card.append(img);}
   card.append(label);const controls=document.createElement('div');controls.className='block-tools';
   if(row.kind==='CTA button'){
    const destination=document.createElement('label');destination.textContent='Button destination';
    const url=document.createElement('input');url.value=row.path;url.placeholder='/contact/';
    url.oninput=()=>{row.path=url.value.trim();write();};destination.append(url);card.append(destination);
   }else if(row.kind!=='Picture'){
    for(const action of ['Bold','Italic','Link',...(row.kind==='Paragraph'?['Bullets','Numbered list','Anchor']:[])]){
     button(controls,action,()=>{
      const start=input.selectionStart,end=input.selectionEnd,sel=input.value.slice(start,end);
      let value;
      if(action==='Link'){const url=prompt('Destination URL, page path or #section');if(!url)return;const title=sel||prompt('Link text');if(!title)return;value='['+title+']('+url+')';}
      else if(action==='Anchor'){const id=prompt('Section ID, such as pricing');if(!id||!/^[a-z][\w-]*$/i.test(id))return;value='\n\n{#'+id+'}\n\n'+sel;}
      else if(action==='Bullets'||action==='Numbered list')value='\n\n'+(sel||'List item').split('\n').map((s,j)=>(action==='Bullets'?'- ':j+1+'. ')+s).join('\n')+'\n\n';
      else {const mark=action==='Bold'?'**':'*';value=mark+(sel||'text')+mark;}
      input.setRangeText(value,start,end,'end');input.oninput();input.focus();
     });
    }
   }
   for(const [title,step] of [['Move up',-1],['Move down',1]]){
    const btn=button(controls,title,()=>{[rows[i],rows[i+step]]=[rows[i+step],rows[i]];write();render(i+step);});
    btn.disabled=i+step<0||i+step>=rows.length;
   }
   button(controls,'Remove',()=>{if(row.value&&!confirm('Remove this content block?'))return;rows.splice(i,1);write();render();});
   card.append(controls);list.append(card);if(i===focus)input.focus();
  }
 }
 button(tools,'Add paragraph',()=>{rows.push({kind:'Paragraph',value:''});render(rows.length-1);});
 button(tools,'Add CTA button',()=>{rows.push({kind:'CTA button',value:'Contact us',path:'/contact/'});write();render(rows.length-1);});
 const level=document.createElement('select');level.setAttribute('aria-label','Heading level');
 for(const n of [2,3,4,5,6,1])level.add(new Option('H'+n,String(n)));tools.append(level);
 button(tools,'Add heading',()=>{rows.push({kind:'Heading '+level.value,value:''});render(rows.length-1);});
 if(fileInput)button(tools,'Add picture',()=>{source.setSelectionRange(source.value.length,source.value.length);fileInput.click();});
 const toggle=button(tools,'Edit source',()=>{
  rawMode=!rawMode;source.hidden=!rawMode;if(sourceBar?.classList.contains('format-bar'))sourceBar.hidden=!rawMode;
  list.hidden=rawMode;toggle.textContent=rawMode?'Back to blocks':'Edit source';
  for(const el of tools.children)if(el!==toggle)el.hidden=rawMode;
  if(rawMode)source.focus();else load();
 });
 source.hidden=true;source.required=false;if(sourceBar?.classList.contains('format-bar'))sourceBar.hidden=true;
 source.addEventListener('input',()=>{if(!rawMode)load();});
 form.addEventListener('submit',e=>{if(required&&!source.value.trim()){e.preventDefault();alert('Add some content before saving.');tools.firstChild.focus();}});
 load();
}
document.querySelectorAll('textarea[name="body"]').forEach(attachContentEditor);
