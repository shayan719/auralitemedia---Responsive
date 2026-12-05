for (const input of document.querySelectorAll('.picture,.brand-upload')) {
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const form = input.form;
    const status = input.closest('.image-tools,label').querySelector('small') || input.closest('.image-tools').querySelector('small');
    if (file.size > 2000000) { status.textContent = 'Choose an image up to 2 MB.'; return; }
    const buttons = [...form.querySelectorAll('button:not(:disabled)')];
    buttons.forEach(button => button.disabled = true);
    form.querySelectorAll('input[type=file]').forEach(el => el.disabled = true);
    status.textContent = 'Uploading…';
    try {
      const response = await fetch('/'+location.pathname.split('/')[1]+'/upload/', {method:'POST', body:file});
      if (!response.ok) throw Error(await response.text());
      const {path} = await response.json();
      if (input.dataset.field) {
        form.elements[input.dataset.field].value = path;
        input.closest('label').querySelector('img').src = path;
      } else {
        const body = form.elements.body;
        const alt = file.name.replace(/\.[^.]+$/, '').replace(/[\[\]\n]/g,' ');
        body.setRangeText('\n\n!['+alt+']('+path+')\n\n',body.selectionStart,body.selectionEnd,'end');
        body.dispatchEvent(new Event('input'));
        if(!body.hidden)body.focus();
      }
      status.textContent = 'Image ready. Save your changes to use it.';
    } catch (error) { status.textContent = error.message || 'Upload failed.'; }
    finally {
      buttons.forEach(button => button.disabled = false);
      form.querySelectorAll('input[type=file]').forEach(el => el.disabled = false);
      input.value = '';
    }
  });
}
document.querySelector('.remove-entry')?.addEventListener('click', event => {
  if (!confirm(event.target.textContent+' permanently? This also removes its public address and menu links.')) event.preventDefault();
});

document.querySelector('[data-faq-editor]')?.addEventListener('click',event=>{
 const editor=event.currentTarget;
 if(event.target.matches('[data-remove-faq]'))event.target.closest('fieldset').remove();
 if(event.target.matches('[data-add-faq]')){
  const list=editor.querySelector('[data-faq-list]');
  list.append(editor.querySelector('template').content.cloneNode(true));
  list.lastElementChild.querySelector('input').focus();
 }
});
