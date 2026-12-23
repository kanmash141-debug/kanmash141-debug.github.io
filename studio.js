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
  if(!motion)stopAnimations();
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

dock.addEventListener('pointermove',e=>{if(motion)dock.style.setProperty('--spot',e.clientX-dock.getBoundingClientRect().left+'px');});
dock.addEventListener('pointerleave',()=>dock.style.removeProperty('--spot'));
$('.sticker').onclick=e=>animate(e.currentTarget,[{transform:'rotate(0) scale(1)'},{transform:'rotate(370deg) scale(1.22)',offset:.75},{transform:'rotate(360deg) scale(1)'}],{duration:670,easing:'cubic-bezier(.2,.85,.32,1)'});

// The address bar owns the visible page and any overlay. Closing a preview
// restores the scroll position and focus of the card that launched it.
let page='', overlay='', returnFocus=null, currentProject=0, wheelUntil=0;
const prints=$$('.prints a'), viewer=$('#photo-viewer');
const photoIds=prints.map(a=>a.hash.slice(1));
const jumps={'how-i-work':'about',projects:'work'};
const panels=pages.map(p=>p.id);
const routes=[...panels,...Object.keys(jumps),'fellowship','playground','motion-reel','contact',...photoIds,...projects.map(p=>p.id)];
const ease='cubic-bezier(.22,1,.36,1)';
history.scrollRestoration='manual';
// Wait until the grid is visible before dealing the project cards.
const projectReveal='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return;
  projectReveal.disconnect();
  if(page==='work'&&!overlay)deal();
},{rootMargin:'0px 0px -80px 0px'}):null;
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
    const x=innerWidth/2-(b.left+b.width/2)+n*10;
    const y=Math.max(innerHeight*.44,boxes[0].top+boxes[0].height*.4)-(b.top+b.height/2);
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
  projectReveal?.disconnect();
  stopAnimations();
  page=id;
  document.body.dataset.page=id;
  pages.forEach(p=>{p.classList.toggle('active',p.id===id);p.hidden=p.id!==id;});
  scrollTo(0,0);
  wheelUntil=performance.now()+950;
  if(!initial)$('#'+id+' [tabindex="-1"]').focus({preventScroll:true});
  if(id==='work'||id==='testimonials')dock.classList.remove('hint');
  if(id==='work'&&!initial&&!overlay&&motion)projectReveal?.observe(projects[0]);
  if(id==='top'){
    if(initial)dock.classList.add('hint');
    else if(previous==='work'||previous==='testimonials')animate($('.hero'),[{opacity:.1,transform:'translateY(-85px)'},{opacity:1,transform:'none'}],{duration:500,easing:ease});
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
function fillPhoto(id){
  const award=id==='fellowship', index=photoIds.indexOf(id);
  const item=award?$('.fellow'):prints[index];
  const image=$('img',viewer), original=$('img',item);
  viewer.classList.toggle('fellowship',award);
  $('.transport',viewer).hidden=award;
  $('#photo-heading').textContent=award?'NextLeap · Product Designer Fellowship':'Off the clock';
  $('#photo-count').textContent=award?'':(index+1)+' / '+prints.length;
  image.alt=award?'Kanmash Heenan, NextLeap Top Fellow':original.alt;
  image.width=original.getAttribute('width');
  image.height=original.getAttribute('height');
  image.src=original.src;
  $('#photo-note').textContent=award?'NextLeap Top Fellow':item.dataset.caption;
}
function stepPhoto(step){
  const index=photoIds.indexOf(overlay);
  if(index<0)return;
  overlay=photoIds[(index+step+prints.length)%prints.length];
  history.replaceState(history.state,'','#'+overlay);
  fillPhoto(overlay);
  animate($('.print-view',viewer),[{opacity:.45,translate:step*16+'px 0'},{opacity:1,translate:'0 0'}],{duration:280,easing:ease});
}
$('#previous-photo').onclick=()=>stepPhoto(-1);
$('#next-photo').onclick=()=>stepPhoto(1);
// Keep pinch zoom and vertical page movement native.
const printView=$('.print-view',viewer);
let photoTouch=null;
printView.addEventListener('touchstart',e=>{
  photoTouch=e.touches.length===1?e.touches[0]:null;
},{passive:true});
printView.addEventListener('touchcancel',()=>{photoTouch=null;},{passive:true});
printView.addEventListener('touchend',e=>{
  const start=photoTouch, end=e.changedTouches[0];
  photoTouch=null;
  if(!start||!end||start.identifier!==end.identifier||e.touches.length||window.visualViewport?.scale>1)return;
  const dx=end.clientX-start.clientX;
  if(Math.abs(dx)>48&&Math.abs(dx)>1.5*Math.abs(end.clientY-start.clientY))stepPhoto(dx<0?1:-1);
},{passive:true});
function render(initial=false,source=null){
  const target=location.hash.slice(1);
  const id=routes.includes(target)?target:'top';
  const pi=projects.findIndex(p=>p.id===id);
  const isPhoto=photoIds.includes(id)||id==='fellowship';
  const isPanel=panels.includes(id)||!!jumps[id];
  const origin=history.state?.parent;
  let base=panels.includes(origin)?origin:page||'top';
  if(isPanel)base=jumps[id]||id;
  else if(isPhoto)base='about';
  else if(id==='motion-reel'||(pi>=0&&origin!=='about'))base='work';
  const open=$('dialog[open]');
  if(open){
    if(open.id==='motion-reel')stopReel();
    if(open.id==='playground'){arcade.close();source=null;}
    open.close();
  }
  overlay=isPanel?'':id;
  showPage(base,initial);
  arcade.wake();
  $$('.dock a').forEach(a=>{
    if(a.hash==='#'+(id==='playground'?id:page))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(isPanel){
    if(returnFocus?.isConnected&&returnFocus.getClientRects().length)returnFocus.focus({preventScroll:true});
    else if(jumps[id]){
      const section=$('#'+id);
      (id==='projects'?$('#work-title'):section).focus({preventScroll:true});
      section.scrollIntoView({behavior:motion&&!initial?'smooth':'instant'});
    }else if(!open)scrollTo(0,0);
    returnFocus=null;
    return;
  }
  returnFocus=source|| (pi>=0&&base==='work'?$('a',projects[pi]):null);
  const modal=isPhoto?viewer:pi>=0?$('#project-modal'):$('#'+id);
  if(isPhoto)fillPhoto(id);
  if(pi>=0)fillProject(pi);
  if(id==='contact')$('.feedback').textContent='';
  if(id==='playground')arcade.open();
  modal.showModal();
  if(id==='playground')arcade.size();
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
  if(overlay===id||(!overlay&&page===id&&!jumps[location.hash.slice(1)])){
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
const sequence=['top','testimonials','work'];
function adjacentPage(step){
  const index=sequence.indexOf(page);
  if(index<0)return;
  if(step<0&&scrollY>2)return;
  if(step>0&&innerHeight+scrollY<document.body.scrollHeight-2)return;
  return sequence[index+step];
}
window.addEventListener('wheel',e=>{
  if(overlay||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const now=performance.now();
  const destination=adjacentPage(e.deltaY>0?1:-1);
  if(!destination){wheel=0;if(scrollY>1)wheelUntil=now+420;return;}
  if(now<wheelUntil)return;
  if(now-lastWheel>200||wheel*e.deltaY<0)wheel=0;
  wheel+=e.deltaY*(e.deltaMode?25:1);lastWheel=now;
  if(wheel>46||wheel< -78){wheel=0;go(destination);}
},{passive:true});
// On short screens, finish scrolling the section before a new swipe can leave it.
let swipe=null;
window.addEventListener('touchstart',e=>{
  swipe=null;
  if(overlay||e.touches.length!==1||window.visualViewport?.scale>1)return;
  const back=adjacentPage(-1),next=page==='top'?'testimonials':adjacentPage(1);
  if(!back&&!next)return;
  const p=e.touches[0];
  swipe={page,back,next,x:p.clientX,y:p.clientY,id:p.identifier};
},{passive:true});
window.addEventListener('touchcancel',()=>{swipe=null;},{passive:true});
window.addEventListener('touchend',e=>{
  const start=swipe;
  swipe=null;
  if(!start||start.page!==page||overlay||e.touches.length||window.visualViewport?.scale>1)return;
  const p=e.changedTouches[0];
  if(!p||p.identifier!==start.id)return;
  const dy=p.clientY-start.y;
  if(Math.abs(dy)<60||Math.abs(dy)<1.4*Math.abs(p.clientX-start.x))return;
  const destination=dy>0?start.back:start.next;
  if(destination&&destination===adjacentPage(dy>0?-1:1))go(destination);
},{passive:true});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.defaultPrevented)return;
  if(photoIds.includes(overlay)&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();stepPhoto(e.key==='ArrowLeft'?-1:1);return;
  }
  if(overlay==='motion-reel'&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();changeSlide(e.key==='ArrowLeft'?-1:1);return;
  }
  if(overlay||e.target.closest('button,a,canvas'))return;
  if(page!=='top'&&e.key==='Escape'){go('top');return;}
  const down=['ArrowDown','PageDown',' '].includes(e.key)&&!e.shiftKey;
  const up=['ArrowUp','PageUp'].includes(e.key)||(e.key===' '&&e.shiftKey);
  const destination=down?adjacentPage(1):up?adjacentPage(-1):null;
  if(destination){e.preventDefault();go(destination);}
  else if(page==='about'&&e.key==='ArrowUp'&&scrollY<1)go('top');
});

// Escape the Deadline uses a fixed simulation step and a separate idle demo.
const arcade=(()=>{
  const dialog=$('#playground'),screen=$('#play-screen'),canvas=$('#runner');
  const start=$('#launch'),pause=$('#game-pause'),speaker=$('#game-audio');
  const guide=$('#guide'),help=$('#manual'),foot=$('.arcade-foot');
  const banner=$('#reward'),scores=$('#points'),best=$('#record');
  const skin=DeadlinePixels.scene(canvas),mini=DeadlinePixels.scene($('#teaser'),true);
  const saveKey='kanmash-deadline-best';
  let roundNumber=0;
  let high=Math.max(0,parseInt(read(saveKey),10)||0);
  let active=false,mode='intro',audioOn=read('deadline-audio')==='on',ac;
  let width=480,height=234,previous=0,raf=0,bank=0,demoTime=0;
  let clockTime=0,toastUntil=0,sparks=[],paintedOnce=false;
  const {run,start:resetRun,step,resize:resizeRun,jump}=DeadlineRun.make({notify});
  const fmt=n=>String(Math.floor(n)).padStart(4,'0');
  const buffs=[0,1,4].map((i,k)=>{
    const el=document.createElement('span'),bar=document.createElement('i');
    el.textContent=['Shield','2× points','Weekend'][k];
    el.append(bar);$('#buffs').append(el);return {i,bar,el};
  });
  function drawGuide(){
    for(const bonus of [false,true]){
      const list=bonus?$('#bonus-list'):$('#avoid-list');
      (bonus?DeadlineRun.rewards:DeadlineRun.hazards).forEach(([name,description],i)=>{
        const li=document.createElement('li'),pic=document.createElement('canvas'),copy=document.createElement('span');
        pic.width=pic.height=38;pic.setAttribute('aria-hidden','true');
        DeadlinePixels.legend(pic,bonus,i);copy.textContent=name;
        if(bonus){
          const small=document.createElement('small');small.textContent=description;copy.append(small);
        }
        li.append(pic,copy);list.append(li);
      });
    }
  }
  function unlockAudio(){
    if(!audioOn||!window.AudioContext)return;
    try{
      ac??=new AudioContext();
      if(ac.state==='suspended')ac.resume().catch(()=>{});
    }catch{audioOn=false;audioLabel();}
  }
  function sound(notes,interval=.07){
    if(!audioOn||!ac)return;
    notes.forEach((hz,i)=>{
      const osc=ac.createOscillator(),volume=ac.createGain(),at=ac.currentTime+interval*i;
      osc.type='square';osc.frequency.value=hz;
      volume.gain.setValueAtTime(.0001,at);
      volume.gain.linearRampToValueAtTime(.027,at+.009);
      volume.gain.exponentialRampToValueAtTime(.0001,at+interval*1.5);
      osc.connect(volume);volume.connect(ac.destination);osc.start(at);osc.stop(at+interval*1.6);
    });
  }
  function audioLabel(){
    speaker.setAttribute('aria-pressed',String(audioOn));
    speaker.title=audioOn?'Sound on':'Sound off';
  }
  speaker.onclick=()=>{
    audioOn=!audioOn;write('deadline-audio',audioOn?'on':'off');
    audioLabel();
    if(audioOn){unlockAudio();sound([493,740]);}
    else if(ac)ac.suspend().catch(()=>{});
    if(mode==='playing')canvas.focus({preventScroll:true});
  };
  function flash(msg){
    banner.textContent=msg;toastUntil=clockTime+1.15;
  }
  function scatter(n,y,colors){
    if(!motion)return;
    for(let i=0;i<n;i++)sparks.push({x:width*.17,y:height-26-y,dx:Math.random()*130-92,dy:-20-Math.random()*70,
      size:1+Math.round(Math.random()*2),color:colors[i%colors.length],at:clockTime});
  }
  function save(){
    const isRecord=Math.floor(run.points)>high;
    if(isRecord){high=Math.floor(run.points);write(saveKey,String(high));}
    return isRecord;
  }
  function notify(type,i,label){
    if(type==='jump')sound([340,510],.055);
    if(type==='land')scatter(6,0,['#ffddae','#ffbb8f']);
    if(type==='bonus'){
      flash(label);sound([659,831,988,1318]);scatter(22,80,['#fffcd7','#65ffb2','#ffd254']);
    }
    if(type==='block'){
      sound([380,761]);scatter(16,18,['#f88a78','#fffad4']);flash('Blocked!');
    }
    if(type==='save'){
      flash('Ctrl + Z saved you!');sound([250,410,810]);scatter(20,20,['#ffc68f','#b68cff']);
    }
    if(type==='over'){
      sound([440,370,277,220,146],.11);setMode('over',save());
    }
  }
  function updateHUD(){
    const val=fmt(run.points);
    if(scores.textContent!==val)scores.textContent=val;
    const top=fmt(Math.max(high,mode==='intro'?0:run.points));
    if(best.textContent!==top)best.textContent=top;
    if($('#health').textContent!==String(run.lives))$('#health').textContent=run.lives;
    for(const {i,el,bar} of buffs){
      const show=mode==='playing'&&run.effects[i]>0;
      if(el.hidden===show)el.hidden=!show;
      if(show)bar.style.width=100*run.effects[i]/DeadlineRun.rewards[i][3]+'%';
    }
    if((mode!=='playing'||clockTime>=toastUntil)&&banner.textContent)banner.textContent='';
  }
  function setMode(next,newBest=false){
    mode=next;screen.dataset.state=next;
    pause.hidden=next!=='playing';
    $('#end-card').hidden=next==='intro'||next==='playing';
    $('#launch-text').textContent=next==='over'?'Play again':next==='paused'?'Resume':'Start game';
    if(next==='over'||next==='paused'){
      const stopped=next==='over';
      $('#end-label').textContent=stopped?DeadlineRun.hazards[run.cause][0]:'Out of office';
      $('#end-title').textContent=stopped?'Game over.':'On a break.';
      $('#quip').textContent=stopped?'“'+DeadlineRun.hazards[run.cause][2]+'”':'Your inbox can wait.';
      $('#final-score').textContent=(newBest?'New best ':'Score ')+fmt(run.points);
    }
    updateHUD();previous=0;
    if(active&&dialog.open&&!screen.hidden){
      (mode==='playing'?canvas:start).focus({preventScroll:true});
    }
    wake();
  }
  function primary(){
    if(!active||!guide.hidden)return;
    unlockAudio();
    if(mode==='playing'){jump();return;}
    if(mode!=='paused'){
      resetRun(roundNumber++);clockTime=0;bank=0;sparks=[];toastUntil=0;
      sound([392,523,659,784]);
    }else sound([523,784]);
    setMode('playing');
  }
  function suspend(){
    if(mode==='playing')setMode('paused');
  }
  function manual(visible){
    if(visible)suspend();
    help.setAttribute('aria-expanded',String(visible));
    guide.hidden=!visible;
    screen.hidden=foot.hidden=visible;
    dialog.scrollTop=0;
    if(dialog.open){
      if(visible)$('#got-it').focus({preventScroll:true});
      else{size();start.focus({preventScroll:true});wake();}
    }
  }
  help.onclick=()=>manual(guide.hidden);
  $('#got-it').onclick=()=>manual(false);
  start.onclick=primary;pause.onclick=suspend;
  function leap(e){
    if(mode!=='playing'||!e.isPrimary||e.button!==0)return;
    e.preventDefault();primary();
  }
  canvas.onpointerdown=leap;
  $('#jump-key').onpointerdown=leap;
  $('#jump-key').onclick=e=>{if(!e.detail&&mode==='playing')primary();};
  dialog.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(!guide.hidden){
      if(e.key==='Escape'){e.preventDefault();manual(false);}
      return;
    }
    const key=e.key.toLowerCase();
    if(key==='p'&&['playing','paused'].includes(mode)){
      e.preventDefault();if(!e.repeat)mode==='playing'?suspend():primary();return;
    }
    if(key===' '||key==='arrowup'){
      if(key===' '&&e.target.closest('button')&&![start,$('#jump-key')].includes(e.target))return;
      e.preventDefault();if(!e.repeat)primary();
    }
  });
  function size(){
    if(!active||screen.hidden||!canvas.clientHeight)return;
    const ratio=canvas.clientWidth/canvas.clientHeight;
    const newWidth=Math.max(246,Math.round(232*ratio));
    if(newWidth!==width){
      if(mode==='playing')suspend();
      resizeRun(width,newWidth);width=newWidth;height=232;
      skin.resize(width,height);
    }
    paint();
  }
  function paint(){
    if(active&&guide.hidden){
      const intro=mode==='intro';
      skin.paint({run,t:intro?demoTime:clockTime,mode,distance:intro?demoTime*54:run.distance,motion,sparks});
    }else if(!active&&page==='top'&&!overlay){
      mini.paint({run,t:demoTime,mode:'intro',distance:demoTime*42,motion});
    }
  }
  function frame(now){
    raf=0;
    if(document.hidden||(!active&&(page!=='top'||overlay))||(active&&!guide.hidden))return;
    const dt=previous?Math.max(0,Math.min((now-previous)*.001,.1)):0;
    if(active&&mode==='playing'){
      previous=now;bank+=dt;
      while(bank>=1/120&&mode==='playing'){
        clockTime+=1/120;step(1/120,width);bank-=1/120;
      }
      if(sparks.length)sparks=sparks.filter(s=>clockTime-s.at<.44);
      updateHUD();paint();
    }else{
      if(!paintedOnce||dt>=1/30||!motion||!previous||active&&mode!=='intro'){
        previous=now;if(motion)demoTime+=dt;paint();paintedOnce=true;
      }
    }
    if((active&&mode==='playing'||motion&&(!active||mode==='intro'))&&!raf)raf=requestAnimationFrame(frame);
  }
  function wake(){if(!raf){previous=0;raf=requestAnimationFrame(frame);}}
  function open(){
    active=true;resetRun();sparks=[];bank=0;clockTime=0;demoTime=0;
    manual(false);setMode('intro');
  }
  function close(){
    save();active=false;mode='intro';manual(false);wake();
  }
  mini.resize(266,161);skin.resize(width,height);drawGuide();audioLabel();
  new ResizeObserver(size).observe(canvas);
  new MutationObserver(wake).observe(root,{attributes:true,attributeFilter:['data-motion']});
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)suspend();else wake();
  });
  window.addEventListener('pagehide',()=>{if(active)save();});
  return {open,close,wake,size};
})();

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

