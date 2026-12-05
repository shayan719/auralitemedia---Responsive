const groupsForMenu=[...new Set(SERVICES.filter(s=>s.menu!==false).map(s=>s.group))];
const specialURL=(parent,child)=>serviceURL(parent)+child.slug+'/';
function specialLinks(parent){return parent.children.map(c=>`<a href="${specialURL(parent,c)}">${escapeHTML(c.name)}</a>`).join('')}
function navigation(){
 return `<a class="skip" href="#main">Skip to content</a><header class="mast"><a class="wordmark" href="/">${brand}</a><nav aria-label="Primary">${hidden.has('/services/')?'':`<div class="services-menu"><button type="button" class="nav-trigger" aria-expanded="false" aria-controls="services-panel">Services</button><noscript><style>.mast .nav-trigger{display:none!important}</style><a href="/services/">Services</a></noscript><div class="flyout" id="services-panel" hidden><div class="fly-head"><a href="/services/">View all services</a></div>${groupsForMenu.map((g,i)=>`<details name="disciplines" class="discipline" ${i===0?'open':''}><summary>${escapeHTML(g)}</summary><div class="branch-grid">${SERVICES.filter(s=>s.group===g && s.menu!==false).map(s=>`<section><a class="branch" href="${serviceURL(s)}">${escapeHTML(s.name)}</a><div class="twigs">${specialLinks({...s,children:s.children.filter(c=>c.menu!==false)})}</div></section>`).join('')}</div></details>`).join('')}</div></div>`}${menuLinks()}</nav><a class="contact" href="/contact/">Contact us</a></header>`;
}
function subpage(parent,child){
 const path=specialURL(parent,child);
 const crumbs=[['Home','/'],['Services','/services/'],[parent.name,serviceURL(parent)],[child.name,path]];
 return page(path,child.seoTitle||`${child.name} in Lahore | Auralite Media`,child.description||child.intro,intro(child.name,child.intro,`<a href="/services/">Services</a> / <a href="${serviceURL(parent)}">${escapeHTML(parent.name)}</a>`)+serviceLayout(child,parent)+projectBrief({service:parent.slug,message:'I’m interested in '+child.name+'. '}),{crumbs,schema:[{'@type':'Service',name:child.name,serviceType:parent.name,provider:{'@id':org['@id']},areaServed:['Lahore','Pakistan'],url:host+path}]});
}
function aboutPage(){
 const desc='Meet Auralite Media, a digital marketing agency in Lahore connecting brand strategy, marketing, production and development for clients across Pakistan.';
 return page('/about/','About Auralite Media | Creative Agency in Lahore',desc,intro('About Auralite Media','We’re a digital marketing agency in Lahore, Pakistan. We bring the people shaping a brand’s story into the same conversation as the people designing its website, producing its films and planning its campaigns.','<a href="/">Home</a> / About us')+`<section class="page spread"><div><h2>What that looks like on a project</h2><p>A product launch can start with a positioning session, move into a shoot and end with a landing page and paid campaign. We agree on the audience and message first, so the photographer, writer and developer are making decisions for the same launch.</p><h2>How we work with you</h2><p>Bring the brief at the stage it’s in. A date and a venue are a starting point for event coverage. A sketch of a sales process can start a CRM project. We clarify deliverables, approvals and timing together before production.</p><p class="studio-cta"><a class="btn" href="/contact/">Start a conversation</a></p></div><aside class="deliver"><strong>Inside the agency</strong><div class="rows">${['brand-strategy','media-production','website-development','seo-services','ai-automation'].map(k=>SERVICES.find(s=>s.slug===k)).filter(Boolean).map(link).join('')}<a href="/services/">Explore all services</a></div></aside></section>`,{crumbs:[['Home','/'],['About us','/about/']],schema:[{'@type':'AboutPage',about:{'@id':org['@id']}}]});
}
function enquiryForm(values={},issue=''){
 const v=k=>escapeHTML(values[k]||'');
 return `<form class="enquiry" method="post" action="/contact/">${issue?`<p role="alert" class="form-error">${escapeHTML(issue)}</p>`:''}<label>Your name<input placeholder="Full name" name="name" autocomplete="name" maxlength="100" value="${v('name')}" required></label><label>Email address<input placeholder="you@company.com" type="email" name="email" autocomplete="email" maxlength="180" value="${v('email')}" required></label><label>Phone (optional)<input placeholder="+92" name="phone" type="tel" autocomplete="tel" maxlength="45" value="${v('phone')}"></label><label>Service<select name="service"><option value="">Help me choose</option>${SERVICES.map(s=>`<option value="${s.slug}" ${values.service===s.slug?'selected':''}>${escapeHTML(s.name)}</option>`).join('')}</select></label><label class="full">Project brief<textarea name="message" maxlength="5000" rows="6" required placeholder="Tell us about the work, your timeline and what you’d like us to deliver.">${v('message')}</textarea></label><label hidden>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label><div class="submit-row full"><button class="btn" type="submit">Send enquiry</button><p>We’ll use these details to reply to your enquiry.</p></div></form>`;
}
function projectBrief(values={},issue='',contact=false){
 if(hidden.has('/contact/'))return '';
 const title=contact?'<h1>Contact us.</h1>':'<h2>Let’s talk about your project.</h2>';
 const links=`<address>${contactLinks()}</address>`;
 return `<section class="brief-section" id="project-brief"><div class="brief-layout"><div class="brief-intro">${title}<p>Tell us what you have in mind. Our Lahore agency will review your brief and get in touch.</p>${contact?links:''}</div><div class="brief-sheet"><h2>Project enquiry</h2>${enquiryForm(values,issue)}</div></div></section>`;
}
function contactPage(values={},issue='',status=200){
 return page('/contact/','Contact Us | Auralite Media, Lahore','Contact Auralite Media in Lahore, Pakistan. Send a project brief for marketing, development, photography, video production or AI automation.',projectBrief(values,issue,true),{status,crumbs:[['Home','/'],['Contact us','/contact/']],schema:[{'@type':'ContactPage',about:{'@id':org['@id']}}]});
}
async function receiveEnquiry(request,bucket,url){
 if(request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return contactPage({},'Please use the form on this website.',403);
 if(!(request.headers.get('content-type')||'').startsWith('application/x-www-form-urlencoded'))return contactPage({},'Please submit the contact form.',415);
 if(+(request.headers.get('content-length')||0)>65000)return contactPage({},'The project brief is too long.',413);
 const raw=await request.text();if(raw.length>65000)return contactPage({},'The project brief is too long.',413);
 const f=new URLSearchParams(raw),v={};
 for(const key of ['name','email','phone','service','message'])v[key]=(f.get(key)||'').trim();
 const success=()=>Response.redirect(url.origin+'/contact/thanks/',303);
 if(f.get('website'))return success();
 if(!v.name||v.name.length>100||!/^.{1,180}$/.test(v.email)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)||v.phone.length>45||!v.message||v.message.length>5000||v.service&&!SERVICES.some(s=>s.slug===v.service))return contactPage(v,'Please check your name, email, service and project brief.',422);
 const date=new Date().toISOString(),key='inbox/'+String(9999999999999-Date.now())+'-'+crypto.randomUUID();
 try{await bucket.put(key,JSON.stringify({...v,date}),{customMetadata:{}})}catch{return contactPage(v,'Your enquiry could not be saved. Try again or email the agency.',503)}
 return success();
}
async function inbox(bucket,url){
 const result=await bucket.list({prefix:'inbox/',limit:20,cursor:url.searchParams.get('next')||undefined});
 const items=await Promise.all(result.objects.map(async o=>{const obj=await bucket.get(o.key);return obj?{...await obj.json(),inboxKey:o.key}:null;}));
 return page('/dashboard/inbox/','Enquiry inbox | Auralite Media','Private agency enquiries.',`<section class="page"><p><a href="/dashboard/">Website dashboard</a></p><h1>Enquiry inbox</h1>${items.filter(Boolean).map(v=>`<article class="inbox-item"><small>${escapeHTML(v.date)} ${v.source==='chat'?' · Chat follow-up · '+escapeHTML(v.notification):''}</small><h2>${escapeHTML(v.name)}</h2><p>${escapeHTML(SERVICES.find(s=>s.slug===v.service)?.name||'General enquiry')}</p><a href="mailto:${escapeHTML(encodeURIComponent(v.email))}">${escapeHTML(v.email)}</a> ${escapeHTML(v.phone)}<p class="brief-text">${escapeHTML(v.message)}</p>${v.source==='chat'&&v.notification!=='Email accepted'?`<form method="post"><input type="hidden" name="id" value="${escapeHTML(v.inboxKey)}"><button type="submit">Retry team email</button></form>`:''}</article>`).join('')||'<p>Submitted project briefs will appear here.</p>'}${result.truncated?`<a href="?next=${encodeURIComponent(result.cursor)}">Older enquiries</a>`:''}</section>`,{private:true});
}
