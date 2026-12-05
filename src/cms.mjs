const SERVICES=state.services, settings=state.settings;
const isCustom=path=>/^\/(?:pages|portfolio)\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(path);
let capture=null;
function contactLinks(){
 const e=escapeHTML;
 return `<span>${e(settings.location)}</span><a href="tel:${e(settings.phone.replace(/[^+\d]/g,''))}">${e(settings.phone)}</a><a href="mailto:${e(settings.email)}">${e(settings.email)}</a><a href="https://wa.me/${e(settings.whatsapp.replace(/\D/g,''))}">WhatsApp</a>`;
}
function menuLinks(){
 return Object.entries({...Object.fromEntries(Object.entries(builtins).map(([k,name])=>[k,{name}])),...state.pages})
 .filter(([path,p])=>p.menu??['/about/','/blog/'].includes(path))
 .sort((a,b)=>(a[1].order||0)-(b[1].order||0))
 .map(([path,p])=>`<a href="${escapeHTML(path)}">${escapeHTML(p.label||p.name||builtins[path])}</a>`).join('');
}
function imageBlock(block){
 const m=block.trim().match(/^!\[([^\]\n]*)\]\(([^)]+)\)$/);
 return m&&mediaPattern.test(m[2])?`<img class="story-image" loading="lazy" src="${m[2]}" alt="${escapeHTML(m[1])}">`:'';
}
function extraContent(entry){return entry.body?`<section class="journal article-copy">${bodyHTML(entry.body)}</section>`:''}
function imageTools(){return '<div class="image-tools"><label>Insert a picture<input type="file" class="picture" accept="image/png,image/jpeg,image/webp,image/gif"></label><small role="status">Choose an image up to 2 MB. Add a description in the picture block.</small></div>'}
// Only edit the static portion. Directory links, articles and submitted form values remain live.
function copyParts(body,path,visit){
 const ends={'/':'<section class="page"><h2>Find','/about/':'<aside','/contact/':'<address','/services/':'<section class="directory','/blog/':'<section class="journal journal-list'};
 if(!ends[path])return body;
 const pos=body.indexOf(ends[path]), end=pos<0?body.length:pos;
 let index=0;
 const source=body.slice(0,end);
 return source.replace(/>([^<>]+)</g,(all,value,offset)=>value.trim()?`>${visit('t'+index++,value,/<a(?:\s[^>]*)?$/.test(source.slice(0,offset)))}<`:all)+body.slice(end);
}
function applyCopy(body,path,copy){return copyParts(body,path,(key,original,inLink)=>Object.hasOwn(copy,key)?inlineText(copy[key],!inLink):original);}
function field(name,label,value='',kind='text',required=false){
 const e=escapeHTML, attrs=`name="${name}"`;
 return `<label>${e(label)}${kind==='area'?`<textarea ${attrs} rows="4">${e(value)}</textarea>`:`<input ${attrs} type="${kind}" value="${e(value)}">`}</label>`;
}
function toggle(name,label,on){return `<label class="check"><input type="checkbox" name="${name}" ${on?'checked':''}>${label}</label>`;}
const sections=['Pages','Portfolio','Services','Settings','Visibility'];
const savedHidden=hiddenRoutes(state);
const adminBase='/dashboard/';
const editURL=(tab,id='')=>adminBase+'?tab='+tab+(id?'&id='+encodeURIComponent(id):'');
function itemLink(tab,id,name){
 if(id){
  const path=tab==='services'?'/services/'+id+'/':id;
  if(routeHidden(savedHidden,path))name+=' (hidden)';
 }
 return `<a href="${escapeHTML(editURL(tab,id))}">${escapeHTML(name)}</a>`;}
