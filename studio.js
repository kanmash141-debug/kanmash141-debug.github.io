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
  const origin=history.state?.parent;
  const base=isPanel?id:(pi>=0||id==='motion-reel')?'work':['top','work','about'].includes(origin)?origin:page||'top';
  const open=$('dialog[open]');
  if(open){
    if(open.id==='motion-reel')stopReel();
    if(open.id==='playground'){lucky.close();source=null;}
    open.close();
  }
  overlay=isPanel?'':id;
  showPage(base,initial);
  lucky.wake();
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
  if(id==='playground')lucky.open();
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
  history.pushState({parent:overlay==='playground'?'playground':page},'','#'+id);
  render(false,source);
}
function closeOverlay(){
  if(!overlay)return;
  if(history.state?.parent===page||history.state?.parent==='playground') history.back();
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

// Lucky Grab shares one cabinet and one animation clock across both views.
const lucky = (() => {
  const cabinet=$('.cabinet'), device=$('.device'), area=$('.play-area');
  const stage=$('#playground'), info=$('#instructions'), drop=$('#drop');
  const crane=$('#crane'), grip=$('#grip'), cable=$('#string'), stick=$('#joystick');
  const left=$('#left-tine'), right=$('#right-tine');
  const spotlight=$('#spotlight'), trophy=$('#trophy'), link=$('#reward-link');
  const prizes=[
    ['phonePrize','Phone','Google Pay','gpay'],
    ['photoPrize','Snapshot','About me','about'],
    ['fuzzPrize','Fuzz',''],
    ['plantPrize','Plant','Home decor','decor'],
    ['laptopPrize','Laptop','Zoom AI','zoom'],
    ['starPrize','Gold star','']
  ];
  const xs=[53,146,240,334,427], angles=[-13,11,-8,8,-9,3];
  const palette=['#ff8fb2','#ffc632','#63e4d6','#9583fb','#fff5d3','#ff6252','#6cb8ff'];
  const storageKey='kanmash-grab-v1';
  const found=new Set((read(storageKey)||'').split('').map(Number).filter(i=>prizes[i]));
  let board=[], x=240, direction=1, active=false, state='ready', elapsed=0;
  let target=-1, hit=-1, manual=false, last=0, frame=0, joy=0;
  let audio, sound=read('grab-sound')==='on';
  function node(parent,tag,attrs={}){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
    parent.append(el);return el;
  }
  function transform(el,value){el.setAttribute('transform',value);}
  const move=(el,x,y,angle=0,scale=1)=>transform(el,'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')');
  const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
  const easeOut=t=>1-(1-clamp(t))**3;
  let seed=42;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const points=Array.from({length:70},(_,i)=>{
    const a=i*Math.PI/35,r=31+(i%2?random()*7:-random()*4);
    return [r*Math.cos(a),r*Math.sin(a)].join(' ');
  });
  $('#fur').setAttribute('d','M'+points.join('L')+'Z');
  for(let row=0;row<4;row++){
    const parent=$(row===3?'#front-balls':'#back-balls');
    for(let i=0;i<=14;i++){
      const ball=node(parent,'use',{href:'#capsule',color:palette[(i+row*2)%7]});
      move(ball,(i-.5*(row%2))*37,204+row*28+random()*14,0,.91+random()*.24);
    }
  }
  for(let i=0;i<14;i++)node($('#sunburst'),'path',{d:'M0 0L-36 -360H36Z',transform:'rotate('+i*360/14+')'});
  const toys=prizes.map(([id])=>node($('#toys'),'use',{href:'#'+id}));
  const badges=prizes.map(([id,title],i)=>{
    const b=document.createElement('button');b.title=title;
    const svg=node(b,'svg',{viewBox:'-48 -48 96 96','aria-hidden':true});
    node(svg,'use',{href:'#'+id});
    b.onclick=()=>{if(state!=='drop'&&found.has(i))showPrize(i,false);};
    $('#collection').append(b);return b;
  });
  const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
  function score(fresh=-1){
    $('#progress-label').textContent=found.size+' / 6 collected';
    const led=$('#led');led.replaceChildren();
    for(const [index,d] of [digits[found.size],'11244',digits[6]].entries()){
      for(let y=0;y<5;y++)for(let col=0;col<3;col++)if(Number(d[y])&(4>>col)){
        node(led,'rect',{x:index*41+7*col,y:y*7,width:6,height:6,rx:1});
      }
    }
    badges.forEach((b,i)=>{
      b.disabled=!found.has(i);
      b.setAttribute('aria-label',prizes[i][1]+(b.disabled?', not collected':', see reward'));
      b.classList.toggle('fresh',fresh===i);
    });
    cabinet.classList.toggle('golden',found.has(5));
  }
  function soundLabel(){
    $('#speaker').textContent=sound?'Sound on':'Sound off';
    $('#speaker').setAttribute('aria-pressed',String(sound));
  }
  function chime(notes){
    if(!sound||!window.AudioContext)return;
    try{
      audio??=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      notes.forEach((hz,i)=>{
        const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.095;
        osc.type='sine';osc.frequency.value=hz;
        gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.091,t+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,t+.235);
        osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.25);
      });
    }catch{sound=false;soundLabel();}
  }
  $('#speaker').onclick=()=>{
    sound=!sound;write('grab-sound',sound?'on':'off');soundLabel();
    if(sound)chime([528,792]);else if(audio)audio.suspend().catch(()=>{});
  };
  function pose(cx,y,spread,angle=0){
    move(crane,cx,0);move(grip,0,y,angle);
    cable.setAttribute('height',Math.max(1,y-25));
    transform(left,'rotate('+spread+')');transform(right,'rotate('+spread+')');
    transform(stick,'rotate('+joy+' 120 458)');
  }
  function paintBoard(){
    toys.forEach((toy,i)=>{
      const index=board.indexOf(i);
      toy.setAttribute('visibility',index<0?'hidden':'visible');
      if(index>=0)move(toy,xs[index],231,angles[i]);
    });
  }
  function reset(play){
    state='ready';elapsed=0;manual=!motion;joy=0;target=hit=-1;
    $('#rewards').hidden=true;area.classList.remove('busy');
    spotlight.setAttribute('visibility','hidden');trophy.classList.remove('dance');
    board=xs.map((_,i)=>i);
    if(play&&found.size<6){
      board=board.map(i=>found.has(i)?-1:i);
      if(found.size>=2&&!found.has(5))board[board.indexOf(-1)]=5;
    }else if(play&&found.size===6){
      board[Math.floor(Math.random()*5)]=5;
    }
    x=240;direction=1;score();paintBoard();pose(x,60,-21);
    if(play){
      info.textContent=motion?'Tap DROP when the claw is over a prize. Use the joystick to aim.':'Tap either side of the joystick to aim, then tap DROP.';
      if(!motion)aim(board.findIndex(i=>i!==-1));
    }
  }
  function open(){
    active=true;$('#socket').append(cabinet);reset(true);wake();
  }
  function close(){
    active=false;device.prepend(cabinet);reset(false);wake();
  }
  function aim(index){
    x=xs[index];manual=true;pose(x,60,-21);
    info.textContent='Aiming at '+prizes[board[index]][1]+'. Tap DROP or press Space.';
  }
  function step(dir){
    if(state==='drop')return;
    if(state==='won')reset(true);
    const choices=xs.map((v,i)=>i).filter(i=>board[i]!==-1);
    if(dir<0)choices.reverse();
    const next=choices.find(i=>(xs[i]-x)*dir>1)??choices[0];
    joy=motion?dir*23:0;aim(next);chime([440]);wake();
  }
  let drag=null;
  const steering=$('#steer');
  steering.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||state==='drop')return;
    steering.setPointerCapture(e.pointerId);
    drag={x:e.clientX,id:e.pointerId,dir:Number(e.target.dataset.shift)};
  };
  steering.onpointermove=e=>{
    if(drag?.id!==e.pointerId||state==='drop')return;
    const distance=e.clientX-drag.x;
    if(Math.abs(distance)>steering.clientWidth*.22){
      drag.moved=true;step(Math.sign(distance));drag.x=e.clientX;
    }
  };
  steering.onpointerup=e=>{
    if(drag?.id===e.pointerId&&!drag.moved)step(drag.dir);
    drag=null;
  };
  steering.onlostpointercapture=()=>{drag=null;};
  $$('#steer button').forEach(button=>button.onclick=e=>{if(!e.detail)step(Number(button.dataset.shift));});
  function grab(){
    if(!active||state==='drop')return;
    if(state==='won'){replay();return;}
    state='drop';elapsed=0;joy=0;area.classList.add('busy');
    target=xs.findIndex((v,i)=>board[i]>=0&&Math.abs(x-v)<(board[i]===5?25:36));
    hit=target<0?-1:board[target];
    info.textContent='Going down…';chime([480,360,240]);
    if(!motion)finish();else wake();
  }
  drop.onclick=$('#glass-button').onclick=grab;
  stage.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();step(e.key==='ArrowRight'?1:-1);drop.focus({preventScroll:true});
    }else if(e.key===' '&&e.target!==$('#speaker')&&!e.target.closest('#collection,#rewards')){
      e.preventDefault();if(!e.repeat)grab();
    }
  });
  function replay(){
    reset(true);drop.focus({preventScroll:true});wake();
  }
  $('#again').onclick=replay;
  function finish(){
    area.classList.remove('busy');pose(x,60,-21);paintBoard();
    if(hit<0){
      state='ready';manual=!motion;elapsed=0;
      info.textContent='So close! Aim with the joystick or time another drop.';
      chime([311,220]);return;
    }
    const isNew=!found.has(hit);
    found.add(hit);write(storageKey,[...found].join(''));
    board[target]=-1;paintBoard();
    showPrize(hit,isNew);
  }
  function showPrize(i,isNew){
    const [id,title,label,route]=prizes[i];
    state='won';elapsed=0;score(i);$('#big-toy').setAttribute('href','#'+id);
    spotlight.setAttribute('visibility','visible');trophy.classList.toggle('dance',i===2);
    info.textContent=(isNew&&found.size===6?'All six collected! ':'')+
      (i===2?'You found Fuzz. Dance break!':i===5?'Jackpot! Your machine is now gold.':
      title+' unlocked '+label+'!')+(isNew&&found.size===2?' A gold star just appeared.':'');
    $('#rewards').hidden=false;link.hidden=!route;
    if(route){link.href='#'+route;link.textContent=(route==='about'?'About me':'View '+label)+' →';}
    $('#again').textContent='Play again';
    transform($('#sunburst'),'translate(240 144)');
    if(isNew)chime([523,659,784,1047,1319]);else chime([587,880]);
    if(motion){
      animate(trophy,[{scale:'.15'},{scale:'1.15',offset:.7},{scale:'1'}],{duration:460,easing:ease});
      const burst=$('#burst');burst.replaceChildren();
      for(let n=0;n<42;n++){
        const a=random()*2*Math.PI,v=170+random()*340;
        const fleck=node(burst,'rect',{width:7,height:13,rx:1,fill:palette[n%7]});
        const frames=Array.from({length:15},(_,k)=>{
          const t=k/11,dx=240+Math.cos(a)*v*t,dy=138+(Math.sin(a)*v-185)*t+385*t*t;
          return {transform:'translate('+dx+'px,'+dy+'px) rotate('+t*640+'deg)',opacity:clamp(3-2.5*t)};
        });
        animate(fleck,frames,{duration:1400,fill:'both'});
      }
    }
    if(!document.activeElement.closest('#collection'))$('#again').focus({preventScroll:true});
    wake();
  }
  // The tips pivot around the grip. As the jaws close, draw the prize
  // towards their midpoint, then lift it with a damped swing.
  function tickDrop(t){
    const down=clamp(t/.53),shut=clamp((t-.53)/.25),up=clamp((t-.78)/.65);
    const lift=up*up*(3-2*up);
    const height=60+124*(down*down*(3-2*down)-lift);
    const swing=Math.sin(up*8)*(1-up)*10;
    const spread=-21+shut*(hit>=0?17:31);
    pose(x,height,spread,swing);
    if(hit>=0&&shut>0){
      const settle=Math.sin(Math.PI*shut)*7;
      move(toys[hit],xs[target]+(x-xs[target])*easeOut(shut)-swing*.8,height+47+settle,angles[hit]+swing,1-settle*.008);
    }else if(hit<0&&t>.53){
      const bounce=t-.53;
      board.forEach((p,i)=>{
        if(p>=0&&Math.abs(xs[i]-x)<95)move(toys[p],xs[i],231-17*Math.abs(Math.sin(bounce*15))*Math.exp(-4*bounce),angles[p]);
      });
    }
    if(t>1.45)finish();
  }
  function tick(now){
    frame=0;
    if(document.hidden||(!active&&(page!=='top'||overlay)))return;
    const dt=clamp((now-last)/1000,0,.05);last=now;elapsed+=dt;
    if(!motion){if(state==='drop')finish();else if(state==='ready'){pose(x,60,-21);paintBoard();}return;}
    if(state==='drop')tickDrop(elapsed);
    else if(state==='ready'){
      if(!manual){
        x+=dt*direction*(active?149:75);
        if(x>=431||x<=49){x=clamp(x,49,431);direction*=-1;}
      }
      joy*=Math.exp(-dt*6);
      pose(x,60+Math.sin(elapsed*3)*2,-21,Math.sin(elapsed*4)*4);
      if(active&&elapsed<.8)board.forEach((p,i)=>{
        if(p<0)return;
        const t=Math.max(0,elapsed-.03*i);
        move(toys[p],xs[i],231-35*Math.abs(Math.sin(t*12))*Math.exp(-5*t),angles[p]);
      });
    }else if(elapsed<3){
      transform($('#sunburst'),'translate(240 144) rotate('+elapsed*32+')');
    }else return;
    if(!manual||state!=='ready'||elapsed<1||Math.abs(joy)>.1)frame=requestAnimationFrame(tick);
  }
  function wake(){
    if(!frame){last=performance.now();frame=requestAnimationFrame(tick);}
  }
  document.addEventListener('visibilitychange',wake);
  new MutationObserver(()=>{if(!active)manual=!motion;wake();}).observe(root,{attributes:true,attributeFilter:['data-motion']});
  soundLabel();reset(false);
  return {open,close,wake};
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

