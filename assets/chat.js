const find=id=>document.getElementById(id);
const panel=find('studio-chat'), launcher=find('chat-open'), log=find('chat-log');
const chat=find('chat-form'), team=find('team-form'), status=find('aura-status');
const input=chat.elements.message, history=[];
function resizeInput(){
 input.style.height='auto';
 input.style.height=Math.min(input.scrollHeight+2,112)+'px';
}
input.addEventListener('input',resizeInput);
function toggle(show){
 panel.hidden=!show;
 launcher.setAttribute('aria-expanded',String(show));
 if(show){(team.hidden?input:team.elements.name).focus();resizeInput();}
 else launcher.focus();
}
launcher.onclick=()=>toggle(panel.hidden);
find('chat-close').onclick=()=>toggle(false);
panel.onkeydown=e=>{if(e.key==='Escape')toggle(false);};
function line(who,text){
 const follow=log.scrollHeight-log.clientHeight-log.scrollTop<48;
 const bubble=document.createElement('div'),label=document.createElement('b'),body=document.createElement('p');
 bubble.className='aura-msg'+(who==='You'?' from-visitor':'');
 label.textContent=who;body.textContent=text;
 bubble.append(label,body);log.append(bubble);
 if(follow||who==='You'){
  const top=bubble.getBoundingClientRect().top-log.getBoundingClientRect().top+log.scrollTop;
  log.scrollTop=Math.min(top-6,log.scrollHeight-log.clientHeight);
 }
}
function handoff(show){
 team.hidden=!show;log.hidden=show;chat.hidden=show;find('team-open').hidden=show;
 status.textContent='';
 if(show){
  team.elements.summary.value ||=history.filter(m=>m.role==='user').map(m=>m.content).join('\n').slice(-1500);
  team.elements.name.focus();
 }else input.focus();
}
find('team-open').onclick=()=>handoff(true);
find('back-chat').onclick=()=>handoff(false);
async function send(action,payload){
 const r=await fetch('/studio-assistant/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const data=await r.json();if(!r.ok)throw Error(data.message||'Please try again.');return data;
}
input.onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer: fine)').matches){
  e.preventDefault();if(!chat.querySelector('button').disabled)chat.requestSubmit();
 }
};
chat.onsubmit=async e=>{
 e.preventDefault();const message=input.value.trim(),button=chat.querySelector('button');
 if(!message||button.disabled)return;
 button.disabled=true;input.value='';resizeInput();line('You',message);
 history.push({role:'user',content:message});status.textContent='Aura is typing…';
 try{
  const data=await send('message',{history:history.slice(-8),path:location.pathname});
  line('Aura',data.message);history.push({role:'assistant',content:data.message});
  if(data.handoff&&team.hidden)handoff(true);
 }catch{line('Aura','I couldn’t send that message. Try again or choose Talk to the team.');}
 finally{button.disabled=false;if(status.textContent==='Aura is typing…')status.textContent='';}
};
team.onsubmit=async e=>{
 e.preventDefault();const button=team.querySelector('button[type=submit]');
 if(button.disabled)return;
 button.disabled=true;find('back-chat').disabled=true;status.textContent='Sending your request…';
 try{
  const data=await send('handoff',Object.fromEntries(new FormData(team)));
  team.reset();handoff(false);line('Aura',data.message);log.scrollTop=log.scrollHeight;
 }catch(err){status.textContent=err.message||'Please try again or contact the agency directly.';}
 finally{button.disabled=false;find('back-chat').disabled=false;}
};
