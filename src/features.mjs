const networks={Instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',Facebook:'<path fill="currentColor" stroke="none" d="M14 22v-9h3l.5-4H14V7c0-1 .4-2 2-2h2V1.5L15 1c-3.6 0-5 2.4-5 6v2H7v4h3v9z"/>',LinkedIn:'<rect x="2" y="8" width="4" height="14" fill="currentColor"/><circle cx="4" cy="4" r="2" fill="currentColor"/><path d="M10 22V9m0 5c0-5 10-7 10 0v8" stroke-width="4"/>',YouTube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',X:'<path d="m3 3 17 18h-4L2 3h4l16 18M21 3 3 21"/>',TikTok:'<path d="M14 3v13a5 5 0 1 1-5-5m5-8c0 4 3 6 7 6" stroke-width="3"/>'};
const icon=shape=>`<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${shape}</svg>`;
const waShape='<path d="M4 19 2 22l5-1.4a10 10 0 1 0-3-2z"/><path d="M8 7c-2 2 3 9 7 9l2-2-3-2-1 1c-2-1-3-2-3-3l1-1-2-3z" fill="currentColor" stroke="none"/>';
function footer(){
 const e=escapeHTML;
 const a=(path,name)=>`<a href="${e(path)}">${e(name)}</a>`;
 const social=Object.entries(networks).filter(([k])=>settings.social?.[k]).map(([k,v])=>`<a href="${e(settings.social[k])}" aria-label="${k}" title="${k}">${icon(v)}</a>`).join('');
 return `<footer class="agency-foot"><div class="foot-grid"><section><a class="wordmark" href="/">${brand}</a><p>${inlineText(settings.footerText??'A marketing agency bringing brand, film and digital experiences together.')}</p><div class="social-links">${social}</div></section><section><h2>Services</h2>${SERVICES.filter(s=>s.menu!==false).slice(0,6).map(s=>a('/services/'+s.slug+'/',s.name)).join('')}${a('/services/','All services →')}</section><section><h2>Explore</h2>${[['/about/','About us'],['/portfolio/','Portfolio'],['/blog/','Agency journal'],...Object.entries(state.pages).filter(([k,v])=>k.startsWith('/pages/')&&v.footer).map(([k,v])=>[k,v.name])].map(([k,v])=>a(k,v)).join('')}</section><section><h2>Contact</h2>${a('/contact/','Send a project brief')}${contactLinks()}</section></div><div class="foot-base"><span>© ${new Date().getFullYear()} Auralite Media</span>${a('/privacy-policy/','Privacy Policy')}${a('/terms-and-conditions/','Terms and Conditions')}${a('/sitemap.xml','Sitemap')}</div></footer>`;
}
function widgets(){
 return `<aside class="studio-tools" aria-label="Contact the agency"><a class="wa-float" href="https://wa.me/${settings.whatsapp.replace(/\D/g,'')}" aria-label="Message on WhatsApp" title="WhatsApp">${icon(waShape)}</a><button id="chat-open" aria-expanded="false" aria-controls="studio-chat">Chat with Aura</button></aside><section id="studio-chat" hidden aria-label="Chat with Aura">
 <div class="aura-head"><span class="aura-mark" aria-hidden="true">✦</span><div><strong>Aura</strong><span>Auralite Media’s AI assistant</span></div><button id="chat-close" type="button" aria-label="Close chat">×</button></div>
 <div id="chat-log" role="log" aria-label="Conversation" aria-live="polite"><div class="aura-msg"><b>Aura</b><p>Hi, I’m Aura. What would you like to know about our services?</p></div></div>
 <div id="aura-status" role="status"></div>
 <form id="chat-form"><textarea name="message" rows="1" aria-label="Your message to Aura" placeholder="Message Aura…" maxlength="1000" required></textarea><button type="submit">Send</button></form>
 <form id="team-form" hidden><h2>Request a team reply</h2><label>Your name<input name="name" autocomplete="name" required maxlength="100"></label><label>Reply email<input name="email" autocomplete="email" type="email" required maxlength="180"></label><label>Mobile number<input name="phone" type="tel" autocomplete="tel" maxlength="32" placeholder="e.g. +92 300 1234567" required></label><label>Your question<textarea name="summary" required maxlength="1500"></textarea></label><small>We’ll send these details to Auralite Media for a reply.</small><button type="submit">Request a reply</button><button type="button" id="back-chat">Back to chat</button></form>
 <div class="aura-foot"><button type="button" id="team-open">Talk to the team</button><a href="/privacy-policy/">Chat privacy</a></div>
 </section><script type="module" src="/chat.js?v=${ASSET_VERSION}"></script>`;
}
function inlineText(input,links=true){
 const pattern=/\[([^\]\n]{1,300})\]\(([^\s()<>]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;
 let out='',offset=0;
 for(const m of String(input).matchAll(pattern)){
  out+=escapeHTML(input.slice(offset,m.index));offset=m.index+m[0].length;
  if(m[1]){
   const valid=/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(m[2])&&!/[\\\x00-\x1f]/.test(m[2]);
   out+=valid&&links?`<a href="${escapeHTML(m[2])}">${escapeHTML(m[1])}</a>`:escapeHTML(m[1]);
  }else out+=m[3]?`<strong>${escapeHTML(m[3])}</strong>`:`<em>${escapeHTML(m[4])}</em>`;
 }
 return out+escapeHTML(input.slice(offset));
}
function formattedBody(text){
 return String(text||'').replace(/\r\n?/g,'\n').trim().split(/\n\s*\n/).map(block=>{
  if(!block)return '';
  if(block.startsWith('!cta ')){
   const link=inlineText(block.slice(5));
   if(/^<a href="[^"]+">[^<]*<\/a>$/.test(link))return '<p>'+link.replace('<a ','<a class="btn" ')+'</p>';
   return '<p>'+link+'</p>';
  }
  const image=imageBlock(block);if(image)return image;
  const anchor=block.match(/^\{#([a-z][\w-]*)\}$/i);if(anchor)return `<span id="${anchor[1]}" class="content-anchor"></span>`;
  const heading=block.match(/^(#{1,6}) (.+)$/);if(heading)return `<h${heading[1].length}>${inlineText(heading[2])}</h${heading[1].length}>`;
  const lines=block.split('\n'),list=lines.every(line=>line.startsWith('- '))?'ul':lines.every(line=>/^\d+\. /.test(line))?'ol':'';
  if(list)return `<${list}>${lines.map(line=>'<li>'+inlineText(line.replace(/^(-|\d+\.) /,''))+'</li>').join('')}</${list}>`;
  return '<p>'+lines.map(v=>inlineText(v)).join('<br>')+'</p>';
 }).join('');
}
function projectIndex(){
 const cards=Object.entries(state.pages).filter(([path])=>path.startsWith('/portfolio/')).filter(([path])=>path!='/portfolio/').map(([path,p])=>{
 const img=p.body?.match(/!\[([^\]]*)\]\((\/media\/[^)]+)\)/);
 return `<a class="project-card" href="${escapeHTML(path)}">${img&&mediaPattern.test(img[2])?imageBlock(img[0]):''}<h2>${escapeHTML(p.name)}</h2><p>${escapeHTML(p.description||'')}</p></a>`;
 });
 return '<div class="project-grid">'+(cards.join('')||'<p>Our project collection is being prepared. <a href="/contact/">Ask about work relevant to your brief.</a></p>')+'</div>';
}
function serviceFAQs(entry){
 if(Array.isArray(entry.faqs))return entry.faqs;
 if(entry.question||entry.answer)return [{q:entry.question||'',a:entry.answer||''}];
 return entry.outputs?[{q:'What can this service include?',a:entry.outputs.split(';').map(s=>'- '+s.trim()).join('\n')}]:[];
}
function serviceFAQSection(entry){
 const faqs=serviceFAQs(entry).filter(f=>f.q&&f.a);
 if(!faqs.length)return '';
 return '<section class="service-faq"><h2>Frequently asked questions</h2>'+faqs.map((f,i)=>'<details name="service-faq" '+(i===0?'open':'')+'><summary>'+escapeHTML(f.q)+'</summary><div>'+formattedBody(f.a)+'</div></details>').join('')+'</section>';
}
function directoryFAQs(){
 return state.pages['/services/']?.faqs??[{q:'Can I combine services in one project?',a:'Yes. Share your goals in a [project brief](/contact/) so we can discuss which services fit your plans.'}];
}

function serviceLayout(entry,parent=null){
 const main=parent||entry;
 const sidebar=formattedBody(entry.sidebar);
 const process=formattedBody(entry.process);
 const heading=parent?(process?'How we approach the work':''):inlineText(entry.heading||'');
 const cta=!hidden.has('/contact/') && (parent || entry.slug!=='seo-services')
  ? '<p class="studio-cta"><a class="btn" href="#project-brief">Discuss your project</a></p>' : '';
 const copy=(heading?'<h2>'+heading+'</h2>':'')+process+cta+formattedBody(entry.body);
 const outputs=(entry.outputs||'').split(';').map(text=>text.trim()).filter(Boolean);
 const related=SERVICES.filter(s=>s!==main).sort((a,b)=>Number(b.group===main.group)-Number(a.group===main.group)).slice(0,3);
 const specialists=parent?link(parent)+specialLinks({...parent,children:parent.children.filter(c=>c!==entry)}):specialLinks(entry);
 const resources=[
  outputs.length?'<section><h2>'+(parent?'Project scope':'Deliverables')+'</h2><ul>'+outputs.map(v=>'<li>'+inlineText(v)+'</li>').join('')+'</ul></section>':'',
  specialists?'<section><h2>'+(parent?'Explore this service':'Specialist services')+'</h2><div class="rows">'+specialists+'</div></section>':'',
  '<section><h2>Related services</h2><div class="rows">'+related.map(link).join('')+'<a href="/services/">All services</a></div></section>'
 ].join('');
 return '<div class="service-reading">'+(sidebar||copy?'<div class="service-flow">'+(sidebar?'<aside class="deliver service-side">'+sidebar+'</aside>':'')+'<article class="article-copy">'+copy+'</article></div>':'')+serviceFAQSection(entry)+'<div class="service-resources">'+resources+'</div></div>';
}
