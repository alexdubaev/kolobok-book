'use strict';

class Sounds {
  constructor() {
    const AudioEngine = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioEngine) return;
    this.engine = new AudioEngine();
    this.master = this.engine.createGain();
    this.master.gain.value = .62;
    this.master.connect(this.engine.destination);
    this.noise = this.engine.createBuffer(1, this.engine.sampleRate * .6, this.engine.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  level(silent) {
    if (this.engine) this.master.gain.setTargetAtTime(silent ? 0 : .62, this.engine.currentTime, .015);
  }

  tune(frequency, duration, volume, tilt = 0, type = 'sine') {
    if (!this.engine) return;
    const now = this.engine.currentTime;
    const osc = this.engine.createOscillator();
    const gain = this.engine.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    osc.frequency.exponentialRampToValueAtTime(frequency + tilt, now + duration);
    gain.gain.setValueAtTime(.0002, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + .018);
    gain.gain.exponentialRampToValueAtTime(.0002, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration);
  }

  rustle(frequency, duration, volume) {
    if (!this.engine) return;
    const now = this.engine.currentTime;
    const wave = this.engine.createBufferSource();
    const filter = this.engine.createBiquadFilter();
    const gain = this.engine.createGain();
    wave.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 1.15;
    gain.gain.setValueAtTime(.0002, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + .029);
    gain.gain.exponentialRampToValueAtTime(.0002, now + duration);
    wave.connect(filter).connect(gain).connect(this.master);
    wave.start(now);
    wave.stop(now + duration);
  }
}

function warmAudio() {
  if (muted) return;
  audio ??= new Sounds();
  if (audio.engine?.state === 'suspended') audio.engine.resume().catch(() => {});
}

const byId = id => document.getElementById(id);
const canvas = byId('canvas');
const ctx = canvas.getContext('2d');
const statusLine = byId('status');
const chapterSets = {
  kitchen:['bg-kitchen','grandma','grandpa','bun'], porch:['bg-porch','bun'],
  hare:['bg-grove','hare','bun'], wolf:['bg-pines','wolf','bun'],
  bear:['bg-ferns','bear','bun'], fox:['bg-foxglade','fox','bun']
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let chapterIndex = 0;
let phase = 'cover';
let generation = 0;
let frameId = 0;
let game = null;
let pointer = null;
let clock = 0;
let idleSince = 0;
let lastTick;
let pictures = {};
let chapterImages;
let demoUntil = 0;
let muted = false;
let audio;

function soundEffect(kind) {
  if (muted || !audio?.engine) return;
  if (kind === 'song') {
    const phrase = [392,440,523.25,493.88,392];
    const sceneToken = generation;
    phrase.forEach((note,index) => {
      setTimeout(() => {
        if (generation === sceneToken && !muted) audio.tune(note,index===4?.36:.21,.095,-4,'triangle');
      },index*208);
    });
    return;
  }
  const notes = {low:349.23,mid:440,high:523.25,wood:178,hop:210,stir:380,splash:510,chomp:120,complete:659};
  if (['flour','stir','sizzle','rustle','splash'].includes(kind)) {
    audio.rustle(kind === 'sizzle' ? 3100 : 1180, kind === 'sizzle' ? .5 : .22, .22);
  }
  if (notes[kind]) {
    const melodic = ['low','mid','high','complete'].includes(kind);
    audio.tune(notes[kind], melodic ? .38 : .14, melodic ? .11 : .08, melodic ? 0 : -55, 'triangle');
  }
}
function imageSource(key) {
  return globalThis.embeddedArt?.[key] ?? 'assets/' + key + '.webp';
}
async function loadScene(id) {
  const [bg,...cast] = chapterSets[id];
  const keys = [bg,...cast.flatMap(actorAssets)];
  return Object.fromEntries(await Promise.all(keys.map(async key => {
    const img = new Image();
    img.src = imageSource(key);
    await img.decode();
    return [key,img];
  })));
}
function stopScene() {
  generation++;
  cancelAnimationFrame(frameId);
  if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
  pointer = null;
  game = null;
  pictures = {};
  byId('enter').disabled = false;
  byId('enter').removeAttribute('aria-busy');
  chapterImages = null;
}
function setPhase(value) {
  phase = value;
  delete byId('book').dataset.complete;
  byId('book').dataset.phase = value;
  for (const [id,match] of [['cover','cover'],['spread','read'],['theatre','play'],['ending','end']]) byId(id).hidden = value !== match;
}
function focusTop(el) {
  window.scrollTo({top:0,behavior:'instant'});
  el.focus({preventScroll:true});
}
function fillSpread(spread,index) {
  const ch = chapters[index];
  const find = id => spread.querySelector('#'+id);
  find('chapter-title').textContent = ch.title;
  find('story').replaceChildren(...ch.text.split('\n\n').map(text => {
    const p = document.createElement('p');
    if (text.includes('\n')) p.className = 'verse';
    p.textContent = text;
    return p;
  }));
  find('story').scrollTop = 0;
  find('reading-art').src = imageSource('plate-'+ch.id);
  find('reading-art').setAttribute('aria-label','Оживить иллюстрацию. '+ch.title);
  find('picture-folio').textContent = String(index+1);
  find('enter').setAttribute('aria-label','Оживить страницу. '+ch.title);
}

function reading() {
  stopScene();
  setPhase('read');
  const ch=chapters[chapterIndex];
  byId('book').dataset.chapter=ch.id;
  fillSpread(byId('spread'),chapterIndex);
  chapterImages = loadScene(ch.id);
  // A tap can retry an interrupted background load.
  chapterImages.catch(() => {});
  byId('folio').textContent = (chapterIndex+1)+' / '+chapters.length;
  focusTop(byId('chapter-title'));
}
function showCover() {
  stopScene();
  setPhase('cover');
  chapterIndex=0;
  byId('folio').textContent='';
  focusTop(byId('cover-title'));
}
// A delayed hand demonstrates the gesture on the object for pre-readers.
function gestureHint() {
  if (pointer!==null || game.done || BookMotion.busy) return;
  const wait=clock-idleSince;
  const requested = clock < demoUntil;
  if (!requested && wait<2.8) return;
  const phase = requested ? (clock-demoUntil+4)%2 : (wait-2.8)%5;
  if (phase>2) return;
  const target=game.selected?.dragTo || game.targets()[0];
  if (!target) return;
  const u=Math.min(1,Math.max(0,(phase-.25)/1.12));
  const smooth=u*u*(3-2*u);
  const goal=target.dragTo || target;
  let x=target.x+(goal.x-target.x)*smooth;
  let y=target.y+(goal.y-target.y)*smooth;
  if (game.id==='kitchen' && game.step===2 && !reduced.matches) {
    x+=Math.sin(u*Math.PI*2)*43;
    y-=Math.cos(u*Math.PI*2)*15;
  }
  ctx.save();
  ctx.globalAlpha=reduced.matches ? .92 : Math.min(1,phase*9,(2-phase)*6);
  ctx.strokeStyle='#49331f'; ctx.lineWidth=7;
  ctx.beginPath(); ctx.arc(target.x,target.y,34,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle='#ffdc78'; ctx.lineWidth=4; ctx.stroke();
  if (target.dragTo) {
    ctx.strokeStyle='#fff5cd'; ctx.lineWidth=5; ctx.setLineDash([9,13]);
    ctx.beginPath(); ctx.moveTo(target.x,target.y); ctx.lineTo(goal.x,goal.y); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle='#845623';
    ctx.beginPath(); ctx.arc(goal.x,goal.y,27,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle='#fff5cd'; ctx.lineWidth=3; ctx.stroke();
  }
  ctx.translate(reduced.matches ? target.x : x,reduced.matches ? target.y : y);
  ctx.scale(1.25,1.25);
  ctx.lineJoin='round';
  ctx.strokeStyle='#43352e';
  ctx.fillStyle='#fff5d8';
  ctx.lineWidth=3.5;
  ctx.beginPath();
  ctx.moveTo(2,25);ctx.lineTo(-3,9);ctx.bezierCurveTo(-6,-1,3,-4,7,4);
  ctx.lineTo(14,20);ctx.bezierCurveTo(17,13,22,16,24,20);
  ctx.bezierCurveTo(29,15,33,20,35,24);ctx.bezierCurveTo(43,23,46,35,41,43);
  ctx.lineTo(33,53);ctx.lineTo(17,55);ctx.lineTo(-4,39);
  ctx.bezierCurveTo(-14,29,-7,21,2,25);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
function tick(now) {
  if (phase !== 'play' || !game) return;
  const dt = lastTick === undefined ? 0 : Math.min(.07,(now-lastTick)/1000);
  lastTick = now;
  clock += dt;
  const ch = chapters[chapterIndex];
  ctx.save();
  ctx.drawImage(pictures[chapterSets[ch.id][0]],0,0,1280,720);
  if (!reduced.matches) drawBookAir(ctx,ch.id,clock,false);
  game.draw(ctx,pictures,clock,dt);
  if (!reduced.matches) drawBookAir(ctx,ch.id,clock,true);
  gestureHint();
  ctx.restore();
  const text = game.done ? ch.end : game.instruction;
  if (text && statusLine.textContent !== text) statusLine.textContent=text;
  const mark = byId('mission-mark');
  if (mark.textContent !== game.progressLabel) mark.textContent = game.progressLabel || '';
  byId('hint').hidden = game.done;
  frameId=requestAnimationFrame(tick);
}
function startGame() {
  const ch = chapters[chapterIndex];
  const token = generation;
  game = new TaleGame(ch.id,{
    sound:soundEffect,
    hint(text) { if (token===generation) statusLine.textContent=text; },
    complete() {
      if (token!==generation || phase!=='play') return;
      byId('book').dataset.complete='';
      byId('forward').hidden=false;
      byId('repeat').hidden=false;
      statusLine.textContent=ch.end;
    }
  });
  delete byId('book').dataset.complete;
  byId('forward').hidden=true;
  byId('repeat').hidden=true;
  statusLine.textContent=game.instruction;
  byId('forward').firstChild.textContent=chapterIndex===chapters.length-1?'Закрыть книгу ':'Читать дальше ';
  demoUntil=0;
  clock=0;
  idleSince=0;
  lastTick=undefined;
  cancelAnimationFrame(frameId);
  tick(performance.now());
}
async function enterScene() {
  if (BookMotion.busy || phase!=='read' || byId('enter').disabled) return;
  warmAudio();
  const token=++generation;
  const ch=chapters[chapterIndex];
  byId('enter').disabled=true;
  byId('enter').setAttribute('aria-busy','true');
  try {
    const images=await (chapterImages || loadScene(ch.id));
    if (token!==generation) return;
    if (!muted) audio?.rustle(1100,.30,.12);
    await BookMotion.unfold(byId('reading-art'),canvas,()=>{
      pictures=images;
      byId('stage-title').textContent=ch.title;
      setPhase('play');
      startGame();
      focusTop(canvas);
    });
  } catch (error) {
    if (token!==generation) return;
    byId('enter').disabled=false;
    byId('enter').removeAttribute('aria-busy');
    chapterImages=null;
    byId('scene-error')?.remove();
    const notice=document.createElement('p');
    notice.id='scene-error';
    notice.setAttribute('role','alert');
    notice.textContent='Не удалось открыть сцену. Попробуйте ещё раз.';
    byId('story').append(notice);
    console.error(error);
  }
}
function point(event) {
  const box=canvas.getBoundingClientRect();
  return [(event.clientX-box.left)*1280/box.width,(event.clientY-box.top)*720/box.height];
}
canvas.addEventListener('pointerdown',event=>{
  if (!game || game.done || pointer!==null || event.button!==0) return;
  warmAudio();
  idleSince=clock;
  pointer=event.pointerId;
  canvas.setPointerCapture(pointer);
  game.pointer('down',...point(event));
});
canvas.addEventListener('pointermove',event=>{
  if (pointer===event.pointerId && game) game.pointer('move',...point(event));
});
function release(event) {
  if (pointer!==event.pointerId) return;
  pointer=null;
  game?.pointer(event.type==='pointerup'?'up':'cancel',...point(event));
}
for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,release);
canvas.addEventListener('keydown',event=>{
  if (game && !game.done && ['Enter',' '].includes(event.key)) {
    event.preventDefault();
    if (!event.repeat) { idleSince=clock; warmAudio(); game.assist(); }
  }
});
function pageTurn(index, reverse) {
  if (phase==='read' && byId('enter').disabled) return null;
  const chapter=chapters[index];
  return {
    reverse,
    preview() {
      const page = byId(chapter ? 'spread' : index<0 ? 'cover' : 'ending').cloneNode(true);
      if (chapter) {
        fillSpread(page,index);
        page.querySelector('#reading-art').classList.add('curl-reading-art');
      }
      page.hidden=false;
      page.inert=true;
      page.setAttribute('aria-hidden','true');
      page.removeAttribute('id');
      page.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      return page;
    },
    navigate() {
      warmAudio();
      if (!muted) audio?.rustle(1350,.38,.1);
      if (index<0) { showCover(); return; }
      if (chapter) { chapterIndex=index; reading(); return; }
      stopScene();
      setPhase('end');
      byId('folio').textContent='';
      focusTop(byId('end-title'));
    }
  };
}
function turnTo(index) {
  BookMotion.turn(pageTurn(index,index<0 || (phase==='read' && index<chapterIndex)));
}
BookMotion.bindEdges(side=>{
  const back=side==='left';
  if (phase==='cover') return back ? null : pageTurn(0,false);
  if (phase==='end') return back ? pageTurn(chapters.length-1,true) : null;
  if (phase==='read') return pageTurn(chapterIndex+(back?-1:1),back);
  return game?.done && !back ? pageTurn(chapterIndex+1,false) : null;
});
byId('to-cover').onclick=()=>{if(phase!=='cover') turnTo(-1);};
byId('open').onclick=byId('restart').onclick=()=>turnTo(0);
byId('previous').onclick=()=>turnTo(chapterIndex-1);
byId('to-text').onclick=()=>BookMotion.unfold(canvas,byId('reading-art'),reading);
byId('enter').onclick=byId('reading-art').onclick=enterScene;
byId('reading-art').onkeydown=event=>{
  if (event.key==='Enter'||event.key===' ') {event.preventDefault();enterScene();}
};
byId('hint').onclick=()=>{
  if (!game || game.done) return;
  demoUntil=clock+4;
  idleSince=clock;
  if (game.id==='hare' && game.step===1 && game.demo<0) game.repeatTune();
};
byId('repeat').onclick=()=>{if(!BookMotion.busy && game?.done){generation++;startGame();focusTop(canvas);}};
byId('forward').onclick=()=>{if(game?.done)turnTo(chapterIndex+1);};
byId('sound').onclick=()=>{
  muted=!muted;
  warmAudio();
  audio?.level(muted);
  byId('sound').setAttribute('aria-pressed',String(!muted));
};
byId('cover-art').src=imageSource('cover');
byId('seal').src=imageSource('bun');
byId('end-art').src=imageSource('ending-art');
