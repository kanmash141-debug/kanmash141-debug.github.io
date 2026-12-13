'use strict';
const $ = (q, root=document) => root.querySelector(q);
const $$ = (q, root=document) => [...root.querySelectorAll(q)];
const root = document.documentElement;
const pages = $$('.page');
const projects = $$('.project');
const dock = $('.dock');
const media = matchMedia('(prefers-reduced-motion: reduce)');
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key,value) => { try { localStorage.setItem(key,value); return true; } catch { return false; } };
let motion, animations = [];
function animate(element,frames,options) {
  if (!motion || !element.animate) return;
  const animation=element.animate(frames,options);
  animations.push(animation);
  animation.finished.catch(()=>{}).finally(()=>{animations=animations.filter(a=>a!==animation);});
  return animation;
}
function stopAnimations() { animations.forEach(a=>a.cancel()); }
function syncMotion(){
  motion=(read('portfolio-motion') || (media.matches?'off':'on'))==='on';
  root.dataset.motion=motion?'on':'off';
  $('#motion').setAttribute('aria-pressed',String(motion));
  $('#motion').setAttribute('aria-label',motion?'Turn motion off':'Turn motion on');
  $('#motion').title=motion?'Turn motion off':'Turn motion on';
  if(!motion){stopAnimations();$('.pupils').style.transform='none';}
}
syncMotion();
media.addEventListener('change',syncMotion);
$('#motion').addEventListener('click',()=>{
  const target=motion?'off':'on';
  if(write('portfolio-motion',target)) syncMotion();
  else {motion=!motion;root.dataset.motion=target;$('#motion').setAttribute('aria-pressed',String(motion));}
});
function clock(){
  const date=new Date();
  const hhmm=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
  const [h,m]=hhmm.split(':').map(Number);
  $('#time').textContent=hhmm+' IST';
  $('.watch i').style.rotate=(m*6)+'deg';
  $('.watch b').style.rotate=(h*30+m*.5)+'deg';
}
clock();setInterval(clock,15000);

// A hand-drawn outline with a stable silhouette on every visit.
let seed=51;
const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
const contour=[];
for(let i=0;i<144;i++){
  const a=2*Math.PI*i/144, r=50+(i%2?rand()*7:-rand()*5);
  contour.push([134+r*Math.cos(a),78+r*.956*Math.sin(a)].map(n=>n.toFixed(2)).join(' '));
}
$('#fur').setAttribute('d','M'+contour.join('L')+'Z');
const eyes=$('.pupils');
document.addEventListener('pointermove',e=>{
  if(!motion||e.pointerType==='touch'||page!=='top'||$('dialog[open]'))return;
  const b=$('.paper').getBoundingClientRect();
  const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height*.39;
  const distance=Math.max(125,Math.hypot(x,y));
  eyes.style.transform='translate('+(x*5/distance)+'px,'+(y*5/distance)+'px)';
},{passive:true});
dock.addEventListener('pointermove',e=>{if(motion)dock.style.setProperty('--spot',e.clientX-dock.getBoundingClientRect().left+'px');});
dock.addEventListener('pointerleave',()=>dock.style.removeProperty('--spot'));
$('.sticker').onclick=e=>animate(e.currentTarget,[{transform:'rotate(0) scale(1)'},{transform:'rotate(370deg) scale(1.22)',offset:.75},{transform:'rotate(360deg) scale(1)'}],{duration:670,easing:'cubic-bezier(.2,.85,.32,1)'});

