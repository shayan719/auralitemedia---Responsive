for(const input of document.querySelectorAll('textarea[name=body],textarea[name=intro],textarea[name=process],textarea[name=answer],textarea[name=outputs],input[name=heading],textarea[name=heading],textarea[name=question],input[name^=t],textarea[name=footerText]')){
 if(input.tagName==='INPUT'&&!/^t\d+$/.test(input.name))continue;
 const block=input.name==='body';
 const bar=document.createElement('div');bar.className='format-bar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Text formatting');
 for(const action of ['Bold','Italic','Link',...(block?['Heading','Bullets','Numbered','Anchor']:[])]){
  const button=document.createElement('button');button.type='button';button.textContent=action;bar.append(button);
  button.onclick=()=>{
   const start=input.selectionStart,end=input.selectionEnd,selected=input.value.slice(start,end);
   let text;
   if(action==='Link'){
    const url=prompt('Destination (https://…, /page/, or #section)');if(!url)return;
    const label=selected||prompt('Text visitors will click');if(!label)return;
    text='['+label+']('+url+')';
   }else if(action==='Anchor'){
    const id=prompt('Section ID, for example pricing');if(!id||!/^[a-z][\w-]*$/i.test(id))return;
    text='\n\n{#'+id+'}\n\n'+selected;
   }else if(action==='Bold'||action==='Italic'){
    const mark=action==='Bold'?'**':'*';text=mark+(selected||'text')+mark;
   }else if(action==='Heading')text='\n\n## '+(selected||'Heading')+'\n\n';
   else text='\n\n'+(selected||'List item').split('\n').map((v,i)=>(action==='Bullets'?'- ':i+1+'. ')+v).join('\n')+'\n\n';
   input.setRangeText(text,start,end,'end');input.focus();
  };
 }
 input.after(bar);
}
