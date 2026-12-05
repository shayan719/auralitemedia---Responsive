const studies = [
  {title:'Folded light',service:'Brand & identity',copy:'Strategy, naming, visual identity and campaign design give your brand a recognisable point of view.'},
  {title:'Film spool',service:'Film & production',copy:'Videography, photography, media production and motion design bring the story into frame.'},
  {title:'Signal wave',service:'Digital & content',copy:'Web development, social media, content marketing, search optimisation and paid advertising connect your work with its audience.'}
];
const edits=JSON.parse(document.querySelector('#cards').dataset.studies||'[]');
studies.forEach((study,i)=>Object.assign(study,edits[i]));
const tau=Math.PI*2;
const cards=document.querySelector('#cards');
studies.forEach((study,id)=>{
  const card=document.createElement('article');
  card.className='card';
  card.innerHTML='<div class="art"><canvas aria-hidden="true"></canvas></div><details><summary></summary><p></p></details>';
  card.querySelector('summary').textContent=study.service;
  card.querySelector('p').textContent=study.copy;
  cards.append(card);
  const c=card.querySelector('canvas');
  if(study.photo){
    const img=document.createElement('img');img.src=study.photo.src;img.alt=study.photo.alt||'';img.loading='lazy';c.replaceWith(img);return;
  }
  const ctx=c.getContext('2d');
  c.width=900;c.height=750;
  ctx.fillStyle=['#b699e0','#302839','#d6c2eb'][id];ctx.fillRect(0,0,900,750);
  ctx.translate(450,375);ctx.rotate([-.48,-.26,-.45][id]);
  if(id===0){
    for(let i=0;i<82;i++){ctx.beginPath();ctx.ellipse(Math.cos(i/21)*100+i*2-80,Math.sin(i/21)*45,270-i*1.4,226-i*.3,i/49,0,tau);ctx.strokeStyle='#322139';ctx.lineWidth=3;ctx.stroke()}
  }else if(id===1){
    for(let i=-5;i<6;i++){ctx.fillStyle=i%2?'#c7a2e8':'#9a76bb';ctx.fillRect(i*94,-255,86,510);ctx.fillStyle='#2e2334';ctx.fillRect(i*94+7,-180,72,360);for(let j=0;j<3;j++){ctx.fillRect(i*94+9+j*23,-230,14,24);ctx.fillRect(i*94+9+j*23,205,14,24)}}
  }else{
    for(let i=-62;i<=62;i++){ctx.beginPath();for(let x=-650;x<=650;x+=5){const y=i*9+Math.sin(x/115+i/23)*95*Math.exp(-x*x/170000);if(x===-650)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.strokeStyle='#563674';ctx.lineWidth=3;ctx.stroke()}
  }
});
const canvas=document.querySelector('.exhibit canvas');
if(canvas){
const ctx=canvas.getContext('2d');
let mode=0,phase=0,tilt=0,targetTilt=0,visible=true,request=0,last=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches;
function point(u,v,id){
  const fold=Math.cos(u*(id===1?68:52));
  const r=id===1?.56+.085*fold:.54+.12*fold;
  const radius=1.03+(id===1?.04:.14)*Math.cos(3*u+.6);
  const angle=v+u*.9;
  const radial=radius+r*Math.cos(angle);
  return [radial*Math.cos(u),radial*Math.sin(u)*(id===2?.83:1),r*Math.sin(angle)*(id===1?1.45:1)+(.42+(id===2?.29:0))*Math.sin(2*u+.6)];
}
function mesh(id){
  const rows=id===1?272:208,cols=24,points=[],faces=[];
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)points.push(point(tau*i/rows,tau*j/cols,id));
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    let a=i*cols+j,b=((i+1)%rows)*cols+j,c=((i+1)%rows)*cols+(j+1)%cols,d=i*cols+(j+1)%cols;
    let p=points[a],q=points[b],s=points[d],x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],h=s[0]-p[0],k=s[1]-p[1],l=s[2]-p[2];
    let nx=y*l-z*k,ny=z*h-x*l,nz=x*k-y*h,n=Math.hypot(nx,ny,nz);
    faces.push({a,b,c,d,nx:nx/n,ny:ny/n,nz:nz/n});
  }
  return {points,faces};
}
const meshes=studies.map((_,i)=>mesh(i));
function draw(){
  const w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const scale=Math.min(w*.245,h*.25),cx=w*.51,cy=h*.49;
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'rgba(80,47,109,.24)');shadow.addColorStop(1,'rgba(80,47,109,0)');
  ctx.save();ctx.translate(cx,cy+scale*1.67);ctx.scale(scale*1.18,scale*.12);ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  const ay=.26+Math.sin(phase)*.42+tilt, ax=.74+Math.sin(phase*.65)*.17+mode*.13,az=-.66+mode*.5;
  const co=Math.cos,si=Math.sin;
  function rotate(x,y,z){
    const a=x*co(ay)+z*si(ay),b=z*co(ay)-x*si(ay),e=y*co(ax)-b*si(ax);
    return [a*co(az)-e*si(az),a*si(az)+e*co(az),y*si(ax)+b*co(ax)];
  }
  const m=meshes[mode],projected=m.points.map(p=>{const [x,y,z]=rotate(...p);return [cx+x*scale,cy-y*scale,z]});
  const faces=[];
  for(const f of m.faces){
    const [x,y,z]=rotate(f.nx,f.ny,f.nz);
    if(z<-.04)continue;
    const light=Math.max(0,-.47*x+.63*y+.61*z),shine=Math.pow(Math.max(0,-.26*x+.36*y+.89*z),13);
    const v=Math.min(1,.12+light*.74+shine*.33);
    const rgb=[52+198*v,29+210*v,79+175*v].map(Math.round);
    faces.push([projected[f.a][2]+projected[f.c][2],f,'rgb('+rgb.join(',')+')']);
  }
  faces.sort((a,b)=>a[0]-b[0]);
  ctx.lineWidth=.65;
  for(const [,f,col] of faces){ctx.beginPath();for(const [i,key] of ['a','b','c','d'].entries()){let p=projected[f[key]];if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1])}ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.strokeStyle=col;ctx.stroke()}
}
function resize(){const d=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(canvas.clientWidth*d);canvas.height=Math.round(canvas.clientHeight*d);draw()}
new ResizeObserver(resize).observe(canvas);
function tick(time){request=0;if(paused||!visible||document.hidden)return;if(time-last>=42){phase+=Math.min(time-last,80)*.00032;tilt+=(targetTilt-tilt)*.15;draw();last=time}schedule()}
function schedule(){if(!request&&!paused&&visible&&!document.hidden)request=requestAnimationFrame(tick)}
const control=document.querySelector('.pause');
function sync(){control.textContent=paused?'▷':'Ⅱ';control.setAttribute('aria-label',paused?'Play motion':'Pause motion');schedule()}
control.onclick=()=>{paused=!paused;sync()};
reduce.addEventListener('change',()=>{paused=reduce.matches;sync()});
canvas.addEventListener('pointermove',e=>{targetTilt=(e.offsetX/canvas.clientWidth-.5)*.32});
canvas.addEventListener('pointerleave',()=>{targetTilt=0});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(canvas);
document.addEventListener('visibilitychange',schedule);
document.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{mode=Number(btn.dataset.id);document.querySelector('#title').textContent=studies[mode].title;document.querySelector('#count').textContent='0'+(mode+1)+' / 03';document.querySelectorAll('[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));if(!reduce.matches)canvas.animate([{opacity:.45,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'ease-out'});draw()});
sync();

}
