/* Escape the Deadline – deterministic runner simulation in world pixels.
   Rendering and input are kept separate so keyboard, touch and pointer
   controls share the same timing and collision rules. */
const DeadlineRun = (() => {
  const hazards = [
    ['Unexpected revisions', 'REVISIONS', 'The client has a small change.', 22, 24],
    ['Unnecessary meetings', 'MEETING', 'Can we quickly jump on a call?', 24, 22],
    ['Figma crash', 'CRASH', 'Everything was approved yesterday.', 26, 22],
    ['Scope creep', 'SCOPE CREEP', 'Make the logo bigger.', 27, 25],
    ['Last-minute deadline', 'DUE NOW', 'The deadline was actually yesterday.', 23, 26]
  ];
  const rewards = [
    ['Coffee','Invincible for 5 seconds','Coffee shield',5],
    ['Auto Layout','Double points for 8 seconds','Auto Layout ×2',8],
    ['Ctrl + Z','One extra life','Ctrl + Z +1 life',0],
    ['Approved design','50 bonus points','Approved +50',0],
    ['Weekend','Slow time for 5 seconds','Weekend',5]
  ];
  function make({notify=()=>{},random=Math.random}={}){
    const run={};
    let next, count, bag, power;
    function start(round=0){
      Object.assign(run,{time:0,distance:0,points:0,alt:0,vy:0,buffer:0,velocity:124,
        effects:[0,0,0,0,0],grace:0,lives:1,objects:[],cause:null,passed:0});
      next=318;count=0;power=0;
      bag=hazards.map((_,i)=>(i+round)%hazards.length);
      return run;
    }
    function jump(){
      if(run.cause!==null)return;
      if(run.alt>0||run.vy>0){if(run.vy<0)run.buffer=.105;return;}
      run.vy=310;run.buffer=0;notify('jump');
    }
    function collect(i){
      const value=50*(run.effects[1]>0?2:1);
      if(i===2)run.lives++;
      else if(i===3)run.points+=value;
      else run.effects[i]=rewards[i][3];
      notify('bonus',i,i===3?'Approved +'+value:rewards[i][2]);
    }
    function spawn(offset){
      if(!bag.length){
        bag=[0,1,2,3,4];
        for(let i=4;i>0;i--){
          const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];
        }
      }
      const i=bag.shift();
      const [, , ,w,h]=hazards[i];
      run.objects.push({x:next+offset,id:i,w,h});
      // The optimal jump collects a bonus on the same arc that clears the obstacle.
      if(count%2===0){
        run.objects.push({x:next+offset,id:power,w:21,h:21,bonus:true,y:81});
        power=(power+1)%rewards.length;
      }
      count++;
      const gap=Math.max(1.18,1.95-run.time*.011)+random()*.29;
      next+=Math.max(208,run.velocity*gap);
    }
    function step(dt,width=460){
      if(run.cause!==null)return;
      const elapsed=dt*(run.effects[4]>0 ? .63 : 1);
      run.time+=elapsed;
      run.velocity=Math.min(124+run.time*1.55,Math.min(221,Math.max(169,(width-50)*.88)));
      const dx=elapsed*run.velocity;
      run.distance+=dx;next-=dx;
      run.points+=elapsed*(run.effects[1]>0?20:10);
      for(let i=0;i<run.effects.length;i++)run.effects[i]=Math.max(0,run.effects[i]-dt);
      run.grace=Math.max(0,run.grace-elapsed);
      run.buffer=Math.max(0,run.buffer-elapsed);
      if(run.alt>0||run.vy>0){
        run.alt+=run.vy*elapsed-362*elapsed*elapsed;
        run.vy-=724*elapsed;
        if(run.alt<=0){
          run.alt=run.vy=0;notify('land');
          if(run.buffer>0)jump();
        }
      }
      while(next<width+42)spawn(dx);
      const runnerX=Math.round(width*.17);
      for(const o of run.objects){
        o.x-=dx;
        if(o.hit)continue;
        if(o.bonus){
          if(Math.abs(o.x-runnerX)<18&&run.alt+39>o.y-10&&run.alt<o.y+10){
            o.hit=true;collect(o.id);
          }
          continue;
        }
        if(Math.abs(o.x-runnerX)<o.w*.5+6&&run.alt<o.h-3){
          if(run.effects[0]>0||run.grace>0){
            o.hit=true;notify('block',o.id);
          }else if(run.lives>1){
            o.hit=true;run.lives--;run.grace=1.25;notify('save',o.id);
          }else{
            run.cause=o.id;run.lives=0;notify('over',o.id);break;
          }
        }
        if(!o.passed&&o.x<runnerX-o.w*.5-6){
          o.passed=true;run.passed++;run.points+=run.effects[1]>0?10:5;
          notify('clear',o.id);
        }
      }
      while(run.objects.length&&run.objects[0].x< -54)run.objects.shift();
    }
    function resize(oldWidth,newWidth){
      // Anchor moving objects to the runner as the phone changes orientation.
      const shift=Math.round(newWidth*.17)-Math.round(oldWidth*.17);
      run.objects.forEach(o=>o.x+=shift);next+=shift;
    }
    start();
    return {run,start,step,jump,resize};
  }
  return {make,hazards,rewards};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=DeadlineRun;

