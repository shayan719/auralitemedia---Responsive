const input = document.querySelector('#import');
const status = document.querySelector('#import-status');
input.addEventListener('change', async () => {
  const file = input.files[0];
  if (!file) return;
  if (file.size > 400000 || !/\.(md|txt)$/i.test(file.name)) {
    status.textContent = 'Choose a Markdown or text file up to 400 KB.';
    return;
  }
  const body = document.querySelector('textarea[name="body"]');
  if (body.value && !window.confirm('Replace the text in this editor with the imported file?')) return;
  try {
    const text = await file.text();
    if (text.length > 100000) throw new Error('length');
    body.value = text;body.dispatchEvent(new Event('input'));
    status.textContent = 'Imported. Review the article and save a draft or publish.';
  } catch {
    status.textContent = 'Could not import this file. Use plain text up to 100,000 characters.';
  }
});
import('/cms.js');
