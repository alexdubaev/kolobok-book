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

  function turn(source, title, pageNumber, reverse, navigate) {
    return transition(async () => {
      if (reducedMotion() || !source.animate) { navigate(); return; }
      const space = document.createElement('div');
      space.className = 'turn-space';
      space.setAttribute('aria-hidden','true');
      place(space,page().getBoundingClientRect());
      const leaf = document.createElement('div');
      leaf.className = 'turn-leaf';
      const front = document.createElement('div');
      front.className = 'turn-face';
      front.append(copyPicture(source));
      const back = document.createElement('div');
      back.className = 'turn-face turn-back';
      const folio = document.createElement('small');
      folio.textContent = pageNumber;
      const heading = document.createElement('strong');
      heading.textContent = title;
      back.append(folio,heading);
      if (reverse) {
        front.classList.add('turn-back');
        back.classList.remove('turn-back');
      }
      back.hidden = true;
      leaf.append(front,back);
      space.append(leaf);
      document.body.append(space);
      const start = reverse ? -180 : 0;
      const end = reverse ? 0 : -180;
      try {
        space.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.85},{opacity:0}],
          {duration:760,fill:'both'});
        await leaf.animate([{transform:'rotateY('+start+'deg)'},{transform:'rotateY(-90deg)'}],
          {duration:350,easing:'ease-in',fill:'forwards'}).finished;
        navigate();
        const incoming = document.querySelector('.reading-page');
        if (document.getElementById('book').dataset.phase === 'read' &&
            matchMedia('(orientation: landscape)').matches) {
          const content = incoming.cloneNode(true);
          content.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
          back.classList.add('printed-page');
          back.replaceChildren(content);
        }
        front.hidden = true;
        back.hidden = false;
        await leaf.animate([{transform:'rotateY(-90deg)'},{transform:'rotateY('+end+'deg)'}],
          {duration:410,easing:'cubic-bezier(.12,.6,.22,1)',fill:'forwards'}).finished;
      } finally { space.remove(); }
    });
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

  return {turn,unfold,get busy(){return moving;}};
})();
