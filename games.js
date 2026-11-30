'use strict';

// The set and its hit geometry share the same 1280 × 720 drawing coordinates.
const TaleGame = (() => {
  const ink = '#49382e', gold = '#ffcf52', cream = '#fff3d6', teal = '#3a948e';
  const TAU = Math.PI*2;
  const point = (x,y) => ({x,y});
  const clamp = n => Math.max(0,Math.min(1,n));
  const ease = n => clamp(n)**2*(3-2*clamp(n));
  const mix = (a,b,n) => a+(b-a)*n;
  const mid = (a,b,n) => point(mix(a.x,b.x,n),mix(a.y,b.y,n));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

  function shape(c, path, fill, width=3, stroke=ink) {
    const p = new Path2D(path);
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (width) { c.lineWidth=width; c.strokeStyle=stroke; c.lineJoin='round'; c.lineCap='round'; c.stroke(p); }
  }
  function oval(c,x,y,rx,ry,fill,width=0,stroke=ink) {
    c.beginPath(); c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);
    if(fill){c.fillStyle=fill;c.fill();}
    if(width){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function at(c,x,y,angle,fn) {
    c.save(); c.translate(x,y); c.rotate(angle); fn(); c.restore();
  }
  function spark(c,x,y,r,color=cream) {
    at(c,x,y,0,()=>shape(c,`M0 ${-r} Q1 -2 ${r} 0 Q2 1 0 ${r} Q-1 1 ${-r} 0 Q-2 -1 0 ${-r}Z`,color,1.4,'#ad7733'));
  }
  function note(c,x,y,size,color) {
    c.save();c.translate(x,y);c.scale(size/29,size/29);
    shape(c,'M1 0 V-30 Q12 -27 17 -16 Q9 -19 5 -20 V1Z',color,1.8);
    oval(c,-3,1,8,5,color,1.8);c.restore();
  }
  function shadow(c,x,y,size) {oval(c,x,y-1,size*.22,size*.031,'rgba(57,38,31,.18)');}
  function actor(c,im,who,mode,t,x,y,h,angle=0) {
    if(h<1)return;
    c.save();c.translate(x,y-h*.49);c.rotate(angle);
    drawActor(c,im,who,mode,t,0,h*.49,h);c.restore();
  }
  function grains(c,x,y,flow,t) {
    for(let i=0;i<23;i++){
      const f=(t*1.85+i*.147)%1;
      oval(c,x+(Math.sin(i*81.3)*19+16*Math.sin(f*3.4))*f,y+f*f*flow,2+(i%3),2+(i%3),'#fff2c9',0);
    }
  }
  function brush(c,x,y,angle) {
    at(c,x,y,angle,()=>{
      shape(c,'M-48 17 Q-34 -14 -9 -22 Q8 -28 28 -40 Q23 -9 -6 9 Q-24 22 -48 17Z','#f1ca91');
      shape(c,'M-50 20 Q-11 3 22 -31 M-28 12 l1 -14 M-14 3 l18 -3 M-1 -6 l2 -12',null,2.5);
      shape(c,'M-68 30 L-47 15 Q-41 14 -41 20 L-63 36 Q-69 37 -68 30Z','#bb7d43');
    });
  }
  function bin(c,x,y,amount){
    at(c,x,y,0,()=>{
      shape(c,'M-73 -26 L-46 -49 L60 -43 L79 -18 L69 36 L-62 33Z','#ab693f');
      shape(c,'M-69 -24 L-44 -42 L57 -38 L73 -18 L-53 -8Z','#654837');
      if(amount>0)shape(c,'M-52 -21 Q-41 -39 -25 -29 Q-4 -49 18 -34 Q38 -37 58 -20 L-35 -13Z','#fbe8bb',2);
      shape(c,'M-70 -23 L-55 -9 L75 -19 L67 34 L-62 32Z','#d29758');
      shape(c,'M-41 -5 L-39 27 M40 -7 L37 29 M-57 17 Q-42 10 -31 17 M-18 18 Q-4 11 10 18',null,2,'#966742');
    });
  }
  function bowl(c,x,y,amount,dough){
    at(c,x,y,0,()=>{
      shape(c,'M-86 -5 Q-82 53 -19 65 Q45 72 75 26 L85 -6Z','#5f9fa2');
      oval(c,0,-8,87,23,'#347b82',3);
      if(amount>0) oval(c,0,-9,Math.min(73,35+amount*13),10+amount*5,dough?'#f1bb69':'#fff0cc',2.4);
      shape(c,'M-74 10 Q-33 37 59 18',null,5,'#e5d49e');
    });
  }
  function pan(c,x,y,hot){
    at(c,x,y,0,()=>{
      shape(c,'M55 -1 L117 -21 Q126 -20 118 -10 L62 13Z','#764a34');
      oval(c,0,6,69,22,'#4e5553',4);oval(c,0,0,65,17,'#737373',3);
      if(hot){for(let i=0;i<3;i++) shape(c,`M${-33+i*32} 30 q-13 -13 1 -27 q0 10 10 14 q5 10 -11 13Z`,'#ffa73f',1.7);}
    });
  }
  function stone(c,x,y,size,lit=false){
    at(c,x,y,0,()=>{
      c.scale(size/55,size/55);
      shape(c,'M-53 5 Q-47 -12 -29 -13 Q-17 -31 4 -23 Q27 -25 39 -7 Q52 -5 55 7 Q48 20 4 19 Q-35 23 -53 5Z',lit?'#a0c18a':'#a7a4a1');
      shape(c,'M-40 2 Q-12 9 15 3 Q28 -2 36 -1',null,3,lit?'#61885e':'#7c7978');
    });
  }
  function branch(c,x,y,scale=1){
    at(c,x,y,-.12,()=>{
      c.scale(scale,scale);shape(c,'M-72 9 l44 -14 l-14 -18 l6 -2 l22 16 l24 -6 l16 -21 l5 2 l-8 17 l35 -3 l1 6 l-42 9 l-27 6 l-52 16Z','#9c653e');
    });
  }
  function mushroom(c,x,y,idx,pressed){
    at(c,x,y,0,()=>{
      c.scale(1,1-pressed*.18);const tones=['#e68152','#dfaa45','#a77db5'];
      shape(c,'M-11 -10 Q-7 -43 2 -54 L13 -45 Q6 -18 21 -5 Q10 11 -10 4Z','#f5dfb3');
      shape(c,'M-49 -43 Q-32 -80 -6 -80 Q20 -88 48 -52 Q53 -41 43 -37 Q2 -30 -44 -33 Q-54 -33 -49 -43Z',tones[idx]);
      oval(c,-16,-59,8,4,cream); oval(c,8,-68,5,3,cream); oval(c,25,-52,7,3,cream);
    });
  }
  function board(c,x,y,angle=0,hue=0){
    at(c,x,y,angle,()=>{
      shape(c,'M-23 -65 L18 -66 L24 -56 L22 61 L12 66 L-23 60Z',hue%2?'#dc9d55':'#e9ae68');
      shape(c,'M-11 -48 Q-17 -12 -9 8 T-11 47 M8 -35 Q1 -14 9 2',null,2,'#ae7343');
      oval(c,6,34,3.5,7,null,1.5,'#af7444');
    });
  }

  // The preparation, flight and settling share the same ground anchor.
  function jumpPose(q,from,to,height) {
    const flight = clamp((q-.14)/.65);
    const lift = Math.sin(Math.PI*flight);
    const pos = mid(from,to,ease(flight));
    const crouch = q<.14 ? Math.sin(Math.PI*q/.14) : Math.sin(Math.PI*clamp((q-.79)/.21));
    return {x:pos.x, ground:pos.y, y:pos.y-height*lift+3*crouch, lean:.16*lift-.055*crouch, flight};
  }

  function landingDust(c,p,q) {
    const f=clamp((q-.76)/.24);
    if(f<=0||f>=1)return;
    c.save();c.globalAlpha=.52*Math.sin(f*Math.PI);
    for(let i=0;i<5;i++){
      const side=i%2?-1:1;
      oval(c,p.x+side*(11+i*3+f*(18+i*5)),p.y-2-9*Math.sin(f*Math.PI),2+i%3,2,'#ac8150');
    }
    c.restore();
  }

  function musicPhrase(c,heard,demoIndex,showDemo) {
    const colours=['#ee975a','#f7c55e','#bd97cb'];
    at(c,573,661,0,()=>{
      shape(c,'M-79 -17 Q-39 -24 7 -18 Q46 -23 78 -16 L68 19 Q31 13 5 20 Q-30 13 -67 20Z','#ffebc1',2.4,'#a7804d');
      for(let i=0;i<3;i++){
        const current=showDemo && demoIndex===i;
        const revealed=i<heard || (showDemo && i<=demoIndex);
        const x=-43+i*44;
        if(current)oval(c,x,-1,18,17,'#fff9df',2,'#dfa540');
        if(revealed)note(c,x-1,6,current?15:13,colours[tune[i]]);
        else oval(c,x,0,4,4,'#af9878');
      }
    });
  }

  const porchPath=[point(736,476),point(709,531),point(657,589),point(778,614),point(1002,660)];
  const stones=[point(465,580),point(624,546),point(806,591)];
  const twigs=[point(492,662),point(619,623),point(783,512)];
  const shrooms=[point(405,605),point(582,617),point(753,600)];
  const tune=[0,2,1];
  const sources=[point(264,657),point(407,661),point(533,667)];
  const sockets=[point(672,559),point(724,552),point(776,545)];
  const flour=[point(255,537),point(475,539)];
  const mixing=point(750,519), cooking=point(1007,545);
  const foxNose=point(832,324), foxTongue=point(852,371);
  function target(p,label,r=66,dragTo=null){return {...p,label,r,dragTo};}
  function tie(c,x,y,n){oval(c,x,y,4,4,n?'#e9b85c':'#654938',1.4);}
  class Game {
    constructor(id,hooks={}){
      this.id=id;this.hooks=hooks;this.step=0;this.done=false;this.time=0;
      this.selected=null;this.drag=null;this.anim=null;this.feedback=null;this.placed=new Set();
      this.heard=0;this.demo=-1;this.demoIndex=-1;this.stir=0;
      this.socketForBoard=new Map();
      this.reaction=null;
      this.stirAngle=0;
      this.stirDirection=0;
      this.spoonAngle=-1.05;
      this.nextHint();
    }
    get progressLabel(){
      const counts={kitchen:6,porch:5,hare:5,wolf:4,bear:5,fox:5};
      const total=counts[this.id];
      let finished=this.step;
      if(this.id==='kitchen' && this.step>=2)finished=this.step===2?2+Math.min(2,this.stir):5;
      if(this.id==='hare' && this.step>0)finished=this.step===1?1+Math.min(2,this.heard):4;
      if(this.id==='bear')finished=this.placed.size+Math.max(0,this.step-1);
      return Math.min(total,finished+1)+' из '+total;
    }
    instructions(){
      const lists={
        kitchen:['Возьми муку из ящичка с крылышком и отнеси в голубую миску.','Муки маловато. Перенеси в миску ещё горсть из второго ящика.','Води пальцем по миске или тапай по ней, чтобы замесить тесто.','Переложи комочек теста из миски на сковороду.'],
        porch:['Коснись щеколды, чтобы открыть ворота.','Коснись лавки под окном — Колобок спрыгнет.','Теперь коснись земли у ножки лавки.','Коснись следа на дорожке перед воротами.','Покажи Колобку тропинку за воротами.'],
        hare:['Коснись ушка Зайца. Слушай мелодию и смотри, какие грибы отзываются.','Сыграй те же ноты на грибах. Забыл мелодию? Коснись Зайца.','Заяц заслушался. Коснись тропинки у него за спиной.'],
        wolf:['Коснись первого гладкого камня. На нём можно пройти тихо.','Выбери камень посередине, чтобы ветки не хрустнули.','Найди камень возле Волка. Шагай тише!','Коснись тропинки справа — Волк смотрит в другую сторону.'],
        bear:['Перенеси дощечки на пустые места между брёвнами.','Коснись лапы Медведя. Пусть он проверит, крепок ли мостик.','Переведи Колобка по мостику к Медведю.'],
        fox:['Коснись Колобка, чтобы он спел Лисе свою песенку.','Лиса наклонила ушко. Коснись его и послушай ответ.','Лисе плохо слышно. Перенеси Колобка на кончик её носа.','Коснись Колобка на носу — он допоёт песенку.','Лиса высунула язычок. Перенеси на него Колобка.']
      };
      return lists[this.id][this.step]||'Можно читать дальше.';
    }
    nextHint(){this.instruction=this.instructions();this.hooks.hint?.(this.instruction);}
    targets(){
      if(this.done||this.anim)return [];
      const s=this.step;
      if(this.id==='kitchen'){
        if(s<=1)return [target(flour[s],'Мука и крылышко',80,mixing)];
        if(s===2)return [target(mixing,'Тесто в миске',93)];
        return [target(mixing,'Переложить тесто',92,cooking)];
      }
      if(this.id==='porch'){
        if(s===0)return [target(point(616,560),'Щеколда',70)];
        return [target(porchPath[s],['','Лавка','Земля','Дорожка','Ворота'][s],80)];
      }
      if(this.id==='hare'){
        if(s===0)return [target(point(939,355),'Ухо Зайца',100)];
        if(s===1)return this.demo>=0?[]:[target(point(shrooms[tune[this.heard]].x,shrooms[tune[this.heard]].y-45),'Гриб, сыгравший следующую ноту',66)];
        return [target(point(1010,597),'Дорожка за Зайцем',100)];
      }
      if(this.id==='wolf'){
        if(s<3)return [target(stones[s],'Гладкий камень',61)];
        return [target(point(1052,611),'Свободная дорожка',95)];
      }
      if(this.id==='bear'){
        if(s===1)return [target(point(933,334),'Лапа Медведя',90)];
        if(s===2)return [target(point(343,557),'Колобок у мостика',81,point(948,546))];
        const vacant=sockets.filter((_,index)=>![...this.socketForBoard.values()].includes(index));
        return sources.flatMap((src,i)=>this.placed.has(i)?[]:[{...target(src,'Дощечка',61,vacant[0]),index:i}]);
      }
      return [[target(point(336,520),'Спеть песенку',94)],[target(point(930,300),'Послушать Лису',90)],[target(point(336,520),'Прыгнуть на нос',94,foxNose)],[target(point(foxNose.x,foxNose.y-61),'Спеть с носа',77)],[target(point(foxNose.x,foxNose.y-61),'Прыгнуть на язычок',65,foxTongue)]][s]||[];
    }
    react(kind,where,duration){
      this.reaction={kind,where,start:this.time,duration};
    }
    reactionStrength(kind,t){
      if(this.reaction?.kind!==kind)return 0;
      const elapsed=clamp((t-this.reaction.start)/this.reaction.duration);
      return Math.sin(elapsed*Math.PI);
    }
    closestSocket(p){
      let nearest=-1, shortest=Infinity;
      const occupied=new Set(this.socketForBoard.values());
      for(let i=0;i<sockets.length;i++){
        if(occupied.has(i))continue;
        const d=distance(sockets[i],p);
        if(d<shortest){nearest=i;shortest=d;}
      }
      return shortest<88 ? nearest : -1;
    }
    canPlace(item,p){
      if(this.id==='bear' && this.step===0)return this.closestSocket(p)>=0;
      return distance(item.dragTo,p)<98;
    }
    play(kind){this.hooks.sound?.(kind);}
    pulse(p,color=gold){this.feedback={p,start:this.time,color};}
    animate(kind,duration,after,meta={}){
      this.selected=null;this.drag=null;this.anim={kind,duration,age:0,after,...meta};
    }
    advance(){this.step++;this.nextHint();}
    finish(){
      if(this.done)return;this.done=true;this.instruction='';this.hooks.hint?.('');this.play('complete');this.hooks.complete?.();
    }
    accept(item,destination=null,wasDragged=false){
      const s=this.step;
      if(this.id==='kitchen'){
        if(s<2){this.play('flour');this.animate('pour',1.05,()=>this.advance(),{from:wasDragged?destination:point(item.x-5,item.y-35)});}
        else if(s===2){
          this.stir++;this.play('stir');this.pulse(mixing);this.spoonAngle+=1.38;
          if(this.stir>=3)this.animate('knead',.55,()=>this.advance());
        }else{this.play('sizzle');this.animate('bake',2.1,()=>this.finish(),{from:wasDragged?destination:mixing});}
      }else if(this.id==='porch'){
        this.play(s?'hop':'wood');this.animate(s?'leap':'latch',s?.90:.72,()=>s===4?this.finish():this.advance());
      }else if(this.id==='hare'){
        if(s===0){this.advance();this.repeatTune();}
        else if(s===1){
          this.strike(tune[this.heard]);this.heard++;
          if(this.heard===3)this.animate('song',.95,()=>this.advance());
        }else{this.play('hop');this.animate('escape',1.6,()=>this.finish());}
      }else if(this.id==='wolf'){
        this.play('hop');this.animate('stone',.93,()=>s===3?this.finish():this.advance());
      }else if(this.id==='bear'){
        if(s===0){
          const slot=this.closestSocket(destination||item.dragTo);
          if(slot<0)return;
          const from=wasDragged?destination:sources[item.index];
          this.play('wood');
          this.animate('place',.52,()=>{
            this.placed.add(item.index);this.socketForBoard.set(item.index,slot);
            if(this.placed.size===3)this.advance();
          },{item,slot,from});
        }else if(s===1){
          this.animate('test',1.72,()=>this.advance());
        }
        else{this.play('hop');this.animate('cross',1.9,()=>this.finish());}
      }else{
        this.play(s===0||s===3?'song':s===1?'rustle':'hop');
        this.animate(['sing','listen','nose','sing','bite'][s],[1.45,1.18,1.25,1.36,1.35][s],()=>s===4?this.finish():this.advance(),{chomp:false});
      }
    }
    repeatTune(){this.demo=0;this.demoIndex=-1;this.heard=0;this.instruction='Сейчас играет Заяц. Запомни три гриба по порядку.';this.hooks.hint?.(this.instruction);}
    strike(index){this.play(['low','mid','high'][index]);this.pulse(point(shrooms[index].x,shrooms[index].y-65),['#ed8652','#f7bf4c','#b581cc'][index]);}
    assist(){const item=this.targets()[0];if(item)this.accept(item);}
    pointer(type,x,y){
      if(this.done||this.anim)return;
      const p=point(x,y);
      if(type==='cancel'){this.drag=null;this.selected=null;return;}
      if(type==='down'){
        if(this.selected&&this.canPlace(this.selected,p)){this.accept(this.selected,p);return;}
        const item=this.targets().find(a=>distance(a,p)<a.r);
        if(item){this.drag={item,start:p,p,last:p,travel:0};this.stirAngle=0;this.stirDirection=0;return;}
        if(this.id==='hare'&&this.step===1&&this.demo<0){
          if(distance(p,point(939,355))<105){this.repeatTune();return;}
          const index=shrooms.findIndex(a=>distance(point(a.x,a.y-45),p)<69);
          if(index>=0){
            this.strike(index);this.react('wrongNote',shrooms[index],.82);this.repeatTune();
            this.instruction='Попробуем вместе. Заяц сыграет ещё раз.';
            this.hooks.hint?.(this.instruction);
          }
        }
        if(this.id==='wolf'&&twigs.some(a=>distance(a,p)<65)){this.play('rustle');this.react('snap',p,1.08);this.instruction='Хруст! Волк прислушался. Коснись гладкого камня.';this.hooks.hint?.(this.instruction);}
        return;
      }
      if(!this.drag)return;
      const d=this.drag;
      const previous=d.last;
      d.travel+=distance(p,previous);d.last=p;d.p=p;
      if(type==='move'&&this.id==='kitchen'&&this.step===2){
        const radius=distance(p,mixing);
        if(radius>13&&radius<112&&distance(previous,mixing)>13){
          const current=Math.atan2(p.y-mixing.y,p.x-mixing.x);
          const before=Math.atan2(previous.y-mixing.y,previous.x-mixing.x);
          const delta=Math.atan2(Math.sin(current-before),Math.cos(current-before));
          if(Math.sign(delta)!==this.stirDirection && Math.abs(delta)>.09)this.stirAngle=0;
          if(Math.abs(delta)>.01){
            this.stirDirection=Math.sign(delta);
            this.stirAngle+=Math.abs(delta);this.spoonAngle=current;
          }
          if(this.stirAngle>Math.PI*.83){this.stirAngle=0;this.accept(d.item);}
        }
        return;
      }
      if(type!=='up')return;
      this.drag=null;
      if(d.item.dragTo){
        if(this.canPlace(d.item,p))this.accept(d.item,p,true);
        else if(distance(d.start,p)<35){this.selected=d.item;this.pulse(d.item.dragTo);}
        else {
          this.selected=d.item;this.pulse(d.item.dragTo,cream);
          this.instruction='Коснись подсвеченного места, чтобы закончить движение.';
          this.hooks.hint?.(this.instruction);
        }
      }else if(distance(p,d.item)<d.item.r+42 && !(this.id==='kitchen'&&this.step===2&&d.travel>35))this.accept(d.item);
    }
    draw(c,im,t,dt){
      this.time=t;
      if(this.demo>=0){
        this.demo+=Math.min(.12,dt);const i=Math.floor((this.demo-.25)/.72);
        if(i>=0&&i<3&&i!==this.demoIndex){this.demoIndex=i;this.strike(tune[i]);}
        if(this.demo>=2.65){this.demo=-1;this.nextHint();}
      }
      if(this.reaction&&t>=this.reaction.start+this.reaction.duration){
        this.reaction=null;
        if(!this.anim&&!this.done&&this.demo<0)this.nextHint();
      }
      const a=this.anim;
      if(a?.kind==='test'&&!a.impact&&a.age>.69){a.impact=true;this.play('wood');this.pulse(sockets[2]);}
      if(a){a.age=Math.min(a.duration,a.age+Math.min(.12,dt));if(a.kind==='bite'&&!a.chomp&&a.age>.72){a.chomp=true;this.play('chomp');}}
      const q=a?clamp(a.age/a.duration):0;
      c.save();this[this.id](c,im,t,a,q);
      if(!this.done&&!a){
        let spots=this.targets();
        if(this.selected)spots=[this.selected.dragTo];
        if(this.id==='hare'&&this.step===1)spots=[];
        if(!this.drag){
          for(const spot of spots){
            const x=spot.x+(this.selected?0:24),y=spot.y-30;
            spark(c,x,y,7+3*Math.sin(t*3.4));
          }
        }
      }
      if(this.feedback){
        const f=clamp((t-this.feedback.start)/.65);
        if(f<1){c.globalAlpha=1-f;for(let i=0;i<6;i++)spark(c,this.feedback.p.x+Math.cos(i*TAU/6)*(22+44*f),this.feedback.p.y+Math.sin(i*TAU/6)*(22+44*f),4+3*(1-f),this.feedback.color);}
      }
      c.restore();
      if(a&&a.age>=a.duration){this.anim=null;a.after();}
    }
    kitchen(c,im,t,a,q){
      const s=this.step;const baking=a?.kind==='bake';
      const proud=baking?Math.sin(Math.PI*clamp((q-.48)/.52)):0;
      actor(c,im,'grandpa',proud?'act':'idle',t+.9,1060,573,258,-.045*proud);
      actor(c,im,'grandma',a||this.drag?'act':'idle',t,437,570,393);
      shape(c,'M98 528 L1093 521 L1191 568 L1176 596 L87 597Z','#c68950');
      shape(c,'M97 597 L121 597 L118 699 L93 699Z M1100 597 L1127 597 L1128 698 L1101 698Z','#ad7348');
      bin(c,flour[0].x,flour[0].y,s<1);bin(c,flour[1].x,flour[1].y,s<2);
      bowl(c,mixing.x,mixing.y,Math.min(2,s)+(a?.kind==='pour'?q:0),s>=2);
      pan(c,cooking.x,cooking.y,baking);
      if(s<2){
        const src=flour[s];
        let pos=point(src.x-5,src.y-35);
        if(this.drag&&distance(this.drag.start,this.drag.p)>14)pos=this.drag.p;
        if(a?.kind==='pour'){
          const end=point(mixing.x-14,mixing.y-71);
          pos=mid(a.from,end,ease(q*1.8));
          pos.y-=15*Math.sin(q*Math.PI);
          if(q>.43)grains(c,pos.x+16,pos.y+12,58,t);
        }
        brush(c,pos.x,pos.y,Math.sin(t*2)*.04+(a?.kind==='pour'?q*.33:0));
      }else if(!baking&&!this.done){
        const k=s===2?this.stir:3;
        const cyc=this.drag?this.drag.p:point(mixing.x+8*Math.sin(k),mixing.y-7);
        if(s===2){
          const spoon=point(mixing.x+40*Math.cos(this.spoonAngle),mixing.y-13+9*Math.sin(this.spoonAngle));
          at(c,spoon.x,spoon.y,.36*Math.sin(this.spoonAngle),()=>{
            shape(c,'M-5 -3 Q-8 -14 -3 -20 L13 -61 Q19 -65 21 -58 L5 -15 Q12 -2 1 4Z','#ce9550',2.3);
          });
        }
        if(s===3&&this.drag)oval(c,cyc.x,cyc.y,33,24,'#f3bf79',3);
        else at(c,mixing.x,mixing.y-6,0,()=>{for(let i=0;i<k;i++)shape(c,`M${-32+i*18} 2 q7 -9 14 -3`,null,2.5,'#bc8d50');});
      }
      if(baking||this.done){
        const f=this.done?1:q;const pos=mid(a?.from||mixing,cooking,ease(f*2.4));
        if(f<.48)oval(c,pos.x,pos.y-22-85*Math.sin(Math.PI*clamp(f/.48)),33,26,'#edb771',3);
        else{
          const jump=clamp((f-.68)/.32);
          const p=mid(cooking,point(661,392),ease(jump));
          const h=104*ease((f-.46)/.21);
          actor(c,im,'bun',jump?'walk':'act',t,p.x,p.y-3-108*Math.sin(Math.PI*jump),h,.22*Math.sin(Math.PI*jump));
        }
      }
    }
    porch(c,im,t,a,q){
      const s=this.step;
      // The stage geometry follows the open gateposts and the large blue window on this plate.
      shape(c,'M677 375 L781 374 L781 472 L676 472Z','#51403e',2);
      shape(c,'M677 375 l-15 -11 v113 l15 -6Z M781 374 l16 -12 v119 l-16 -10Z','#8398c9',3);
      at(c,709,532,0,()=>{shape(c,'M-78 -8 L64 -8 L85 4 L-80 7Z M-70 8 L-61 8 L-68 60 L-79 60Z M62 7 l11 0 l5 49 l-11 0Z','#cb9054');});
      const opening=s>0?1:(a?ease(q):0);
      shape(c,'M594 637 L598 538 Q607 524 618 540 L619 634Z','#b47b49');
      at(c,930,553,0,()=>{
        c.rotate(opening*1.33);
        shape(c,'M-325 1 Q-331 9 -321 16 L5 12 Q15 1 4 -6Z','#d99b53');
        shape(c,'M-296 8 Q-238 4 -196 8 M-82 3 L-27 4',null,2,'#ae7544');
        at(c,-310,8,-opening*.4,()=>shape(c,'M-12 -7 L18 -6 L20 1 L-10 2Z','#537383'));
        oval(c,0,3,5,5,'#53636a',2);
      });
      const idx=Math.max(0,s-1);
      const pos=this.done?porchPath[4]:(a&&s>0?mid(porchPath[idx],porchPath[s],ease(q)):porchPath[idx]);
      const hop=a&&s>0?jumpPose(q,porchPath[idx],porchPath[s],74):null;
      const size=mix(85,139,clamp((pos.y-476)/156));
      if(s>0)shadow(c,hop?.x??pos.x,hop?.ground??pos.y,size);
      actor(c,im,'bun',hop?'walk':'idle',t,hop?.x??pos.x,hop?.y??pos.y,size,hop?.lean??0);
      if(hop)landingDust(c,porchPath[s],q);
      if(s>0&&!this.done&&!a){const next=porchPath[s];oval(c,next.x,next.y+5,33,7,null,2.5,'#ebbf6b');}
    }
    hare(c,im,t,a,q){
      const leave=a?.kind==='escape'?ease(q):this.done?1:0;
      const conducting=this.demo>=0 ? Math.sin(Math.PI*clamp(((this.demo-.25)%.72)/.6)) : 0;
      const bow=a?.kind==='song'?Math.sin(q*Math.PI):0;
      shadow(c,958,585,345);actor(c,im,'hare',this.demo>=0||a?'act':'idle',t,958,585,345,-.045*conducting-.09*bow);
      const x=mix(280,1106,leave);
      shadow(c,x,618,165);actor(c,im,'bun',a?.kind==='escape'?'walk':this.step===1?'act':'idle',t,x,618-47*Math.abs(Math.sin(leave*Math.PI*2)),165,leave*Math.PI*2);
      shrooms.forEach((p,i)=>{
        const glow=this.feedback&&distance(this.feedback.p,point(p.x,p.y-65))<2?1-clamp((t-this.feedback.start)/.55):0;
        mushroom(c,p.x,p.y,i,glow);
        if(glow)note(c,p.x+16,p.y-86-40*(1-glow),24+8*glow,['#f7a538','#ffe564','#bf9cda'][i]);
      });
      if(this.step===1)musicPhrase(c,this.heard,this.demoIndex,this.demo>=0);
      if(this.step===2&&!this.done&&!a){oval(c,1010,599,43,10,null,3,'#e8ba69');}
    }
    wolf(c,im,t,a,q){
      const s=this.step,wake=this.reactionStrength('snap',t);
      shadow(c,916,517,325);actor(c,im,'wolf',wake?'act':'idle',t,916-8*wake,517,325,-.088*wake);
      twigs.forEach((p,i)=>{
        const disturbed=wake&&distance(p,this.reaction.where)<75;
        const twitch=disturbed ? 5*wake*Math.sin((t-this.reaction.start)*28) : 0;
        branch(c,p.x,p.y+twitch,i===1?.82:.68);
        if(disturbed){at(c,p.x,p.y-25,0,()=>{c.globalAlpha=wake;shape(c,'M-23 -4 l-9 -12 M-3 -8 l1 -15 M17 -6 l12 -12',null,4,'#ac692f');});}
      });
      stones.forEach((p,i)=>{stone(c,p.x,p.y,51,i<s);});
      const route=[point(244,618),...stones,point(1063,613)];
      const pos=this.done?route[4]:a?mid(route[s],route[s+1],ease(q)):route[s];
      const hop=a?jumpPose(q,route[s],route[s+1],67):null;
      shadow(c,hop?.x??pos.x,hop?.ground??pos.y,138);
      actor(c,im,'bun',a?'walk':'idle',t,hop?.x??pos.x,(hop?.y??pos.y)-8,138,hop?.lean??-.06*wake);
      if(hop)landingDust(c,route[s+1],q);
      if(s===3&&!this.done&&!a)oval(c,1052,615,35,9,null,2.5,'#dcb165');
    }
    bear(c,im,t,a,q){
      const water=c.createLinearGradient(0,435,0,720);
      water.addColorStop(0,'#37b2c1');water.addColorStop(.30,'#51bebb');water.addColorStop(1,'#76c8b6');
      shape(c,'M897 441 C918 468 792 484 813 525 S760 619 722 644 Q653 680 527 724 L349 724 Q592 643 622 589 C648 526 675 512 717 490 Q811 453 809 441Z',water,0);
      shape(c,'M898 446 C913 470 795 485 813 525 S760 619 722 644 Q653 680 527 724 M807 450 Q793 464 717 490 C675 512 648 526 622 589 Q592 643 349 724',null,2.2,'#74876a');
      for(const [x,y,k] of [[896,451,.54],[810,448,.44],[785,467,.40],[734,481,.60],[819,523,.67],[634,555,.73],[782,600,.9],[550,648,.82],[707,663,.81]]){
        at(c,x,y,0,()=>{c.scale(k,k);shape(c,'M-22 2 l-8 -11 l14 4 l-2 -15 l9 12 l7 -21 l2 21 l16 -13 l-4 14 l14 -2 l-6 9Z','#9bbb52',1.7,'#5f7642');});
      }
      for(let i=0;i<4;i++){
        const x=824+i*14+5*Math.sin(t*1.2+i),y=447+(i%2)*4;
        at(c,x,y,0,()=>shape(c,'M-5 0 q7 1 15 -1',null,1.7,'#9ad8d8'));
      }
      for(let i=0;i<8;i++){const x=630+Math.sin(i*4.1)*30+i*21,y=610-i*19;at(c,x+6*Math.sin(t+i),y,0,()=>shape(c,'M-11 1 q8 -4 19 0 t14 0',null,2,'#b9ebe0'));}
      at(c,725,552,-.13,()=>{
        shape(c,'M-110 -41 Q-117 -46 -112 -56 L109 -55 Q121 -49 110 -39Z M-112 48 Q-119 40 -111 34 L110 32 Q121 41 110 48Z','#8d603d');
      });
      const sourceDrag=this.drag?.item?.index;
      for(let i=0;i<3;i++){
        const placed=this.placed.has(i);const slot=this.socketForBoard.get(i);
        const dip=a?.kind==='test' ? 6*Math.sin(Math.PI*clamp((q-.4)/.38)) : 0;
        let p=placed?point(sockets[slot].x,sockets[slot].y+dip*(slot+1)/3):sources[i];let angle=placed?-.13:-1.17+(i%2)*.14;
        if(a?.kind==='place'&&a.item.index===i){const end=sockets[a.slot];p=mid(a.from,end,ease(q));angle=mix(-.27,-.13,ease(q));}
        else if(sourceDrag===i){p=this.drag.p;angle=-.13;}
        board(c,p.x,p.y,angle,i);
        if(placed){tie(c,p.x-4,p.y-43,true);tie(c,p.x+5,p.y+38,true);}
      }
      const test=a?.kind==='test'?Math.sin(Math.PI*q)**2:0;
      const bearX=1001-174*test, bearY=510+38*test;
      shadow(c,bearX,bearY,285);actor(c,im,'bear',test?'walk':a?'act':'idle',t,bearX,bearY-11*Math.sin(test*Math.PI),285,-.058*test);
      const f=this.done?1:a?.kind==='cross'?ease(q):0;
      const p=mid(point(343,611),point(959,570),f);
      const bunHeight=153;
      shadow(c,p.x,p.y,bunHeight);actor(c,im,'bun',a?.kind==='cross'?'walk':'idle',t,p.x,p.y-19*Math.abs(Math.sin(f*Math.PI*4)),bunHeight);
      if(sources.length!==this.placed.size){
        const holding=this.selected?.index!=null || sourceDrag!=null;
        const occupied=new Set(this.socketForBoard.values());
        for(let i=0;i<sockets.length;i++){
          if(occupied.has(i))continue;
          const dest=sockets[i];c.save();c.globalAlpha=holding?.78:.38;
          at(c,dest.x,dest.y,-.13,()=>{c.setLineDash([9,7]);shape(c,'M-21 -62 L23 -62 L23 63 L-21 63Z',holding?'#f8eca855':null,3.8,'#fff2ac');});c.restore();
        }
      }
    }
    fox(c,im,t,a,q){
      const s=this.step;const bite=a?.kind==='bite';const swallowed=this.done||bite&&q>.79;
      const listen=a?.kind==='listen'?Math.sin(q*Math.PI):0;
      shadow(c,936,618,387);actor(c,im,'fox',s>=3||a?'act':'idle',t+.6,936-9*listen,618,387,-.10*listen);
      if(listen>.06){
        c.save();c.globalAlpha=listen;at(c,827,330,0,()=>{shape(c,'M0 -9 q-10 7 -8 19 M-10 -17 q-16 13 -15 34',null,3.4,'#9b6937');});c.restore();
      }
      if(s===4&&!swallowed){
        const reach=bite?1-ease((q-.57)/.22):1;
        at(c,foxTongue.x+25,foxTongue.y,0,()=>{c.scale(Math.max(.05,reach),1);shape(c,'M10 -5 Q-3 -2 -29 -8 Q-46 -14 -48 -3 Q-47 9 -32 11 Q-4 14 10 2Z','#e78681',2.6);});
      }
      if(swallowed)return;
      let p=s>=3?foxNose:point(336,591),h=s>=3?89:150;
      if(a?.kind==='nose'){p=mid(point(336,591),foxNose,ease(q));p.y-=136*Math.sin(q*Math.PI);h=mix(150,89,ease(q));}
      if(bite){const u=clamp(q/.64);p=mid(foxNose,foxTongue,ease(u));p.y-=39*Math.sin(u*Math.PI);h=89*(1-ease((q-.61)/.18));}
      if(s<3)shadow(c,p.x,591,150);
      actor(c,im,'bun',a?.kind==='sing'?'act':'idle',t,p.x,p.y,h);
      if(a?.kind==='sing'){
        for(let i=0;i<3;i++){const f=clamp(q*1.55-i*.21);if(f>0&&f<1){c.save();c.globalAlpha=Math.sin(f*Math.PI);note(c,p.x+h*.30+f*(74+i*8),p.y-h*.72-54*f,19+i*4,['#edb949','#b76e74','#73aca5'][i]);c.restore();}}
      }
    }
  }
  return Game;
})();
