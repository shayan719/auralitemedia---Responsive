const menu = document.querySelector('.services-menu');
if(menu){
const trigger = menu.querySelector('.nav-trigger');
const panel = document.getElementById(trigger.getAttribute('aria-controls'));
const hover = matchMedia('(hover: hover) and (pointer: fine)');
let timer;
let openedByHover = false;
function show(open) {
  clearTimeout(timer);
  panel.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
  if (!open) openedByHover = false;
}
menu.addEventListener('pointerenter', event => {
  clearTimeout(timer);
  if (event.pointerType === 'mouse' && hover.matches && panel.hidden) {
    show(true);
    openedByHover = true;
  }
});
trigger.addEventListener('click', event => {
  show(panel.hidden || (openedByHover && event.detail > 0));
  openedByHover = false;
});
menu.addEventListener('pointerleave', () => {
  if (hover.matches) timer = setTimeout(() => {
    if (!menu.contains(document.activeElement)) show(false);
  }, 200);
});
for (const row of menu.querySelectorAll('.discipline > summary')) {
  row.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && hover.matches) row.parentElement.open = true;
  });
}
document.addEventListener('pointerdown', event => { if (!menu.contains(event.target)) show(false); });
menu.addEventListener('focusout', event => { if (event.relatedTarget && !menu.contains(event.relatedTarget)) show(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !panel.hidden) { show(false); trigger.focus(); }
});
}

const serviceQuestions=document.querySelectorAll('.service-faq details');
for(const question of serviceQuestions){
 question.querySelector('summary').addEventListener('click',event=>{
  event.preventDefault();
  for(const other of serviceQuestions)other.open=other===question;
 });
}
