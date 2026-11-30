'use strict';

const CurlSheet = (() => {
  const HALF_PI = Math.PI / 2;
  const ARC_STEPS = 4;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const rect = (left, right, height) => [
    {x:left, y:0}, {x:right, y:0}, {x:right, y:height}, {x:left, y:height}
  ];

  // Intersect a convex material patch with a line parallel to the curl axis.
  function clip(points, distance) {
    const out = [];
    let prior = points[points.length - 1];
    if (!prior) return out;
    let a = distance(prior);
    for (const point of points) {
      const b = distance(point);
      if ((a < 0) !== (b < 0)) {
        const t = a / (a - b);
        out.push({x:prior.x + t * (point.x - prior.x), y:prior.y + t * (point.y - prior.y)});
      }
      if (b >= 0) out.push(point);
      prior = point;
      a = b;
    }
    return out;
  }

  function mask(node, points) {
    node.hidden = points.length < 3;
    if (!node.hidden) node.style.clipPath = 'polygon(' + points.map(p => p.x.toFixed(2) + 'px ' + p.y.toFixed(2) + 'px').join(',') + ')';
  }

  function duplicate(source) {
    const copy = source.cloneNode(true);
    for (const item of [copy,...copy.querySelectorAll('[id]')]) {
      if (item.id === 'reading-art') item.classList.add('curl-reading-art');
      item.removeAttribute('id');
    }
    const originalCanvas = source.querySelector('canvas');
    if (originalCanvas) copy.querySelector('canvas').getContext('2d').drawImage(originalCanvas,0,0);
    return copy;
  }

  function create(volume, previewDOM, reverse, anchorY) {
    const {width:w, height:h} = volume.getBoundingClientRect();
    const from = {x:reverse ? 0 : w, y:anchorY};
    const material = rect(reverse ? 0 : w/2, reverse ? w/2 : w, h);
    const original = volume.querySelector('.spread:not([hidden]),.cover:not([hidden]),.theatre:not([hidden])');
    const layer = document.createElement('div');
    layer.className = 'curl-layer';
    layer.inert = true;
    layer.setAttribute('aria-hidden','true');
    volume.append(layer);

    function panel(content) {
      const patch = document.createElement('div');
      patch.className = 'curl-patch';
      content.classList.add('curl-surface');
      content.hidden = false;
      patch.append(content);
      layer.append(patch);
      return {patch,content};
    }

    const reveal = panel(previewDOM);
    function lighting() {
      const canvas = document.createElement('canvas');
      const scale = Math.min(2,window.devicePixelRatio || 1);
      canvas.width = Math.ceil(w*scale);
      canvas.height = Math.ceil(h*scale);
      canvas.className = 'curl-light';
      layer.append(canvas);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale,scale);
      return ctx;
    }
    const shade = lighting();
    const front = [];
    const back = [];
    for (let i=0;i<ARC_STEPS;i++) {
      const slice = panel(duplicate(original));
      const story = slice.content.querySelector('.story');
      if (story) story.scrollTop = original.querySelector('.story').scrollTop;
      front.push(slice);
    }
    for (let i=0;i<ARC_STEPS;i++) back.push(panel(duplicate(previewDOM)));
    const underside = panel(duplicate(previewDOM));
    const ink = lighting();
    let removed = false;

    function draw(x, y) {
      if (removed) return;
      x = clamp(x,0,w);
      y = clamp(y,0,h);
      const dx=from.x-x, dy=from.y-y;
      const length=Math.hypot(dx,dy);
      layer.style.visibility = length < .4 ? 'hidden' : 'visible';
      if (length < .4) return;
      const nx=dx/length, ny=dy/length;
      const center={x:(x+from.x)/2,y:(y+from.y)/2};
      const axis=nx*center.x+ny*center.y;
      const s=p=>p.x*nx+p.y*ny-axis;
      const progress=Math.abs(dx)/w;
      const lift=Math.pow(Math.max(0,Math.sin(Math.PI*progress)),.68);
      // A semicylinder connects the two flat portions. Its tangent joins are
      // symmetric about the perpendicular bisector, so the held tip maps to x,y.
      const radius=Math.min(length/Math.PI*.82, Math.min(48,w*.064)*lift);
      const halfArc=radius*HALF_PI;
      const at=s0=>-halfArc+radius*Math.sin((s0+halfArc)/Math.max(.0001,radius));
      const peeled=clip(material,p=>s(p)+halfArc);
      mask(reveal.patch,peeled);
      shade.clearRect(0,0,w,h);
      ink.clearRect(0,0,w,h);

      function path(ctx, points) {
        ctx.beginPath();
        points.forEach((p,i)=> i ? ctx.lineTo(p.x,p.y) : ctx.moveTo(p.x,p.y));
        ctx.closePath();
      }

      // Each narrow band is the affine projection between two samples of
      // the cylinder. The back is printed in its final, readable orientation.
      function render(part, points, k, offset, isBack) {
        const projected=points.map(p=>{
          const delta=(k-1)*s(p)+offset;
          return {x:p.x+delta*nx,y:p.y+delta*ny};
        });
        mask(part.patch,projected);
        if (!part.patch.hidden) {
          const a=1+(k-1)*nx*nx, b=(k-1)*nx*ny, d=1+(k-1)*ny*ny;
          const shift=offset-(k-1)*axis;
          const matrix=isBack
            ? [-a,-b,b,d,a*w+nx*shift,b*w+ny*shift]
            : [a,b,b,d,nx*shift,ny*shift];
          part.content.style.transform='matrix('+matrix.join(',')+')';
        }
        return projected;
      }

      const flat=clip(material,p=>s(p)-halfArc);
      const flap=render(underside,flat,-1,0,true);
      if (radius>.01 && flap.length>2) {
        shade.save();
        path(shade,flap);
        shade.shadowColor='rgba(53,34,12,.46)';
        shade.shadowBlur=Math.min(22,radius*.64);
        shade.shadowOffsetX=nx*radius*.24;
        shade.shadowOffsetY=ny*radius*.24+2*lift;
        shade.fillStyle='#594329';
        shade.fill();
        shade.restore();
      }

      function band(slices, start, end, isBack) {
        for(let i=0;i<ARC_STEPS;i++) {
          const lo=start+(end-start)*i/ARC_STEPS;
          const hi=start+(end-start)*(i+1)/ARC_STEPS;
          const slice=slices[i];
          if (hi-lo<.005) { slice.patch.hidden=true; continue; }
          const u0=at(lo), u1=at(hi);
          const k=(u1-u0)/(hi-lo);
          // Adjacent compositor masks otherwise leave a hairline of the sheet below.
          const overlap=Math.min((hi-lo)*.25,.48/Math.max(.15,Math.abs(k)));
          const points=clip(clip(material,p=>s(p)-lo+overlap),p=>hi-s(p)+overlap);
          const film=render(slice,points,k,u0-k*lo,isBack);
          if(film.length<3) continue;
          const gradient=ink.createLinearGradient(center.x+u0*nx,center.y+u0*ny,center.x+u1*nx,center.y+u1*ny);
          for (let j=0;j<=2;j++) {
            const a=(lo+(hi-lo)*j/2+halfArc)/radius;
            const intensity = Math.max(0,Math.sin(a))**1.35;
            const color = isBack ? '75,45,19' : '255,252,224';
            gradient.addColorStop(j/2,'rgba('+color+','+intensity*(isBack?.30:.40)+')');
          }
          path(ink,film);
          ink.fillStyle=gradient;
          ink.fill();
        }
      }
      band(front,-halfArc,0,false);
      band(back,0,halfArc,true);
    }
    draw(from.x,from.y);
    return {draw,remove(){removed=true;layer.remove();}};
  }

  return {create};
})();