// The address bar owns the visible page and any overlay. Closing a preview
// restores the scroll position and focus of the card that launched it.
let page='', overlay='', returnFocus=null, currentProject=0, wheelUntil=0;
const routes=['top','work','about','playground','motion-reel','contact',...projects.map(p=>p.id)];
const ease='cubic-bezier(.22,1,.36,1)';
history.scrollRestoration='manual';
function deal(){
  if(!motion)return;
  const wide=innerWidth>1060;
  const boxes=projects.map(p=>p.getBoundingClientRect());
  projects.forEach((p,i)=>{
    if(!wide){
      animate(p,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:390,delay:i*55,fill:'backwards',easing:ease});
      return;
    }
    const b=boxes[i], n=i-1.5;
    const x=innerWidth/2-(b.left+b.width/2)+n*10, y=innerHeight*.44-(b.top+b.height/2);
    const deck='translate('+x+'px,'+y+'px) rotate('+(n*3)+'deg) scale(.35)';
    const duration=955-i*40;
    animate(p,[
      {transform:'translateY(-38px) '+deck,opacity:0,easing:ease},
      {transform:deck,opacity:1,offset:215/duration},
      {transform:deck,opacity:1,offset:(365-i*40)/duration,easing:ease},
      {transform:'none',opacity:1}
    ],{duration,delay:i*65,fill:'backwards'});
  });
}
function showPage(id,initial=false){
  if(page===id)return;
  const previous=page;
  stopAnimations();
  page=id;
  document.body.dataset.page=id;
  pages.forEach(p=>{p.classList.toggle('active',p.id===id);p.hidden=p.id!==id;});
  scrollTo(0,0);
  wheelUntil=performance.now()+950;
  if(!initial)$('#'+id+' [tabindex="-1"]').focus({preventScroll:true});
  if(id==='work'){
    dock.classList.remove('hint');
    if(!initial)deal();
  }
  if(id==='top'){
    if(initial)dock.classList.add('hint');
    else if(previous==='work')animate($('.hero'),[{opacity:.1,transform:'translateY(-85px)'},{opacity:1,transform:'none'}],{duration:500,easing:ease});
  }
}
function fillProject(index){
  currentProject=index;
  const p=projects[index], image=$('img',p);
  $('#project-img').src=image.src;$('#project-img').alt=image.alt;
  $('#project-name').textContent=$('h3',p).textContent;
  $('#project-type').textContent=$('.caption p',p).textContent;
  $('#project-story').textContent=$('.summary',p).textContent;
  $('#project-visit').href=$('a',p).href;
}
function render(initial=false,source=null){
  const target=location.hash.slice(1);
  const id=routes.includes(target)?target:'top';
  const pi=projects.findIndex(p=>p.id===id);
  const isPanel=['top','work','about'].includes(id);
  const base=isPanel?id:(pi>=0||id==='motion-reel')?'work':page||'top';
  const open=$('dialog[open]');
  if(open){
    if(open.id==='motion-reel')stopReel();
    if(open.id==='playground'){finishStroke();showExport(false);}
    open.close();
  }
  overlay=isPanel?'':id;
  showPage(base,initial);
  $$('.dock a').forEach(a=>{
    if(a.hash==='#'+(id==='playground'?id:page))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(isPanel){
    if(returnFocus?.isConnected&&returnFocus.getClientRects().length)returnFocus.focus({preventScroll:true});
    returnFocus=null;
    return;
  }
  returnFocus=source|| (pi>=0?$('a',projects[pi]):null);
  const modal=pi>=0?$('#project-modal'):$('#'+id);
  if(pi>=0)fillProject(pi);
  if(id==='contact')$('.feedback').textContent='';
  if(id==='playground')refreshDrawing();
  modal.showModal();
  modal.scrollTop=0;
  const from=source?.getBoundingClientRect(), to=modal.getBoundingClientRect();
  const movesFromSource=from?.width>0&&id!=='contact'&&motion;
  modal.style.setProperty('--ox',movesFromSource?(from.left+from.width/2-innerWidth/2)+'px':'0px');
  modal.style.setProperty('--oy',movesFromSource?(from.top+from.height/2-innerHeight/2)+'px':'14px');
  modal.style.setProperty('--scale',movesFromSource?Math.min(.85,Math.max(.2,from.width/to.width)):.94);
  modal.style.setProperty('--angle',source?.classList.contains('device')?'-7deg':'0deg');
  if(id==='motion-reel')startReel();
}
function go(id,source){
  if(overlay===id||(!overlay&&page===id)){
    scrollTo({top:0,behavior:motion?'smooth':'instant'});return;
  }
  history.pushState({parent:page},'','#'+id);
  render(false,source);
}
function closeOverlay(){
  if(!overlay)return;
  if(history.state?.parent===page) history.back();
  else{history.replaceState(null,'','#'+page);render();}
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(!a||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return;
  if(a.classList.contains('card-link')){
    e.preventDefault();go(a.closest('article').id,a);
  }else if(a.getAttribute('href')?.startsWith('#')&&routes.includes(a.hash.slice(1))){
    e.preventDefault();go(a.hash.slice(1),a);
  }
});
window.addEventListener('popstate',()=>render());
$$('dialog').forEach(d=>{
  $('.exit',d).onclick=closeOverlay;
  d.addEventListener('cancel',e=>{e.preventDefault();closeOverlay();});
  const outside=e=>{const b=d.getBoundingClientRect();return e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom;};
  let pressedOutside=false;
  d.addEventListener('pointerdown',e=>{pressedOutside=outside(e);});
  d.addEventListener('click',e=>{if(pressedOutside&&outside(e))closeOverlay();pressedOutside=false;});
});
$('#next-case').onclick=()=>{
  fillProject((currentProject+1)%projects.length);
  overlay=projects[currentProject].id;
  history.replaceState(history.state,'','#'+overlay);
  $('#project-modal').scrollTop=0;
  animate($('.case-body'),[{opacity:.3,translate:'15px 0'},{opacity:1,translate:'0 0'}],{duration:340,easing:ease});
};
$('#copy-email').onclick=async()=>{
  try{await navigator.clipboard.writeText('pkanmash@gmail.com');$('.feedback').textContent='Email address copied.';}
  catch{const r=document.createRange();r.selectNodeContents($('.postcard div a'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('.feedback').textContent='Email selected. Use Copy to save it.';}
};
let wheel=0,lastWheel=0;
window.addEventListener('wheel',e=>{
  if(overlay||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const now=performance.now();
  if(scrollY>1){wheel=0;wheelUntil=now+420;return;}
  if(now<wheelUntil)return;
  if(now-lastWheel>200||wheel*e.deltaY<0)wheel=0;
  wheel+=e.deltaY*(e.deltaMode?25:1);lastWheel=now;
  if(page==='top'&&wheel>46)go('work');
  else if(page==='work'&&wheel< -78)go('top');
},{passive:true});
let touchY=0,touchX=0;
window.addEventListener('touchstart',e=>{
  touchY=e.touches[0].clientY;touchX=e.touches[0].clientX;
},{passive:true});
window.addEventListener('touchend',e=>{
  if(page!=='top'||overlay||e.touches.length||window.visualViewport?.scale>1)return;
  const p=e.changedTouches[0];
  if(touchY-p.clientY>70&&Math.abs(touchX-p.clientX)<55&&innerHeight+scrollY>=document.body.scrollHeight-2)go('work');
},{passive:true});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.defaultPrevented)return;
  if(overlay==='motion-reel'&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();changeSlide(e.key==='ArrowLeft'?-1:1);return;
  }
  if(overlay||e.target.closest('button,a,canvas'))return;
  if(page==='top'&&['ArrowDown','PageDown',' '].includes(e.key)){e.preventDefault();go('work');}
  else if(page!=='top'&&(e.key==='Escape'||(e.key==='ArrowUp'&&scrollY<1)))go('top');
});

// Stroke history stays in the tab. The PNG is generated on the visitor’s device.
const canvas=$('#paint'), ctx=canvas.getContext('2d'), mini=$('#mini');
const inks=$$('.inks button');
let ink=inks[0].style.getPropertyValue('--color'),lines=[],undo=[],activeStroke=null,pointer=null;
const cursor=[560,370];
function drawStroke(line){
  const pts=line.points;
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=line.ink;ctx.lineWidth=9;
  ctx.beginPath();ctx.moveTo(...pts[0]);
  for(const point of pts.slice(1))ctx.lineTo(...point);
  if(pts.length===1)ctx.lineTo(pts[0][0]+.1,pts[0][1]);
  ctx.stroke();
}
function refreshDrawing(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  lines.forEach(drawStroke);
  mini.hidden=!lines.length;
  $('.paper').classList.toggle('drawn',!!lines.length);
  const m=mini.getContext('2d');
  m.clearRect(0,0,mini.width,mini.height);m.drawImage(canvas,0,0,mini.width,mini.height);
  $('#clear').disabled=$('#save').disabled=!lines.length;
  $('#undo-line').disabled=!undo.length;
}
function remember(){undo.push(lines.slice());if(undo.length>50)undo.shift();}
function beginStroke(point){
  remember();activeStroke={ink,points:[point.slice()]};
  lines.push(activeStroke);drawStroke(activeStroke);
}
function extendStroke(point){
  const last=activeStroke.points.at(-1);
  if(Math.hypot(last[0]-point[0],last[1]-point[1])<1)return;
  drawStroke({ink:activeStroke.ink,points:[last,point]});
  activeStroke.points.push(point.slice());
}
function finishStroke(){activeStroke=null;pointer=null;refreshDrawing();$('#pen').style.background='transparent';}
function coordinate(e){
  const b=canvas.getBoundingClientRect();
  return [(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height];
}
canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;beginStroke(coordinate(e));
};
canvas.onpointermove=e=>{
  if(pointer===e.pointerId&&activeStroke)extendStroke(coordinate(e));
};
canvas.onlostpointercapture=finishStroke;
canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===pointer)finishStroke();};
function indicate(){
  $('#pen').style.left=cursor[0]/canvas.width*100+'%';
  $('#pen').style.top=cursor[1]/canvas.height*100+'%';
  $('#pen').style.background=activeStroke?ink:'transparent';
}
canvas.onfocus=()=>{indicate();$('#pad-status').textContent='Move with arrow keys. Space lowers or lifts the pen.';};
canvas.onblur=()=>{if(pointer===null)finishStroke();$('#pad-status').textContent='Sketch something. It’ll appear on the home screen.';};
canvas.onkeydown=e=>{
  const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]};
  if(e.key===' '){e.preventDefault();if(!e.repeat)activeStroke?finishStroke():beginStroke(cursor);}
  else if(dirs[e.key]){
    e.preventDefault();
    dirs[e.key].forEach((d,i)=>{cursor[i]=Math.max(0,Math.min(i?canvas.height:canvas.width,cursor[i]+d*(e.shiftKey?40:10)));});
    if(activeStroke)extendStroke(cursor);
  }
  indicate();
};
inks.forEach(b=>b.onclick=()=>{
  ink=b.style.getPropertyValue('--color');inks.forEach(c=>c.setAttribute('aria-pressed',String(c===b)));
});
$('#undo-line').onclick=()=>{if(undo.length){lines=undo.pop();finishStroke();}};
$('#clear').onclick=()=>{remember();lines=[];finishStroke();};
const preview=$('#drawing-preview'), download=$('#download-png');
function showExport(visible){
  canvas.hidden=$('.board .tools').hidden=visible;
  preview.hidden=$('#export-tools').hidden=!visible;
  $('#pad-status').textContent=visible?'You can also right-click or press and hold the image to save it.':'Sketch something. It’ll appear on the home screen.';
  if(visible)download.focus({preventScroll:true});
  else if(preview.hasAttribute('src')){
    URL.revokeObjectURL(preview.src);
    preview.removeAttribute('src');
    download.removeAttribute('href');
  }
}
$('#edit-sketch').onclick=()=>{showExport(false);$('#save').focus({preventScroll:true});};
$('#save').onclick=()=>{
  const exportCanvas=document.createElement('canvas');
  exportCanvas.width=canvas.width;exportCanvas.height=canvas.height;
  const c=exportCanvas.getContext('2d');
  c.fillStyle='#f6f3e8';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(canvas,0,0);
  exportCanvas.toBlob(blob=>{
    if(overlay!=='playground'||canvas.hidden)return;
    if(!blob){$('#pad-status').textContent='Couldn’t prepare the image. Please try again.';return;}
    download.href=preview.src=URL.createObjectURL(blob);
    showExport(true);
  },'image/png');
};

