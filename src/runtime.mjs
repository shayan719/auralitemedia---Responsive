const stateKey='website/content-v1';
const defaultSettings={phone:'+92 320 9972547',whatsapp:'923209972547',email:'info@auralitemedia.com',location:'Lahore, Pakistan',logo:'/auralite-wordmark.webp',favicon:'/auralite-wordmark.webp'};
const builtins={'/':'Home','/about/':'About us','/contact/':'Contact us','/services/':'Services','/blog/':'Blog'};
const mediaPattern=/^\/media\/[a-f0-9-]{36}\.(?:png|jpg|webp|gif|ico)$/;
function hiddenRoutes(state){
 const hidden=new Set(Object.entries(state.pages).filter(([,page])=>page.hidden).map(([path])=>path));
 for(const service of state.services){
  const path='/services/'+service.slug+'/';
  if(service.hidden)hidden.add(path);
  for(const child of service.children)if(child.hidden)hidden.add(path+child.slug+'/');
 }
 return hidden;
}
function routeHidden(hidden,path){
 if(!hidden.size)return false;
 const parts=path.split('/').filter(Boolean);
 if(!parts.length)return hidden.has('/');
 let prefix='';
 for(const part of parts){
  prefix+='/'+part;
  if(hidden.has(prefix+'/'))return true;
 }
 return false;
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 try{
  if(mediaPattern.test(path)){
   if(!['HEAD','GET'].includes(request.method))return new Response(null,{status:405});
   const item=await env.BUCKET.get(path.slice(1));
   if(!item)return new Response(null,{status:404});
   const {data,type}=await item.json();
   return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=31536000,immutable'}});
  }
  const item=Object.hasOwn(ASSETS,path)?null:await env.BUCKET.get(stateKey);
  const state=item?await item.json():{services:structuredClone(DEFAULT_SERVICES),pages:{},settings:defaultSettings};
  // Adopt the new page copy once, including sites with an existing content record.
  if(!state.seoCopyVersion){
   const seo=state.services.find(service=>service.slug==='seo-services');
   if(seo)Object.assign(seo,structuredClone(SEO_PAGE));
   state.seoCopyVersion=1;
  }
  state.pages={...structuredClone(STANDARD),...state.pages};
  if(item){
   const brandCopy=value=>typeof value==='string'?value.replace(/\b(creative and digital|independent creative|creative|Lahore|the|our|Auralite Media’s AI) studio\b/gi,(phrase,prefix)=>prefix+' '+(phrase.endsWith('Studio')?'Agency':'agency')).replace(/\bStudio (journal|chat|inbox|Blog)\b/gi,'Agency $1').replace(/^studio\.$/i,'agency.'):value;
   for(const entry of [state.settings,...Object.values(state.pages)]){
    for(const key of ['footerText','seoTitle','description','body'])if(entry[key])entry[key]=brandCopy(entry[key]);
    if(entry.copy)for(const key of Object.keys(entry.copy))entry.copy[key]=brandCopy(entry.copy[key]);
   }
  }
  const admin=path.startsWith('/dashboard/');
  const hidden=admin?new Set():hiddenRoutes(state);
  if(hidden.size){
   // Adopt the new page copy once, including sites with an existing content record.
  if(!state.seoCopyVersion){
   const seo=state.services.find(service=>service.slug==='seo-services');
   if(seo)Object.assign(seo,structuredClone(SEO_PAGE));
   state.seoCopyVersion=1;
  }
  state.pages=Object.fromEntries(Object.entries(state.pages).filter(([url])=>!routeHidden(hidden,url)));
   state.services=state.services.filter(s=>!routeHidden(hidden,'/services/'+s.slug+'/'));
   for(const s of state.services)s.children=s.children.filter(c=>!routeHidden(hidden,'/services/'+s.slug+'/'+c.slug+'/'));
  }
  return renderer(state,item?.etag||'',hidden).fetch(request,env);
 }catch{return new Response('Agency storage is temporarily unavailable.',{status:503});}
}};
