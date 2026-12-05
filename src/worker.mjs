const host='https://auralitemedia.com';
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeJSON=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const org={'@type':'Organization','@id':host+'/#agency',name:'Auralite Media',url:host,logo:host+settings.logo,address:{'@type':'PostalAddress',name:settings.location},email:settings.email,telephone:settings.phone};
const brand=settings.logo==='/auralite-wordmark.webp'?'auralite media':`<img class="brand-img" src="${escapeHTML(settings.logo)}" alt="Auralite Media">`;
const foot=footer();
const serviceURL=s=>'/services/'+s.slug+'/';
const blogURL=s=>'/blog/'+s.slug+'/';
const link=s=>`<a href="${serviceURL(s)}">${escapeHTML(s.name)}</a>`;
const nav=navigation();
function page(path,title,description,body,options={}){
 const e=escapeHTML,url=host+path,privatePage=options.private;
 if(capture&&!privatePage){capture.title=title;capture.description=description;capture.copy={};copyParts(body,path,(k,v)=>{capture.copy[k]=v.replaceAll('&amp;','&');return v;});}
 if(!privatePage){
  const entry=state.pages[path];
  if(entry){
   title=entry.seoTitle||title; description=entry.description||description;
   body=applyCopy(body,path,entry.copy||{});
   if(path==='/'){
    if(entry.customHome){body='';options.script='';}
    else if(entry.photos?.hero){
     const photo=entry.photos.hero;
     body=body.replace(/<figure class="exhibit">[\s\S]*?<\/figure>/,`<figure class="exhibit studio-photo"><img src="${e(photo.src)}" alt="${e(photo.alt)}"></figure>`);
    }
   }
   body+=extraContent(entry)+(path==='/portfolio/'?projectIndex():'');
  }
 }
 const graph=[org,...(options.schema||[])];
 if(options.crumbs)graph.push({'@type':'BreadcrumbList',itemListElement:options.crumbs.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item:host+item}))});
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#7053ed"><title>${e(title)}</title><meta name="description" content="${e(description)}">${privatePage?'<meta name="robots" content="noindex,nofollow">':`<link rel="canonical" href="${e(url)}"><meta property="og:url" content="${e(url)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:type" content="${options.article?'article':'website'}"><meta property="og:image" content="${host}${escapeHTML(settings.logo)}"><script type="application/ld+json">${safeJSON({'@context':'https://schema.org','@graph':graph})}</script>`}<link rel="icon" href="${escapeHTML(settings.favicon)}"><link rel="stylesheet" href="/studio.css?v=${ASSET_VERSION}"><script src="/menu.js?v=${ASSET_VERSION}" defer></script></head><body>${nav}<main id="main"${path.startsWith('/services/')?' class="service-page"':''}>${body}</main>${foot}${path.startsWith('/dashboard/')?'<script src="/format.js?v=${ASSET_VERSION}" defer></script><script src="/blocks.js?v=${ASSET_VERSION}" defer></script>':privatePage?'':widgets()}${options.script?`<script src="/${options.script}?v=${ASSET_VERSION}" defer></script>`:''}</body></html>`;
 const publicHTML=hidden.size?html.replace(/<a\b([^>]*?) href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/gi,(anchor,before,href,after,label)=>{
  let target;
  try{target=new URL(href,url);}catch{return anchor;}
  if(target.origin!==host||!routeHidden(hidden,target.pathname))return anchor;
  return before.includes('class="wordmark"')?'<span class="wordmark">'+label+'</span>':'';
 }):html;
 return new Response(publicHTML,{status:options.status||200,headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
}
const intro=(name,desc,crumb)=>`<section class="page intro"><div class="crumb">${crumb}</div><h1>${escapeHTML(name)}</h1>${formattedBody(desc)}</section>`;
const groups=[...new Set(SERVICES.map(s=>s.group))];
function directory(){
 return page('/services/','Digital Marketing, Development & Media Services in Lahore | Auralite Media','Explore SEO, advertising, web and app development, AI automation, film production and wedding coverage from Auralite Media in Lahore, Pakistan.',intro('Explore our services.','Choose a discipline, or bring us a brief that spans several. Our agency works from Lahore with businesses and families across Pakistan.','<a href="/">Home</a> / Services')+`<section class="directory">${groups.map(g=>`<div class="directory-group"><h2>${escapeHTML(g)}</h2><div class="rows">${SERVICES.filter(s=>s.group===g).map(link).join('')}</div></div>`).join('')}</section>`+('<div class="service-reading">'+serviceFAQSection({faqs:directoryFAQs()})+'</div>'),{crumbs:[['Home','/'],['Services','/services/']]});
}
function service(s){
 const title=`${s.name} in Lahore | Auralite Media`;
 const desc=s.description||s.intro;
 return page(serviceURL(s),s.seoTitle||title,desc,intro(s.h1||s.name+' in Lahore',s.intro,'<a href="/">Home</a> / <a href="/services/">Services</a> / '+escapeHTML(s.group))+serviceLayout(s)+projectBrief({service:s.slug}),{schema:[{'@type':'Service',name:s.name,description:s.intro,url:host+serviceURL(s),provider:{'@id':org['@id']},areaServed:['Lahore','Pakistan']}],crumbs:[['Home','/'],['Services','/services/'],[s.name,serviceURL(s)]]});
}
const prefix='editor/posts/';
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function seedRecord(){return {draft:SEED,live:SEED}}
async function record(bucket,slug){
 const object=await bucket.get(prefix+slug);
 if(object)return {data:await object.json(),etag:object.etag};
 return {data:slug===SEED.slug?seedRecord():null,etag:''};
}
async function listPosts(bucket,admin=false){
 if(hidden.has('/blog/'))return [];
 const items=new Map([[SEED.slug,{...SEED,status:'Published'}]]);
 let cursor;
 do{
  const result=await bucket.list({prefix,cursor,include:['customMetadata']});
  for(const obj of result.objects){
   const slug=obj.key.slice(prefix.length),meta=obj.customMetadata;
   if(admin||meta.live==='yes')items.set(slug,{slug,title:admin?meta.draftTitle:meta.title,description:meta.description,date:meta.date,status:meta.status});
   else items.delete(slug);
  }
  cursor=result.truncated?result.cursor:null;
 }while(cursor);
 return [...items.values()].sort((a,b)=>String(b.date).localeCompare(a.date)||a.title.localeCompare(b.title));
}
const bodyHTML=formattedBody;
function article(p){
 const path=blogURL(p);
 return page(path,p.seoTitle||(p.title+' | Auralite Media'),p.description,`<section class="journal"><div class="crumb"><a href="/">Home</a> / <a href="/blog/">Blog</a></div><article><h1>${escapeHTML(p.title)}</h1><span class="micro">Auralite Media · <time>${escapeHTML(p.date.slice(0,10))}</time></span><div class="article-copy">${bodyHTML(p.body)}</div></article><p><a href="${p.slug===SEED.slug?'/services/media-coverage/':'/services/'}">${p.slug===SEED.slug?'Explore event media coverage':'Explore our services'}</a></p></section>`,{article:true,crumbs:[['Home','/'],['Blog','/blog/'],[p.title,path]],schema:[{'@type':'BlogPosting',headline:p.title,datePublished:p.date,dateModified:p.updated||p.date,description:p.description,author:{'@id':org['@id']},mainEntityOfPage:host+path}]});
}
async function journal(bucket){
 const items=await listPosts(bucket);
 return page('/blog/','Creative Agency Blog & Marketing Guides | Auralite Media','Read practical guides from Auralite Media in Lahore on briefing shoots, building websites and planning digital marketing campaigns.',intro('Agency journal.','Field notes on planning shoots, building digital experiences and bringing campaigns to life.','<a href="/">Home</a> / Blog')+`<section class="journal journal-list">${items.length?items.map(p=>`<a href="${blogURL(p)}"><time>${escapeHTML(p.date.slice(0,10))}</time><h2>${escapeHTML(p.title)}</h2><p>${escapeHTML(p.description)}</p></a>`).join(''):'<p>New articles will appear here.</p>'}</section>`,{crumbs:[['Home','/'],['Blog','/blog/']]});
}
function errorPage(msg,status=400){return page('/','Auralite Media',msg,`<section class="page"><h1>${escapeHTML(msg)}</h1><p><a href="/">Return home</a></p></section>`,{private:true,status})}
async function owner(request){
 const email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
 if(!email||!request.headers.get('oai-authenticated-user-id'))return false;
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')===OWNER_HASH;
}
async function dashboard(request,bucket,url,externalOwner){
 if(externalOwner===undefined&&!request.headers.get('oai-authenticated-user-id')&&request.method==='GET')return Response.redirect(url.origin+'/signin-with-chatgpt?return_to=%2Fdashboard%2F',302);
 if(!(externalOwner===undefined?await owner(request):externalOwner))return errorPage('Owner sign-in required',403);
 if(url.pathname!=='/dashboard/blog/' && url.pathname!=='/dashboard/inbox/')return manage(request,bucket,url);
 if(url.pathname==='/dashboard/inbox/')return request.method==='GET'?inbox(bucket,url):retryTeamEmail(request,bucket,url);
 if(request.method==='POST')return savePost(request,bucket,url);
 const slug=url.searchParams.get('edit')||'';
 if(slug&&!slugPattern.test(slug))return errorPage('Invalid article address');
 const {data,etag}=slug?await record(bucket,slug):{data:null,etag:''};
 if(slug&&!data)return errorPage('Article not found',404);
 const p=data?.draft||{},items=await listPosts(bucket,true),e=escapeHTML;
 return page('/dashboard/','Blog dashboard | Auralite Media','Write, upload and publish articles.',`<section class="page dashboard"><p><a href="/dashboard/">Website dashboard</a> · <a href="/dashboard/inbox/">Enquiry inbox</a> · <a href="/blog/">View blog</a>${externalOwner===undefined?' · <a href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a>':''}</p><h1>Blog dashboard</h1>${url.searchParams.has('saved')?'<p role="status">Article saved.</p>':''}<div class="spread"><div><h2>${slug?'Edit article':'New article'}</h2><form method="post" action="/dashboard/blog/"><input type="hidden" name="etag" value="${e(etag)}"><input type="hidden" name="editing" value="${e(slug)}"><label>Article title<input name="title" maxlength="140" value="${e(p.title)}"></label><label>URL slug<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="90" ${slug?'readonly':''} placeholder="your-article-title" value="${e(slug)}"></label><label>SEO title (optional)<input name="seoTitle" maxlength="100" value="${e(p.seoTitle)}"></label><label>Search and blog description<textarea name="description" maxlength="200">${e(p.description)}</textarea></label><label>Import article text (.md or .txt)<input type="file" id="import" accept=".md,.txt,text/plain,text/markdown"></label><small id="import-status" role="status">Import fills the article body. Separate paragraphs with a blank line and start section headings with ##.</small>${imageTools()}<label>Article body<textarea name="body" maxlength="100000">${e(p.body)}</textarea></label><div class="actions"><button name="action" value="draft">Save draft</button>${data?.live?'<button name="action" value="unpublish">Unpublish</button>':''}<button name="action" value="publish">Publish article</button></div></form></div><aside><h2>Articles</h2><div class="rows"><a href="/dashboard/blog/">Create new article</a>${items.map(p=>`<a href="/dashboard/blog/?edit=${p.slug}">${e(p.title)} · ${e(p.status)}</a>`).join('')}</div></aside></div></section>`,{private:true,script:'editor.js'});
}
async function savePost(request,bucket,url){
 if(request.headers.get('origin')!==url.origin)return errorPage('Please submit from the dashboard',403);
 const contentType=request.headers.get('content-type')||'';
 if(!contentType.startsWith('application/x-www-form-urlencoded'))return errorPage('Unsupported form',415);
 if(Number(request.headers.get('content-length')||0)>1200000)return errorPage('Article too large',413);
 const form=await request.formData(),field=k=>String(form.get(k)||'').trim();
 const title=field('title')||'Untitled article',body=field('body').replace(/\r\n/g,'\n'),description=field('description'),seoTitle=field('seoTitle'),action=field('action');
 const slug=field('slug')||field('title').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90).replace(/-$/,'')||'article-'+crypto.randomUUID().slice(0,8);
 if(!slugPattern.test(slug)||slug.length>90||!title||title.length>140||body.length>100000||description.length>200||seoTitle.length>100||!['draft','publish','unpublish'].includes(action))return errorPage('Check the title, URL, description and article length');
 const current=await record(bucket,slug);
 if((current.data&&field('editing')!==slug)||field('etag')!==current.etag||(!current.data&&field('editing')))return errorPage('The URL is taken or the article has changed. Reopen it before saving.',409);
 const now=new Date().toISOString(),draft={slug,title,description,seoTitle,body,date:current.data?.live?.date||now,updated:now};
 const live=action==='publish'?draft:action==='unpublish'?null:current.data?.live||null;
 const result=await bucket.put(prefix+slug,JSON.stringify({live,draft}),{onlyIf:current.etag?{etagMatches:current.etag}:{etagDoesNotMatch:'*'},customMetadata:{live:live?'yes':'no',title:live?.title||'',draftTitle:title,description:live?.description||'',date:live?.date||now,status:action==='publish'?'Published':live?'Unpublished edits':'Draft'}});
 if(!result)return errorPage('Another edit was saved first. Reopen the article.',409);
 return Response.redirect(`${url.origin}/dashboard/blog/?edit=${slug}&saved=1`,303);
}
const redirects={'/services/seo/':'/services/seo-services/','/services/brand-building/':'/services/brand-strategy/','/services/paid-advertising/':'/services/ppc-management/','/services/photography-motion-design/':'/services/commercial-photography/','/contact-us/':'/contact/','/about-us/':'/about/','/approach/':'/#process'};
async function route(request,env){
 const url=new URL(request.url),path=url.pathname,bucket=env.BUCKET;
 if(routeHidden(hidden,path))return errorPage('Page not found',404);
 if(path.startsWith('/studio-assistant/'))return assistantRoute(request,env,url);
 if(path.startsWith('/dashboard/')&&['GET','POST'].includes(request.method))return dashboard(request,bucket,url,env.externalOwner);
 if(path==='/contact/'&&request.method==='POST')return receiveEnquiry(request,bucket,url);
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 if(path in ASSETS&&Object.hasOwn(ASSETS,path)){
  const type={woff:'font/woff',webp:'image/webp',css:'text/css',js:'text/javascript',txt:'text/plain'}[path.split('.').pop()];
  return new Response(Uint8Array.from(atob(ASSETS[path]),c=>c.charCodeAt(0)),{headers:{'content-type':type,'cache-control':'public, max-age=3600'}});
 }
 if(path==='/robots.txt')return new Response(`User-agent: *\nAllow: /\nSitemap: ${host}/sitemap.xml\n`,{headers:{'content-type':'text/plain'}});
 if(path==='/sitemap.xml'){
  const urls=[...Object.keys(state.pages).filter(p=>isCustom(p)||Object.hasOwn(STANDARD,p)),'/','/services/','/blog/','/about/','/contact/',...SERVICES.map(serviceURL),...SERVICES.flatMap(s=>s.children.map(c=>specialURL(s,c))),...(await listPosts(bucket)).map(blogURL)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.filter(p=>!routeHidden(hidden,p)).map(p=>`<url><loc>${host+p}</loc></url>`).join('')}</urlset>`,{headers:{'content-type':'application/xml','cache-control':'no-store'}});
 }
 if(!path.endsWith('/')&&/^\/(?:about|contact|services|blog|dashboard)(?:\/[a-z0-9-]+){0,2}$/.test(path))return Response.redirect(url.origin+path+'/'+url.search,301);
 if(Object.hasOwn(redirects,path))return Response.redirect(url.origin+redirects[path],301);
 if(path==='/')return page('/','Creative & Digital Marketing Agency in Lahore | Auralite Media','Auralite Media is a digital marketing agency in Lahore, Pakistan. Explore SEO, paid media, web development, AI automation, photography and film production.',HOME.replace('<div class="cards" id="cards"', '<div class="cards" id="cards" data-studies="'+escapeHTML(JSON.stringify(STUDIES.map((_,i)=>({...state.pages['/']?.studies?.[i],photo:state.pages['/']?.photos?.['card'+i]}))))+'"')+'<section class="page"><h2>Find your service</h2><div class="home-links">'+['seo-services','website-development','ai-automation','media-production','wedding-coverage','brand-strategy'].map(slug=>SERVICES.find(s=>s.slug===slug)).filter(Boolean).map(link).join('')+'</div></section>',{script:'motion.js'});
 if((isCustom(path)||Object.hasOwn(STANDARD,path))&&Object.hasOwn(state.pages,path)){const p=state.pages[path];return page(path,p.name,p.description,intro(p.name,'','<a href="/">Home</a>'));}
 if((isCustom(path+'/')||Object.hasOwn(STANDARD,path+'/'))&&Object.hasOwn(state.pages,path+'/'))return Response.redirect(url.origin+path+'/'+url.search,301);
 if(path==='/services/')return directory();
 if(path==='/about/')return aboutPage();
 if(path==='/contact/thanks/')return page(path,'Enquiry received | Auralite Media','Your project brief was received.',intro('Thank you.','Your enquiry has reached our agency inbox. We’ll reply using the contact details you provided.','<a href="/">Home</a> / Contact us'),{private:true});
 if(path==='/contact/'){
  const parent=SERVICES.find(s=>s.slug===url.searchParams.get('service')),child=parent?.children.find(c=>c.slug===url.searchParams.get('focus'));
  return contactPage({service:parent?.slug,message:child?'I’m interested in '+child.name+'. ':''});
 }
 for(const parent of SERVICES){const child=parent.children.find(c=>specialURL(parent,c)===path);if(child)return subpage(parent,child)}
 if(path==='/blog/')return journal(bucket);
 const serviceItem=SERVICES.find(s=>serviceURL(s)===path);
 if(serviceItem)return service(serviceItem);
 const match=path.match(/^\/blog\/([a-z0-9-]{1,90})\/$/);
 if(match){const {data}=await record(bucket,match[1]);if(data?.live)return article(data.live)}
 return errorPage('Page not found',404);
}
const worker={async fetch(request,env){
 try{const response=await route(request,env);return request.method==='HEAD'?new Response(null,response):response}
 catch{ return errorPage('Temporarily unavailable. Please try again.',503)}
}};


