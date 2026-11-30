'use strict';

const BookMotion = (() => {
  const page = () => document.querySelector('.volume');
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let moving = false;

  function place(node, rect) {
    Object.assign(node.style, {
      left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px'
    });
  }

  function copyPicture(source) {
    if (source instanceof HTMLCanvasElement) {
      const copy = document.createElement('canvas');
      copy.width = source.width;
      copy.height = source.height;
      copy.getContext('2d').drawImage(source,0,0);
      return copy;
    }
    const copy = new Image();
    copy.src = source.currentSrc || source.src;
    copy.alt = '';
    return copy;
  }

  async function transition(work) {
    if (moving) return;
    moving = true;
    const book = document.getElementById('book');
    book.inert = true;
    try { await work(); }
    finally {
      book.inert = false;
      moving = false;
      const focus = {cover:'open',read:'chapter-title',play:'canvas',end:'restart'};
      document.getElementById(focus[book.dataset.phase])?.focus({preventScroll:true});
    }
  }

  // The held sheet is driven only by pointer coordinates. Time-based motion
  // starts after release (or when an accessible navigation button is used).
  let sheet = null;
  let animation = 0;
  let captured = null;
  let pendingMove = 0;

  function beginTurn(spec, anchorY) {
    if (moving || !spec) return false;
    const volume = page();
    const rect = volume.getBoundingClientRect();
    const origin = spec.reverse ? 0 : rect.width;
    const surface = CurlSheet.create(volume,spec.preview(),spec.reverse,anchorY);
    sheet = {spec,rect,origin,anchorY,x:origin,y:anchorY,surface};
    moving = true;
    volume.classList.add('is-curling');
    surface.draw(origin,anchorY);
    return true;
  }

  function drawAt(x,y) {
    sheet.x = x;
    sheet.y = y;
    sheet.surface.draw(x,y);
  }

  function closeTurn(commit) {
    if (!sheet) return;
    cancelAnimationFrame(animation);
    cancelAnimationFrame(pendingMove);
    pendingMove = 0;
    animation = 0;
    const current = sheet;
    sheet = null;
    captured = null;
    try {
      if (commit) current.spec.navigate();
    } finally {
      current.surface.remove();
      page().classList.remove('is-curling');
      moving = false;
    }
  }

  function settle(commit, automatic = false) {
    const {rect,origin,anchorY,x,y} = sheet;
    const end = commit ? rect.width-origin : origin;
    if (reducedMotion() || Math.abs(end-x)+Math.abs(y-anchorY)<1) {
      closeTurn(commit);
      return;
    }
    const duration = automatic ? 620 : 130 + 190*Math.abs(end-x)/rect.width;
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1,(now-start)/duration);
      const u = automatic ? t*t*(3-2*t) : 1-(1-t)**3;
      const lift = automatic ? -Math.sin(Math.PI*t)*rect.height*.22 : 0;
      drawAt(x+(end-x)*u,y+(anchorY-y)*u+lift);
      if (t===1) closeTurn(commit);
      else animation=requestAnimationFrame(frame);
    }
    animation=requestAnimationFrame(frame);
  }

  function turn(spec) {
    if (moving || !spec) return;
    if (reducedMotion()) { spec.navigate(); return; }
    if (beginTurn(spec,page().getBoundingClientRect().height)) settle(true,true);
  }

  function bindEdges(resolve) {
    for (const handle of document.querySelectorAll('.curl-handle')) {
      const spec = () => resolve(handle.dataset.side);
      handle.addEventListener('pointerdown',event=>{
        if (moving || !event.isPrimary || event.button!==0) return;
        const rect=page().getBoundingClientRect();
        const y=Math.max(0,Math.min(rect.height,event.clientY-rect.top));
        const corner=44;
        const anchor=y<corner ? 0 : y>rect.height-corner ? rect.height : y;
        if (!beginTurn(spec(),anchor)) return;
        captured=event.pointerId;
        handle.setPointerCapture(captured);
        event.preventDefault();
        drawAt(event.clientX-rect.left,y);
      });
      const follow = event => {
        const {rect} = sheet;
        drawAt(Math.max(0,Math.min(rect.width,event.clientX-rect.left)),
          Math.max(0,Math.min(rect.height,event.clientY-rect.top)));
      };
      handle.addEventListener('pointermove',event=>{
        if (event.pointerId!==captured) return;
        cancelAnimationFrame(pendingMove);
        pendingMove=requestAnimationFrame(()=>{
          pendingMove=0;
          if (event.pointerId===captured) follow(event);
        });
      });
      handle.addEventListener('pointerup',event=>{
        if (event.pointerId!==captured) return;
        follow(event);
        captured=null;
        handle.releasePointerCapture(event.pointerId);
        settle(Math.abs(sheet.x-sheet.origin)>=sheet.rect.width*.5);
      });
      for (const name of ['pointercancel','lostpointercapture']) {
        handle.addEventListener(name,event=>{
          if (event.pointerId!==captured) return;
          captured=null;
          settle(false);
        });
      }
      handle.addEventListener('click',event=>{
        if (event.detail===0 && !event.pointerType) turn(spec());
      });
    }
    // A changed viewport invalidates the fold's coordinate system.
    const abort = () => closeTurn(false);
    window.addEventListener('resize',abort);
    window.addEventListener('blur',abort);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)abort();});
    window.addEventListener('keydown',event=>{if(event.key==='Escape')abort();});
  }

  function unfold(source, destination, change) {
    return transition(async () => {
      if (reducedMotion() || !source.animate) { change(); return; }
      const from = source.getBoundingClientRect();
      const image = copyPicture(source);
      image.className = 'moving-plate';
      image.setAttribute('aria-hidden','true');
      place(image,from);
      document.body.append(image);
      try {
        change();
        const to = destination.getBoundingClientRect();
        const transform = 'translate('+ (to.left-from.left)+'px,'+(to.top-from.top)+'px) scale('+
          (to.width/from.width)+','+(to.height/from.height)+')';
        page().animate([{opacity:.18},{opacity:1}],{duration:580,easing:'ease-out'});
        destination.animate([{opacity:0},{opacity:0,offset:.78},{opacity:1}],{duration:680});
        await image.animate([
          {transform:'none',opacity:1,easing:'cubic-bezier(.3,.02,.22,1)'},
          {transform,opacity:1,offset:.78},{transform,opacity:0}
        ],{duration:680,fill:'both'}).finished;
      } finally { image.remove(); }
    });
  }

  return {turn,unfold,bindEdges,get busy(){return moving;}};
})();