function shell(title,body,url){
 return page(adminBase,title+' | Website dashboard','Private website editor.',`<section class="cms"><p class="micro">Auralite Media / Agency</p><h1>Website dashboard</h1><nav class="cms-tabs">${sections.map(t=>itemLink(t.toLowerCase(),'',t)).join('')}<a href="/dashboard/blog/">Blog posts</a><a href="/dashboard/inbox/">Enquiry inbox</a></nav>${url.searchParams.has('saved')?'<p role="status">Changes saved.</p>':''}<h2>${escapeHTML(title)}</h2>${body}</section>`,{private:true,script:'cms.js'});
}
function visibilityGroups(){
 const pages=Object.entries({...builtins,...Object.fromEntries(Object.entries(state.pages).map(([path,p])=>[path,p.name]))});
 return {
  Pages:pages.filter(([path])=>path==='/portfolio/'||!path.startsWith('/portfolio/')),
  'Portfolio projects':pages.filter(([path])=>path!=='/portfolio/'&&path.startsWith('/portfolio/')),
  Services:SERVICES.flatMap(s=>[[serviceURL(s),s.name],...s.children.map(c=>[specialURL(s,c),s.name+' / '+c.name])])
 };
}
function visibilityForm(url){
 const groups=Object.entries(visibilityGroups()).filter(([,items])=>items.length);
 const fields=groups.map(([title,items])=>'<fieldset><legend>'+title+'</legend>'+items.map(([path,name])=>
  '<label class="check"><input type="checkbox" name="hiddenPath" value="'+escapeHTML(path)+'" '+(savedHidden.has(path)?'checked':'')+'>'+escapeHTML(name)+'</label>'
 ).join('')+'</fieldset>').join('');
 return shell('Website visibility','<p>Check the items you want to hide, then save. Uncheck an item to make it live again. Hiding Portfolio, Blog or Services also hides everything under that section.</p><form class="cms-form" method="post"><input type="hidden" name="revision" value="'+escapeHTML(revision)+'">'+fields+'<button class="btn">Save visibility</button></form>',url);
}
function updateVisibility(form){
 const next=new Set(form.getAll('hiddenPath'));
 const groups=visibilityGroups();
 for(const [path,name] of [...groups.Pages,...groups['Portfolio projects']]){
  if(next.has(path)||state.pages[path]?.hidden){
   state.pages[path]??={name};
   state.pages[path].hidden=next.has(path);
  }
 }
 for(const s of SERVICES){
  s.hidden=next.has(serviceURL(s));
  for(const c of s.children)c.hidden=next.has(specialURL(s,c));
 }
}
async function manage(request,bucket,url){
 if(url.pathname==='/dashboard/upload/')return uploadImage(request,bucket,url);
 if(url.pathname!==adminBase)return errorPage('Dashboard page not found',404);
 const tab=url.searchParams.get('tab')||'pages',id=url.searchParams.get('id')||'';
 if(!sections.some(name=>name.toLowerCase()===tab))return errorPage('Unknown section',404);
 const [parentSlug,childSlug]=id.split('/');
 const parent=SERVICES.find(s=>s.slug===parentSlug),child=parent?.children.find(c=>c.slug===childSlug);
 const newItem=id==='new'||childSlug==='new';
 if(tab==='portfolio'&&id&&!newItem&&(!id.startsWith('/portfolio/')||!Object.hasOwn(state.pages,id)))return errorPage('Project not found',404);
 if(tab==='portfolio'&&!id)return shell('Portfolio projects','<div class="cms-list">'+itemLink(tab,'new','+ Add project')+Object.entries(state.pages).filter(([k])=>k.startsWith('/portfolio/')&&k!=='/portfolio/').map(([k,v])=>itemLink(tab,k,v.name)).join('')+'</div>',url);
 if(tab==='services'&&id&&!newItem&&!(childSlug?child:parent))return errorPage('Service not found',404);
 if(tab==='pages'&&id&&!newItem&&!Object.hasOwn(builtins,id)&&!Object.hasOwn(state.pages,id))return errorPage('Page not found',404);
 if(request.method==='POST')return updateContent(request,bucket,url,{tab,id,parent,child,newItem,childSlug});
 if(tab==='visibility')return visibilityForm(url);
 if(tab==='pages'&&!id)return shell('Pages',`<div class="cms-list">${itemLink(tab,'new','+ Add page')}${Object.entries({...builtins,...Object.fromEntries(Object.entries(state.pages).filter(([k])=>!k.startsWith('/portfolio/')||k==='/portfolio/').map(([k,v])=>[k,v.name]))}).map(([k,v])=>itemLink(tab,k,v)).join('')}</div>`,url);
 if(tab==='services'&&!id)return shell('Services',`<div class="cms-list">${itemLink(tab,'new','+ Add service')}${SERVICES.map(s=>`<section><h3>${itemLink(tab,s.slug,s.name)}</h3>${s.children.map(c=>itemLink(tab,s.slug+'/'+c.slug,c.name)).join('')}${itemLink(tab,s.slug+'/new','+ Add subservice')}</section>`).join('')}</div>`,url);
 const p=tab!=='services'?(state.pages[id]||{}):childSlug?(child||{}):(parent||{});
 let body='',title='';
 if(tab==='settings'){
  title='Contact details and branding';
  for(const [k,label] of Object.entries({phone:'Mobile number',whatsapp:'WhatsApp number with country code',email:'Email address',location:'Agency location'}))body+=field(k,label,settings[k],k==='email'?'email':'text',true);
  body+=field('footerText','Footer introduction',settings.footerText??'A marketing agency bringing brand, film and digital experiences together.','area');
  for(const k of Object.keys(networks))body+=field('social'+k,k+' profile URL (optional)',settings.social?.[k],'url');
  for(const k of ['logo','favicon'])body+=`<label>${k==='logo'?'Logo':'Favicon'}<img class="cms-thumb" src="${escapeHTML(settings[k])}" alt="Current ${k}"><input type="hidden" name="${k}" value="${escapeHTML(settings[k])}"><input type="file" class="brand-upload" data-field="${k}" accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon"><small role="status"></small></label>`;
 }else{
  title=(newItem?'Add ':'Edit ')+(tab==='portfolio'?'project':tab==='pages'?'page':childSlug?'subservice':'service');
  if(newItem)body+=field('slug','URL slug (lowercase words with hyphens)','','text',true);
  body+=field('name',tab==='portfolio'?'Project name':tab==='pages'?'Page name':'Service name',p.name||builtins[id]||'','text',true);
  body+=toggle('hidden','Hide from public website',p.hidden);
  if(id==='/portfolio/'||id==='/services/'||id==='/blog/'||(tab==='services'&&!childSlug))body+='<small>Hiding this section also hides its entries. Each entry keeps its own visibility setting.</small>';
  if(tab==='services'||id==='/services/'){
   if(tab==='services')body+=field('sidebar','Sidebar content (optional; leave blank for full-width text)',p.sidebar,'area');
   const faqRow=(q='',a='')=>'<fieldset class="faq-row"><legend>FAQ</legend>'+field('faqQ','Question',q)+field('faqA','Answer',a,'area')+'<button type="button" data-remove-faq>Remove FAQ</button></fieldset>';
   body+='<section data-faq-editor><h3>Frequently asked questions</h3><div data-faq-list>'+(id==='/services/'?directoryFAQs():serviceFAQs(p)).map(f=>faqRow(f.q,f.a)).join('')+'</div><template>'+faqRow()+'</template><button type="button" data-add-faq>Add FAQ</button></section>';
  }
  if(tab==='services'){
   if(!childSlug)body+=field('h1','Page heading (H1)',p.h1);
   if(!childSlug)body+=field('group','Dropdown group',p.group,'text',true);
   for(const [k,label] of Object.entries(childSlug?{intro:'Introduction',process:'Approach',outputs:'Deliverables (separate with semicolons)'}:{intro:'Introduction',heading:'Section heading',process:'Approach',outputs:'Deliverables (separate with semicolons)'}))body+=field(k,label,p[k],'area',k==='intro');
  }
  let defaults={};
  if(tab==='pages'&&Object.hasOwn(builtins,id)){
   capture={};await route(new Request(url.origin+id),{BUCKET:bucket});defaults=capture;capture=null;
   body+='<details><summary>Edit existing page text</summary>'+Object.entries(defaults.copy).map(([key,v])=>field(key,'Page text',p.copy?.[key]??v)).join('')+'</details>';
  }
  if(id==='/'){
   body+=toggle('customHome','Build the whole homepage from the content editor below',p.customHome);
   body+='<p>Use the agency layout to keep the existing sections, or build your own layout with headings, paragraphs, links and photos in any order.</p><details><summary>Agency layout pictures</summary>';
   for(const [key,label] of Object.entries({hero:'Hero picture',card0:'First expertise card',card1:'Second expertise card',card2:'Third expertise card'})){
    const img=p.photos?.[key]||{};
    body+=`<fieldset><legend>${label}</legend><label><img class="cms-thumb" ${img.src?'src="'+escapeHTML(img.src)+'"':''} alt=""><input type="hidden" name="${key}Src" value="${escapeHTML(img.src||'')}"><input type="file" class="brand-upload" data-field="${key}Src" accept="image/png,image/jpeg,image/webp,image/gif"><small role="status"></small></label>${field(key+'Alt','Picture description',img.alt)}${toggle(key+'Clear','Restore original artwork',false)}</fieldset>`;
   }
   body+='</details>';
  }
  if(id==='/')body+='<details><summary>Homepage motion studies and expertise cards</summary>'+STUDIES.map((study,i)=>Object.keys(study).map(k=>field('study'+i+k,'Study '+(i+1)+' · '+({title:'Artwork title',service:'Card heading',copy:'Card text'}[k]),p.studies?.[i]?.[k]??study[k])).join('')).join('')+'</details>';
  body+=field('seoTitle' ,'Meta title',p.seoTitle??defaults.title??'')+field('description','Meta description',p.description??defaults.description??'','area')+field('body',(tab==='pages'||tab==='portfolio')&&isCustom(id)||id==='new'&&tab==='pages'?'Page content':'Content editor',p.body,'area')+imageTools();
  if(tab!=='portfolio')body+=toggle('menu',tab==='services'?'Show in services dropdown':'Show in main navigation',p.menu??(tab==='services'||['/about/','/blog/'].includes(id)));
  if(id.startsWith('/pages/')||newItem&&tab==='pages')body+=toggle('footer','Show in footer',p.footer);
  if(tab==='pages')body+=field('label','Menu label',p.label)+field('order','Menu order (lower numbers first)',p.order||0,'number');
 }
 return shell(title,`<form class="cms-form" method="post"><input type="hidden" name="revision" value="${escapeHTML(revision)}">${body}<button class="btn">${tab==='settings'?'Publish changes':'Save changes'}</button>${!newItem&&(tab==='services'||(tab==='pages'||tab==='portfolio')&&isCustom(id))?'<button class="remove-entry" name="action" value="remove" formnovalidate>Delete '+(tab==='portfolio'?'project':tab==='pages'?'page':childSlug?'subservice':'service and its subservices')+'</button>':''}</form>`,url);
}
async function updateContent(request,bucket,url,{tab,id,parent,child,newItem,childSlug}){
 if(request.headers.get('origin')!==url.origin)return errorPage('Submit from this website',403);
 if(!(request.headers.get('content-type')||'').startsWith('application/x-www-form-urlencoded'))return errorPage('Unsupported form',415);
 const raw=await request.text();
 if(raw.length>1000000)return errorPage('Content is too large',413);
 const form=new URLSearchParams(raw),get=k=>(form.get(k)||'').replace(/\r\n?/g,'\n').trim();
 if(get('revision')!==revision)return errorPage('Another change was published. Reopen the editor.',409);
 if(tab==='visibility'){
  updateVisibility(form);
 }else if(get('action')==='remove'){
  if((tab==='pages'||tab==='portfolio')&&isCustom(id)&&Object.hasOwn(state.pages,id))delete state.pages[id];
  else if(tab==='services'&&!newItem&&(parent||child)){
   const list=childSlug?parent.children:SERVICES;
   list.splice(list.indexOf(childSlug?child:parent),1);
  }else return errorPage('This item cannot be removed');
  id='';
 }else if(tab==='settings'){
  const next=Object.fromEntries(Object.keys(defaultSettings).map(k=>[k,get(k)]));
  if(next.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email)||next.phone&&!/^\+?[\d\s()-]{5,35}$/.test(next.phone)||next.whatsapp&&!/^\+?[\d\s()-]{5,35}$/.test(next.whatsapp)||['logo','favicon'].some(k=>next[k]!==defaultSettings[k]&&!mediaPattern.test(next[k])))return errorPage('Check contact details and image selections');
  next.footerText=get('footerText');next.social={};
  for(const k of Object.keys(networks)){const value=get('social'+k);if(!value)continue;try{if(new URL(value).protocol!=='https:')throw Error();}catch{return errorPage('Enter a full HTTPS profile link for '+k);}next.social[k]=value;}
  state.settings=next;
 }else{
  const slug=get('slug')||get('name').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90).replace(/-$/,'')||'entry-'+crypto.randomUUID().slice(0,8);
  if(!id||newItem&&(!slugPattern.test(slug)||slug.length>90))return errorPage('Enter a name and a valid URL slug');
  const item={hidden:form.has('hidden'),name:get('name')||'Untitled',seoTitle:get('seoTitle'),description:get('description'),body:get('body'),menu:form.has('menu')};
  if(tab==='services'||id==='/services/'){
   const answers=form.getAll('faqA');
   item.faqs=form.getAll('faqQ').map((q,i)=>({q:q.trim(),a:(answers[i]||'').trim()})).filter(f=>f.q||f.a);
  }
  if(tab==='pages'||tab==='portfolio'){
   item.footer=form.has('footer');
   if(newItem){id=(tab==='portfolio'?'/portfolio/':'/pages/')+slug+'/';if(Object.hasOwn(state.pages,id))return errorPage('Page address already exists',409);}
   item.label=get('label');item.order=Number(get('order'))||0;
   item.copy=Object.fromEntries([...form].filter(([k])=>/^t\d+$/.test(k)));
   if(id==='/'){
    item.customHome=form.has('customHome');

    item.photos={};
    for(const key of ['hero','card0','card1','card2']){
     const src=get(key+'Src');
     if(src && !form.has(key+'Clear')){
      if(!mediaPattern.test(src))return errorPage('Choose an uploaded homepage image.');
      item.photos[key]={src,alt:get(key+'Alt')};
     }
    }
   }
   if(id==='/')item.studies=STUDIES.map((study,i)=>Object.fromEntries(Object.entries(study).map(([k,v])=>[k,get('study'+i+k)||v])));
   state.pages[id]=item;
  }else{
   item.sidebar=get('sidebar');
   if(childSlug&&!parent)return errorPage('Parent service not found',404);
   const list=childSlug?parent.children:SERVICES;
   for(const k of childSlug?['intro','process','outputs']:['h1','group','heading','intro','process','outputs','question','answer']){
    item[k]=get(k);
   }
   if(newItem){
    item.slug=slug;if(item.slug==='new'||list.some(s=>s.slug===item.slug)||(!childSlug&&Object.hasOwn(redirects,'/services/'+item.slug+'/')))return errorPage('Service address already exists',409);
    if(!childSlug)item.children=[];list.push(item);id=(childSlug?parent.slug+'/':'')+item.slug;
   }else Object.assign(childSlug?child:parent,item);
  }
 }
 const ok=await bucket.put(stateKey,JSON.stringify(state),{onlyIf:revision?{etagMatches:revision}:{etagDoesNotMatch:'*'}});
 if(!ok)return errorPage('Another change was published. Reopen the editor.',409);
 return Response.redirect(url.origin+editURL(tab,id)+'&saved=1',303);
}
async function uploadImage(request,bucket,url){
 if(request.method!=='POST'||request.headers.get('origin')!==url.origin)return new Response('Open the dashboard to upload.',{status:403});
 const data=new Uint8Array(await request.arrayBuffer());
 if(!data.length||data.length>2000000)return new Response('Choose an image up to 2 MB.',{status:413});
 const sig=(...bytes)=>bytes.every((v,i)=>data[i]===v);
 const ext=sig(137,80,78,71,13,10,26,10)?'png':sig(255,216,255)?'jpg':sig(71,73,70,56)?'gif':sig(82,73,70,70)&&String.fromCharCode(...data.slice(8,12))==='WEBP'?'webp':sig(0,0,1,0)?'ico':'';
 if(!ext)return new Response('Choose PNG, JPEG, WebP, GIF or ICO.',{status:415});
 const key='media/'+crypto.randomUUID()+'.'+ext;
 const type='image/'+({jpg:'jpeg',ico:'x-icon'}[ext]||ext);
 const ok=await bucket.put(key,JSON.stringify({type,data:Buffer.from(data).toString('base64')}));
 return ok?Response.json({path:'/'+key}):new Response('Upload failed.',{status:503});
}