// A short, manually controllable reel built from the original cover artwork.
let slide=0,timer=0,playing=false;
const reel=$('.reel-view');
function stopReel(){clearTimeout(timer);playing=false;$('#pause').textContent='Play';reel.getAnimations({subtree:true}).forEach(a=>a.pause());}
function runReel(){
  clearTimeout(timer);playing=true;$('#pause').textContent='Pause';
  timer=setTimeout(()=>{if(slide===projects.length-1){stopReel();$('#pause').textContent='Replay';}else changeSlide(1);},3400);
}
function changeSlide(step){
  slide=(slide+step+projects.length)%projects.length;
  const project=projects[slide],img=$('img',reel);
  reel.getAnimations({subtree:true}).forEach(a=>a.cancel());
  img.src=$('img',project).src;img.alt=$('img',project).alt;
  reel.style.setProperty('--thumb','url("'+img.src+'")');
  $('.reel-name').textContent=$('h3',project).textContent;
  if(!playing){$('#pause').textContent='Play';return;}
  animate(img,[{transform:'translateY(25%) scale(.8) rotate(9deg)',opacity:0},{transform:'translateY(0) scale(1) rotate(-2deg)',opacity:1,offset:.23,easing:'linear'},{transform:'scale(1.09) rotate(1deg)'}],{duration:3310,fill:'forwards',easing:'ease-out'});
  animate($('.reel-name'),[{transform:'translateY(40px)',opacity:0},{transform:'none',opacity:1}],{duration:460,delay:180,easing:ease,fill:'backwards'});
  runReel();
}
function startReel(){slide=0;playing=motion;changeSlide(0);}
$('#prev').onclick=()=>changeSlide(-1);
$('#next-slide').onclick=()=>changeSlide(1);
$('#pause').onclick=()=>{
  if(playing){stopReel();return;}
  if($('#pause').textContent==='Replay'){startReel();if(!playing)runReel();return;}
  const paused=reel.getAnimations({subtree:true}).filter(a=>a.playState==='paused');
  if(!paused.length){playing=true;changeSlide(0);return;}
  paused.forEach(a=>a.play());runReel();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stopReel();});
render(true);

