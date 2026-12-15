/* Original bitmap type, sprites and parallax scenery for Kanmash Arcade. */
const DeadlinePixels = (() => {
  const ink='#231c3a',paper='#fff4d8',gold='#ffcd4a',red='#fa503d';
  const letters={
    A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
    E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
    I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
    M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',
    Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
    U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',
    Y:'11110a04040404',Z:'1f01020408101f','!':'04040404040004','.':'00000000000606'
  };
  const glyphs={};
  for(const [char,pattern] of Object.entries(letters)){
    glyphs[char]=[];
    for(let y=0;y<7;y++)for(let x=0;x<5;x++){
      if(parseInt(pattern.slice(y*2,y*2+2),16)&(16>>x))glyphs[char].push([x,y]);
    }
  }
  const round=Math.round;
  const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  function painter(canvas){
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    function box(x,y,w,h,color){
      c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
    }
    function stroke(x,y,w,h,color,border=ink,n=1){
      box(x-n,y-n,w+n*2,h+n*2,border);box(x,y,w,h,color);
    }
    function disc(x,y,r,color){
      for(let dy=-r;dy<=r;dy++){
        const w=Math.floor(Math.sqrt(r*r-dy*dy));
        box(x-w,y+dy,w*2+1,1,color);
      }
    }
    function text(str,x,y,k,color,edge=0,weight=0){
      x-=Math.floor((str.length*6-1)*k/2);
      for(const ch of str){
        for(const [a,b] of glyphs[ch]||[]){
          box(x+a*k-edge,y+b*k-edge,k+edge*2+weight,k+edge*2,typeof color==='string'?color:color[b]);
        }
        x+=k*6;
      }
    }
    function shine(x,y,color=paper){box(x-2,y,5,1,color);box(x,y-2,1,5,color);}
    return {box,stroke,disc,text,shine,c};
  }
  function title(w,h,mini){
    const surface=makeCanvas(w,h),{text,box,shine}=painter(surface);
    const k=Math.min(Math.floor(w*.86/53),Math.floor(h/34));
    const sm=Math.max(2,round(k*.58)),mid=round(w/2),thick=Math.max(1,Math.floor(k*.35));
    const y=mini?12:round(h*.14),y2=y+sm*7+round(k*2);
    function line(str,top,n,fill){
      const outline=Math.max(2,round(n*.6)),b=Math.floor(n/3),r=round(n*.82);
      text(str,mid,top+r,n,ink,outline,b);text(str,mid,top,n,ink,outline,b);
      text(str,mid,top+round(r*.58),n,'#b33032',0,b);text(str,mid,top,n,fill,0,b);
    }
    line('ESCAPE THE',y,sm,[paper,paper,paper,paper,paper,'#ffe3c3','#ffd4bb']);
    line('DEADLINE.',y2,k,['#fff599','#ffe975','#ffdb52','#ffcd41','#ffbd32','#ffab30','#ff8937']);
    for(const dir of [-1,1]){
      for(let j=0;j<3;j++){
        const x=mid+dir*(32*sm+j*2),length=(6-j)*sm;
        box(x-(dir<0?length:0),y+(1+j*2)*sm,length,thick+1,ink);
        box(x-(dir<0?length:0),y+(1+j*2)*sm,length,thick,'#fff2bc');
      }
      shine(mid+dir*round(k*25.5),y2+round(k*(dir<0?-.4:3.4)));
    }
    return surface;
  }
  function backgrounds(w,h,mini){
    const floor=h-(mini?17:26), skyline=floor-(mini?23:36);
    let seed=19;
    const rng=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
    const sky=makeCanvas(w,h),{box,shine,c}=painter(sky);
    const grad=c.createLinearGradient(0,0,0,skyline);
    [[0,'#423678'],[.23,'#8866bc'],[.50,'#e884a3'],[.77,'#ffa879'],[1,'#ffd77e']].forEach(([k,v])=>grad.addColorStop(k,v));
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let i=0;i<w*.24;i++){
      const x=rng(w),y=rng(round(skyline*.67));
      if(i%10===0)shine(x,y,'#ffebca');
      else box(x,y,1,1,i%3?'#ffd4c5':'#c599d5');
    }
    const r=round(h*.165),sunX=round(w*.81),sunY=round(h*.55);
    const halo=c.createRadialGradient(sunX,sunY,r*.72,sunX,sunY,r*2);
    halo.addColorStop(0,'#ffdb757a');halo.addColorStop(1,'#ffde8b00');
    c.fillStyle=halo;c.fillRect(0,0,w,h);
    for(let i=-r;i<=r;i++){
      if(i>0&&(i%6===0||(i>r*.48&&i%6===1)))continue;
      const dx=Math.floor(Math.sqrt(r*r-i*i));
      box(sunX-dx,sunY+i,dx*2,1,i<0?'#fff6bc':'#ffdc77');
    }
    const clouds=makeCanvas(690,h),b=painter(clouds).box;
    for(let i=0;i<10;i++){
      const x=9+i*65,y=round(h*(.25+(i%3)*.13))+rng(14),l=32+rng(38);
      for(let j=0;j<4;j++){
        b(x+j*7,y-j*3,l-j*10,3,'#f89b9e');
        b(x+j*7,y-j*3,l-j*10,1,'#ffc3a0');
      }
      b(x+4,y+6,10+rng(19),1,'#ffb39d');
    }
    const layers=[0,1,2].map(layer=>{
      const surface=makeCanvas(810,h), {box:b}=painter(surface);
      const face=['#bb7295','#705184','#423967'][layer],side=['#d27d91','#885688','#564674'][layer];
      const zone=mini ? .65 : 1;
      let x=0;
      while(x<810){
        const width=13+layer*5+rng(24);
        const top=skyline+layer*9-round((10+rng(45))*zone);
        b(x,top,width,floor-top,face);
        b(x,top,width,2,side);b(x,top+2,4,floor-top,side);
        b(x+5,top-4,width-12,5,face);
        if(rng(3)===0){
          b(x+width-10,top-14,2,12,face);b(x+width-10,top-14,2,2,'#ff6059');
          b(x+6,top-8,5,6,face);
        }
        for(let j=top+5;j<floor;j+=6)for(let k=x+6;k<x+width-2;k+=6){
          b(k,j,3,3,rng(6)<2?(layer===2?'#ffba72':'#ffa688'):side);
        }
        x+=width-1;
      }
      return surface;
    });
    const office=makeCanvas(780,h);
    const {box:p,stroke:s}=painter(office), steel='#24203f',violet='#51446f';
    const desk=floor-19;
    p(0,floor-7,780,7,'#312849');p(0,floor-8,780,1,'#ac7388');
    for(let i=0;i<6;i++){
      const x=18+i*130;
      const lamp=mini?48:64;
      p(x+82,floor-lamp,3,lamp,'#463354');p(x+85,floor-lamp,1,lamp,'#ad6b86');
      p(x+67,floor-lamp,18,3,'#493557');p(x+65,floor-lamp+2,9,2,'#493557');
      p(x+62,floor-lamp+4,15,3,'#493557');p(x+64,floor-lamp+7,11,2,'#ffcf80');
      p(x+66,floor-lamp+7,7,1,'#fffee3');
      if(i%3===1){
        p(x+26,desk+8,11,12,steel);p(x+24,desk+7,15,3,'#a66382');
        for(let j=0;j<6;j++){
          let xx=x+31,yy=desk+6;
          for(let a=0;a<8;a++){
            p(xx,yy,4,5,j%2?'#34325b':'#4c4773');xx+=j%3-1;yy-=2+(j===1?2:0);
          }
          p(xx,yy+2,4,2,'#cc8593');
        }
        p(x+95,desk-18,18,37,steel);p(x+94,desk-18,20,3,'#7d6283');
        p(x+97,desk-9,14,9,violet);p(x+103,desk-7,4,2,'#faab76');
      }else{
        p(x,desk,61,4,steel);p(x,desk,61,1,'#e48c89');
        p(x+3,desk+4,4,16,steel);p(x+55,desk+4,4,16,steel);
        p(x+17,desk-10,5,11,steel);s(x+7,desk-22,25,15,'#64538a',steel,2);
        p(x+7,desk-24,25,1,'#c98098');
        p(x+9,desk-20,10,1,'#f092a1');p(x+9,desk-17,17,1,'#9da1e0');p(x+9,desk-14,7,1,'#aab6e2');
        p(x+44,desk-7,6,7,steel);p(x+44,desk-7,6,1,'#fbac80');
        p(x+30,desk+2,18,5,'#312546');p(x+44,desk-11,6,15,'#312546');
        p(x+37,desk+6,4,12,steel);p(x+31,floor-3,16,3,steel);
      }
    }
    return {sky,clouds,layers,office,floor};
  }
  function designer(p,x,feet,frame,air,fall=false){
    const {box,stroke,c}=p;
    c.save();c.translate(round(x),round(feet));
    if(fall)c.rotate(.22);
    const phase=Math.sin(frame),stride=air?1:phase;
    const bob=air?0:round(Math.abs(phase)*2);
    const black='#231b31',hair='#392433',denim='#3b435e',shade='#1b273d';
    const peach='#ee9862',skin='#bc6448',cap='#0a655e',mint='#26a58c',trim='#d39b68';
    function leg(dir,front){
      const lift=round(Math.max(0,-dir)*5)+(air?4:0);
      const knee=round(5*dir+3),shoe=round(dir*10-1);
      const color=front?denim:shade;
      box(-5,-15-bob,10,6,black);box(-4,-14-bob,8,4,color);
      for(let k=0;k<6;k++){
        const f=k/5,xx=round(knee*f),yy=-13-bob+round((5+bob-lift*.6)*f);
        box(xx-4,yy-2,8,6,black);box(xx-3,yy-1,6,4,color);
      }
      for(let k=0;k<=6;k++){
        const f=k/6,xx=round(knee+(shoe-knee)*f),yy=round(-8-lift*.6+(5-lift*.4)*f);
        box(xx-3,yy-1,6,5,black);box(xx-2,yy,4,3,color);
      }
      box(shoe-3,-5-lift,8,5,black);box(shoe-2,-4-lift,6,3,'#fe6141');
      box(shoe+3,-3-lift,4,3,black);box(shoe-2,-2-lift,8,2,paper);
    }
    const arm=(dir,front)=>{
      const reach=round(dir*9),lift=round(5*Math.max(dir,0))+(air?2:0);
      const sleeve=front?'#ffe1ad':'#bb835e';
      stroke(reach/2-2,-9,6,7,sleeve,black);stroke(reach-2,-6-lift/2,6,6,sleeve,black);
      stroke(reach+2,-5-lift,4,4,peach,black);box(reach-1,-4-lift/2,4,2,trim);
    };
    leg(-stride,false);leg(stride,true);
    c.translate(0,-14-bob);arm(stride,false);
    stroke(-7,-13,14,13,'#f8d4a0',black,2);
    box(-5,-14,12,10,paper);box(5,-6,2,5,trim);box(-7,-1,14,2,'#d59d72');
    box(-9,-10,4,9,trim);box(-8,-12,4,10,'#ffe1b0');arm(-stride,true);
    c.translate(2,-14);
    box(-11,-13,18,14,black);box(-12,-10,4,7,hair);
    box(-14,-6,11,5,black);box(-12,-3,8,5,black);
    box(-16,-6,5,2,black);box(-11,-5,5,2,'#60333c');
    box(-5,-5,12,9,black);box(1,-11,8,11,black);
    box(-4,-11,12,8,peach);box(-2,-11,10,2,skin);
    box(-4,-4,4,3,skin);box(-7,-10,4,6,hair);
    box(7,-7,4,4,black);box(7,-7,3,3,peach);
    box(4,-9,2,4,black);box(0,-5,3,2,'#f27e5e');
    box(-6,-7,4,5,skin);box(-6,-7,3,3,'#ffbd82');
    box(0,0,6,2,hair);box(5,-2,3,1,'#fff6d5');
    box(-11,-18,18,9,black);box(-8,-21,13,4,black);
    box(-10,-17,16,7,cap);box(-7,-20,11,5,cap);
    box(-6,-20,9,2,mint);box(-9,-18,3,2,mint);
    box(2,-15,6,4,mint);box(-1,-12,15,3,black);
    box(2,-12,10,1,'#70ceb0');box(12,-11,3,2,black);
    box(-6,-17,4,1,paper);box(-3,-16,1,3,paper);
    box(-5,-15,2,1,paper);box(-6,-13,4,1,paper);
    c.restore();
  }
  function hazard(p,id,x,y,t){
    const {box,stroke,disc,c}=p;
    c.save();c.translate(round(x),round(y));
    if(id===0){
      // A leaning tower of redlined drafts.
      for(let i=0;i<4;i++){
        const xx=(i%2)*3-11,yy=-5-i*5;
        stroke(xx,yy,19,4,paper,ink,1);
        box(xx+2,yy,6,3,'#e89776');box(xx+13,yy,5,3,red);
      }
      stroke(-7,-26,12,10,red);box(-2,-25,2,5,paper);box(-2,-19,2,2,paper);
    }else if(id===1){
      stroke(-12,-21,24,20,paper,ink,2);box(-12,-21,24,6,red);
      for(const dx of [-8,6])stroke(dx,-25,3,6,'#afa3cb');
      box(-8,-12,10,8,'#5852be');box(2,-10,2,4,'#5852be');box(4,-12,3,8,'#5852be');
    }else if(id===2){
      stroke(-13,-22,26,17,'#fb4657',ink,2);
      stroke(-16,-3,32,3,'#beb1df');
      for(const dx of [-8,3])for(let i=0;i<5;i++){
        box(dx+i,-18+i,2,1,paper);box(dx+4-i,-18+i,2,1,paper);
      }
      box(-4,-11,8,2,ink);box(-6,-10,2,2,ink);box(4,-10,2,2,ink);
    }else if(id===3){
      for(let i=-1;i<=1;i++){
        const dx=i*10;box(dx-3,-10,6,10,ink);box(dx-2,-9,4,7,'#bb4bd4');
        box(dx-3,-3,7,2,'#f694ea');
      }
      stroke(-12,-20,24,15,'#c055ce',ink,2);
      stroke(-8,-25,16,5,'#df68d9');box(-8,-21,16,4,'#df68d9');
      for(const dx of [-10,4]){
        box(dx,-17,6,6,paper);box(dx+1,-15,3,4,ink);
      }
      box(-3,-9,6,2,ink);box(-15,-22,3,7,ink);box(12,-22,3,7,ink);
    }else{
      for(const dx of [-13,6]){
        stroke(dx,-26,8,6,red);box(dx+2,-6,4,6,ink);
      }
      disc(0,-13,13,ink);disc(0,-13,11,red);disc(0,-13,9,paper);
      box(-1,-20,2,8,ink);box(0,-14,6,2,ink);
      if(Math.floor(t*5)%2)box(-2,-30,4,3,gold);
    }
    c.restore();
  }
  function power(p,id,x,y,t){
    const {box,stroke,c,shine}=p;
    c.save();c.translate(round(x),round(y));
    if(Math.floor(t*4)%2)shine(14,-10);else shine(-14,10);
    stroke(-10,-10,21,21,'#66e7b9',ink,2);
    box(-8,-9,16,1,paper);box(-9,-8,1,14,paper);box(-9,9,19,2,'#1fa58a');
    if(id===0){
      stroke(2,-2,5,5,paper);stroke(-6,-3,10,9,paper);
      box(-5,-3,8,2,'#9f5034');box(-4,-7,1,3,ink);box(0,-6,1,2,ink);
    }else if(id===1){
      stroke(-6,-6,3,12,'#fb6e58');stroke(0,-6,6,5,'#9a6bff');
      stroke(0,2,6,4,'#fff399');
    }else if(id===2){
      box(-5,-4,11,3,ink);box(4,-3,3,9,ink);box(-2,4,7,2,ink);
      for(let i=0;i<5;i++)box(-7+i,-2-i,2,2+i*2,ink);
    }else if(id===3){
      for(let i=0;i<5;i++)box(-7+i,-1+i,3,3,ink);
      for(let i=0;i<9;i++)box(-3+i,3-i,3,3,ink);
    }else{
      stroke(-7,-5,14,3,'#ea4f3c');stroke(-7,-1,6,5,ink);stroke(2,-1,5,5,ink);
      box(-6,-1,2,1,paper);box(3,-1,2,1,paper);box(-3,6,7,1,ink);
    }
    c.restore();
  }
  function scene(canvas,mini=false){
    let w,h,floor,bg,p,titleCard;
    function resize(width,height){
      if(w===width&&h===height)return;
      w=canvas.width=width;h=canvas.height=height;
      p=painter(canvas);bg=backgrounds(w,h,mini);floor=bg.floor;
      titleCard=title(w,h,mini);
    }
    function paint({run,t,mode,distance,motion=true,sparks=[]}){
      const {box,c,stroke,text,shine}=p;
      const intro=mode==='intro',over=mode==='over';
      const d=motion?distance:0;
      function tile(layer,factor){
        for(let x=-Math.floor(d*factor)%layer.width;x<w;x+=layer.width)c.drawImage(layer,x,0);
      }
      c.drawImage(bg.sky,0,0);
      tile(bg.clouds,.043);
      bg.layers.forEach((layer,i)=>tile(layer,[.081,.156,.275][i]));
      tile(bg.office,.54);
      if(motion){
        for(let i=0;i<3;i++){
          const x=round(w-((t*23+i*13)%(w+22))),y=round(h*.34)+[1,6,-2][i];
          box(x,y,2,1,ink);box(x-2,y+(Math.sin(t*7+i)>0?-1:1),2,1,ink);
          box(x+2,y+(Math.sin(t*7+i)>0?-1:1),2,1,ink);
        }
      }
      box(0,floor,w,h-floor,ink);
      box(0,floor,w,3,'#ffce89');box(0,floor+3,w,4,'#c96f6b');box(0,floor+7,w,2,'#824b68');
      for(let dx=-round(distance)%36;dx<w;dx+=36){
        box(dx,floor,2,9,'#7e4f6f');box(dx+2,floor+1,19,1,paper);
        box(dx+6,floor+11,28,3,'#463059');
        if(!mini)box(dx+21,floor+19,8,1,'#604370');
      }
      if(intro)c.drawImage(titleCard,0,0);
      const x=round(w*(intro ? .185 : .17));
      const alt=intro?0:run.alt, feet=floor-alt;
      const shadow=Math.max(6,14-alt*.1);
      box(x-shadow,floor-1,2*shadow,2,'#412442');
      if(!intro)for(const o of run.objects){
        if(o.hit||o.x< -38||o.x>w+42)continue;
        if(o.bonus){
          const py=floor-o.y+(motion?Math.sin(t*5)*3:0);
          power(p,o.id,o.x,py,t);
        }else{
          hazard(p,o.id,o.x,floor,t);
          const label=DeadlineRun.hazards[o.id][1];
          const width=label.length*6+6;
          if(o.x>0&&o.x<w){
            const center=Math.max(width/2+2,Math.min(w-width/2-2,o.x));
            stroke(center-width/2,floor-44,width,12,'#68243e','#ff9486');
            text(label,center,floor-42,1,paper);
          }
        }
      }
      if(intro){
        const ix=round(w*.795);
        hazard(p,0,ix,floor,t);
        power(p,0,ix,floor-59+(motion?Math.sin(t*3)*3:0),t);
      }
      if(!intro&&(run.effects[0]>0||run.grace>0)){
        c.save();c.globalAlpha=.28;
        p.disc(x,feet-25,30,'#82ffe1');c.restore();
        for(let j=0;j<20;j++){
          const angle=j*Math.PI*.1+t*1.9;
          box(x+Math.cos(angle)*29,feet-25+Math.sin(angle)*30,2,2,'#b2fff2');
        }
      }
      if(motion&&!alt&&!over)for(let i=0;i<4;i++){
        const f=(i*.25+t*2.7)%1;
        box(x-11-f*19,floor-1-f*(3+i),5*(1-f)+1,2,'#ffe8b7');
      }
      if(mini){
        c.save();c.translate(x,floor);c.scale(.9,.9);
        designer(p,0,0,distance*.125,false);c.restore();
      }else designer(p,x,feet,distance*.112,alt>0,over);
      for(const s of sparks){
        const life=(t-s.at);
        box(s.x+life*s.dx,s.y+life*s.dy+life*life*124,s.size,s.size,s.color);
      }
    }
    return {resize,paint};
  }
  function legend(canvas,bonus,id){
    const p=painter(canvas);if(bonus)power(p,id,19,19,0);else hazard(p,id,19,32,.15);
  }
  return {scene,legend};
})();
